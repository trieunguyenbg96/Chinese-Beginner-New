/**
 * Smart Audio Cache Service (Universal Audio Engine 2.0)
 *
 * Dual-layer bounded audio cache:
 * - Tier 1: In-memory LRU Map (instant replay, zero async I/O overhead).
 * - Tier 2: Browser Cache Storage API (`cb-audio-cache-v2`) for cross-session warm playback.
 *
 * Strict Safety Rules:
 * - NEVER stores binary audio or Base64 data in localStorage.
 * - NEVER registers a Service Worker.
 * - NEVER caches authentication, API, or sensitive endpoints (only verified `/audio/...` assets).
 * - NEVER touches user learning progress when clearing cache.
 * - Degrades gracefully when Cache Storage API is unavailable (e.g., private browsing, Node tests).
 */

import { AudioCacheStats } from '../types/curriculum';

export const AUDIO_CACHE_VERSION = 'v2.0';
export const AUDIO_CACHE_NAME = `cb-audio-cache-${AUDIO_CACHE_VERSION}`;
const CACHE_PREFIX = 'cb-audio-cache-';

export const DEFAULT_MEMORY_MAX_ENTRIES = 80;
export const DEFAULT_MEMORY_MAX_BYTES = 15 * 1024 * 1024; // 15 MB
export const DEFAULT_PERSISTENT_MAX_ENTRIES = 250;
export const DEFAULT_PERSISTENT_MAX_BYTES = 35 * 1024 * 1024; // 35 MB

export interface CachedAudioEntry {
  url: string;
  blob: Blob;
  contentType: string;
  sizeBytes: number;
  version: string;
  cachedAt: number;
  lastAccessedAt: number;
  layer: 'memory' | 'cache_storage';
}

export interface CacheStorageLike {
  open(cacheName: string): Promise<CacheBucketLike>;
  keys(): Promise<string[]>;
  delete(cacheName: string): Promise<boolean>;
}

export interface CacheBucketLike {
  match(request: string): Promise<Response | undefined>;
  put(request: string, response: Response): Promise<void>;
  delete(request: string): Promise<boolean>;
  keys(): Promise<readonly { url: string }[]>;
}

export interface AudioCacheOptions {
  cacheStorage?: CacheStorageLike | null;
  memoryMaxEntries?: number;
  memoryMaxBytes?: number;
  persistentMaxEntries?: number;
  persistentMaxBytes?: number;
  cacheName?: string;
}

/**
 * Validates that a URL is strictly a safe static audio asset path.
 * Blocks auth endpoints, API routes, tokens in query strings, and non-audio paths.
 */
export function isSafeStaticAudioCacheUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  // Reject sensitive query params or credentials unconditionally
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('token=') ||
    lower.includes('access_token') ||
    lower.includes('authorization') ||
    lower.includes('/api/') ||
    lower.includes('accounts.google.com') ||
    lower.includes('googleapis.com')
  ) {
    return false;
  }

  try {
    const parsed = trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? new URL(trimmed)
      : new URL(trimmed, 'https://chinese-beginner.local');

    if (parsed.username || parsed.password) {
      return false;
    }

    const pathname = parsed.pathname;
    if (!pathname.startsWith('/audio/')) {
      return false;
    }
    if (pathname.includes('..')) {
      return false;
    }
    return pathname.endsWith('.mp3') || pathname.endsWith('.ogg') || pathname.endsWith('.wav');
  } catch {
    return false;
  }
}

export function buildVersionedAudioCacheKey(
  assetPath: string,
  version: string = AUDIO_CACHE_VERSION
): string {
  const cleanPath = assetPath.split('?')[0];
  const cleanVersion = encodeURIComponent(version || AUDIO_CACHE_VERSION);
  return `${cleanPath}?v=${cleanVersion}`;
}

