/**
 * Static Audio Manifest Service (Universal Audio Engine 2.0)
 *
 * Loads, validates, and indexes `/audio/manifest.json` so any curriculum module
 * (Pinyin, HSK 1, Essential Chinese, Dialogues, Sentences, future HSK 2/3) can
 * resolve verified pre-generated static MP3 assets by stable ID or deduplicated Hanzi text.
 *
 * Integrity Rules:
 * - Never fabricates audio entries for missing files.
 * - Rejects malformed entries or unsafe paths.
 * - Fails safely to an empty manifest if network or file is unavailable (never crashes playback).
 */

import {
  AudioCurriculumGroup,
  AudioManifest,
  AudioManifestEntry,
} from '../types/curriculum';
import { isSafeStaticAudioCacheUrl } from './audioCacheService';

export const DEFAULT_AUDIO_MANIFEST_URL = '/audio/manifest.json';
const MANIFEST_FETCH_TIMEOUT_MS = 4000;

export interface AudioManifestSummary {
  loaded: boolean;
  loadAttempted: boolean;
  version: string | null;
  generatedAt: string | null;
  expectedTotalItems: number;
  expectedUniqueTexts: number;
  availableCount: number;
  missingCount: number;
  totalSizeBytes: number;
  integrityValid: boolean;
  integrityIssues: string[];
  loadError: string | null;
}

export interface AudioManifestServiceOptions {
  manifestUrl?: string;
  fetchFn?: typeof fetch;
  initialManifest?: AudioManifest | null;
}

/**
 * Normalizes Hanzi spoken text for deterministic deduplication lookup.
 */
export function normalizeSpokenHanziKey(rawText: string): string {
  return (rawText || '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/[“”"‘’'（）()【】[\]]/g, '')
    .replace(/\.{3}/g, '…');
}

