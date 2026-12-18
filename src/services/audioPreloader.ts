/**
 * Intelligent Context-Scoped Audio Preloader (Universal Audio Engine 2.0)
 *
 * Preloads ONLY verified static audio files relevant to the learner's active context:
 * - Current page of visible vocabulary
 * - Current + upcoming 3 flashcards / SRS review cards
 * - Selected active dialogue turns
 * - Active Pinyin lab tab items
 * - Selected active lesson items
 *
 * Strict Network Discipline:
 * - Bounded concurrency (max 2 parallel requests).
 * - Deduplicates in-flight URLs.
 * - Respects `navigator.connection.saveData` and slow connections (`slow-2g`, `2g`).
 * - NEVER preloads the entire curriculum on startup.
 * - NEVER sends speculative 404 requests for items not present in the verified Audio Manifest.
 */

import { AudioManifestEntry } from '../types/curriculum';
import {
  AUDIO_CACHE_VERSION,
  isSafeStaticAudioCacheUrl,
  SmartAudioCacheService,
} from './audioCacheService';
import { AudioManifestService } from './audioManifestService';

export interface PreloadTargetHint {
  id?: string;
  hanzi?: string;
  audioAsset?: string;
}

export interface NetworkConnectionLike {
  saveData?: boolean;
  effectiveType?: string;
}

export interface AudioPreloaderOptions {
  cacheService: SmartAudioCacheService;
  manifestService: AudioManifestService;
  fetchFn?: typeof fetch;
  maxConcurrent?: number;
  maxBatchSize?: number;
  getNetworkConnection?: () => NetworkConnectionLike | null;
}

const PRELOAD_REQUEST_TIMEOUT_MS = 6000;

function readBrowserConnection(): NetworkConnectionLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: NetworkConnectionLike;
    mozConnection?: NetworkConnectionLike;
    webkitConnection?: NetworkConnectionLike;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection || null;
}

export class IntelligentAudioPreloader {
  private readonly cacheService: SmartAudioCacheService;
  private readonly manifestService: AudioManifestService;
  private readonly fetchFn: typeof fetch | null;
  private readonly maxConcurrent: number;
  private readonly maxBatchSize: number;
  private readonly getNetworkConnection: () => NetworkConnectionLike | null;

  private activeAbortController: AbortController | null = null;
  private inFlightUrls = new Set<string>();
  private completedPreloads = 0;
  private skippedByNetworkPolicy = 0;

  constructor(options: AudioPreloaderOptions) {
    this.cacheService = options.cacheService;
    this.manifestService = options.manifestService;
    this.fetchFn =
      options.fetchFn !== undefined
        ? options.fetchFn
        : typeof fetch === 'function'
        ? fetch.bind(globalThis)
        : null;
    this.maxConcurrent = Math.max(1, Math.min(3, options.maxConcurrent ?? 2));
    this.maxBatchSize = Math.max(1, Math.min(20, options.maxBatchSize ?? 12));
    this.getNetworkConnection = options.getNetworkConnection ?? readBrowserConnection;
  }

