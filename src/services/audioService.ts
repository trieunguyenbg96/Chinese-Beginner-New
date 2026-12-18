/**
 * Universal Audio Engine 2.0 — Fast Audio · Cross-Platform · Device Independent
 *
 * Strict 4-Tier Playback Priority Architecture:
 * - Priority 01: Cached Static Audio (In-memory LRU + Cache Storage API) -> instant playback, zero TTS overhead.
 * - Priority 02: Hosted Pre-generated Static Audio (verified `/audio/manifest.json` or explicit `audioAsset`)
 *                -> fetched with AbortController + timeout, validated MIME, stored in Smart Cache, played via HTMLAudioElement.
 *                -> NEVER initializes Native TTS first when verified static audio is available.
 * - Priority 03: Native Web Speech API Fallback (optimized for Android China ROMs like ZUX OS CN / Android 16,
 *                skipping redundant `cancel()` IPC teardown when idle, strict Mandarin locale matching,
 *                `voiceschanged` + controlled retries, explicit confirmation gate for browser-managed mode,
 *                never falling back silently to Cantonese/English, never passing raw Latin Pinyin;
 *                optional self-hosted server TTS endpoint supported as secondary fallback).
 * - Priority 04: Audio Diagnostics & Recovery (clear Vietnamese error/unavailable state, never silent failure).
 *
 * Playback Controller Guarantees:
 * - Single-stream playback (no overlapping audio on rapid repeated clicks).
 * - Play, Pause, Resume, Stop, Replay, Normal (1.0x) and Slow (0.75x with `preservesPitch = true`).
 * - Real startup latency telemetry (`performance.now()`).
 * - Safe Diagnostics 2.0 report with strict secret/PII scrubbing.
 */

import {
  AudioCacheStats,
  AudioDiagnosticCheckItem,
  AudioDiagnosticsReport,
  AudioLatencyMetrics,
  AudioManifestEntry,
  AudioPlaybackMode,
  AudioPlaybackState,
  AudioSourcePriority,
  AudioSpeed,
  MandarinVoiceQuality,
  PronunciationTarget,
  VoiceInitStatus,
} from '../types/curriculum';
import {
  AUDIO_CACHE_VERSION,
  audioCacheService,
  isSafeStaticAudioCacheUrl,
  SmartAudioCacheService,
} from './audioCacheService';
import {
  audioManifestService,
  AudioManifestService,
  AudioManifestSummary,
  DEFAULT_AUDIO_MANIFEST_URL,
} from './audioManifestService';
import {
  IntelligentAudioPreloader,
  PreloadTargetHint,
} from './audioPreloader';

export const AUDIO_ENGINE_VERSION = '2.0.0';

export interface VoiceLike {
  voiceURI: string;
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

export interface UtteranceLike {
  text: string;
  lang: string;
  voice: VoiceLike | null;
  rate: number;
  pitch: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
}

export interface SpeechSynthesisLike {
  getVoices: () => VoiceLike[];
  speak: (utterance: UtteranceLike) => void;
  cancel: () => void;
  pause?: () => void;
  resume?: () => void;
  speaking?: boolean;
  pending?: boolean;
  paused?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
  onvoiceschanged?: (() => void) | null;
}

export interface DetectedVoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  normalizedLang: string;
  isMainland: boolean;
  quality: MandarinVoiceQuality;
  labelVi: string;
}

export interface AudioSystemStatus {
  engineVersion: string;
  audioMode: AudioPlaybackMode;
  supported: boolean;
  htmlAudioSupported: boolean;
  webAudioSupported: boolean;
  cacheStorageSupported: boolean;
  staticAudioAvailableCount: number;
  staticAudioExpectedCount: number;
  manifestLoaded: boolean;
  mandarinVoiceAvailable: boolean;
  browserManagedConfirmed: boolean;
  serverTtsConfigured: boolean;
  canPlayMandarin: boolean;
  voiceInitStatus: VoiceInitStatus;
  totalVoicesCount: number;
  voiceName: string | null;
  voiceLang: string | null;
  voiceQuality: MandarinVoiceQuality | null;
  voiceQualityLabelVi: string;
  selectedAudioSource: AudioSourcePriority;
  lastUsedAudioSource: AudioSourcePriority | null;
  lastStartupLatencyMs: number | null;
  playbackState: AudioPlaybackState;
  isSpeaking: boolean;
  isPaused: boolean;
  activeTargetId: string | null;
  activeItemId: string | null;
  activeDisplayText: string | null;
  activeNoticeVi: string | null;
  lastErrorVi: string | null;
  speed: AudioSpeed;
  defaultSpeed: AudioSpeed;
  preferredVoiceURI: string | null;
  availableMandarinVoices: DetectedVoiceInfo[];
}

export interface BrowserManagedTestOutcome {
  status: 'started' | 'completed' | 'error' | 'timeout' | 'unsupported';
  messageVi: string;
  rawError?: string;
}

export interface AudioServiceOptions {
  synth?: SpeechSynthesisLike | null;
  createUtterance?: (text: string) => UtteranceLike;
  createHtmlAudio?: (src?: string) => HTMLAudioElement;
  fetchFn?: typeof fetch;
  retryDelaysMs?: number[];
  staticFetchTimeoutMs?: number;
  ttsWatchdogTimeoutMs?: number;
  cacheService?: SmartAudioCacheService;
  manifestService?: AudioManifestService;
  preloader?: IntelligentAudioPreloader;
}

const CJK_REGEX = /[\u4e00-\u9fff]/;
const DEFAULT_RETRY_DELAYS_MS = [150, 500, 1500, 3000];
const DEFAULT_STATIC_FETCH_TIMEOUT_MS = 6500;
const DEFAULT_TTS_WATCHDOG_TIMEOUT_MS = 14000;
const DIAGNOSTIC_TIMEOUT_MS = 4500;

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

/**
 * Normalizes BCP-47 language tags cleanly across Android/iOS/Desktop
 * (e.g. "zh_CN", "ZH-hans-CN", "cmn_Hans_CN" -> "zh-cn", "zh-hans-cn", "cmn-hans-cn").
 */
export function normalizeBcp47Tag(tag: string): string {
  return (tag || '').trim().toLowerCase().replace(/_/g, '-');
}

/**
 * Classifies a SpeechSynthesis voice for Mandarin Chinese compatibility.
 *
 * Rules:
 * - Strictly rejects Cantonese (yue, zh-hk, zh-hant-hk, zh-mo unless explicitly Putonghua/Mandarin).
 * - Strictly rejects English, Vietnamese, Japanese, Korean, and all non-Chinese voices.
 * - Prioritizes Mainland Mandarin (zh-cn, zh-hans-cn, zh-hans, cmn-cn, cmn-hans-cn, cmn-hans).
 * - Permits other Mandarin variants (zh-tw, zh-sg, cmn-tw, generic zh/cmn) labeled as alternative.
 */
export function classifyMandarinVoice(voice: Pick<VoiceLike, 'name' | 'lang'>): {
  compatible: boolean;
  isMainland: boolean;
  quality: MandarinVoiceQuality | null;
  priorityScore: number;
  labelVi: string;
} {
  const normLang = normalizeBcp47Tag(voice.lang);
  const nameLower = (voice.name || '').toLowerCase();

  const isExplicitCantonese =
    normLang.startsWith('yue') ||
    normLang.includes('yue') ||
    nameLower.includes('cantonese') ||
    nameLower.includes('粤') ||
    nameLower.includes('粵') ||
    nameLower.includes('guangdong');

  if (isExplicitCantonese) {
    return {
      compatible: false,
      isMainland: false,
      quality: null,
      priorityScore: -1,
      labelVi: 'Tiếng Quảng Đông (không dùng cho tiếng Phổ thông)',
    };
  }

  const isHkOrMacauTag =
    normLang === 'zh-hk' ||
    normLang === 'zh-hant-hk' ||
    normLang === 'zh-mo' ||
    normLang === 'zh-hant-mo' ||
    nameLower.includes('hong kong') ||
    nameLower.includes('hongkong') ||
    nameLower.includes('香港');

  const explicitlyMandarinName =
    nameLower.includes('mandarin') ||
    nameLower.includes('putonghua') ||
    nameLower.includes('普通话') ||
    nameLower.includes('普通話') ||
    nameLower.includes('國語') ||
    nameLower.includes('国语');

  if (isHkOrMacauTag && !explicitlyMandarinName) {
    return {
      compatible: false,
      isMainland: false,
      quality: null,
      priorityScore: -1,
      labelVi: 'Giọng Hồng Kông / Quảng Đông (không dùng cho tiếng Phổ thông)',
    };
  }

  const isMainlandExact =
    normLang === 'zh-cn' ||
    normLang === 'zh-hans-cn' ||
    normLang === 'cmn-cn' ||
    normLang === 'cmn-hans-cn' ||
    normLang === 'cmn-hans';

  if (isMainlandExact) {
    const score =
      normLang === 'zh-cn'
        ? 100
        : normLang === 'cmn-cn' || normLang === 'cmn-hans-cn'
        ? 98
        : 95;
    return {
      compatible: true,
      isMainland: true,
      quality: 'mainland_mandarin',
      priorityScore: score,
      labelVi: 'Tiếng Phổ thông Đại lục (Chuẩn khuyến nghị)',
    };
  }

  if (normLang === 'zh-hans') {
    return {
      compatible: true,
      isMainland: true,
      quality: 'mainland_mandarin',
      priorityScore: 92,
      labelVi: 'Tiếng Phổ thông Giản thể (Đại lục)',
    };
  }

  const isTaiwanOrSingapore =
    normLang === 'zh-tw' ||
    normLang === 'zh-hant-tw' ||
    normLang === 'cmn-tw' ||
    normLang === 'cmn-hant-tw' ||
    normLang === 'zh-sg' ||
    normLang === 'zh-hans-sg';

  if (isTaiwanOrSingapore) {
    const isSg = normLang.includes('-sg');
    return {
      compatible: true,
      isMainland: false,
      quality: 'other_mandarin',
      priorityScore: isSg ? 82 : 76,
      labelVi: isSg
        ? 'Tiếng Hoa Phổ thông (Singapore — Thay thế)'
        : 'Tiếng Phổ thông Đài Loan (Thay thế — hơi khác nhẹ so với Đại lục)',
    };
  }

  if (
    normLang === 'cmn' ||
    normLang === 'zh' ||
    normLang === 'zh-hant' ||
    (normLang.startsWith('cmn-') && !isHkOrMacauTag)
  ) {
    const hintsMainland =
      nameLower.includes('china') ||
      nameLower.includes('mainland') ||
      nameLower.includes('中国') ||
      nameLower.includes('大陸') ||
      nameLower.includes('大陆') ||
      nameLower.includes('普通话');
    return {
      compatible: true,
      isMainland: hintsMainland,
      quality: hintsMainland ? 'mainland_mandarin' : 'other_mandarin',
      priorityScore: hintsMainland ? 88 : 70,
      labelVi: hintsMainland
        ? 'Tiếng Phổ thông Đại lục'
        : 'Tiếng Phổ thông (Biến thể thay thế)',
    };
  }

  if (normLang.startsWith('zh-') && explicitlyMandarinName) {
    return {
      compatible: true,
      isMainland: false,
      quality: 'other_mandarin',
      priorityScore: 68,
      labelVi: 'Tiếng Phổ thông (Thay thế)',
    };
  }

  return {
    compatible: false,
    isMainland: false,
    quality: null,
    priorityScore: -1,
    labelVi: 'Không phải giọng tiếng Trung Phổ thông',
  };
}