export class SmartAudioCacheService {
  private memoryLru = new Map<string, CachedAudioEntry>();
  private memoryBytes = 0;
  private persistentIndex = new Map<string, { sizeBytes: number; lastAccessedAt: number }>();
  private persistentBytes = 0;
  private hits = 0;
  private misses = 0;
  private readonly cacheStorage: CacheStorageLike | null;
  private readonly memoryMaxEntries: number;
  private readonly memoryMaxBytes: number;
  private readonly persistentMaxEntries: number;
  private readonly persistentMaxBytes: number;
  private readonly cacheName: string;
  private versionCleanupPromise: Promise<void> | null = null;
  private persistentHydrated = false;

  constructor(options: AudioCacheOptions = {}) {
    if (options.cacheStorage !== undefined) {
      this.cacheStorage = options.cacheStorage;
    } else if (typeof window !== 'undefined' && 'caches' in window && window.caches) {
      this.cacheStorage = window.caches as unknown as CacheStorageLike;
    } else {
      this.cacheStorage = null;
    }

    this.memoryMaxEntries = options.memoryMaxEntries ?? DEFAULT_MEMORY_MAX_ENTRIES;
    this.memoryMaxBytes = options.memoryMaxBytes ?? DEFAULT_MEMORY_MAX_BYTES;
    this.persistentMaxEntries = options.persistentMaxEntries ?? DEFAULT_PERSISTENT_MAX_ENTRIES;
    this.persistentMaxBytes = options.persistentMaxBytes ?? DEFAULT_PERSISTENT_MAX_BYTES;
    this.cacheName = options.cacheName ?? AUDIO_CACHE_NAME;
  }

  public isCacheStorageSupported(): boolean {
    return this.cacheStorage !== null;
  }

  /**
   * Deletes obsolete cache buckets from older versions (e.g., cb-audio-cache-v1).
   */
  public async purgeObsoleteCacheVersions(): Promise<void> {
    if (!this.cacheStorage) return;
    if (!this.versionCleanupPromise) {
      this.versionCleanupPromise = (async () => {
        try {
          const names = await this.cacheStorage!.keys();
          for (const name of names) {
            if (name.startsWith(CACHE_PREFIX) && name !== this.cacheName) {
              await this.cacheStorage!.delete(name);
            }
          }
        } catch {
          // Graceful degradation when Cache Storage is restricted
        }
      })();
    }
    return this.versionCleanupPromise;
  }

  /**
   * Synchronous check for hot in-memory LRU cache (zero async latency).
   */
  public getFromMemorySync(
    assetPath: string,
    version: string = AUDIO_CACHE_VERSION
  ): CachedAudioEntry | null {
    if (!isSafeStaticAudioCacheUrl(assetPath)) return null;
    const key = buildVersionedAudioCacheKey(assetPath, version);
    const existing = this.memoryLru.get(key);
    if (!existing) return null;

    // Refresh LRU order (delete + re-insert moves to MRU tail)
    this.memoryLru.delete(key);
    existing.lastAccessedAt = Date.now();
    existing.layer = 'memory';
    this.memoryLru.set(key, existing);
    this.hits += 1;
    return existing;
  }

  /**
   * Checks memory LRU first, then Cache Storage API.
   * Promotes Cache Storage hits into memory LRU for instant subsequent replays.
   */
  public async get(
    assetPath: string,
    version: string = AUDIO_CACHE_VERSION
  ): Promise<CachedAudioEntry | null> {
    if (!isSafeStaticAudioCacheUrl(assetPath)) return null;

    const memHit = this.getFromMemorySync(assetPath, version);
    if (memHit) return memHit;

    const key = buildVersionedAudioCacheKey(assetPath, version);
    if (!this.cacheStorage) {
      this.misses += 1;
      return null;
    }

    try {
      await this.purgeObsoleteCacheVersions();
      const bucket = await this.cacheStorage.open(this.cacheName);
      const matched = await bucket.match(key);
      if (!matched || !matched.ok) {
        this.misses += 1;
        return null;
      }

      const blob = await matched.blob();
      if (!blob || blob.size === 0) {
        await bucket.delete(key);
        this.misses += 1;
        return null;
      }

      const contentType =
        matched.headers.get('content-type') || blob.type || 'audio/mpeg';
      const now = Date.now();
      const entry: CachedAudioEntry = {
        url: key,
        blob,
        contentType,
        sizeBytes: blob.size,
        version,
        cachedAt: now,
        lastAccessedAt: now,
        layer: 'cache_storage',
      };

      this.putInMemory(key, entry);
      this.trackPersistentEntry(key, blob.size, now);
      this.hits += 1;
      return entry;
    } catch {
      this.misses += 1;
      return null;
    }
  }