export function validateAudioManifestPayload(
  raw: unknown
): { valid: boolean; manifest?: AudioManifest; issues: string[] } {
  const issues: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, issues: ['Manifest không phải là đối tượng JSON hợp lệ.'] };
  }

  const obj = raw as Record<string, unknown>;
  if (typeof obj.version !== 'string' || !obj.version.trim()) {
    issues.push('Thiếu trường version trong audio manifest.');
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion < 1) {
    issues.push('Thiếu hoặc sai schemaVersion trong audio manifest.');
  }
  if (!obj.entries || typeof obj.entries !== 'object' || Array.isArray(obj.entries)) {
    issues.push('Trường entries trong audio manifest không hợp lệ.');
  }

  if (issues.length > 0) {
    return { valid: false, issues };
  }

  const validatedEntries: Record<string, AudioManifestEntry> = {};
  const rawEntries = obj.entries as Record<string, unknown>;

  for (const [id, entryRaw] of Object.entries(rawEntries)) {
    if (!entryRaw || typeof entryRaw !== 'object' || Array.isArray(entryRaw)) {
      issues.push(`Mục manifest [${id}] không hợp lệ.`);
      continue;
    }
    const e = entryRaw as Record<string, unknown>;
    const path = typeof e.path === 'string' ? e.path.trim() : '';
    const hanzi = typeof e.hanzi === 'string' ? e.hanzi.trim() : '';
    const sizeBytes = typeof e.sizeBytes === 'number' ? e.sizeBytes : 0;

    if (!isSafeStaticAudioCacheUrl(path)) {
      issues.push(`Đường dẫn audio không hợp lệ hoặc không an toàn cho [${id}]: ${path}`);
      continue;
    }
    if (!hanzi) {
      issues.push(`Thiếu văn bản chữ Hán cho mục manifest [${id}].`);
      continue;
    }
    if (sizeBytes <= 0) {
      issues.push(`Kích thước tệp audio phải > 0 byte cho [${id}].`);
      continue;
    }

    validatedEntries[id] = {
      id: typeof e.id === 'string' && e.id ? e.id : id,
      curriculum: (typeof e.curriculum === 'string'
        ? e.curriculum
        : 'hsk1') as AudioCurriculumGroup,
      audioType: (typeof e.audioType === 'string'
        ? e.audioType
        : 'word') as AudioManifestEntry['audioType'],
      hanzi,
      pinyin: typeof e.pinyin === 'string' ? e.pinyin : '',
      path,
      format: 'mp3',
      bitrateKbps: typeof e.bitrateKbps === 'number' ? e.bitrateKbps : undefined,
      durationMs: typeof e.durationMs === 'number' ? e.durationMs : undefined,
      sizeBytes,
      sha256: typeof e.sha256 === 'string' ? e.sha256 : undefined,
      version:
        typeof e.version === 'string' && e.version
          ? e.version
          : (obj.version as string),
      sourceIds: Array.isArray(e.sourceIds)
        ? e.sourceIds.filter((s): s is string => typeof s === 'string')
        : undefined,
    };
  }

  // Rebuild textIndex strictly from validated entries so there are zero dangling references
  const textIndex: Record<string, string> = {};
  if (obj.textIndex && typeof obj.textIndex === 'object' && !Array.isArray(obj.textIndex)) {
    for (const [key, entryId] of Object.entries(obj.textIndex as Record<string, unknown>)) {
      if (typeof entryId === 'string' && validatedEntries[entryId]) {
        textIndex[normalizeSpokenHanziKey(key)] = entryId;
      }
    }
  }
  for (const entry of Object.values(validatedEntries)) {
    const norm = normalizeSpokenHanziKey(entry.hanzi);
    if (norm && !textIndex[norm]) {
      textIndex[norm] = entry.id;
    }
  }

  const availableCount = Object.keys(validatedEntries).length;
  const expectedTotalItems =
    typeof obj.expectedTotalItems === 'number' ? obj.expectedTotalItems : availableCount;
  const expectedUniqueTexts =
    typeof obj.expectedUniqueTexts === 'number' ? obj.expectedUniqueTexts : availableCount;

  const defaultCov = { expectedItems: 0, expectedUnique: 0, available: 0, missing: 0 };
  const rawCov =
    obj.coverageByCurriculum && typeof obj.coverageByCurriculum === 'object'
      ? (obj.coverageByCurriculum as AudioManifest['coverageByCurriculum'])
      : ({} as AudioManifest['coverageByCurriculum']);

  const manifest: AudioManifest = {
    schemaVersion: obj.schemaVersion as number,
    version: (obj.version as string).trim(),
    generatedAt:
      typeof obj.generatedAt === 'string' ? obj.generatedAt : new Date().toISOString(),
    basePath: typeof obj.basePath === 'string' ? obj.basePath : '/audio',
    expectedTotalItems,
    expectedUniqueTexts,
    availableCount,
    missingCount: Math.max(0, expectedUniqueTexts - availableCount),
    totalSizeBytes: Object.values(validatedEntries).reduce(
      (sum, item) => sum + item.sizeBytes,
      0
    ),
    coverageByCurriculum: {
      pinyin: rawCov.pinyin || { ...defaultCov },
      hsk1: rawCov.hsk1 || { ...defaultCov },
      essential: rawCov.essential || { ...defaultCov },
      dialogues: rawCov.dialogues || { ...defaultCov },
      sentences: rawCov.sentences || { ...defaultCov },
      hsk2: rawCov.hsk2 || { ...defaultCov },
      hsk3: rawCov.hsk3 || { ...defaultCov },
    },
    entries: validatedEntries,
    textIndex,
  };

  return { valid: issues.length === 0, manifest, issues };
}

export class AudioManifestService {
  private manifest: AudioManifest | null = null;
  private sourceIdIndex = new Map<string, string>();
  private loadPromise: Promise<AudioManifest | null> | null = null;
  private loadAttempted = false;
  private loadError: string | null = null;
  private integrityIssues: string[] = [];
  private readonly manifestUrl: string;
  private readonly fetchFn: typeof fetch | null;

  constructor(options: AudioManifestServiceOptions = {}) {
    this.manifestUrl = options.manifestUrl ?? DEFAULT_AUDIO_MANIFEST_URL;
    if (options.fetchFn !== undefined) {
      this.fetchFn = options.fetchFn;
    } else if (typeof fetch === 'function') {
      this.fetchFn = fetch.bind(globalThis);
    } else {
      this.fetchFn = null;
    }

    if (options.initialManifest) {
      this.applyManifest(options.initialManifest, []);
      this.loadAttempted = true;
    }
  }