export function detectBrowserAndOsInfo(userAgent?: string): {
  browserVi: string;
  osVi: string;
  isAndroid: boolean;
} {
  const ua =
    userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent || '' : '');
  const lower = ua.toLowerCase();

  let osVi = 'Không xác định';
  let isAndroid = false;
  if (lower.includes('android')) {
    osVi = 'Android';
    isAndroid = true;
  } else if (
    lower.includes('iphone') ||
    lower.includes('ipad') ||
    lower.includes('ipod')
  ) {
    osVi = 'iOS / iPadOS';
  } else if (lower.includes('windows')) {
    osVi = 'Windows';
  } else if (lower.includes('mac os x') || lower.includes('macintosh')) {
    osVi = 'macOS';
  } else if (lower.includes('linux')) {
    osVi = 'Linux';
  }

  let browserVi = 'Trình duyệt chuẩn';
  if (lower.includes('edg/')) {
    browserVi = 'Microsoft Edge';
  } else if (lower.includes('opr/') || lower.includes('opera')) {
    browserVi = 'Opera';
  } else if (lower.includes('samsungbrowser')) {
    browserVi = 'Samsung Internet';
  } else if (lower.includes('firefox') || lower.includes('fxios')) {
    browserVi = 'Mozilla Firefox';
  } else if (lower.includes('chrome') || lower.includes('crios')) {
    browserVi = isAndroid ? 'Google Chrome (Android)' : 'Google Chrome';
  } else if (lower.includes('safari')) {
    browserVi = 'Safari';
  }

  return { browserVi, osVi, isAndroid };
}

/**
 * Scrubs any potential secrets, bearer tokens, cookies, emails, or API keys
 * before diagnostic text is displayed or copied by the user.
 */
export function sanitizeDiagnosticText(input: string): string {
  if (!input) return '';
  return input
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/ya29\.[A-Za-z0-9\-_]+/g, '[REDACTED_GOOGLE_TOKEN]')
    .replace(/(access_token|refresh_token|id_token|api_key|apikey|secret|cookie|authorization)\s*[:=]\s*[^\s,;}"']+/gi, '$1=[REDACTED]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
    .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g, '[REDACTED_JWT]');
}

export function formatDiagnosticsReportText(report: AudioDiagnosticsReport): string {
  const lines: string[] = [
    `Chinese Beginner — Audio Diagnostics 2.0 Report`,
    `Engine: Universal Audio Engine v${report.engineVersion}`,
    `Executed At: ${report.executedAtIso}`,
    `Platform: ${report.browserVi} / ${report.osVi}`,
    `Audio Mode: ${report.audioMode}`,
    `Active Source: ${report.activeSource}`,
    `Manifest: ${
      report.manifestLoaded
        ? `v${report.manifestVersion} (${report.manifestAvailableCount}/${report.manifestExpectedCount} static assets)`
        : 'Not loaded'
    }`,
    `Mandarin TTS Voices: ${report.mandarinVoiceCount} compatible / ${report.totalVoiceCount} total`,
    `Network Probe: ${
      report.networkProbeStatus !== null
        ? `HTTP ${report.networkProbeStatus} (${report.networkProbeMimeType || 'unknown MIME'})`
        : 'Not executed'
    }`,
    `Measured Startup Latency: ${
      report.lastStartupLatencyMs !== null
        ? `${Math.round(report.lastStartupLatencyMs)} ms`
        : 'Not measured yet'
    }`,
    `Last Error: ${report.lastErrorVi || 'None'}`,
    '',
    'Checks:',
    ...report.checks.map(
      (c) => `- [${c.status.toUpperCase()}] ${c.labelVi}: ${c.detailVi}`
    ),
  ];

  return sanitizeDiagnosticText(lines.join('\n'));
}