  public async has(
    assetPath: string,
    version: string = AUDIO_CACHE_VERSION
  ): Promise<boolean> {
    if (!isSafeStaticAudioCacheUrl(assetPath)) return false;
    const key = buildVersionedAudioCacheKey(assetPath, version);
    if (this.memoryLru.has(key)) return true;
    if (!this.cacheStorage) return false;
    try {
      const bucket = await this.cacheStorage.open(this.cacheName);
      const matched = await bucket.match(key);
      return Boolean(matched && matched.ok);
    } catch {
      return false;
    }
  }

  /**
   * Stores a validated static audio Blob into memory LRU and Cache Storage API.
   */
  public async put(
    assetPath: string,
    blob: Blob,
    contentType: string = 'audio/mpeg',
    version: string = AUDIO_CACHE_VERSION
  ): Promise<boolean> {
    if (!isSafeStaticAudioCacheUrl(assetPath)) return false;
    if (!blob || blob.size <= 0) return false;

    const key = buildVersionedAudioCacheKey(assetPath, version);
    const now = Date.now();
    const entry: CachedAudioEntry = {
      url: key,
      blob,
      contentType: contentType || blob.type || 'audio/mpeg',
      sizeBytes: blob.size,
      version,
      cachedAt: now,
      lastAccessedAt: now,
      layer: 'memory',
    };

    this.putInMemory(key, entry);

    if (this.cacheStorage) {
      try {
        await this.purgeObsoleteCacheVersions();
        const bucket = await this.cacheStorage.open(this.cacheName);
        const response = new Response(blob, {
          status: 200,
          headers: {
            'Content-Type': entry.contentType,
            'Content-Length': String(blob.size),
            'X-CB-Audio-Version': version,
          },
        });
        await bucket.put(key, response);
        this.trackPersistentEntry(key, blob.size, now);
        await this.evictPersistentIfNeeded(bucket);
      } catch {
        // Memory cache still succeeded; ignore quota/private-mode Cache Storage error
      }
    }

    return true;
  }

  /**
   * Clears ONLY the audio cache (memory + Cache Storage buckets).
   * Guarantees zero side effects on localStorage or learning progress.
   */
  public async clear(): Promise<void> {
    this.memoryLru.clear();
    this.memoryBytes = 0;
    this.persistentIndex.clear();
    this.persistentBytes = 0;
    this.persistentHydrated = true;

    if (!this.cacheStorage) return;

    try {
      const names = await this.cacheStorage.keys();
      for (const name of names) {
        if (name.startsWith(CACHE_PREFIX) || name === this.cacheName) {
          await this.cacheStorage.delete(name);
        }
      }
    } catch {
      // Ignore restricted cache errors
    }
  }

  /**
   * Hydrates persistent cache byte/count metrics from Cache Storage API.
   */
  public async hydratePersistentStats(): Promise<void> {
    if (!this.cacheStorage || this.persistentHydrated) return;
    try {
      await this.purgeObsoleteCacheVersions();
      const bucket = await this.cacheStorage.open(this.cacheName);
      const requests = await bucket.keys();
      let totalBytes = 0;
      const nextIndex = new Map<string, { sizeBytes: number; lastAccessedAt: number }>();

      for (const req of requests) {
        const res = await bucket.match(req.url);
        if (!res) continue;
        const headerLen = Number(res.headers.get('content-length') || 0);
        let sizeBytes = Number.isFinite(headerLen) && headerLen > 0 ? headerLen : 0;
        if (sizeBytes === 0) {
          const blob = await res.blob();
          sizeBytes = blob.size;
        }
        nextIndex.set(req.url, { sizeBytes, lastAccessedAt: Date.now() });
        totalBytes += sizeBytes;
      }

      this.persistentIndex = nextIndex;
      this.persistentBytes = totalBytes;
      this.persistentHydrated = true;
    } catch {
      this.persistentHydrated = true;
    }
  }