  public shouldThrottlePreloading(): { throttled: boolean; reason?: string } {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { throttled: true, reason: 'offline' };
    }
    const conn = this.getNetworkConnection();
    if (conn?.saveData) {
      return { throttled: true, reason: 'save_data' };
    }
    if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') {
      return { throttled: true, reason: `slow_network:${conn.effectiveType}` };
    }
    return { throttled: false };
  }

  public cancelActiveBatch(): void {
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
  }

  /**
   * Non-blocking preload of a small context-scoped list of targets.
   * Returns counts of queued, fetched, cached, and skipped items (useful for telemetry & tests).
   */
  public async preloadTargets(
    targets: PreloadTargetHint[]
  ): Promise<{
    attempted: number;
    fetched: number;
    alreadyCached: number;
    skippedReason?: string;
  }> {
    if (!targets || targets.length === 0 || !this.fetchFn) {
      return { attempted: 0, fetched: 0, alreadyCached: 0 };
    }

    const throttle = this.shouldThrottlePreloading();
    if (throttle.throttled) {
      this.skippedByNetworkPolicy += 1;
      return {
        attempted: 0,
        fetched: 0,
        alreadyCached: 0,
        skippedReason: throttle.reason,
      };
    }

    // Ensure manifest is loaded once before resolving static URLs
    await this.manifestService.ensureLoaded();

    // Resolve unique, manifest-verified static audio entries capped at maxBatchSize
    const resolved: { path: string; version: string }[] = [];
    const seenPaths = new Set<string>();

    for (const hint of targets) {
      if (resolved.length >= this.maxBatchSize) break;
      let path: string | null = null;
      let version = AUDIO_CACHE_VERSION;

      if (hint.audioAsset && isSafeStaticAudioCacheUrl(hint.audioAsset)) {
        path = hint.audioAsset;
      } else {
        const entry: AudioManifestEntry | null = this.manifestService.resolveEntrySync({
          id: hint.id,
          hanzi: hint.hanzi,
        });
        if (entry && isSafeStaticAudioCacheUrl(entry.path)) {
          path = entry.path;
          version = entry.version || AUDIO_CACHE_VERSION;
        }
      }

      if (path && !seenPaths.has(path)) {
        seenPaths.add(path);
        resolved.push({ path, version });
      }
    }

    if (resolved.length === 0) {
      return { attempted: 0, fetched: 0, alreadyCached: 0 };
    }

    // Abort previous view's preload queue so navigation stays snappy
    this.cancelActiveBatch();
    const batchController =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    this.activeAbortController = batchController;

    let fetched = 0;
    let alreadyCached = 0;
    let cursor = 0;

    const worker = async () => {
      while (cursor < resolved.length) {
        if (batchController?.signal.aborted) return;
        const item = resolved[cursor++];
        if (!item) return;

        if (this.inFlightUrls.has(item.path)) continue;

        const exists = await this.cacheService.has(item.path, item.version);
        if (exists) {
          alreadyCached += 1;
          continue;
        }

        this.inFlightUrls.add(item.path);
        const reqController =
          typeof AbortController !== 'undefined' ? new AbortController() : null;
        const onBatchAbort = () => reqController?.abort();
        batchController?.signal.addEventListener('abort', onBatchAbort, { once: true });
        const timeoutId = reqController
          ? setTimeout(() => reqController.abort(), PRELOAD_REQUEST_TIMEOUT_MS)
          : null;

        try {
          const response = await this.fetchFn!(item.path, {
            method: 'GET',
            signal: reqController?.signal,
          });
          if (!response.ok) continue;
          const contentType = (response.headers.get('content-type') || '').toLowerCase();
          if (contentType && !contentType.includes('audio/') && !contentType.includes('octet-stream')) {
            continue;
          }
          const blob = await response.blob();
          if (blob && blob.size > 0) {
            const saved = await this.cacheService.put(
              item.path,
              blob,
              contentType || 'audio/mpeg',
              item.version
            );
            if (saved) {
              fetched += 1;
              this.completedPreloads += 1;
            }
          }
        } catch {
          // Best-effort non-blocking preload; never interrupt user interaction
        } finally {
          if (timeoutId) clearTimeout(timeoutId);
          batchController?.signal.removeEventListener('abort', onBatchAbort);
          this.inFlightUrls.delete(item.path);
        }
      }
    };

    const workers = Array.from(
      { length: Math.min(this.maxConcurrent, resolved.length) },
      () => worker()
    );
    await Promise.all(workers);

    return {
      attempted: resolved.length,
      fetched,
      alreadyCached,
    };
  }

  public getStats(): {
    completedPreloads: number;
    skippedByNetworkPolicy: number;
    inFlightCount: number;
  } {
    return {
      completedPreloads: this.completedPreloads,
      skippedByNetworkPolicy: this.skippedByNetworkPolicy,
      inFlightCount: this.inFlightUrls.size,
    };
  }
}
