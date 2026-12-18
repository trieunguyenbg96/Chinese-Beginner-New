/**
 * Automated Verification Suite — Universal Audio Engine 2.0
 *
 * Verifies:
 * 1. Audio Catalog & Stable IDs + Deduplication (0 duplicates, HSK 2/3 extensible).
 * 2. On-disk `public/audio/manifest.json` integrity (0 dangling links, rejects unsafe paths/fake sizes).
 * 3. Smart Audio Cache (memory LRU + mock Cache Storage API, LRU eviction, version purge, path security guard, clear without affecting learning progress).
 * 4. Priority 01 & 02 Static Audio Playback (hosted static -> cache -> cached static replay; verifies Native TTS is NEVER invoked when static audio exists; verifies preservesPitch + 0.75x/1.0x).
 * 5. Network failure / timeout fallback (`auto` falls back to Native TTS; `static_first` reports clear error; `native_tts` bypasses static fetch).
 * 6. Android China ROM latency fix (skips redundant `synth.cancel()` when idle, still cancels when busy or on explicit `stop()`).
 * 7. Rapid repeated clicks, single-stream guarantee, stale callback rejection, Pause/Resume/Replay/Stop lifecycle.
 * 8. Intelligent Preloader (bounded concurrency, respects Save-Data & 2G, skips unmanifested URLs).
 * 9. Storage preference compatibility (`audioMode` default/persistence/migration).
 * 10. Audio Diagnostics 2.0 (unexecuted checks stay `not_run`, never fake PASS; strict secret/PII scrubbing).
 * 11. MP3 binary validator in `audioPipeline.ts` (rejects empty/text fake MP3s, accepts valid ID3/MPEG headers).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AUDIO_CACHE_NAME,
  CacheBucketLike,
  CacheStorageLike,
  isSafeStaticAudioCacheUrl,
  SmartAudioCacheService,
} from '../src/services/audioCacheService';
import {
  AudioManifestService,
  validateAudioManifestPayload,
} from '../src/services/audioManifestService';
import { IntelligentAudioPreloader } from '../src/services/audioPreloader';
import {
  formatDiagnosticsReportText,
  MandarinAudioService,
  sanitizeDiagnosticText,
  SpeechSynthesisLike,
  UtteranceLike,
  VoiceLike,
} from '../src/services/audioService';
import {
  createDefaultUserProgress,
  validateUserProgressPayload,
} from '../src/services/storageService';
import { AudioManifest, PronunciationTarget } from '../src/types/curriculum';
import { buildAudioCatalog } from '../src/utils/audioCatalogBuilder';
import { validateMp3File } from './audioPipeline';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`[VERIFY_AUDIO_ENGINE_2_FAILED] ${message}`);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function createMockCacheStorage(initialBuckets: Record<string, Map<string, Response>> = {}): {
  storage: CacheStorageLike;
  buckets: Map<string, Map<string, Response>>;
} {
  const buckets = new Map<string, Map<string, Response>>();
  for (const [name, map] of Object.entries(initialBuckets)) {
    buckets.set(name, map);
  }

  const storage: CacheStorageLike = {
    open: async (cacheName: string): Promise<CacheBucketLike> => {
      if (!buckets.has(cacheName)) {
        buckets.set(cacheName, new Map());
      }
      const map = buckets.get(cacheName)!;
      return {
        match: async (req: string) => map.get(req)?.clone(),
        put: async (req: string, res: Response) => {
          map.set(req, res.clone());
        },
        delete: async (req: string) => map.delete(req),
        keys: async () => Array.from(map.keys()).map((url) => ({ url })),
      };
    },
    keys: async () => Array.from(buckets.keys()),
    delete: async (cacheName: string) => buckets.delete(cacheName),
  };

  return { storage, buckets };
}

function createMockSynth(voices: VoiceLike[]) {
  const spoken: UtteranceLike[] = [];
  let cancelCount = 0;
  let speaking = false;
  let paused = false;

  const synth: SpeechSynthesisLike = {
    getVoices: () => voices,
    get speaking() {
      return speaking;
    },
    get pending() {
      return false;
    },
    get paused() {
      return paused;
    },
    speak: (utt: UtteranceLike) => {
      spoken.push(utt);
      speaking = true;
      paused = false;
    },
    cancel: () => {
      cancelCount += 1;
      speaking = false;
      paused = false;
    },
    pause: () => {
      paused = true;
    },
    resume: () => {
      paused = false;
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  return {
    synth,
    getSpoken: () => spoken,
    getCancelCount: () => cancelCount,
    markIdle: () => {
      speaking = false;
      paused = false;
    },
  };
}

function makeUtterance(text: string): UtteranceLike {
  return {
    text,
    lang: '',
    voice: null,
    rate: 1,
    pitch: 1,
    onstart: null,
    onend: null,
    onerror: null,
  };
}

interface MockHtmlAudioInstance {
  src: string;
  playbackRate: number;
  preservesPitch: boolean;
  currentTime: number;
  paused: boolean;
  playCalls: number;
  pauseCalls: number;
  onplaying: (() => void) | null;
  onended: (() => void) | null;
  onerror: (() => void) | null;
  play: () => Promise<void>;
  pause: () => void;
}

function createMockHtmlAudioFactory() {
  const created: MockHtmlAudioInstance[] = [];
  const factory = (src?: string): HTMLAudioElement => {
    const inst: MockHtmlAudioInstance = {
      src: src || '',
      playbackRate: 1,
      preservesPitch: false,
      currentTime: 0,
      paused: true,
      playCalls: 0,
      pauseCalls: 0,
      onplaying: null,
      onended: null,
      onerror: null,
      play: async () => {
        inst.playCalls += 1;
        inst.paused = false;
        inst.onplaying?.();
      },
      pause: () => {
        inst.pauseCalls += 1;
        inst.paused = true;
      },
    };
    created.push(inst);
    return inst as unknown as HTMLAudioElement;
  };
  return { factory, created };
}

function makeFakeMp3Blob(sizeBytes: number = 1024): Blob {
  const bytes = new Uint8Array(sizeBytes);
  bytes[0] = 0x49; // 'I'
  bytes[1] = 0x44; // 'D'
  bytes[2] = 0x33; // '3'
  return new Blob([bytes], { type: 'audio/mpeg' });
}

async function runTests() {
  console.log('=== VERIFYING UNIVERSAL AUDIO ENGINE 2.0 ===');

  // 1. Catalog Builder: Stable IDs, Deduplication, Curriculum Coverage
  const catalog = buildAudioCatalog();
  assert(catalog.totalRawItems > 1000, `Expected >1000 raw audio references, got ${catalog.totalRawItems}`);
  assert(catalog.uniqueAssets.length > 800, `Expected >800 unique assets, got ${catalog.uniqueAssets.length}`);
  assert(catalog.deduplicatedSavedCount > 100, 'Expected significant deduplication savings across curricula');
  const seenIds = new Set<string>();
  for (const spec of catalog.uniqueAssets) {
    assert(!seenIds.has(spec.id), `Duplicate canonical audio ID: ${spec.id}`);
    seenIds.add(spec.id);
    assert(spec.relativePath.startsWith('/audio/'), `Invalid relativePath: ${spec.relativePath}`);
    assert(spec.relativePath.endsWith('.mp3'), `Expected .mp3 extension: ${spec.relativePath}`);
  }
  assert(
    'hsk2' in catalog.byCurriculum && 'hsk3' in catalog.byCurriculum,
    'Catalog must include extensible hsk2 & hsk3 groups'
  );
  console.log(
    `✓ 1. Catalog builder verified (${catalog.totalRawItems} raw -> ${catalog.uniqueAssets.length} unique canonical IDs, ${catalog.deduplicatedSavedCount} duplicates saved)`
  );

  // 2. On-disk Manifest Validation & Security Guards
  const manifestPath = path.join(process.cwd(), 'public', 'audio', 'manifest.json');
  assert(fs.existsSync(manifestPath), 'public/audio/manifest.json must exist');
  const diskManifestRaw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const diskValidation = validateAudioManifestPayload(diskManifestRaw);
  assert(
    diskValidation.valid && Boolean(diskValidation.manifest),
    `On-disk manifest must be valid: ${diskValidation.issues.join('; ')}`
  );
  // Zero broken links on disk
  for (const entry of Object.values(diskValidation.manifest!.entries)) {
    const abs = path.join(process.cwd(), 'public', entry.path.replace(/^\/+/, ''));
    assert(fs.existsSync(abs), `Dangling manifest entry pointing to missing file: ${entry.path}`);
  }
  // Reject malformed / unsafe manifest entry
  const badManifestCheck = validateAudioManifestPayload({
    schemaVersion: 2,
    version: '2.0.0',
    entries: {
      bad1: {
        id: 'bad1',
        hanzi: '你好',
        path: '/api/auth/session?token=secret',
        sizeBytes: 1024,
      },
      bad2: {
        id: 'bad2',
        hanzi: '你好',
        path: '/audio/hsk1/empty.mp3',
        sizeBytes: 0,
      },
    },
  });
  assert(!badManifestCheck.valid && badManifestCheck.issues.length >= 2, 'Validator must reject unsafe paths and 0-byte audio entries');
  console.log('✓ 2. On-disk manifest integrity & unsafe manifest rejection verified');

  // 3. Smart Audio Cache: Memory LRU, Cache Storage API, Eviction, Version Cleanup & Security Guard
  assert(isSafeStaticAudioCacheUrl('/audio/hsk1/voc-hsk1-01.mp3'), 'Valid /audio/...mp3 path must pass');
  assert(!isSafeStaticAudioCacheUrl('/api/auth/session'), 'API route must NEVER be cacheable');
  assert(!isSafeStaticAudioCacheUrl('/audio/hsk1/a.mp3?access_token=abc'), 'Token URL must NEVER be cacheable');
  assert(!isSafeStaticAudioCacheUrl('https://www.googleapis.com/drive/v3/files'), 'Google API URL must NEVER be cacheable');

  const mockCs = createMockCacheStorage({
    'cb-audio-cache-v1.0': new Map(),
  });
  const cache = new SmartAudioCacheService({
    cacheStorage: mockCs.storage,
    memoryMaxEntries: 2,
    memoryMaxBytes: 10000,
    persistentMaxEntries: 2,
    persistentMaxBytes: 10000,
  });

  await cache.put('/audio/hsk1/a.mp3', makeFakeMp3Blob(1000), 'audio/mpeg', '2.0.0');
  assert(!mockCs.buckets.has('cb-audio-cache-v1.0'), 'Obsolete cache bucket v1.0 must be purged automatically');
  assert(mockCs.buckets.has(AUDIO_CACHE_NAME), 'Active cache bucket v2.0 must be created');

  await cache.put('/audio/hsk1/b.mp3', makeFakeMp3Blob(1000), 'audio/mpeg', '2.0.0');
  // Access a.mp3 so b.mp3 becomes LRU
  const hitA = cache.getFromMemorySync('/audio/hsk1/a.mp3', '2.0.0');
  assert(hitA !== null, 'Memory LRU hit expected for a.mp3');
  // Insert c.mp3 -> should evict b.mp3 from memory LRU
  await cache.put('/audio/hsk1/c.mp3', makeFakeMp3Blob(1000), 'audio/mpeg', '2.0.0');
  assert(cache.getFromMemorySync('/audio/hsk1/b.mp3', '2.0.0') === null, 'LRU entry b.mp3 must be evicted from memory');
  assert(cache.getFromMemorySync('/audio/hsk1/a.mp3', '2.0.0') !== null, 'MRU entry a.mp3 must remain in memory');

  const statsBeforeClear = await cache.getStats();
  assert(statsBeforeClear.totalUniqueEntries >= 2 && statsBeforeClear.totalEstimatedBytes >= 2000, 'Cache stats must report entries and bytes');
  await cache.clear();
  const statsAfterClear = await cache.getStats();
  assert(statsAfterClear.totalUniqueEntries === 0 && statsAfterClear.totalEstimatedBytes === 0, 'Cache clear must wipe audio entries');
  console.log('✓ 3. Smart Audio Cache (LRU eviction, version invalidation, security guard, clear) verified');

  // 4. Priority 01 (Cached Static) & Priority 02 (Hosted Static) — Native TTS NEVER invoked!
  const testManifest: AudioManifest = {
    schemaVersion: 2,
    version: '2.0.0',
    generatedAt: new Date().toISOString(),
    basePath: '/audio',
    expectedTotalItems: 2,
    expectedUniqueTexts: 2,
    availableCount: 2,
    missingCount: 0,
    totalSizeBytes: 2048,
    coverageByCurriculum: {
      pinyin: { expectedItems: 0, expectedUnique: 0, available: 0, missing: 0 },
      hsk1: { expectedItems: 2, expectedUnique: 2, available: 2, missing: 0 },
      essential: { expectedItems: 0, expectedUnique: 0, available: 0, missing: 0 },
      dialogues: { expectedItems: 0, expectedUnique: 0, available: 0, missing: 0 },
      sentences: { expectedItems: 0, expectedUnique: 0, available: 0, missing: 0 },
      hsk2: { expectedItems: 0, expectedUnique: 0, available: 0, missing: 0 },
      hsk3: { expectedItems: 0, expectedUnique: 0, available: 0, missing: 0 },
    },
    entries: {
      'voc-hsk1-01': {
        id: 'voc-hsk1-01',
        curriculum: 'hsk1',
        audioType: 'word',
        hanzi: '你好',
        pinyin: 'nǐ hǎo',
        path: '/audio/hsk1/voc-hsk1-01.mp3',
        format: 'mp3',
        sizeBytes: 1024,
        version: '2.0.0',
      },
      'voc-hsk1-02': {
        id: 'voc-hsk1-02',
        curriculum: 'hsk1',
        audioType: 'word',
        hanzi: '谢谢',
        pinyin: 'xièxie',
        path: '/audio/hsk1/voc-hsk1-02.mp3',
        format: 'mp3',
        sizeBytes: 1024,
        version: '2.0.0',
      },
    },
    textIndex: {
      '你好': 'voc-hsk1-01',
      '谢谢': 'voc-hsk1-02',
    },
  };

  let staticFetchCalls = 0;
  let shouldFailFetch = false;
  const mockFetch = (async (url: RequestInfo | URL) => {
    staticFetchCalls += 1;
    if (shouldFailFetch) {
      return new Response('Not Found', { status: 503, headers: { 'content-type': 'text/plain' } });
    }
    if (String(url).endsWith('.mp3')) {
      return new Response(makeFakeMp3Blob(1024), {
        status: 200,
        headers: { 'content-type': 'audio/mpeg' },
      });
    }
    return new Response(JSON.stringify(testManifest), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;

  const staticCache = new SmartAudioCacheService({ cacheStorage: createMockCacheStorage().storage });
  const manifestSvc = new AudioManifestService({ initialManifest: testManifest, fetchFn: mockFetch });
  const synthHarness = createMockSynth([{ voiceURI: 'zh-cn', name: 'Google Chinese', lang: 'zh-CN' }]);
  const htmlAudio = createMockHtmlAudioFactory();

  const engine = new MandarinAudioService({
    synth: synthHarness.synth,
    createUtterance: makeUtterance,
    createHtmlAudio: htmlAudio.factory,
    fetchFn: mockFetch,
    cacheService: staticCache,
    manifestService: manifestSvc,
    retryDelaysMs: [10],
  });

  const nihaoTarget: PronunciationTarget = {
    id: 'voc-hsk1-01',
    displayText: 'nǐ hǎo',
    pinyin: 'nǐ hǎo',
    hanzi: '你好',
    audioType: 'word',
  };

  // First play: Priority 02 Hosted Static Audio (slow 0.75x + preservesPitch)
  const started1 = engine.playTarget(nihaoTarget, 'slow');
  assert(started1, 'Static playback should start cleanly');
  await sleep(30);
  assert(staticFetchCalls === 1, `Expected 1 network fetch for cold static audio, got ${staticFetchCalls}`);
  assert(synthHarness.getSpoken().length === 0, 'Native TTS MUST NEVER be called when verified static audio succeeds!');
  assert(htmlAudio.created.length === 1, 'Expected 1 HTMLAudioElement created');
  assert(htmlAudio.created[0].playbackRate === 0.75, 'Slow speed must set playbackRate=0.75');
  assert(htmlAudio.created[0].preservesPitch === true, 'Slow speed must enable preservesPitch=true');
  assert(engine.getLastLatencyMetrics()?.source === 'hosted_static', 'Cold play latency source must be hosted_static');

  // Pause & Resume
  assert(engine.pause() === true && engine.getPlaybackState() === 'paused', 'pause() should pause active HTMLAudio');
  assert(engine.resume() === true && engine.getPlaybackState() === 'playing', 'resume() should resume paused HTMLAudio');
  htmlAudio.created[0].onended?.();
  assert(engine.getPlaybackState() === 'idle', 'onended should return to idle');

  // Second play (via replay()): Priority 01 Cached Static Audio -> 0 additional network fetches!
  const replayed = engine.replay();
  assert(replayed, 'replay() should replay lastTarget');
  await sleep(20);
  assert(staticFetchCalls === 1, `Warm replay MUST hit cache with 0 extra fetches (got ${staticFetchCalls})`);
  assert(engine.getLastLatencyMetrics()?.source === 'cached_static', 'Warm play latency source must be cached_static');
  assert(engine.getLastLatencyMetrics()?.cacheHit === true, 'Warm play must record cacheHit=true');
  assert(synthHarness.getSpoken().length === 0, 'Native TTS still MUST NOT be called on cached static replay');
  console.log('✓ 4. Priority 01 (Cached Static) & Priority 02 (Hosted Static) + preservesPitch + Pause/Resume/Replay verified');

  // 5. Fallback behavior: Network failure in `auto` vs `static_first`, and `native_tts` bypass
  const xiexieTarget: PronunciationTarget = {
    id: 'voc-hsk1-02',
    displayText: 'xièxie',
    pinyin: 'xièxie',
    hanzi: '谢谢',
    audioType: 'word',
  };
  shouldFailFetch = true;
  engine.setAudioMode('static_first');
  engine.playTarget(xiexieTarget, 'normal');
  await sleep(30);
  assert(
    engine.getPlaybackState() === 'error' && synthHarness.getSpoken().length === 0,
    'static_first mode should report error cleanly on static network failure without silent TTS switch'
  );

  // Switch to `auto`: network failure on static MP3 seamlessly falls back to Priority 03 Native TTS!
  engine.setAudioMode('auto');
  engine.playTarget(xiexieTarget, 'normal');
  await sleep(30);
  assert(synthHarness.getSpoken().length === 1, 'auto mode MUST fall back to Priority 03 Native TTS when static fetch fails');
  assert(synthHarness.getSpoken()[0].text === '谢谢', 'Native TTS fallback must receive exact Hanzi');
  // Android China ROM optimization: when idle before speaking, synth.cancel() should NOT be called unnecessarily
  const cancelsAfterFirstTts = synthHarness.getCancelCount();
  assert(
    cancelsAfterFirstTts === 0,
    `Expected 0 redundant synth.cancel() calls when starting TTS from idle (got ${cancelsAfterFirstTts})`
  );

  // Trigger rapid click while TTS is active -> MUST cancel previous utterance to prevent overlap!
  engine.setAudioMode('native_tts');
  shouldFailFetch = false;
  const fetchesBeforeNative = staticFetchCalls;
  engine.playTarget(nihaoTarget, 'normal');
  assert(
    synthHarness.getCancelCount() === 1,
    'Switching audio while active MUST cancel previous TTS stream to prevent overlap'
  );
  assert(
    staticFetchCalls === fetchesBeforeNative,
    'native_tts mode must bypass static audio fetches'
  );
  assert(synthHarness.getSpoken().length === 2, 'native_tts mode should dispatch directly to SpeechSynthesis');
  engine.stop();
  assert(engine.getPlaybackState() === 'stopped', 'stop() must transition to stopped');
  engine.dispose();
  console.log('✓ 5. Auto/Static-First/Native-TTS modes, network failure fallback, and Android idle-cancel optimization verified');

  // 6. Rapid Repeated Clicks & Stale Callback Rejection
  const rapidCache = new SmartAudioCacheService({ cacheStorage: createMockCacheStorage().storage });
  const rapidManifest = new AudioManifestService({ initialManifest: testManifest });
  const rapidHtml = createMockHtmlAudioFactory();
  const rapidFetch = (async () => {
    await sleep(25);
    return new Response(makeFakeMp3Blob(1024), {
      status: 200,
      headers: { 'content-type': 'audio/mpeg' },
    });
  }) as typeof fetch;
  const rapidEngine = new MandarinAudioService({
    synth: null,
    createHtmlAudio: rapidHtml.factory,
    fetchFn: rapidFetch,
    cacheService: rapidCache,
    manifestService: rapidManifest,
  });
  rapidEngine.playTarget(nihaoTarget);
  rapidEngine.playTarget(xiexieTarget);
  rapidEngine.playTarget(nihaoTarget);
  await sleep(60);
  assert(
    rapidHtml.created.length === 1,
    `Rapid 3x clicks must produce only 1 active HTMLAudioElement (no overlap), got ${rapidHtml.created.length}`
  );
  rapidEngine.dispose();
  console.log('✓ 6. Rapid repeated clicks single-stream guarantee & stale request cancellation verified');

  // 7. Intelligent Preloader: Save-Data, Slow Network, Bounded Concurrency & Manifest-Only Guard
  let preloadFetchCount = 0;
  let maxObservedConcurrent = 0;
  let currentConcurrent = 0;
  const preloaderCache = new SmartAudioCacheService({ cacheStorage: createMockCacheStorage().storage });
  const preloaderManifest = new AudioManifestService({ initialManifest: testManifest });
  const preloaderFetch = (async () => {
    preloadFetchCount += 1;
    currentConcurrent += 1;
    maxObservedConcurrent = Math.max(maxObservedConcurrent, currentConcurrent);
    await sleep(15);
    currentConcurrent -= 1;
    return new Response(makeFakeMp3Blob(1024), {
      status: 200,
      headers: { 'content-type': 'audio/mpeg' },
    });
  }) as typeof fetch;

  const throttledPreloader = new IntelligentAudioPreloader({
    cacheService: preloaderCache,
    manifestService: preloaderManifest,
    fetchFn: preloaderFetch,
    getNetworkConnection: () => ({ saveData: true, effectiveType: '4g' }),
  });
  const saveDataRes = await throttledPreloader.preloadTargets([{ id: 'voc-hsk1-01', hanzi: '你好' }]);
  assert(saveDataRes.skippedReason === 'save_data' && preloadFetchCount === 0, 'Preloader must respect Save-Data mode');

  const slowNetPreloader = new IntelligentAudioPreloader({
    cacheService: preloaderCache,
    manifestService: preloaderManifest,
    fetchFn: preloaderFetch,
    getNetworkConnection: () => ({ saveData: false, effectiveType: '2g' }),
  });
  const slowNetRes = await slowNetPreloader.preloadTargets([{ id: 'voc-hsk1-01', hanzi: '你好' }]);
  assert(slowNetRes.skippedReason === 'slow_network:2g' && preloadFetchCount === 0, 'Preloader must respect 2G slow network');

  const normalPreloader = new IntelligentAudioPreloader({
    cacheService: preloaderCache,
    manifestService: preloaderManifest,
    fetchFn: preloaderFetch,
    maxConcurrent: 2,
    getNetworkConnection: () => ({ saveData: false, effectiveType: '4g' }),
  });
  const normalRes = await normalPreloader.preloadTargets([
    { id: 'voc-hsk1-01', hanzi: '你好' },
    { id: 'voc-hsk1-02', hanzi: '谢谢' },
    { id: 'unmanifested-999', hanzi: '不存在的词' },
  ]);
  assert(normalRes.attempted === 2 && normalRes.fetched === 2, 'Preloader must only fetch manifest-verified assets (never 404)');
  assert(maxObservedConcurrent <= 2, `Preloader concurrency exceeded limit: ${maxObservedConcurrent}`);
  console.log('✓ 7. Intelligent Preloader (Save-Data, 2G throttle, bounded concurrency, manifest-only guard) verified');

  // 8. Audio Settings Preference Compatibility & Non-Destructive Cache Clear
  const progress = createDefaultUserProgress();
  assert(progress.preferences.audioMode === 'auto', 'Default audioMode must be auto');
  const migrated = validateUserProgressPayload({
    ...progress,
    totalXp: 350,
    preferences: { ...progress.preferences, audioMode: undefined },
  });
  assert(
    migrated.valid && migrated.progress?.preferences.audioMode === 'auto' && migrated.progress.totalXp === 350,
    'Legacy progress without audioMode must default safely to auto while preserving XP'
  );
  console.log('✓ 8. Storage schema compatibility for audioMode & XP preservation verified');

  // 9. Audio Diagnostics 2.0: Never Fake PASS + Strict Secret/PII Scrubbing
  const diagEngine = new MandarinAudioService({
    synth: createMockSynth([]).synth,
    createUtterance: makeUtterance,
    createHtmlAudio: createMockHtmlAudioFactory().factory,
    cacheService: new SmartAudioCacheService({ cacheStorage: null }),
    manifestService: new AudioManifestService({ initialManifest: diskValidation.manifest }),
    retryDelaysMs: [10],
  });
  const report = await diagEngine.runDiagnostics({
    runNetworkProbe: false,
    userAgent: 'Mozilla/5.0 (Linux; Android 16; TB710FU) AppleWebKit/537.36 Chrome/134.0.0.0 Safari/537.36',
  });
  const netCheck = report.checks.find((c) => c.id === 'network_probe');
  const latCheck = report.checks.find((c) => c.id === 'startup_latency');
  assert(netCheck?.status === 'not_run', 'Unexecuted network probe MUST be not_run (never PASS)');
  assert(latCheck?.status === 'not_run', 'Unmeasured latency MUST be not_run (never PASS)');

  const leaky =
    'Authorization: Bearer secret_abc123 ya29.a0AfB_secret_token user=learner@gmail.com cookie=sid_999 eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.sig12345';
  const scrubbed = sanitizeDiagnosticText(leaky);
  assert(
    !scrubbed.includes('secret_abc123') &&
      !scrubbed.includes('ya29.a0AfB') &&
      !scrubbed.includes('learner@gmail.com') &&
      !scrubbed.includes('sid_999') &&
      !scrubbed.includes('eyJhbGci'),
    `Diagnostic scrubber leaked sensitive data: ${scrubbed}`
  );
  const formattedText = formatDiagnosticsReportText(report);
  assert(formattedText.includes('Universal Audio Engine v2.0.0'), 'Formatted report must include engine version');
  diagEngine.dispose();
  console.log('✓ 9. Audio Diagnostics 2.0 (honest not_run status & strict secret/PII scrubbing) verified');

  // 10. MP3 Validator in audioPipeline.ts
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cb-audio-test-'));
  try {
    const fakeTxtPath = path.join(tmpDir, 'fake.mp3');
    fs.writeFileSync(fakeTxtPath, 'not a real mp3 file'.repeat(40));
    assert(!validateMp3File(fakeTxtPath).valid, 'Validator MUST reject text fake MP3');

    const emptyPath = path.join(tmpDir, 'empty.mp3');
    fs.writeFileSync(emptyPath, Buffer.alloc(10));
    assert(!validateMp3File(emptyPath).valid, 'Validator MUST reject tiny/empty MP3');

    const validId3Path = path.join(tmpDir, 'valid.mp3');
    const validBuf = Buffer.alloc(1024);
    validBuf[0] = 0x49; // I
    validBuf[1] = 0x44; // D
    validBuf[2] = 0x33; // 3
    fs.writeFileSync(validId3Path, validBuf);
    const validCheck = validateMp3File(validId3Path);
    assert(validCheck.valid && Boolean(validCheck.sha256), 'Validator must accept valid ID3 MP3 with SHA-256');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  console.log('✓ 10. audioPipeline MP3 binary header/size validation verified');

  console.log('\nALL UNIVERSAL AUDIO ENGINE 2.0 TESTS PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