  public getManifestSync(): AudioManifest | null {
    return this.manifest;
  }

  public async ensureLoaded(forceReload: boolean = false): Promise<AudioManifest | null> {
    if (this.manifest && !forceReload) {
      return this.manifest;
    }
    if (this.loadPromise && !forceReload) {
      return this.loadPromise;
    }
    if (!this.fetchFn || (typeof window === 'undefined' && this.manifestUrl.startsWith('/'))) {
      this.loadAttempted = true;
      return this.manifest;
    }

    this.loadPromise = (async () => {
      this.loadAttempted = true;
      this.loadError = null;
      const controller =
        typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller
        ? setTimeout(() => controller.abort(), MANIFEST_FETCH_TIMEOUT_MS)
        : null;

      try {
        const res = await this.fetchFn!(this.manifestUrl, {
          method: 'GET',
          cache: forceReload ? 'no-cache' : 'default',
          signal: controller?.signal,
        });
        if (!res.ok) {
          this.loadError = `HTTP ${res.status} khi tải ${this.manifestUrl}`;
          return null;
        }
        const json = await res.json();
        const checked = validateAudioManifestPayload(json);
        this.integrityIssues = checked.issues;
        if (!checked.manifest) {
          this.loadError = checked.issues[0] || 'Audio manifest không hợp lệ.';
          return null;
        }
        this.applyManifest(checked.manifest, checked.issues);
        return checked.manifest;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.loadError = `Không thể tải audio manifest: ${msg}`;
        return null;
      } finally {
        if (timer) clearTimeout(timer);
        this.loadPromise = null;
      }
    })();

    return this.loadPromise;
  }

  /**
   * Resolves a verified static audio manifest entry by stable ID, source curriculum ID,
   * or deduplicated normalized Hanzi text.
   */
  public resolveEntrySync(query: {
    id?: string;
    hanzi?: string;
  }): AudioManifestEntry | null {
    if (!this.manifest) return null;

    if (query.id) {
      const direct = this.manifest.entries[query.id];
      if (direct) return direct;
      const mappedId = this.sourceIdIndex.get(query.id);
      if (mappedId && this.manifest.entries[mappedId]) {
        return this.manifest.entries[mappedId];
      }
    }

    if (query.hanzi) {
      const normalized = normalizeSpokenHanziKey(query.hanzi);
      if (normalized) {
        const textEntryId = this.manifest.textIndex[normalized];
        if (textEntryId && this.manifest.entries[textEntryId]) {
          return this.manifest.entries[textEntryId];
        }
      }
    }

    return null;
  }

  public async resolveEntry(query: {
    id?: string;
    hanzi?: string;
  }): Promise<AudioManifestEntry | null> {
    const syncMatch = this.resolveEntrySync(query);
    if (syncMatch) return syncMatch;
    if (!this.loadAttempted) {
      await this.ensureLoaded();
      return this.resolveEntrySync(query);
    }
    return null;
  }

  public getSummary(): AudioManifestSummary {
    return {
      loaded: this.manifest !== null,
      loadAttempted: this.loadAttempted,
      version: this.manifest?.version ?? null,
      generatedAt: this.manifest?.generatedAt ?? null,
      expectedTotalItems: this.manifest?.expectedTotalItems ?? 0,
      expectedUniqueTexts: this.manifest?.expectedUniqueTexts ?? 0,
      availableCount: this.manifest?.availableCount ?? 0,
      missingCount: this.manifest?.missingCount ?? 0,
      totalSizeBytes: this.manifest?.totalSizeBytes ?? 0,
      integrityValid: this.manifest !== null && this.integrityIssues.length === 0,
      integrityIssues: [...this.integrityIssues],
      loadError: this.loadError,
    };
  }

  private applyManifest(manifest: AudioManifest, issues: string[]): void {
    this.manifest = manifest;
    this.integrityIssues = issues;
    this.sourceIdIndex.clear();
    for (const entry of Object.values(manifest.entries)) {
      this.sourceIdIndex.set(entry.id, entry.id);
      if (entry.sourceIds) {
        for (const srcId of entry.sourceIds) {
          this.sourceIdIndex.set(srcId, entry.id);
        }
      }
    }
  }
}

export const audioManifestService = new AudioManifestService();