function applyPreservesPitch(audioEl: HTMLAudioElement): void {
  const el = audioEl as HTMLAudioElement & {
    preservesPitch?: boolean;
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  try {
    if ('preservesPitch' in el) el.preservesPitch = true;
    if ('mozPreservesPitch' in el) el.mozPreservesPitch = true;
    if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = true;
  } catch {
    // Some environments make pitch flags read-only
  }
}

export class MandarinAudioService {
  private synth: SpeechSynthesisLike | null = null;
  private createUtteranceFn: ((text: string) => UtteranceLike) | null = null;
  private createHtmlAudioFn: ((src?: string) => HTMLAudioElement) | null = null;
  private fetchFn: typeof fetch | null = null;
  private retryDelaysMs: number[];
  private staticFetchTimeoutMs: number;
  private ttsWatchdogTimeoutMs: number;

  private readonly cacheService: SmartAudioCacheService;
  private readonly manifestService: AudioManifestService;
  private readonly preloader: IntelligentAudioPreloader;

  private audioMode: AudioPlaybackMode = 'auto';
  private mandarinVoice: VoiceLike | null = null;
  private mandarinVoiceQuality: MandarinVoiceQuality | null = null;
  private mandarinVoiceLabelVi = 'Chưa phát hiện giọng tiếng Trung Phổ thông';
  private availableMandarinVoices: DetectedVoiceInfo[] = [];
  private totalVoicesCount = 0;
  private voiceInitStatus: VoiceInitStatus = 'unsupported';
  private preferredVoiceURI: string | null = null;
  private browserManagedConfirmed = false;
  private serverTtsEndpoint: string | null = null;

  private speed: AudioSpeed = 'normal';
  private playbackState: AudioPlaybackState = 'idle';
  private isSpeaking = false;
  private isPaused = false;
  private isTtsActive = false;
  private activeItemId: string | null = null;
  private activeDisplayText: string | null = null;
  private activeNoticeVi: string | null = null;
  private lastErrorVi: string | null = null;
  private lastUsedAudioSource: AudioSourcePriority | null = null;
  private lastLatencyMetrics: AudioLatencyMetrics | null = null;

  private lastTarget: PronunciationTarget | null = null;
  private lastSpeed: AudioSpeed = 'normal';

  private activeHtmlAudio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private activeFetchController: AbortController | null = null;
  private ttsWatchdogTimer: ReturnType<typeof setTimeout> | null = null;
  private playbackToken = 0;

  private listeners: Set<(status: AudioSystemStatus) => void> = new Set();
  private retryTimers: ReturnType<typeof setTimeout>[] = [];
  private boundVoicesChangedHandler: (() => void) | null = null;
  private disposed = false;

  constructor(options?: AudioServiceOptions) {
    this.retryDelaysMs = options?.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
    this.staticFetchTimeoutMs =
      options?.staticFetchTimeoutMs ?? DEFAULT_STATIC_FETCH_TIMEOUT_MS;
    this.ttsWatchdogTimeoutMs =
      options?.ttsWatchdogTimeoutMs ?? DEFAULT_TTS_WATCHDOG_TIMEOUT_MS;

    this.cacheService = options?.cacheService ?? audioCacheService;
    this.manifestService = options?.manifestService ?? audioManifestService;

    if (options?.fetchFn !== undefined) {
      this.fetchFn = options.fetchFn;
    } else if (typeof fetch === 'function') {
      this.fetchFn = fetch.bind(globalThis);
    }

    this.preloader =
      options?.preloader ??
      new IntelligentAudioPreloader({
        cacheService: this.cacheService,
        manifestService: this.manifestService,
        fetchFn: this.fetchFn ?? undefined,
      });

    if (options?.createHtmlAudio) {
      this.createHtmlAudioFn = options.createHtmlAudio;
    } else if (typeof Audio !== 'undefined') {
      this.createHtmlAudioFn = (src?: string) => new Audio(src);
    }

    if (options?.createUtterance) {
      this.createUtteranceFn = options.createUtterance;
    } else if (typeof SpeechSynthesisUtterance !== 'undefined') {
      this.createUtteranceFn = (text: string) =>
        new SpeechSynthesisUtterance(text) as unknown as UtteranceLike;
    }

    if (options?.synth !== undefined) {
      this.synth = options.synth;
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis as unknown as SpeechSynthesisLike;
    }

    // Lazily warm up verified manifest in browser (non-blocking, single lightweight JSON request)
    if (typeof window !== 'undefined') {
      void this.manifestService.ensureLoaded().then(() => {
        if (!this.disposed) this.notify();
      });
    }

    if (this.synth) {
      this.voiceInitStatus = 'initializing';
      this.detectMandarinVoice(false);
      this.attachVoicesChangedListener();
      if (this.totalVoicesCount === 0) {
        this.scheduleVoiceDetectionRetries();
      }
    } else {
      this.voiceInitStatus = 'unsupported';
    }
  }

  private attachVoicesChangedListener(): void {
    if (!this.synth) return;
    this.boundVoicesChangedHandler = () => {
      if (this.disposed) return;
      this.detectMandarinVoice(true);
    };

    if (typeof this.synth.addEventListener === 'function') {
      try {
        this.synth.addEventListener('voiceschanged', this.boundVoicesChangedHandler);
        return;
      } catch {
        // Fallback to property assignment below
      }
    }
    this.synth.onvoiceschanged = this.boundVoicesChangedHandler;
  }

  private scheduleVoiceDetectionRetries(): void {
    this.clearRetryTimers();
    this.retryDelaysMs.forEach((delayMs, index) => {
      const isLast = index === this.retryDelaysMs.length - 1;
      const timer = setTimeout(() => {
        if (this.disposed) return;
        this.detectMandarinVoice(true);
        if (isLast && this.totalVoicesCount === 0) {
          this.voiceInitStatus = 'empty_after_retries';
          this.notify();
        }
      }, delayMs);
      this.retryTimers.push(timer);
    });
  }

  private clearRetryTimers(): void {
    for (const timer of this.retryTimers) {
      clearTimeout(timer);
    }
    this.retryTimers = [];
  }

  private clearTtsWatchdog(): void {
    if (this.ttsWatchdogTimer !== null) {
      clearTimeout(this.ttsWatchdogTimer);
      this.ttsWatchdogTimer = null;
    }
  }

  private revokeActiveObjectUrl(): void {
    if (this.activeObjectUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
      try {
        URL.revokeObjectURL(this.activeObjectUrl);
      } catch {
        // Ignore
      }
    }
    this.activeObjectUrl = null;
  }

  public dispose(): void {
    this.disposed = true;
    this.clearRetryTimers();
    this.clearTtsWatchdog();
    this.preloader.cancelActiveBatch();
    this.stop();

    if (this.synth && this.boundVoicesChangedHandler) {
      if (typeof this.synth.removeEventListener === 'function') {
        try {
          this.synth.removeEventListener(
            'voiceschanged',
            this.boundVoicesChangedHandler
          );
        } catch {
          // Ignore
        }
      } else if (this.synth.onvoiceschanged === this.boundVoicesChangedHandler) {
        this.synth.onvoiceschanged = null;
      }
    }
    this.boundVoicesChangedHandler = null;
    this.listeners.clear();
  }

  private detectMandarinVoice(shouldNotify: boolean = true): void {
    if (!this.synth) {
      this.voiceInitStatus = 'unsupported';
      return;
    }

    let rawVoices: VoiceLike[] = [];
    try {
      rawVoices = this.synth.getVoices() || [];
    } catch {
      rawVoices = [];
    }

    this.totalVoicesCount = rawVoices.length;

    if (rawVoices.length > 0) {
      this.voiceInitStatus = 'voices_found';
      this.clearRetryTimers();
    } else if (this.voiceInitStatus !== 'empty_after_retries') {
      this.voiceInitStatus = 'initializing';
    }

    const scored: {
      voice: VoiceLike;
      info: DetectedVoiceInfo;
      score: number;
    }[] = [];

    for (const v of rawVoices) {
      const result = classifyMandarinVoice(v);
      if (result.compatible && result.quality) {
        scored.push({
          voice: v,
          score: result.priorityScore + (v.localService ? 2 : 0),
          info: {
            voiceURI: v.voiceURI,
            name: v.name,
            lang: v.lang,
            normalizedLang: normalizeBcp47Tag(v.lang),
            isMainland: result.isMainland,
            quality: result.quality,
            labelVi: result.labelVi,
          },
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    this.availableMandarinVoices = scored.map((s) => s.info);

    let chosen = scored[0] || null;
    if (this.preferredVoiceURI) {
      const userPick = scored.find(
        (s) => s.voice.voiceURI === this.preferredVoiceURI
      );
      if (userPick) {
        chosen = userPick;
      }
    }

    if (chosen) {
      this.mandarinVoice = chosen.voice;
      this.mandarinVoiceQuality = chosen.info.quality;
      this.mandarinVoiceLabelVi = chosen.info.labelVi;
    } else {
      this.mandarinVoice = null;
      this.mandarinVoiceQuality = null;
      this.mandarinVoiceLabelVi = this.browserManagedConfirmed
        ? 'Chế độ trình duyệt tự chọn giọng tiếng Trung (zh-CN · Đã xác nhận)'
        : 'Chưa phát hiện giọng tiếng Trung Phổ thông trên hệ thống';
    }

    if (shouldNotify) {
      this.notify();
    }
  }

  public refreshVoices(): DetectedVoiceInfo[] {
    this.detectMandarinVoice(false);
    if (this.synth && this.totalVoicesCount === 0) {
      this.voiceInitStatus = 'initializing';
      this.notify();
      this.scheduleVoiceDetectionRetries();
    } else {
      this.notify();
    }
    return [...this.availableMandarinVoices];
  }

  public getAvailableMandarinVoices(): DetectedVoiceInfo[] {
    return [...this.availableMandarinVoices];
  }

  public getAudioMode(): AudioPlaybackMode {
    return this.audioMode;
  }

  public setAudioMode(mode: AudioPlaybackMode): void {
    const normalized: AudioPlaybackMode =
      mode === 'static_first' || mode === 'native_tts' ? mode : 'auto';
    if (this.audioMode === normalized) return;
    this.audioMode = normalized;
    this.notify();
  }

  public setPreferredVoice(voiceURI: string | null): void {
    this.preferredVoiceURI = voiceURI;
    this.detectMandarinVoice(true);
  }

  public setBrowserManagedConfirmed(confirmed: boolean): void {
    this.browserManagedConfirmed = Boolean(confirmed);
    if (this.browserManagedConfirmed && !this.mandarinVoice) {
      this.mandarinVoiceLabelVi =
        'Chế độ trình duyệt tự chọn giọng tiếng Trung (zh-CN · Đã xác nhận)';
    } else if (!this.mandarinVoice) {
      this.mandarinVoiceLabelVi =
        'Chưa phát hiện giọng tiếng Trung Phổ thông trên hệ thống';
    }
    this.notify();
  }

  public setServerTtsEndpoint(endpoint: string | null): void {
    const cleaned = (endpoint || '').trim();
    this.serverTtsEndpoint = cleaned.length > 0 ? cleaned : null;
    this.notify();
  }

  public getPlaybackRate(): AudioSpeed {
    return this.speed;
  }

  public setPlaybackRate(speed: AudioSpeed): void {
    this.speed = speed;
    if (this.activeHtmlAudio) {
      applyPreservesPitch(this.activeHtmlAudio);
      this.activeHtmlAudio.playbackRate = speed === 'slow' ? 0.75 : 1.0;
    }
    this.notify();
  }

  public getPlaybackState(): AudioPlaybackState {
    return this.playbackState;
  }

  public getLastLatencyMetrics(): AudioLatencyMetrics | null {
    return this.lastLatencyMetrics ? { ...this.lastLatencyMetrics } : null;
  }

  public getManifestSummary(): AudioManifestSummary {
    return this.manifestService.getSummary();
  }

  public async getCacheStats(): Promise<AudioCacheStats> {
    return this.cacheService.getStats();
  }

  /**
   * Clears ONLY the audio cache (memory LRU + Cache Storage API).
   * Never touches localStorage or learning progress.
   */
  public async clearAudioCache(): Promise<void> {
    await this.cacheService.clear();
    this.notify();
  }

  /**
   * Non-blocking context-scoped preloading for verified static audio assets.
   * Automatically skipped in `native_tts` mode or when browser is offline/Save-Data.
   */
  public preloadTargets(targets: PreloadTargetHint[]): void {
    if (this.audioMode === 'native_tts') return;
    if (!targets || targets.length === 0) return;
    void this.preloader.preloadTargets(targets);
  }

  public getSelectedAudioSource(): AudioSourcePriority {
    const manifestSummary = this.manifestService.getSummary();
    const hasStaticLibrary =
      this.audioMode !== 'native_tts' &&
      this.createHtmlAudioFn !== null &&
      manifestSummary.availableCount > 0;

    if (hasStaticLibrary) {
      const memStats = this.cacheService.getMemoryStatsSync();
      return memStats.entries > 0 ? 'cached_static' : 'hosted_static';
    }

    if (this.mandarinVoice) {
      return 'system_mandarin_voice';
    }
    if (this.synth && this.browserManagedConfirmed) {
      return 'browser_managed';
    }
    if (this.serverTtsEndpoint) {
      return 'server_tts';
    }
    return 'unavailable';
  }

  public isMandarinVoiceAvailable(): boolean {
    return this.mandarinVoice !== null;
  }

  public canPlayMandarinAudio(): boolean {
    const manifestSummary = this.manifestService.getSummary();
    const hasStatic =
      this.audioMode !== 'native_tts' &&
      this.createHtmlAudioFn !== null &&
      manifestSummary.availableCount > 0;

    return (
      hasStatic ||
      this.mandarinVoice !== null ||
      (this.synth !== null && this.browserManagedConfirmed) ||
      this.serverTtsEndpoint !== null
    );
  }

  public getStatus(): AudioSystemStatus {
    const manifestSummary = this.manifestService.getSummary();
    const webAudioSupported =
      typeof window !== 'undefined' &&
      Boolean(
        window.AudioContext ||
          (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext
      );

    return {
      engineVersion: AUDIO_ENGINE_VERSION,
      audioMode: this.audioMode,
      supported: this.synth !== null,
      htmlAudioSupported: this.createHtmlAudioFn !== null,
      webAudioSupported,
      cacheStorageSupported: this.cacheService.isCacheStorageSupported(),
      staticAudioAvailableCount: manifestSummary.availableCount,
      staticAudioExpectedCount: manifestSummary.expectedUniqueTexts,
      manifestLoaded: manifestSummary.loaded,
      mandarinVoiceAvailable: this.mandarinVoice !== null,
      browserManagedConfirmed: this.browserManagedConfirmed,
      serverTtsConfigured: this.serverTtsEndpoint !== null,
      canPlayMandarin: this.canPlayMandarinAudio(),
      voiceInitStatus: this.voiceInitStatus,
      totalVoicesCount: this.totalVoicesCount,
      voiceName: this.mandarinVoice ? this.mandarinVoice.name : null,
      voiceLang: this.mandarinVoice ? this.mandarinVoice.lang : null,
      voiceQuality: this.mandarinVoiceQuality,
      voiceQualityLabelVi: this.mandarinVoiceLabelVi,
      selectedAudioSource: this.getSelectedAudioSource(),
      lastUsedAudioSource: this.lastUsedAudioSource,
      lastStartupLatencyMs: this.lastLatencyMetrics?.startupLatencyMs ?? null,
      playbackState: this.playbackState,
      isSpeaking: this.isSpeaking,
      isPaused: this.isPaused,
      activeTargetId: this.activeItemId,
      activeItemId: this.activeItemId,
      activeDisplayText: this.activeDisplayText,
      activeNoticeVi: this.activeNoticeVi,
      lastErrorVi: this.lastErrorVi,
      speed: this.speed,
      defaultSpeed: this.speed,
      preferredVoiceURI: this.preferredVoiceURI,
      availableMandarinVoices: [...this.availableMandarinVoices],
    };
  }

  public subscribe(listener: (status: AudioSystemStatus) => void): () => void {
    this.listeners.add(listener);
    listener(this.getStatus());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const status = this.getStatus();
    this.listeners.forEach((fn) => fn(status));
  }

  /**
   * Stops active playback streams cleanly.
   * When `forceSynthCancel` is false (starting a new playback), avoids calling `synth.cancel()`
   * if SpeechSynthesis is already idle, preventing Android China ROM TTS binder teardown latency!
   * When `forceSynthCancel` is true (explicit stop()), always cancels SpeechSynthesis.
   */
  private clearActiveStream(forceSynthCancel: boolean = false): void {
    this.clearTtsWatchdog();

    if (this.activeFetchController) {
      this.activeFetchController.abort();
      this.activeFetchController = null;
    }

    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.onplaying = null;
        this.activeHtmlAudio.onended = null;
        this.activeHtmlAudio.onerror = null;
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.currentTime = 0;
      } catch {
        // Ignore teardown errors
      }
      this.activeHtmlAudio = null;
    }
    this.revokeActiveObjectUrl();

    if (this.synth) {
      const synthBusy = Boolean(
        forceSynthCancel ||
          this.isTtsActive ||
          this.synth.speaking ||
          this.synth.pending ||
          this.synth.paused
      );
      if (synthBusy) {
        try {
          this.synth.cancel();
        } catch {
          // Ignore SpeechSynthesis cancel error
        }
      }
    }

    this.isTtsActive = false;
    this.isSpeaking = false;
    this.isPaused = false;
    this.activeItemId = null;
    this.activeDisplayText = null;
  }

  public stop(): void {
    this.playbackToken += 1;
    this.clearActiveStream(true);
    this.playbackState = 'stopped';
    this.notify();
  }

  public pause(): boolean {
    if (!this.isSpeaking || this.isPaused) return false;

    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.pause();
        this.isPaused = true;
        this.isSpeaking = false;
        this.playbackState = 'paused';
        this.notify();
        return true;
      } catch {
        return false;
      }
    }

    if (this.synth && typeof this.synth.pause === 'function') {
      try {
        this.synth.pause();
        this.isPaused = true;
        this.isSpeaking = false;
        this.playbackState = 'paused';
        this.notify();
        return true;
      } catch {
        return false;
      }
    }

    return false;
  }

  public resume(): boolean {
    if (!this.isPaused) return false;

    if (this.activeHtmlAudio) {
      try {
        const playPromise = this.activeHtmlAudio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            this.isPaused = false;
            this.playbackState = 'error';
            this.lastErrorVi =
              'Trình duyệt chặn tiếp tục phát âm thanh. Vui lòng bấm lại nút phát.';
            this.notify();
          });
        }
        this.isPaused = false;
        this.isSpeaking = true;
        this.playbackState = 'playing';
        this.notify();
        return true;
      } catch {
        return false;
      }
    }

    if (this.synth && typeof this.synth.resume === 'function') {
      try {
        this.synth.resume();
        this.isPaused = false;
        this.isSpeaking = true;
        this.playbackState = 'playing';
        this.notify();
        return true;
      } catch {
        return false;
      }
    }

    return false;
  }

  public replay(): boolean {
    if (!this.lastTarget) return false;
    return this.playTarget(this.lastTarget, this.lastSpeed);
  }

  private resolveStaticAssetForTarget(
    target: PronunciationTarget
  ): { path: string; version: string; entry?: AudioManifestEntry } | null {
    if (target.audioAsset && isSafeStaticAudioCacheUrl(target.audioAsset)) {
      return { path: target.audioAsset, version: AUDIO_CACHE_VERSION };
    }
    const manifestEntry = this.manifestService.resolveEntrySync({
      id: target.id,
      hanzi: target.hanzi,
    });
    if (manifestEntry && isSafeStaticAudioCacheUrl(manifestEntry.path)) {
      return {
        path: manifestEntry.path,
        version: manifestEntry.version || AUDIO_CACHE_VERSION,
        entry: manifestEntry,
      };
    }
    return null;
  }

  private recordLatency(
    source: AudioSourcePriority,
    startedAtMs: number,
    cacheHit: boolean,
    targetId?: string
  ): void {
    const latency = Math.max(0, Math.round((nowMs() - startedAtMs) * 10) / 10);
    this.lastUsedAudioSource = source;
    this.lastLatencyMetrics = {
      source,
      startupLatencyMs: latency,
      cacheHit,
      measuredAtIso: new Date().toISOString(),
      targetId,
    };
  }

  /**
   * Plays a Blob (from Memory Cache, Cache Storage, or Fresh Fetch) via HTMLAudioElement.
   */
  private playBlobViaHtmlAudio(
    blob: Blob,
    source: 'cached_static' | 'hosted_static',
    target: PronunciationTarget,
    speed: AudioSpeed,
    token: number,
    startedAtMs: number,
    fallbackAssetPath?: string
  ): Promise<boolean> {
    return new Promise((resolve) => {
      if (token !== this.playbackToken || !this.createHtmlAudioFn) {
        resolve(false);
        return;
      }

      let srcUrl = fallbackAssetPath || '';
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        try {
          srcUrl = URL.createObjectURL(blob);
          this.activeObjectUrl = srcUrl;
        } catch {
          srcUrl = fallbackAssetPath || '';
        }
      }

      const audioEl = this.createHtmlAudioFn(srcUrl);
      applyPreservesPitch(audioEl);
      audioEl.playbackRate = speed === 'slow' ? 0.75 : 1.0;
      this.activeHtmlAudio = audioEl;

      let settled = false;
      const finishResolve = (ok: boolean) => {
        if (!settled) {
          settled = true;
          resolve(ok);
        }
      };

      audioEl.onplaying = () => {
        if (token !== this.playbackToken) return;
        this.recordLatency(
          source,
          startedAtMs,
          source === 'cached_static',
          target.id
        );
        this.isSpeaking = true;
        this.isPaused = false;
        this.playbackState = 'playing';
        this.lastErrorVi = null;
        this.notify();
        finishResolve(true);
      };

      audioEl.onended = () => {
        if (token !== this.playbackToken) return;
        this.isSpeaking = false;
        this.isPaused = false;
        this.activeItemId = null;
        this.activeDisplayText = null;
        this.playbackState = 'idle';
        this.activeHtmlAudio = null;
        this.revokeActiveObjectUrl();
        this.notify();
        finishResolve(true);
      };

      audioEl.onerror = () => {
        if (token !== this.playbackToken) {
          finishResolve(false);
          return;
        }
        this.activeHtmlAudio = null;
        this.revokeActiveObjectUrl();
        this.isSpeaking = false;
        this.isPaused = false;
        finishResolve(false);
      };

      try {
        const playPromise = audioEl.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              if (token !== this.playbackToken) return;
              // Some test/headless HTMLAudioElement mocks resolve play() without firing onplaying
              if (!settled) {
                this.recordLatency(
                  source,
                  startedAtMs,
                  source === 'cached_static',
                  target.id
                );
                this.isSpeaking = true;
                this.isPaused = false;
                this.playbackState = 'playing';
                this.lastErrorVi = null;
                this.notify();
                finishResolve(true);
              }
            })
            .catch((err) => {
              if (token !== this.playbackToken) {
                finishResolve(false);
                return;
              }
              const errName =
                err && typeof err === 'object' && 'name' in err
                  ? String((err as { name?: unknown }).name)
                  : '';
              if (errName === 'NotAllowedError') {
                this.lastErrorVi =
                  'Trình duyệt chặn tự động phát âm thanh. Vui lòng chạm trực tiếp vào nút phát âm.';
                this.activeNoticeVi = this.lastErrorVi;
                this.playbackState = 'error';
                this.isSpeaking = false;
                this.activeItemId = null;
                this.activeDisplayText = null;
                this.notify();
                finishResolve(true); // Handled autoplay restriction; do not cascade to TTS
                return;
              }
              this.activeHtmlAudio = null;
              this.revokeActiveObjectUrl();
              finishResolve(false);
            });
        }
      } catch {
        this.activeHtmlAudio = null;
        this.revokeActiveObjectUrl();
        finishResolve(false);
      }
    });
  }

  /**
   * Priority 01 (Cached Static Audio) & Priority 02 (Hosted Pre-generated Static Audio).
   * Returns true if static playback was initiated/handled; false if caller should fall back to Priority 03.
   */
  private async playStaticAudioPipeline(
    assetPath: string,
    assetVersion: string,
    target: PronunciationTarget,
    speed: AudioSpeed,
    token: number,
    startedAtMs: number
  ): Promise<boolean> {
    // Priority 01A: Instant hot Memory LRU Cache
    const memHit = this.cacheService.getFromMemorySync(assetPath, assetVersion);
    if (memHit) {
      const ok = await this.playBlobViaHtmlAudio(
        memHit.blob,
        'cached_static',
        target,
        speed,
        token,
        startedAtMs,
        assetPath
      );
      if (ok) return true;
    }

    // Priority 01B: Cache Storage API warm cache
    const persistedHit = await this.cacheService.get(assetPath, assetVersion);
    if (token !== this.playbackToken) return true;
    if (persistedHit) {
      const ok = await this.playBlobViaHtmlAudio(
        persistedHit.blob,
        'cached_static',
        target,
        speed,
        token,
        startedAtMs,
        assetPath
      );
      if (ok) return true;
    }

    // Priority 02: Hosted Pre-generated Static Audio (fetch -> validate -> cache -> play)
    if (!this.fetchFn) return false;

    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    this.activeFetchController = controller;
    const timeoutId = controller
      ? setTimeout(() => controller.abort(), this.staticFetchTimeoutMs)
      : null;

    try {
      const response = await this.fetchFn(assetPath, {
        method: 'GET',
        signal: controller?.signal,
      });

      if (token !== this.playbackToken) return true;
      if (!response.ok) {
        this.lastErrorVi = `Không tải được tệp âm thanh tĩnh (HTTP ${response.status}).`;
        return false;
      }

      const contentType = (response.headers?.get?.('content-type') || '').toLowerCase();
      if (
        contentType &&
        !contentType.includes('audio/') &&
        !contentType.includes('octet-stream')
      ) {
        this.lastErrorVi = `Định dạng tệp âm thanh tĩnh không hợp lệ (${contentType}).`;
        return false;
      }

      const blob = await response.blob();
      if (token !== this.playbackToken) return true;
      if (!blob || blob.size === 0) {
        this.lastErrorVi = 'Tệp âm thanh tĩnh bị rỗng.';
        return false;
      }

      // Persist asynchronously in Smart Cache
      await this.cacheService.put(
        assetPath,
        blob,
        contentType || 'audio/mpeg',
        assetVersion
      );
      if (token !== this.playbackToken) return true;

      const played = await this.playBlobViaHtmlAudio(
        blob,
        'hosted_static',
        target,
        speed,
        token,
        startedAtMs,
        assetPath
      );
      return played;
    } catch (err) {
      if (token !== this.playbackToken) return true;
      const errName =
        err && typeof err === 'object' && 'name' in err
          ? String((err as { name?: unknown }).name)
          : '';
      this.lastErrorVi =
        errName === 'AbortError'
          ? 'Tải tệp âm thanh tĩnh quá thời gian chờ.'
          : 'Không thể kết nối tải tệp âm thanh tĩnh.';
      return false;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      if (this.activeFetchController === controller) {
        this.activeFetchController = null;
      }
    }
  }

  /**
   * Priority 03: Native Web Speech API (and optional self-hosted server TTS).
   */
  private playNativeOrServerFallback(
    target: PronunciationTarget,
    effectiveSpeed: AudioSpeed,
    token: number,
    startedAtMs: number
  ): boolean {
    // Re-check voices synchronously if none found yet (lazy Android WebView init)
    if (this.synth && !this.mandarinVoice) {
      this.detectMandarinVoice(false);
    }

    const hanziText = (target.hanzi || '').trim();
    if (!hanziText || !CJK_REGEX.test(hanziText)) {
      this.playbackState = 'unavailable';
      this.activeItemId = null;
      this.activeDisplayText = null;
      this.lastErrorVi =
        'Mục này không có chữ Hán hợp lệ để phát âm tiếng Phổ thông (không đọc chữ Pinyin Latin).';
      this.activeNoticeVi = this.lastErrorVi;
      this.notify();
      return false;
    }

    // Priority 03A: Detected Mandarin system voice
    if (this.synth && this.createUtteranceFn && this.mandarinVoice) {
      const utterance = this.createUtteranceFn(hanziText);
      utterance.voice = this.mandarinVoice;
      utterance.lang = this.mandarinVoice.lang || 'zh-CN';
      utterance.rate = effectiveSpeed === 'slow' ? 0.75 : 0.98;
      utterance.pitch = 1.0;

      return this.dispatchUtterance(
        utterance,
        target,
        'system_mandarin_voice',
        token,
        startedAtMs
      );
    }

    // Priority 03B: User-confirmed browser-managed Mandarin playback (lang='zh-CN', voice=null)
    if (this.synth && this.createUtteranceFn && this.browserManagedConfirmed) {
      const utterance = this.createUtteranceFn(hanziText);
      utterance.voice = null;
      utterance.lang = 'zh-CN';
      utterance.rate = effectiveSpeed === 'slow' ? 0.75 : 0.98;
      utterance.pitch = 1.0;

      return this.dispatchUtterance(
        utterance,
        target,
        'browser_managed',
        token,
        startedAtMs
      );
    }

    // Priority 03C: Optional user-configured self-hosted server Mandarin TTS
    if (this.serverTtsEndpoint && this.fetchFn && this.createHtmlAudioFn) {
      this.playViaServerTts(hanziText, target, effectiveSpeed, token, startedAtMs);
      return true;
    }

    // Priority 04: Clear unavailable state -> Diagnostics & Recovery
    this.playbackState = 'unavailable';
    this.isSpeaking = false;
    this.isPaused = false;
    this.activeItemId = null;
    this.activeDisplayText = null;
    this.lastErrorVi = !this.synth
      ? 'Trình duyệt hiện tại không hỗ trợ Web Speech API và chưa có tệp âm thanh tĩnh cho mục này.'
      : 'Trình duyệt chưa hiển thị giọng tiếng Trung Phổ thông (zh-CN). Hãy mở Cài đặt → Âm thanh & Phát âm → Chẩn đoán Âm thanh 2.0 để kiểm tra và kích hoạt.';
    this.activeNoticeVi = this.lastErrorVi;
    this.notify();
    return false;
  }

  private dispatchUtterance(
    utterance: UtteranceLike,
    target: PronunciationTarget,
    source: 'system_mandarin_voice' | 'browser_managed',
    token: number,
    startedAtMs: number
  ): boolean {
    if (!this.synth) return false;

    this.playbackState = 'loading';
    this.activeItemId = target.id;
    this.activeDisplayText = target.displayText || target.pinyin || target.hanzi;
    this.lastErrorVi = null;

    if (target.isSampleFallback) {
      this.activeNoticeVi =
        target.fallbackLabelVi ||
        `Âm tiết minh họa (${target.hanzi} · ${target.pinyin})`;
    } else {
      this.activeNoticeVi = null;
    }

    // Watchdog so a hung Android TTS binder never leaves UI stuck in loading/playing
    this.clearTtsWatchdog();
    this.ttsWatchdogTimer = setTimeout(() => {
      if (token !== this.playbackToken) return;
      if (this.playbackState === 'loading') {
        this.isSpeaking = false;
        this.isPaused = false;
        this.activeItemId = null;
        this.activeDisplayText = null;
        this.playbackState = 'error';
        this.lastErrorVi =
          'Giọng đọc thiết bị phản hồi quá chậm. Vui lòng thử bấm lại hoặc kiểm tra trong Chẩn đoán Âm thanh 2.0.';
        this.activeNoticeVi = this.lastErrorVi;
        this.notify();
      }
    }, this.ttsWatchdogTimeoutMs);

    utterance.onstart = () => {
      if (token !== this.playbackToken) return;
      this.clearTtsWatchdog();
      this.recordLatency(source, startedAtMs, false, target.id);
      this.isTtsActive = true;
      this.isSpeaking = true;
      this.isPaused = false;
      this.playbackState = 'playing';
      this.notify();
    };

    utterance.onend = () => {
      if (token !== this.playbackToken) return;
      this.clearTtsWatchdog();
      this.isTtsActive = false;
      this.isSpeaking = false;
      this.isPaused = false;
      this.activeItemId = null;
      this.activeDisplayText = null;
      this.playbackState = 'idle';
      this.notify();
    };

    utterance.onerror = (event) => {
      if (token !== this.playbackToken) return;
      this.clearTtsWatchdog();
      this.isTtsActive = false;
      const errCode = event?.error || '';
      if (errCode === 'interrupted' || errCode === 'canceled') {
        this.isSpeaking = false;
        this.isPaused = false;
        this.playbackState = 'stopped';
        this.notify();
        return;
      }
      this.isSpeaking = false;
      this.isPaused = false;
      this.activeItemId = null;
      this.activeDisplayText = null;
      this.playbackState = 'error';
      this.lastErrorVi = errCode
        ? `Lỗi phát âm trình duyệt (${errCode}). Vui lòng kiểm tra trong Cài đặt → Âm thanh & Phát âm.`
        : 'Không thể phát âm tiếng Trung trên trình duyệt này.';
      this.activeNoticeVi = this.lastErrorVi;
      this.notify();
    };

    this.notify();
    try {
      this.isTtsActive = true;
      this.synth.speak(utterance);
      return true;
    } catch {
      this.clearTtsWatchdog();
      this.isTtsActive = false;
      this.isSpeaking = false;
      this.isPaused = false;
      this.activeItemId = null;
      this.activeDisplayText = null;
      this.playbackState = 'error';
      this.lastErrorVi =
        'Trình duyệt gặp lỗi khi khởi tạo phát âm tiếng Trung (speechSynthesis.speak).';
      this.activeNoticeVi = this.lastErrorVi;
      this.notify();
      return false;
    }
  }

  private playViaServerTts(
    hanziText: string,
    target: PronunciationTarget,
    speed: AudioSpeed,
    token: number,
    startedAtMs: number
  ): void {
    if (!this.serverTtsEndpoint || !this.fetchFn || !this.createHtmlAudioFn) return;

    this.playbackState = 'loading';
    this.activeItemId = target.id;
    this.activeDisplayText = target.displayText || target.pinyin || hanziText;
    this.lastErrorVi = null;
    this.activeNoticeVi = null;
    this.notify();

    const endpoint = this.serverTtsEndpoint;
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    this.activeFetchController = controller;
    const timeoutId = controller
      ? setTimeout(() => controller.abort(), this.staticFetchTimeoutMs)
      : null;

    this.fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: hanziText, lang: 'zh-CN', speed }),
      signal: controller?.signal,
    })
      .then(async (res) => {
        if (token !== this.playbackToken) return;
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const contentType = res.headers?.get?.('content-type') || '';
        let audioSrc: string;
        if (contentType.includes('application/json')) {
          const json = (await res.json()) as { audioUrl?: string };
          if (!json.audioUrl) {
            throw new Error('Thiếu audioUrl trong phản hồi TTS máy chủ');
          }
          audioSrc = json.audioUrl;
        } else {
          const blob = await res.blob();
          audioSrc = URL.createObjectURL(blob);
          this.activeObjectUrl = audioSrc;
        }

        if (token !== this.playbackToken || !this.createHtmlAudioFn) return;
        const audioEl = this.createHtmlAudioFn(audioSrc);
        applyPreservesPitch(audioEl);
        audioEl.playbackRate = speed === 'slow' ? 0.75 : 1.0;
        this.activeHtmlAudio = audioEl;

        audioEl.onplaying = () => {
          if (token !== this.playbackToken) return;
          this.recordLatency('server_tts', startedAtMs, false, target.id);
          this.isSpeaking = true;
          this.isPaused = false;
          this.playbackState = 'playing';
          this.notify();
        };
        audioEl.onended = () => {
          if (token !== this.playbackToken) return;
          this.isSpeaking = false;
          this.isPaused = false;
          this.activeItemId = null;
          this.activeDisplayText = null;
          this.playbackState = 'idle';
          this.activeHtmlAudio = null;
          this.revokeActiveObjectUrl();
          this.notify();
        };
        audioEl.onerror = () => {
          if (token !== this.playbackToken) return;
          this.isSpeaking = false;
          this.isPaused = false;
          this.activeItemId = null;
          this.activeDisplayText = null;
          this.playbackState = 'error';
          this.lastErrorVi = 'Không thể phát âm thanh từ nguồn TTS máy chủ.';
          this.activeNoticeVi = this.lastErrorVi;
          this.revokeActiveObjectUrl();
          this.notify();
        };
        await audioEl.play();
      })
      .catch(() => {
        if (token !== this.playbackToken) return;
        this.isSpeaking = false;
        this.isPaused = false;
        this.activeItemId = null;
        this.activeDisplayText = null;
        this.playbackState = 'error';
        this.lastErrorVi =
          'Không kết nối được tới nguồn TTS máy chủ tùy chọn.';
        this.activeNoticeVi = this.lastErrorVi;
        this.notify();
      })
      .finally(() => {
        if (timeoutId) clearTimeout(timeoutId);
        if (this.activeFetchController === controller) {
          this.activeFetchController = null;
        }
      });
  }

  /**
   * Primary playback entry point for all interactive pronunciation elements.
   * Follows strict 4-tier priority:
   * 1. Cached Static Audio -> 2. Hosted Static Audio -> 3. Native Web Speech API / Server TTS -> 4. Diagnostics.
   */
  public playTarget(
    target: PronunciationTarget,
    speedOverride?: AudioSpeed
  ): boolean {
    const startedAtMs = nowMs();
    const effectiveSpeed = speedOverride || this.speed;

    // Isolated targets explicitly marked unavailable with no static asset
    if (target.unavailableReasonVi && !target.hanzi && !target.audioAsset) {
      this.playbackToken += 1;
      this.clearActiveStream(false);
      this.playbackState = 'unavailable';
      this.activeNoticeVi = target.unavailableReasonVi;
      this.lastErrorVi = target.unavailableReasonVi;
      this.notify();
      return false;
    }

    // Cancel any active playback/fetch to guarantee strict single-stream (no overlapping audio)
    this.playbackToken += 1;
    const token = this.playbackToken;
    this.clearActiveStream(false);

    this.lastTarget = target;
    this.lastSpeed = effectiveSpeed;

    // Priority 01 & 02: Static Audio (unless user explicitly chose Native TTS only)
    if (this.audioMode !== 'native_tts' && this.createHtmlAudioFn) {
      const staticAsset = this.resolveStaticAssetForTarget(target);
      if (staticAsset) {
        this.playbackState = 'loading';
        this.activeItemId = target.id;
        this.activeDisplayText = target.displayText || target.pinyin || target.hanzi;
        this.lastErrorVi = null;
        this.activeNoticeVi = target.isSampleFallback
          ? target.fallbackLabelVi || `Âm tiết minh họa (${target.hanzi} · ${target.pinyin})`
          : null;
        this.notify();

        void this.playStaticAudioPipeline(
          staticAsset.path,
          staticAsset.version,
          target,
          effectiveSpeed,
          token,
          startedAtMs
        ).then((handled) => {
          if (handled || token !== this.playbackToken) return;

          // Static audio failed (network/timeout/decode)
          if (this.audioMode === 'static_first') {
            this.isSpeaking = false;
            this.isPaused = false;
            this.activeItemId = null;
            this.activeDisplayText = null;
            this.playbackState = 'error';
            this.lastErrorVi =
              this.lastErrorVi ||
              'Không thể tải tệp âm thanh tĩnh. Bạn có thể chuyển sang chế độ Tự động để dùng giọng đọc thiết bị dự phòng.';
            this.activeNoticeVi = this.lastErrorVi;
            this.notify();
            return;
          }

          // In 'auto' mode, seamlessly fall back to Priority 03 Native Web Speech API
          this.playNativeOrServerFallback(target, effectiveSpeed, token, startedAtMs);
        });

        return true;
      }
    }

    // Priority 03 -> Priority 04
    return this.playNativeOrServerFallback(
      target,
      effectiveSpeed,
      token,
      startedAtMs
    );
  }

  /**
   * Safe diagnostic test for Android/desktop browsers where getVoices() is empty or omits zh-CN.
   * Sets utterance.lang = 'zh-CN' and explicitly leaves utterance.voice unset (null) when no
   * system Mandarin voice is available, letting the OS TTS engine handle Mandarin speech.
   */
  public testBrowserManagedMandarinPlayback(
    phrase: string = '你好！我正在学习汉语。',
    speedOverride?: AudioSpeed,
    onOutcome?: (outcome: BrowserManagedTestOutcome) => void
  ): boolean {
    const startedAtMs = nowMs();
    if (!this.synth || !this.createUtteranceFn) {
      const outcome: BrowserManagedTestOutcome = {
        status: 'unsupported',
        messageVi: 'Trình duyệt không hỗ trợ SpeechSynthesis API.',
      };
      this.playbackState = 'unavailable';
      this.lastErrorVi = outcome.messageVi;
      this.activeNoticeVi = outcome.messageVi;
      this.notify();
      onOutcome?.(outcome);
      return false;
    }

    const hanziText = phrase.trim();
    if (!CJK_REGEX.test(hanziText)) {
      return false;
    }

    this.playbackToken += 1;
    const token = this.playbackToken;
    this.clearActiveStream(false);

    const effectiveSpeed = speedOverride || this.speed;
    const utterance = this.createUtteranceFn(hanziText);
    utterance.lang = this.mandarinVoice?.lang || 'zh-CN';
    utterance.voice = this.mandarinVoice ? this.mandarinVoice : null;
    utterance.rate = effectiveSpeed === 'slow' ? 0.75 : 0.98;
    utterance.pitch = 1.0;

    this.playbackState = 'loading';
    this.activeItemId = 'diagnostics-test';
    this.activeDisplayText = hanziText;
    this.lastErrorVi = null;
    this.activeNoticeVi = 'Đang thử phát âm tiếng Trung mẫu...';
    this.notify();

    let settled = false;
    const timeoutId = setTimeout(() => {
      if (settled || token !== this.playbackToken) return;
      settled = true;
      this.isSpeaking = false;
      this.isPaused = false;
      this.activeItemId = null;
      this.activeDisplayText = null;
      this.playbackState = 'error';
      const outcome: BrowserManagedTestOutcome = {
        status: 'timeout',
        messageVi:
          'Không nhận được phản hồi phát âm từ trình duyệt sau 4.5 giây. Vui lòng kiểm tra công cụ TTS của Android trong hướng dẫn bên dưới.',
      };
      this.lastErrorVi = outcome.messageVi;
      this.activeNoticeVi = outcome.messageVi;
      this.notify();
      onOutcome?.(outcome);
    }, DIAGNOSTIC_TIMEOUT_MS);

    utterance.onstart = () => {
      if (token !== this.playbackToken) return;
      clearTimeout(timeoutId);
      this.recordLatency(
        this.mandarinVoice ? 'system_mandarin_voice' : 'browser_managed',
        startedAtMs,
        false,
        'diagnostics-test'
      );
      this.isSpeaking = true;
      this.isPaused = false;
      this.playbackState = 'playing';
      this.notify();
      if (!settled) {
        onOutcome?.({
          status: 'started',
          messageVi:
            'Trình duyệt đã bắt đầu phát câu mẫu tiếng Trung. Vui lòng nghe và xác nhận chất lượng giọng đọc.',
        });
      }
    };

    utterance.onend = () => {
      if (token !== this.playbackToken) return;
      clearTimeout(timeoutId);
      settled = true;
      this.isSpeaking = false;
      this.isPaused = false;
      this.activeItemId = null;
      this.activeDisplayText = null;
      this.playbackState = 'idle';
      this.activeNoticeVi = null;
      this.notify();
      onOutcome?.({
        status: 'completed',
        messageVi:
          'Đã phát xong câu mẫu tiếng Trung. Nếu bạn nghe rõ tiếng Phổ thông chuẩn, hãy xác nhận để bật phát âm toàn ứng dụng.',
      });
    };

    utterance.onerror = (event) => {
      if (token !== this.playbackToken) return;
      clearTimeout(timeoutId);
      settled = true;
      const errCode = event?.error || 'unknown';
      this.isSpeaking = false;
      this.isPaused = false;
      this.activeItemId = null;
      this.activeDisplayText = null;
      this.playbackState = 'error';
      const outcome: BrowserManagedTestOutcome = {
        status: 'error',
        rawError: errCode,
        messageVi: `Trình duyệt báo lỗi khi thử phát âm (${errCode}). Hãy kiểm tra cài đặt Google Speech Recognition & Synthesis trên thiết bị.`,
      };
      this.lastErrorVi = outcome.messageVi;
      this.activeNoticeVi = outcome.messageVi;
      this.notify();
      onOutcome?.(outcome);
    };

    try {
      this.synth.speak(utterance);
      return true;
    } catch (err) {
      clearTimeout(timeoutId);
      settled = true;
      const rawError = err instanceof Error ? err.message : 'speak_exception';
      this.isSpeaking = false;
      this.isPaused = false;
      this.activeItemId = null;
      this.activeDisplayText = null;
      this.playbackState = 'error';
      const outcome: BrowserManagedTestOutcome = {
        status: 'error',
        rawError,
        messageVi:
          'Không thể gọi speechSynthesis.speak() trên trình duyệt này.',
      };
      this.lastErrorVi = outcome.messageVi;
      this.activeNoticeVi = outcome.messageVi;
      this.notify();
      onOutcome?.(outcome);
      return false;
    }
  }

  /**
   * Plays a target and resolves when playback finishes, errors, or is cancelled.
   * Internal helper powering speakSequence() and playMinimalPairComparison().
   */
  private playTargetAndWait(
    target: PronunciationTarget,
    speedOverride: AudioSpeed,
    sequenceToken: number
  ): Promise<boolean> {
    return new Promise((resolve) => {
      if (sequenceToken !== this.playbackToken) {
        resolve(false);
        return;
      }

      const started = this.playTarget(target, speedOverride);
      if (!started) {
        resolve(false);
        return;
      }

      const itemToken = this.playbackToken;
      let settled = false;
      const done = (ok: boolean) => {
        if (!settled) {
          settled = true;
          unsubscribe();
          clearTimeout(fallbackTimer);
          resolve(ok);
        }
      };

      const fallbackTimer = setTimeout(() => done(false), this.ttsWatchdogTimeoutMs + 1000);
      const unsubscribe = this.subscribe((st) => {
        if (this.playbackToken !== itemToken) {
          done(false);
          return;
        }
        if (
          st.playbackState === 'idle' ||
          st.playbackState === 'stopped' ||
          st.playbackState === 'error' ||
          st.playbackState === 'unavailable'
        ) {
          done(st.playbackState === 'idle');
        }
      });
    });
  }

  /**
   * Plays a list of PronunciationTargets sequentially through Universal Audio Engine 2.0
   * (static-first -> native TTS fallback) with configurable inter-turn pause and clean stop/cancel.
   */
  public playSequence(
    targets: PronunciationTarget[],
    speedOverride?: AudioSpeed,
    onItemChange?: (index: number | null) => void,
    pauseMs: number = 260
  ): boolean {
    const effectiveSpeed = speedOverride || this.speed;
    if (!targets || targets.length === 0) {
      onItemChange?.(null);
      return false;
    }

    this.playbackToken += 1;
    const seqGuardToken = this.playbackToken;
    this.clearActiveStream(false);

    const run = async () => {
      let currentToken = seqGuardToken;
      for (let i = 0; i < targets.length; i += 1) {
        if (this.playbackToken !== currentToken) {
          onItemChange?.(null);
          return;
        }
        onItemChange?.(i);
        const ok = await this.playTargetAndWait(
          targets[i],
          effectiveSpeed,
          currentToken
        );
        if (!ok) {
          onItemChange?.(null);
          return;
        }
        currentToken = this.playbackToken;
        if (i < targets.length - 1 && pauseMs > 0) {
          await new Promise((r) => setTimeout(r, pauseMs));
          if (this.playbackToken !== currentToken) {
            onItemChange?.(null);
            return;
          }
        }
      }
      onItemChange?.(null);
    };

    void run();
    return true;
  }

  /**
   * Plays a list of Mandarin texts sequentially (e.g., full Conversation dialogue turns)
   * through Universal Audio Engine 2.0 (static-first -> native TTS fallback) with clean stop/cancel.
   */
  public speakSequence(
    texts: string[],
    speedOverride?: AudioSpeed,
    onStepChange?: (index: number | null) => void
  ): boolean {
    const targets: PronunciationTarget[] = (texts || []).map((t, i) => ({
      id: `seq-${i}-${t}`,
      displayText: t,
      pinyin: '',
      hanzi: t,
      audioType: 'sentence',
    }));
    return this.playSequence(targets, speedOverride, onStepChange, 260);
  }

  /**
   * Plays two minimal-pair targets back-to-back with a short pedagogical pause
   * (used in Pinyin Lab minimal-pair comparisons).
   */
  public playMinimalPairComparison(
    first: PronunciationTarget,
    second: PronunciationTarget,
    speedOverride?: AudioSpeed
  ): boolean {
    const effectiveSpeed = speedOverride || this.speed;
    this.playbackToken += 1;
    const seqGuardToken = this.playbackToken;
    this.clearActiveStream(false);

    const run = async () => {
      const okFirst = await this.playTargetAndWait(first, effectiveSpeed, seqGuardToken);
      if (!okFirst) return;
      const afterFirstToken = this.playbackToken;
      await new Promise((r) => setTimeout(r, 380));
      if (this.playbackToken !== afterFirstToken) return;
      await this.playTargetAndWait(second, effectiveSpeed, afterFirstToken);
    };

    void run();
    return true;
  }

  /**
   * Convenience wrapper preserving full compatibility with AudioTriggerButton and legacy callers.
   * Supports both `speak(text, speed, onEnd, itemId)` and `speak(text, speed, itemId)` forms,
   * and automatically participates in Universal Audio Engine 2.0 Manifest lookup by id & hanzi text.
   */
  public speak(
    text: string,
    speedOverride?: AudioSpeed,
    onEndOrId?: (() => void) | string,
    itemIdOrMeta?:
      | string
      | {
          displayText?: string;
          pinyin?: string;
          audioType?: PronunciationTarget['audioType'];
          audioAsset?: string;
          isSampleFallback?: boolean;
          fallbackLabelVi?: string;
        }
  ): boolean {
    const onEnd = typeof onEndOrId === 'function' ? onEndOrId : undefined;
    const id =
      typeof onEndOrId === 'string'
        ? onEndOrId
        : typeof itemIdOrMeta === 'string'
        ? itemIdOrMeta
        : `hanzi-${text}`;
    const meta =
      itemIdOrMeta && typeof itemIdOrMeta === 'object' ? itemIdOrMeta : undefined;

    const started = this.playTarget(
      {
        id,
        displayText: meta?.displayText || meta?.pinyin || text,
        pinyin: meta?.pinyin || '',
        hanzi: text,
        audioType: meta?.audioType || 'word',
        audioAsset: meta?.audioAsset,
        isSampleFallback: meta?.isSampleFallback,
        fallbackLabelVi: meta?.fallbackLabelVi,
      },
      speedOverride
    );

    if (started && onEnd) {
      const token = this.playbackToken;
      const unsub = this.subscribe((st) => {
        if (this.playbackToken !== token) {
          unsub();
          return;
        }
        if (
          st.playbackState === 'idle' ||
          st.playbackState === 'stopped' ||
          st.playbackState === 'error'
        ) {
          unsub();
          if (st.playbackState === 'idle') {
            onEnd();
          }
        }
      });
    }

    return started;
  }

  /**
   * Audio Diagnostics 2.0 Runner:
   * Executes real capability, manifest, cache, and network probes.
   * NEVER marks unexecuted checks as PASS.
   */
  public async runDiagnostics(options?: {
    runNetworkProbe?: boolean;
    userAgent?: string;
  }): Promise<AudioDiagnosticsReport> {
    const runNetworkProbe = options?.runNetworkProbe !== false;
    const browserOs = detectBrowserAndOsInfo(options?.userAgent);
    const checks: AudioDiagnosticCheckItem[] = [];

    // 1. HTMLAudioElement support
    const htmlAudioOk = this.createHtmlAudioFn !== null;
    checks.push({
      id: 'html_audio',
      labelVi: 'HTMLAudioElement (Phát tệp MP3 tĩnh)',
      status: htmlAudioOk ? 'pass' : 'fail',
      detailVi: htmlAudioOk
        ? 'Khả dụng — hỗ trợ phát tệp âm thanh tĩnh kèm preservesPitch (1.0x / 0.75x).'
        : 'Không khả dụng trong môi trường hiện tại.',
    });

    // 2. Web Audio API support
    const webAudioOk =
      typeof window !== 'undefined' &&
      Boolean(
        window.AudioContext ||
          (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext
      );
    checks.push({
      id: 'web_audio',
      labelVi: 'Web Audio API (AudioContext)',
      status: webAudioOk ? 'pass' : 'warn',
      detailVi: webAudioOk
        ? 'Khả dụng trên trình duyệt hiện tại.'
        : 'Không phát hiện AudioContext (HTMLAudioElement vẫn hoạt động độc lập).',
    });

    // 3. Web Speech API & Mandarin Voices
    if (this.synth) {
      this.detectMandarinVoice(false);
    }
    const ttsSupported = this.synth !== null;
    const mandarinVoices = this.availableMandarinVoices.length;
    checks.push({
      id: 'web_speech',
      labelVi: 'Web Speech API (Native TTS Fallback)',
      status: !ttsSupported
        ? 'warn'
        : mandarinVoices > 0
        ? 'pass'
        : this.browserManagedConfirmed
        ? 'pass'
        : 'warn',
      detailVi: !ttsSupported
        ? 'Trình duyệt không hỗ trợ SpeechSynthesis API.'
        : mandarinVoices > 0
        ? `Khả dụng — phát hiện ${mandarinVoices} giọng tiếng Phổ thông tương thích (tổng ${this.totalVoicesCount} giọng).`
        : this.browserManagedConfirmed
        ? `Chế độ trình duyệt tự chọn giọng (lang=zh-CN) đã được xác nhận (getVoices=${this.totalVoicesCount}).`
        : `Có API nhưng chưa hiển thị giọng zh-CN trong getVoices() (tổng ${this.totalVoicesCount} giọng).`,
    });

    // 4. Smart Audio Cache (Memory LRU + Cache Storage API)
    const cacheStats = await this.cacheService.getStats();
    checks.push({
      id: 'smart_cache',
      labelVi: 'Bộ nhớ đệm âm thanh thông minh (Smart Audio Cache)',
      status: cacheStats.cacheStorageSupported ? 'pass' : 'warn',
      detailVi: cacheStats.cacheStorageSupported
        ? `Cache Storage (${cacheStats.version}) khả dụng — ${cacheStats.totalUniqueEntries} tệp (${(
            cacheStats.totalEstimatedBytes / 1024
          ).toFixed(1)} KB), Hit/Miss: ${cacheStats.hits}/${cacheStats.misses}.`
        : `Cache Storage không khả dụng — đang dùng bộ đệm RAM LRU (${cacheStats.memoryEntryCount} tệp).`,
    });

    // 5. Audio Manifest & Static Audio Library Availability
    let networkProbeStatus: number | null = null;
    let networkProbeMimeType: string | null = null;

    if (runNetworkProbe && this.fetchFn && typeof window !== 'undefined') {
      await this.manifestService.ensureLoaded(true);
      try {
        const probeTarget =
          Object.values(this.manifestService.getManifestSync()?.entries || {})[0]
            ?.path || DEFAULT_AUDIO_MANIFEST_URL;
        const probeRes = await this.fetchFn(probeTarget, {
          method: 'GET',
          cache: 'no-cache',
        });
        networkProbeStatus = probeRes.status;
        networkProbeMimeType = probeRes.headers?.get?.('content-type') || null;
      } catch {
        networkProbeStatus = 0;
        networkProbeMimeType = null;
      }
    }

    const manifestSummary = this.manifestService.getSummary();
    checks.push({
      id: 'audio_manifest',
      labelVi: 'Tính toàn vẹn Audio Manifest & Thư viện MP3 tĩnh',
      status: !manifestSummary.loaded
        ? 'warn'
        : !manifestSummary.integrityValid
        ? 'fail'
        : manifestSummary.availableCount > 0
        ? 'pass'
        : 'info',
      detailVi: !manifestSummary.loaded
        ? manifestSummary.loadError || 'Chưa tải được /audio/manifest.json.'
        : !manifestSummary.integrityValid
        ? `Phát hiện lỗi toàn vẹn manifest: ${manifestSummary.integrityIssues.join('; ')}`
        : manifestSummary.availableCount > 0
        ? `Hợp lệ (v${manifestSummary.version}) — sẵn sàng ${manifestSummary.availableCount}/${manifestSummary.expectedUniqueTexts} tệp MP3 tĩnh.`
        : `Manifest hợp lệ (v${manifestSummary.version}) — hiện có 0/${manifestSummary.expectedUniqueTexts} tệp MP3 tĩnh được nạp; hệ thống tự động dùng Native TTS dự phòng.`,
    });

    // 6. Network Request Probe (never PASS if not run!)
    checks.push({
      id: 'network_probe',
      labelVi: 'Kiểm tra kết nối tải tài nguyên âm thanh (HTTP & MIME)',
      status: !runNetworkProbe
        ? 'not_run'
        : networkProbeStatus === 200
        ? 'pass'
        : networkProbeStatus === null
        ? 'not_run'
        : 'fail',
      detailVi: !runNetworkProbe || networkProbeStatus === null
        ? 'Chưa thực thi kiểm tra mạng.'
        : networkProbeStatus === 200
        ? `HTTP 200 OK · MIME: ${networkProbeMimeType || 'không rõ'}.`
        : `Lỗi kết nối tải tài nguyên âm thanh (HTTP ${networkProbeStatus}).`,
    });

    // 7. Browser Autoplay / Playback Restriction Advisory
    checks.push({
      id: 'autoplay_policy',
      labelVi: 'Chính sách phát âm thanh của trình duyệt (Autoplay)',
      status: 'info',
      detailVi:
        'Âm thanh luôn được kích hoạt trực tiếp từ thao tác bấm/chạm của người học (user gesture) để tuân thủ chính sách trình duyệt di động.',
    });

    // 8. Startup Latency Telemetry
    const lastLatency = this.lastLatencyMetrics;
    checks.push({
      id: 'startup_latency',
      labelVi: 'Độ trễ khởi phát âm thanh đo được',
      status: lastLatency ? 'pass' : 'not_run',
      detailVi: lastLatency
        ? `${Math.round(lastLatency.startupLatencyMs)} ms (nguồn: ${lastLatency.source}${
            lastLatency.cacheHit ? ' · Cache Hit' : ''
          }).`
        : 'Chưa đo — hãy bấm "Kiểm tra âm thanh" để ghi nhận độ trễ thực tế.',
    });

    this.notify();

    return {
      executedAtIso: new Date().toISOString(),
      engineVersion: AUDIO_ENGINE_VERSION,
      audioMode: this.audioMode,
      activeSource: this.getSelectedAudioSource(),
      browserVi: browserOs.browserVi,
      osVi: browserOs.osVi,
      checks,
      mandarinVoiceCount: mandarinVoices,
      totalVoiceCount: this.totalVoicesCount,
      manifestLoaded: manifestSummary.loaded,
      manifestVersion: manifestSummary.version,
      manifestAvailableCount: manifestSummary.availableCount,
      manifestExpectedCount: manifestSummary.expectedUniqueTexts,
      networkProbeStatus,
      networkProbeMimeType,
      lastStartupLatencyMs: lastLatency?.startupLatencyMs ?? null,
      lastErrorVi: this.lastErrorVi ? sanitizeDiagnosticText(this.lastErrorVi) : null,
    };
  }
}

export const audioService = new MandarinAudioService();