  public async getStats(): Promise<AudioCacheStats> {
    await this.hydratePersistentStats();
    const uniqueKeys = new Set<string>([
      ...this.memoryLru.keys(),
      ...this.persistentIndex.keys(),
    ]);

    let totalEstimatedBytes = 0;
    for (const key of uniqueKeys) {
      const mem = this.memoryLru.get(key);
      const per = this.persistentIndex.get(key);
      totalEstimatedBytes += mem?.sizeBytes ?? per?.sizeBytes ?? 0;
    }

    return {
      version: AUDIO_CACHE_VERSION,
      cacheStorageSupported: this.isCacheStorageSupported(),
      memoryEntryCount: this.memoryLru.size,
      memoryBytes: this.memoryBytes,
      persistentEntryCount: this.persistentIndex.size,
      persistentBytes: this.persistentBytes,
      totalUniqueEntries: uniqueKeys.size,
      totalEstimatedBytes,
      hits: this.hits,
      misses: this.misses,
    };
  }

  public getMemoryStatsSync(): { entries: number; bytes: number; hits: number; misses: number } {
    return {
      entries: this.memoryLru.size,
      bytes: this.memoryBytes,
      hits: this.hits,
      misses: this.misses,
    };
  }

  private putInMemory(key: string, entry: CachedAudioEntry): void {
    // Reject single asset larger than entire memory budget
    if (entry.sizeBytes > this.memoryMaxBytes) return;

    const existing = this.memoryLru.get(key);
    if (existing) {
      this.memoryBytes -= existing.sizeBytes;
      this.memoryLru.delete(key);
    }

    this.memoryLru.set(key, entry);
    this.memoryBytes += entry.sizeBytes;

    // Evict least-recently-used entries until within entry and byte budgets
    while (
      this.memoryLru.size > this.memoryMaxEntries ||
      this.memoryBytes > this.memoryMaxBytes
    ) {
      const oldestKey = this.memoryLru.keys().next().value;
      if (!oldestKey || oldestKey === key) break;
      const oldest = this.memoryLru.get(oldestKey);
      this.memoryLru.delete(oldestKey);
      if (oldest) {
        this.memoryBytes = Math.max(0, this.memoryBytes - oldest.sizeBytes);
      }
    }
  }

  private trackPersistentEntry(key: string, sizeBytes: number, now: number): void {
    const prev = this.persistentIndex.get(key);
    if (prev) {
      this.persistentBytes = Math.max(0, this.persistentBytes - prev.sizeBytes);
      this.persistentIndex.delete(key);
    }
    this.persistentIndex.set(key, { sizeBytes, lastAccessedAt: now });
    this.persistentBytes += sizeBytes;
  }

  private async evictPersistentIfNeeded(bucket: CacheBucketLike): Promise<void> {
    while (
      this.persistentIndex.size > this.persistentMaxEntries ||
      this.persistentBytes > this.persistentMaxBytes
    ) {
      const oldestKey = this.persistentIndex.keys().next().value;
      if (!oldestKey) break;
      const oldest = this.persistentIndex.get(oldestKey);
      this.persistentIndex.delete(oldestKey);
      if (oldest) {
        this.persistentBytes = Math.max(0, this.persistentBytes - oldest.sizeBytes);
      }
      try {
        await bucket.delete(oldestKey);
      } catch {
        // Best-effort cleanup
      }
    }
  }
}

export const audioCacheService = new SmartAudioCacheService();
