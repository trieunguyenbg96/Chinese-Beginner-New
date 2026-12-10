import {
  AudioPlaybackState,
  AudioSourcePriority,
  MandarinVoiceQuality,
  PronunciationTarget,
  VoiceInitStatus,
} from '../types/curriculum';

export interface MandarinVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  normalizedLang: string;
  quality: MandarinVoiceQuality;
  isMainland: boolean;
  labelVi: string;
}

export interface BrowserOsInfo {
  browserVi: string;
  osVi: string;
  isAndroid: boolean;
  userAgent: string;
}

export interface BrowserManagedTestOutcome {
  status: 'started' | 'completed' | 'timed_out' | 'error' | 'unsupported';
  messageVi: string;
  errorCode?: string;
}

export interface AudioSystemStatus {
  supported: boolean;
  voiceInitStatus: VoiceInitStatus;
  totalVoicesCount: number;
  mandarinVoiceAvailable: boolean;
  browserManagedConfirmed: boolean;
  serverTtsConfigured: boolean;
  canPlayMandarin: boolean;
  selectedAudioSource: AudioSourcePriority;
  voiceName: string | null;
  voiceLang: string | null;
  voiceQualityLabelVi: string | null;
  preferredVoiceURI: string | null;
  availableMandarinVoices: MandarinVoiceOption[];
  isSpeaking: boolean;
  playbackState: AudioPlaybackState;
  activeTargetId: string | null;
  activeSourcePriority: AudioSourcePriority | null;
  activeNoticeVi: string | null;
  defaultSpeed: 'normal' | 'slow';
  errorVi: string | null;
  lastErrorVi: string | null;
}

type StatusListener = (status: AudioSystemStatus) => void;

export interface VoiceLike {
  voiceURI: string;
  name: string;
  lang: string;
  localService?: boolean;
}

export interface UtteranceLike {
  text: string;
  lang: string;
  voice: VoiceLike | null;
  rate: number;
  pitch: number;
  onstart: ((ev?: unknown) => void) | null;
  onend: ((ev?: unknown) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
}

export interface SpeechSynthesisLike {
  getVoices: () => VoiceLike[];
  speak: (utterance: UtteranceLike) => void;
  cancel: () => void;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
  onvoiceschanged?: (() => void) | null;
}

export interface AudioServiceEnv {
  synth?: SpeechSynthesisLike | null;
  createUtterance?: (text: string) => UtteranceLike;
  createHtmlAudio?: (src?: string) => HTMLAudioElement;
  fetchFn?: typeof fetch;
  retryDelaysMs?: number[];
}

const HANZI_REGEX = /[\u4e00-\u9fff]/;
const DEFAULT_RETRY_DELAYS_MS = [150, 500, 1500, 3000];

const NON_MANDARIN_NAME_REGEX =
  /\b(cantonese|yue|hakka|hokkien|min\s*nan|shanghainese|wu|english|vietnamese|korean|japanese|french|spanish|german)\b|粵語|粤语|廣東話|广东话|hong\s*kong|香港/i;

const MANDARIN_NAME_REGEX =
  /\b(mandarin|putonghua|guoyu|chinese\s*\(china\)|chinese\s*\(simplified\)|zh-cn|zh_cn|cmn)\b|普通话|普通話|國語|国语|汉语|中文（中国大陆）|中文\(简体\)/i;

const MAINLAND_NAME_REGEX =
  /\b(china|mainland|putonghua|simplified|zh-cn|zh_cn|cmn-cn)\b|普通话|普通話|中国大陆|中國大陸|简体/i;

const NON_MAINLAND_NAME_REGEX =
  /\b(taiwan|hong\s*kong|macau|singapore|traditional|zh-tw|zh-hk)\b|台灣|臺灣|台湾|香港|國語|国语|繁體/i;

/**
 * Normalizes BCP-47 / Android locale tags (e.g. "zh_CN", "zh-Hans-CN", "cmn-CN", "zh-CN-language")
 * into lowercase hyphen-separated format.
 */
export function normalizeBcp47Tag(rawLang: string | undefined | null): string {
  if (!rawLang || typeof rawLang !== 'string') return '';
  return rawLang.trim().replace(/_/g, '-').toLowerCase();
}

/**
 * Classifies whether a SpeechSynthesisVoice is a compatible Mandarin voice.
 * - Prefers Mainland Mandarin (zh-CN, zh-Hans-CN, cmn-CN, etc.)
 * - Allows other Mandarin voices (zh-TW, cmn-TW, zh-SG) as explicitly labeled alternatives
 * - Rejects Cantonese (yue, zh-HK unless explicitly marked Mandarin/Putonghua), English, Vietnamese, etc.
 */
export function classifyMandarinVoice(voice: {
  name?: string;
  lang?: string;
}): {
  compatible: boolean;
  quality: MandarinVoiceQuality | null;
  isMainland: boolean;
  normalizedLang: string;
  labelVi: string;
} {
  const norm = normalizeBcp47Tag(voice.lang);
  const name = (voice.name || '').trim();

  // Explicit reject for Cantonese / non-Mandarin Sinitic languages & non-Chinese languages
  if (
    norm === 'yue' ||
    norm.startsWith('yue-') ||
    norm === 'nan' ||
    norm.startsWith('nan-') ||
    norm === 'wuu' ||
    norm.startsWith('wuu-') ||
    norm === 'hak' ||
    norm.startsWith('hak-')
  ) {
    return {
      compatible: false,
      quality: null,
      isMainland: false,
      normalizedLang: norm,
      labelVi: 'Không phải tiếng Phổ thông',
    };
  }

  if (NON_MANDARIN_NAME_REGEX.test(name) && !MANDARIN_NAME_REGEX.test(name)) {
    return {
      compatible: false,
      quality: null,
      isMainland: false,
      normalizedLang: norm,
      labelVi: 'Không phải tiếng Phổ thông',
    };
  }

  // zh-HK is Cantonese by default unless the voice name explicitly declares Mandarin / Putonghua
  if (norm === 'zh-hk' || norm.startsWith('zh-hk-') || norm === 'zh-hant-hk') {
    if (!/\b(mandarin|putonghua)\b|普通话|普通話/i.test(name)) {
      return {
        compatible: false,
        quality: null,
        isMainland: false,
        normalizedLang: norm,
        labelVi: 'Quảng Đông / Hồng Kông (loại trừ)',
      };
    }
    return {
      compatible: true,
      quality: 'other_mandarin',
      isMainland: false,
      normalizedLang: norm,
      labelVi: 'Tiếng Phổ thông (Hồng Kông — thay thế)',
    };
  }

  // Mainland Mandarin tags (exact or prefixed, e.g. zh-cn, zh-hans-cn, cmn-cn, cmn-hans-cn, zh-cn-x-...)
  const isMainlandTag =
    norm === 'zh-cn' ||
    norm.startsWith('zh-cn-') ||
    norm === 'zh-hans-cn' ||
    norm.startsWith('zh-hans-cn-') ||
    norm === 'zh-hans' ||
    norm.startsWith('zh-hans-') ||
    norm === 'cmn-cn' ||
    norm.startsWith('cmn-cn-') ||
    norm === 'cmn-hans-cn' ||
    norm.startsWith('cmn-hans-cn-') ||
    norm === 'cmn-hans' ||
    norm.startsWith('cmn-hans-') ||
    norm === 'cmn';

  if (isMainlandTag) {
    return {
      compatible: true,
      quality: 'mainland_mandarin',
      isMainland: true,
      normalizedLang: norm,
      labelVi: 'Tiếng Phổ thông Trung Quốc Đại lục (Khuyên dùng)',
    };
  }

  // Other Mandarin tags (Taiwan, Singapore, generic zh/cmn)
  const isTaiwanOrSgTag =
    norm === 'zh-tw' ||
    norm.startsWith('zh-tw-') ||
    norm === 'zh-hant-tw' ||
    norm === 'cmn-tw' ||
    norm === 'cmn-hant-tw' ||
    norm === 'zh-sg' ||
    norm === 'zh-hans-sg' ||
    norm === 'zh-hant';

  if (isTaiwanOrSgTag) {
    const label = norm.includes('tw')
      ? 'Tiếng Phổ thông (Đài Loan — thay thế)'
      : norm.includes('sg')
      ? 'Tiếng Phổ thông (Singapore — thay thế)'
      : 'Tiếng Phổ thông (Biến thể thay thế)';
    return {
      compatible: true,
      quality: 'other_mandarin',
      isMainland: false,
      normalizedLang: norm,
      labelVi: label,
    };
  }

  // Generic 'zh' or 'cmn-*'
  if (norm === 'zh' || norm.startsWith('cmn-')) {
    if (NON_MAINLAND_NAME_REGEX.test(name)) {
      return {
        compatible: true,
        quality: 'other_mandarin',
        isMainland: false,
        normalizedLang: norm,
        labelVi: 'Tiếng Phổ thông (Khu vực khác — thay thế)',
      };
    }
    return {
      compatible: true,
      quality: 'mainland_mandarin',
      isMainland: true,
      normalizedLang: norm,
      labelVi: 'Tiếng Phổ thông Trung Quốc (zh)',
    };
  }

  // Fallback check via voice name if language metadata is non-standard (e.g. "und" or custom OEM tag)
  if ((!norm || norm === 'und' || norm.startsWith('zh')) && MANDARIN_NAME_REGEX.test(name)) {
    const isMainland =
      MAINLAND_NAME_REGEX.test(name) && !NON_MAINLAND_NAME_REGEX.test(name);
    return {
      compatible: true,
      quality: isMainland ? 'mainland_mandarin' : 'other_mandarin',
      isMainland,
      normalizedLang: norm || 'unknown',
      labelVi: isMainland
        ? 'Tiếng Phổ thông Trung Quốc (Nhận diện theo tên giọng)'
        : 'Tiếng Phổ thông (Thay thế — nhận diện theo tên giọng)',
    };
  }

  return {
    compatible: false,
    quality: null,
    isMainland: false,
    normalizedLang: norm,
    labelVi: 'Không tương thích',
  };
}

export function detectBrowserAndOsInfo(): BrowserOsInfo {
  if (typeof navigator === 'undefined') {
    return {
      browserVi: 'Môi trường không phải trình duyệt (Node/SSR)',
      osVi: 'Không xác định',
      isAndroid: false,
      userAgent: '',
    };
  }

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  let osVi = 'Không xác định';

  if (isAndroid) {
    const match = ua.match(/Android\s+([0-9.]+)/i);
    osVi = match ? `Android ${match[1]}` : 'Android';
  } else if (/iPad|iPhone|iPod/i.test(ua)) {
    const match = ua.match(/OS\s+([0-9_]+)/i);
    osVi = match ? `iOS / iPadOS ${match[1].replace(/_/g, '.')}` : 'iOS / iPadOS';
  } else if (/Windows NT/i.test(ua)) {
    osVi = 'Windows';
  } else if (/Mac OS X/i.test(ua)) {
    osVi = 'macOS';
  } else if (/Linux/i.test(ua)) {
    osVi = 'Linux';
  }

  let browserVi = 'Trình duyệt Web';
  if (/EdgA?\//i.test(ua)) {
    browserVi = 'Microsoft Edge';
  } else if (/Chrome\//i.test(ua) && !/Edg|OPR/i.test(ua)) {
    const match = ua.match(/Chrome\/([0-9.]+)/i);
    browserVi = isAndroid
      ? `Chrome for Android (${match?.[1] || ''})`.trim()
      : `Google Chrome (${match?.[1] || ''})`.trim();
  } else if (/Safari\//i.test(ua) && !/Chrome|Chromium/i.test(ua)) {
    browserVi = 'Apple Safari';
  } else if (/Firefox\//i.test(ua)) {
    browserVi = 'Mozilla Firefox';
  }

  return {
    browserVi,
    osVi,
    isAndroid,
    userAgent: ua,
  };
}

export class MandarinAudioService {
  private synth: SpeechSynthesisLike | null = null;
  private createUtteranceFn: ((text: string) => UtteranceLike) | null = null;
  private createHtmlAudioFn: ((src?: string) => HTMLAudioElement) | null = null;
  private fetchFn: typeof fetch | null = null;

  private mandarinVoice: VoiceLike | null = null;
  private mandarinVoiceQualityLabelVi: string | null = null;
  private availableMandarinVoices: MandarinVoiceOption[] = [];
  private totalVoicesCount = 0;
  private voiceInitStatus: VoiceInitStatus = 'unsupported';
  private retryTimers: ReturnType<typeof setTimeout>[] = [];
  private voicesChangedHandler: (() => void) | null = null;

  private preferredVoiceURI: string | null = null;
  private browserManagedConfirmed = false;
  private serverTtsEndpoint: string | null = null;
  private defaultSpeed: 'normal' | 'slow' = 'normal';

  private isSpeaking = false;
  private playbackState: AudioPlaybackState = 'idle';
  private activeTargetId: string | null = null;
  private activeSourcePriority: AudioSourcePriority | null = null;
  private activeNoticeVi: string | null = null;
  private errorVi: string | null = null;
  private lastErrorVi: string | null = null;

  private listeners: Set<StatusListener> = new Set();
  private audioCache: Map<string, HTMLAudioElement> = new Map();
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private sequenceTimerId: ReturnType<typeof setTimeout> | null = null;
  private activeWatchdogTimerId: ReturnType<typeof setTimeout> | null = null;
  private playbackToken = 0;
  private activeSequenceId = 0;
  private disposed = false;

  constructor(env?: AudioServiceEnv) {
    if (env && 'synth' in env) {
      this.synth = env.synth ?? null;
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis as unknown as SpeechSynthesisLike;
    }

    if (env?.createUtterance) {
      this.createUtteranceFn = env.createUtterance;
    } else if (typeof SpeechSynthesisUtterance !== 'undefined') {
      this.createUtteranceFn = (text: string) =>
        new SpeechSynthesisUtterance(text) as unknown as UtteranceLike;
    }

    if (env?.createHtmlAudio) {
      this.createHtmlAudioFn = env.createHtmlAudio;
    } else if (typeof Audio !== 'undefined') {
      this.createHtmlAudioFn = (src?: string) => new Audio(src);
    }

    if (env?.fetchFn) {
      this.fetchFn = env.fetchFn;
    } else if (typeof fetch !== 'undefined') {
      this.fetchFn = fetch.bind(globalThis);
    }

    if (this.synth) {
      this.voiceInitStatus = 'initializing';
      this.attachVoicesChangedListener();
      this.detectMandarinVoice();
      if (this.totalVoicesCount === 0) {
        this.scheduleVoiceInitRetries(
          env?.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS
        );
      }
    } else {
      this.voiceInitStatus = 'unsupported';
      this.errorVi = 'Trình duyệt của bạn không hỗ trợ Web SpeechSynthesis.';
    }
  }

  private attachVoicesChangedListener(): void {
    if (!this.synth) return;
    const handler = () => {
      if (this.disposed) return;
      this.detectMandarinVoice();
    };
    this.voicesChangedHandler = handler;

    if (typeof this.synth.addEventListener === 'function') {
      this.synth.addEventListener('voiceschanged', handler);
    } else {
      this.synth.onvoiceschanged = handler;
    }
  }

  private scheduleVoiceInitRetries(delays: number[]): void {
    this.clearRetryTimers();
    delays.forEach((delayMs, index) => {
      const isLast = index === delays.length - 1;
      const timer = setTimeout(() => {
        if (this.disposed) return;
        this.detectMandarinVoice(isLast);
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

  public dispose(): void {
    this.disposed = true;
    this.clearRetryTimers();
    this.clearActiveStream();
    if (this.synth && this.voicesChangedHandler) {
      if (typeof this.synth.removeEventListener === 'function') {
        this.synth.removeEventListener('voiceschanged', this.voicesChangedHandler);
      } else if (this.synth.onvoiceschanged === this.voicesChangedHandler) {
        this.synth.onvoiceschanged = null;
      }
      this.voicesChangedHandler = null;
    }
  }

  private detectMandarinVoice(markEmptyIfStillZero = false): void {
    if (!this.synth) {
      this.voiceInitStatus = 'unsupported';
      return;
    }

    let voices: VoiceLike[] = [];
    try {
      voices = this.synth.getVoices() || [];
    } catch {
      voices = [];
    }

    this.totalVoicesCount = voices.length;

    if (voices.length === 0) {
      this.availableMandarinVoices = [];
      this.mandarinVoice = null;
      this.mandarinVoiceQualityLabelVi = null;
      if (markEmptyIfStillZero) {
        this.voiceInitStatus = 'empty_after_retries';
      } else if (this.voiceInitStatus !== 'empty_after_retries') {
        this.voiceInitStatus = 'initializing';
      }
      this.notify();
      return;
    }

    // Voices are populated: stop pending retry timers
    this.clearRetryTimers();
    this.voiceInitStatus = 'voices_found';

    const matched: { voice: VoiceLike; option: MandarinVoiceOption }[] = [];

    for (const v of voices) {
      const classification = classifyMandarinVoice(v);
      if (classification.compatible && classification.quality) {
        matched.push({
          voice: v,
          option: {
            voiceURI: v.voiceURI,
            name: v.name,
            lang: v.lang,
            normalizedLang: classification.normalizedLang,
            quality: classification.quality,
            isMainland: classification.isMainland,
            labelVi: classification.labelVi,
          },
        });
      }
    }

    // Sort Mainland Mandarin first, then exact zh-cn / cmn-cn, then alternatives
    matched.sort((a, b) => {
      if (a.option.isMainland !== b.option.isMainland) {
        return a.option.isMainland ? -1 : 1;
      }
      const aExact =
        a.option.normalizedLang === 'zh-cn' ||
        a.option.normalizedLang === 'cmn-cn' ||
        a.option.normalizedLang === 'zh-hans-cn';
      const bExact =
        b.option.normalizedLang === 'zh-cn' ||
        b.option.normalizedLang === 'cmn-cn' ||
        b.option.normalizedLang === 'zh-hans-cn';
      if (aExact !== bExact) return aExact ? -1 : 1;
      return a.option.name.localeCompare(b.option.name);
    });

    this.availableMandarinVoices = matched.map((m) => m.option);

    let selectedPair =
      this.preferredVoiceURI
        ? matched.find((m) => m.voice.voiceURI === this.preferredVoiceURI) ||
          null
        : null;

    if (!selectedPair && matched.length > 0) {
      selectedPair = matched[0];
    }

    this.mandarinVoice = selectedPair ? selectedPair.voice : null;
    this.mandarinVoiceQualityLabelVi = selectedPair
      ? selectedPair.option.labelVi
      : null;

    if (this.mandarinVoice) {
      this.errorVi = null;
    } else {
      this.errorVi =
        'Trình duyệt chưa hiển thị giọng tiếng Phổ thông (zh-CN / cmn-CN). Bạn có thể thử chế độ trình duyệt tự chọn giọng trong mục Kiểm tra hệ thống phát âm.';
    }

    this.notify();
  }

  public refreshVoices(): MandarinVoiceOption[] {
    this.detectMandarinVoice(true);
    return this.getAvailableMandarinVoices();
  }

  public getAvailableMandarinVoices(): MandarinVoiceOption[] {
    if (this.availableMandarinVoices.length === 0 && this.synth) {
      this.detectMandarinVoice(false);
    }
    return [...this.availableMandarinVoices];
  }

  public setPreferredVoice(voiceURI: string | null): void {
    this.preferredVoiceURI = voiceURI;
    this.detectMandarinVoice(false);
  }

  public setBrowserManagedConfirmed(confirmed: boolean): void {
    this.browserManagedConfirmed = Boolean(confirmed);
    if (confirmed) {
      this.errorVi = null;
    }
    this.notify();
  }

  public setServerTtsEndpoint(endpoint: string | null): void {
    const trimmed = endpoint?.trim() || null;
    this.serverTtsEndpoint = trimmed;
    this.notify();
  }

  public setPlaybackRate(speed: 'normal' | 'slow'): void {
    this.defaultSpeed = speed;
    this.notify();
  }

  public getPlaybackState(): AudioPlaybackState {
    return this.playbackState;
  }

  public getSelectedAudioSource(): AudioSourcePriority {
    if (this.mandarinVoice) return 'system_mandarin_voice';
    if (this.browserManagedConfirmed && this.synth) return 'browser_managed';
    if (this.serverTtsEndpoint && this.fetchFn && this.createHtmlAudioFn) {
      return 'server_tts';
    }
    return 'unavailable';
  }

  public getStatus(): AudioSystemStatus {
    const selectedSource = this.getSelectedAudioSource();
    const canPlayMandarin = selectedSource !== 'unavailable';

    return {
      supported: Boolean(this.synth),
      voiceInitStatus: this.voiceInitStatus,
      totalVoicesCount: this.totalVoicesCount,
      mandarinVoiceAvailable: Boolean(this.mandarinVoice),
      browserManagedConfirmed: this.browserManagedConfirmed,
      serverTtsConfigured: Boolean(this.serverTtsEndpoint),
      canPlayMandarin,
      selectedAudioSource: selectedSource,
      voiceName: this.mandarinVoice?.name || null,
      voiceLang: this.mandarinVoice?.lang || null,
      voiceQualityLabelVi: this.mandarinVoiceQualityLabelVi,
      preferredVoiceURI: this.preferredVoiceURI,
      availableMandarinVoices: [...this.availableMandarinVoices],
      isSpeaking: this.isSpeaking,
      playbackState: this.playbackState,
      activeTargetId: this.activeTargetId,
      activeSourcePriority: this.activeSourcePriority,
      activeNoticeVi: this.activeNoticeVi,
      defaultSpeed: this.defaultSpeed,
      errorVi: this.errorVi,
      lastErrorVi: this.lastErrorVi,
    };
  }

  public subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.getStatus());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const current = this.getStatus();
    this.listeners.forEach((fn) => fn(current));
  }

  private clearWatchdog(): void {
    if (this.activeWatchdogTimerId !== null) {
      clearTimeout(this.activeWatchdogTimerId);
      this.activeWatchdogTimerId = null;
    }
  }

  private clearActiveStream(): void {
    this.playbackToken += 1;
    this.clearWatchdog();
    if (this.sequenceTimerId !== null) {
      clearTimeout(this.sequenceTimerId);
      this.sequenceTimerId = null;
    }
    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.currentTime = 0;
      } catch {
        // Ignore media reset error
      }
      this.activeHtmlAudio = null;
    }
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch {
        // Ignore cancel error
      }
    }
  }

  public stop(): void {
    this.activeSequenceId += 1;
    this.clearActiveStream();
    this.isSpeaking = false;
    this.playbackState = 'stopped';
    this.activeTargetId = null;
    this.activeSourcePriority = null;
    this.notify();
  }

  /**
   * Priority 1: Verified local or cached Mandarin audio asset playback.
   */
  private playRecordedAsset(
    assetUrl: string,
    speed: 'normal' | 'slow',
    targetId: string,
    noticeVi: string | null,
    onEnd?: () => void
  ): boolean {
    if (!this.createHtmlAudioFn) {
      return false;
    }

    this.clearActiveStream();
    const token = this.playbackToken;

    let audio = this.audioCache.get(assetUrl);
    if (!audio) {
      audio = this.createHtmlAudioFn(assetUrl);
      this.audioCache.set(assetUrl, audio);
    }

    this.activeHtmlAudio = audio;
    this.activeTargetId = targetId;
    this.activeSourcePriority = 'recorded';
    this.activeNoticeVi = noticeVi;
    this.playbackState = 'loading';
    this.isSpeaking = true;
    this.errorVi = null;
    this.notify();

    audio.playbackRate = speed === 'slow' ? 0.75 : 1.0;
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore seek errors on unbuffered streams
    }

    audio.onplaying = () => {
      if (this.playbackToken !== token) return;
      this.playbackState = 'playing';
      this.isSpeaking = true;
      this.notify();
    };

    audio.onended = () => {
      if (this.playbackToken !== token) return;
      this.isSpeaking = false;
      this.playbackState = 'idle';
      this.activeTargetId = null;
      this.activeHtmlAudio = null;
      this.notify();
      if (onEnd) onEnd();
    };

    audio.onerror = () => {
      if (this.playbackToken !== token) return;
      const errMsg = 'Không thể tải tệp âm thanh đã ghi.';
      this.isSpeaking = false;
      this.playbackState = 'error';
      this.activeTargetId = null;
      this.activeHtmlAudio = null;
      this.errorVi = errMsg;
      this.lastErrorVi = errMsg;
      this.notify();
    };

    audio.play().catch(() => {
      if (this.playbackToken !== token) return;
      const errMsg = 'Trình duyệt chặn tự động phát âm thanh.';
      this.isSpeaking = false;
      this.playbackState = 'error';
      this.activeTargetId = null;
      this.activeHtmlAudio = null;
      this.errorVi = errMsg;
      this.lastErrorVi = errMsg;
      this.notify();
    });

    return true;
  }

  /**
   * Priority 4: Optional user-configured server-side Mandarin TTS provider (no API key in frontend).
   */
  private playViaServerTts(
    hanziText: string,
    speed: 'normal' | 'slow',
    targetId: string | null,
    noticeVi: string | null,
    onEnd?: () => void
  ): boolean {
    if (!this.serverTtsEndpoint || !this.fetchFn || !this.createHtmlAudioFn) {
      return false;
    }

    const endpoint = this.serverTtsEndpoint;
    this.clearActiveStream();
    const token = this.playbackToken;

    this.activeTargetId = targetId;
    this.activeSourcePriority = 'server_tts';
    this.activeNoticeVi = noticeVi || 'Đang phát qua nguồn TTS máy chủ tùy chọn';
    this.playbackState = 'loading';
    this.isSpeaking = true;
    this.errorVi = null;
    this.notify();

    this.fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: hanziText,
        lang: 'zh-CN',
        rate: speed === 'slow' ? 0.75 : 1.0,
      }),
    })
      .then(async (res) => {
        if (this.playbackToken !== token) return;
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const contentType = res.headers.get('content-type') || '';
        let audioSrc = '';
        let revokeAfter = false;
        if (contentType.includes('application/json')) {
          const json = (await res.json()) as { audioUrl?: string };
          if (!json.audioUrl) {
            throw new Error('Missing audioUrl');
          }
          audioSrc = json.audioUrl;
        } else {
          const blob = await res.blob();
          audioSrc = URL.createObjectURL(blob);
          revokeAfter = true;
        }

        if (this.playbackToken !== token || !this.createHtmlAudioFn) {
          if (revokeAfter) URL.revokeObjectURL(audioSrc);
          return;
        }

        const audio = this.createHtmlAudioFn(audioSrc);
        this.activeHtmlAudio = audio;
        audio.onplaying = () => {
          if (this.playbackToken !== token) return;
          this.playbackState = 'playing';
          this.notify();
        };
        audio.onended = () => {
          if (revokeAfter) URL.revokeObjectURL(audioSrc);
          if (this.playbackToken !== token) return;
          this.isSpeaking = false;
          this.playbackState = 'idle';
          this.activeTargetId = null;
          this.activeHtmlAudio = null;
          this.notify();
          if (onEnd) onEnd();
        };
        audio.onerror = () => {
          if (revokeAfter) URL.revokeObjectURL(audioSrc);
          if (this.playbackToken !== token) return;
          const errMsg = 'Nguồn TTS máy chủ trả về âm thanh không hợp lệ.';
          this.isSpeaking = false;
          this.playbackState = 'error';
          this.activeTargetId = null;
          this.activeHtmlAudio = null;
          this.errorVi = errMsg;
          this.lastErrorVi = errMsg;
          this.notify();
        };
        await audio.play();
      })
      .catch((err) => {
        if (this.playbackToken !== token) return;
        const errMsg = `Không thể phát qua nguồn TTS máy chủ (${err instanceof Error ? err.message : 'lỗi kết nối'}).`;
        this.isSpeaking = false;
        this.playbackState = 'error';
        this.activeTargetId = null;
        this.errorVi = errMsg;
        this.lastErrorVi = errMsg;
        this.notify();
      });

    return true;
  }

  /**
   * Plays any structured PronunciationTarget following the 5-tier Audio Source Priority:
   * 1. Verified local or cached Mandarin audio assets
   * 2. Explicitly selected Mandarin system voice
   * 3. User-confirmed browser-managed Mandarin playback (lang='zh-CN', voice unset)
   * 4. Optional configurable server-side Mandarin TTS provider
   * 5. Clear unavailable state with troubleshooting instructions
   */
  public playTarget(
    target: PronunciationTarget,
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onEnd?: () => void,
    fromSequence = false
  ): boolean {
    if (!fromSequence) {
      this.activeSequenceId += 1;
    }
    if (target.unavailableReasonVi && !target.audioAsset && !target.hanzi) {
      this.clearActiveStream();
      this.isSpeaking = false;
      this.playbackState = 'unavailable';
      this.activeTargetId = target.id;
      this.activeSourcePriority = 'unavailable';
      this.activeNoticeVi = target.unavailableReasonVi;
      this.errorVi = target.unavailableReasonVi;
      this.notify();
      return false;
    }

    // Priority 1: Verified recorded audio asset
    if (target.audioAsset) {
      return this.playRecordedAsset(
        target.audioAsset,
        speed,
        target.id,
        target.fallbackLabelVi || 'Phát âm chuẩn đã thu âm',
        onEnd
      );
    }

    // Never pass raw Latin Pinyin to ordinary TTS engines!
    const cleanHanzi = (target.hanzi || '').trim();
    if (!cleanHanzi || !HANZI_REGEX.test(cleanHanzi)) {
      this.clearActiveStream();
      this.isSpeaking = false;
      this.playbackState = 'unavailable';
      this.activeTargetId = target.id;
      this.activeSourcePriority = 'unavailable';
      this.activeNoticeVi =
        target.unavailableReasonVi || 'Chưa có âm thanh riêng cho âm này.';
      this.errorVi = this.activeNoticeVi;
      this.notify();
      return false;
    }

    // Always refresh voices on user playback initiation (Android Chrome often populates voices lazily)
    this.detectMandarinVoice(false);

    const sampleNotice = target.isSampleFallback
      ? target.fallbackLabelVi ||
        `Nghe âm tiết minh họa (${cleanHanzi} ${target.spokenPinyin || target.pinyin})`
      : target.fallbackLabelVi || null;

    // Priority 2: Explicitly selected Mandarin system voice
    if (this.mandarinVoice) {
      const priority: AudioSourcePriority = target.isSampleFallback
        ? 'sample_fallback'
        : 'system_mandarin_voice';
      return this.speakWithSpeechSynthesis(
        cleanHanzi,
        speed,
        target.id,
        priority,
        sampleNotice,
        this.mandarinVoice,
        onEnd
      );
    }

    // Priority 3: User-confirmed browser-managed Mandarin playback
    if (this.browserManagedConfirmed && this.synth) {
      const priority: AudioSourcePriority = target.isSampleFallback
        ? 'sample_fallback'
        : 'browser_managed';
      const notice =
        sampleNotice ||
        'Đang phát qua chế độ trình duyệt tự chọn giọng (zh-CN)';
      return this.speakWithSpeechSynthesis(
        cleanHanzi,
        speed,
        target.id,
        priority,
        notice,
        null,
        onEnd
      );
    }

    // Priority 4: Optional configurable server-side Mandarin TTS provider
    if (this.serverTtsEndpoint) {
      return this.playViaServerTts(
        cleanHanzi,
        speed,
        target.id,
        sampleNotice,
        onEnd
      );
    }

    // Priority 5: Clear unavailable state with troubleshooting instructions
    this.clearActiveStream();
    this.isSpeaking = false;
    this.playbackState = 'unavailable';
    this.activeTargetId = target.id;
    this.activeSourcePriority = 'unavailable';
    const unavailableMsg =
      'Thiết bị chưa hiển thị giọng tiếng Phổ thông. Vào Cài đặt → "Kiểm tra hệ thống phát âm" để thử giọng trình duyệt hoặc xem hướng dẫn Android.';
    this.activeNoticeVi = unavailableMsg;
    this.errorVi = unavailableMsg;
    this.notify();
    return false;
  }

  public playPhoneme(
    target: PronunciationTarget,
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onEnd?: () => void
  ): boolean {
    return this.playTarget(target, speed, onEnd);
  }

  public playInitial(
    target: PronunciationTarget,
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onEnd?: () => void
  ): boolean {
    return this.playTarget(
      {
        ...target,
        audioType: 'initial',
        isSampleFallback: target.isSampleFallback ?? !target.audioAsset,
      },
      speed,
      onEnd
    );
  }

  public playFinal(
    target: PronunciationTarget,
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onEnd?: () => void
  ): boolean {
    return this.playTarget(
      {
        ...target,
        audioType: 'final',
        isSampleFallback: target.isSampleFallback ?? !target.audioAsset,
      },
      speed,
      onEnd
    );
  }

  public playSyllable(
    target: PronunciationTarget,
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onEnd?: () => void
  ): boolean {
    return this.playTarget({ ...target, audioType: 'syllable' }, speed, onEnd);
  }

  public playWord(
    target: PronunciationTarget,
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onEnd?: () => void
  ): boolean {
    return this.playTarget({ ...target, audioType: 'word' }, speed, onEnd);
  }

  public playPhrase(
    target: PronunciationTarget,
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onEnd?: () => void
  ): boolean {
    return this.playTarget({ ...target, audioType: 'phrase' }, speed, onEnd);
  }

  public playSentence(
    target: PronunciationTarget,
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onEnd?: () => void
  ): boolean {
    return this.playTarget({ ...target, audioType: 'sentence' }, speed, onEnd);
  }

  /**
   * User-initiated compatibility test for browser-managed Mandarin playback when
   * speechSynthesis.getVoices() does not expose an explicit Mandarin voice.
   * Sets utterance.lang = 'zh-CN' and leaves utterance.voice UNSET.
   */
  public testBrowserManagedMandarinPlayback(
    hanziText = '你好！我正在学习汉语。',
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onOutcome?: (outcome: BrowserManagedTestOutcome) => void
  ): boolean {
    if (!this.synth || !this.createUtteranceFn) {
      const res: BrowserManagedTestOutcome = {
        status: 'unsupported',
        messageVi: 'Trình duyệt không hỗ trợ API SpeechSynthesis.',
      };
      this.lastErrorVi = res.messageVi;
      this.errorVi = res.messageVi;
      this.playbackState = 'unavailable';
      this.notify();
      if (onOutcome) onOutcome(res);
      return false;
    }

    const trimmed = (hanziText || '').trim();
    if (!trimmed || !HANZI_REGEX.test(trimmed)) {
      return false;
    }

    this.clearActiveStream();
    const token = this.playbackToken;

    this.activeTargetId = 'diagnostics-browser-managed-test';
    this.activeSourcePriority = this.mandarinVoice
      ? 'system_mandarin_voice'
      : 'browser_managed';
    this.activeNoticeVi = this.mandarinVoice
      ? `Đang phát thử bằng giọng hệ thống (${this.mandarinVoice.name})...`
      : 'Đang thử phát bằng chế độ trình duyệt tự chọn giọng (lang=zh-CN, không gán voice)...';
    this.playbackState = 'loading';
    this.errorVi = null;
    this.notify();

    const utterance = this.createUtteranceFn(trimmed);
    // Explicitly leave utterance.voice unset for browser-managed compatibility test when no explicit voice is selected
    if (this.mandarinVoice) {
      utterance.voice = this.mandarinVoice as unknown as SpeechSynthesisVoice;
      utterance.lang = this.mandarinVoice.lang || 'zh-CN';
    } else {
      utterance.lang = 'zh-CN';
    }
    utterance.rate = speed === 'slow' ? 0.75 : 1.0;
    utterance.pitch = 1.0;

    let hasStarted = false;
    let settled = false;

    const finish = (outcome: BrowserManagedTestOutcome) => {
      if (settled || this.playbackToken !== token) return;
      settled = true;
      this.clearWatchdog();
      if (onOutcome) onOutcome(outcome);
    };

    // Start / completion watchdog in case Android TTS silently drops callbacks
    this.activeWatchdogTimerId = setTimeout(() => {
      if (this.playbackToken !== token || settled) return;
      if (!hasStarted) {
        this.isSpeaking = false;
        this.playbackState = 'error';
        this.activeTargetId = null;
        const msg =
          'Quá thời gian chờ phát âm (4 giây). Bộ tổng hợp giọng nói trên thiết bị không phản hồi.';
        this.errorVi = msg;
        this.lastErrorVi = msg;
        this.notify();
        try {
          this.synth?.cancel();
        } catch {
          // ignore
        }
        finish({ status: 'timed_out', messageVi: msg });
      }
    }, 4500);

    utterance.onstart = () => {
      if (this.playbackToken !== token || settled) return;
      hasStarted = true;
      this.clearWatchdog();
      this.activeWatchdogTimerId = setTimeout(() => {
        if (this.playbackToken !== token || settled) return;
        this.isSpeaking = false;
        this.playbackState = 'idle';
        this.activeTargetId = null;
        this.notify();
        finish({
          status: 'timed_out',
          messageVi: 'Phát âm đã bắt đầu nhưng hết thời gian chờ kết thúc.',
        });
      }, 10000);

      this.isSpeaking = true;
      this.playbackState = 'playing';
      this.errorVi = null;
      this.notify();
      if (onOutcome) {
        onOutcome({
          status: 'started',
          messageVi: 'Trình duyệt đã bắt đầu phát âm thử nghiệm.',
        });
      }
    };

    utterance.onend = () => {
      if (this.playbackToken !== token || settled) return;
      this.isSpeaking = false;
      this.playbackState = 'idle';
      this.activeTargetId = null;
      this.notify();
      finish({
        status: 'completed',
        messageVi:
          'Trình duyệt đã phát xong đoạn âm thử nghiệm. Vui lòng xác nhận bạn có nghe đúng tiếng Trung phổ thông không.',
      });
    };

    utterance.onerror = (event) => {
      if (this.playbackToken !== token || settled) return;
      this.isSpeaking = false;
      this.activeTargetId = null;
      const errCode = event?.error || 'unknown';
      if (errCode !== 'canceled' && errCode !== 'interrupted') {
        const msg = `Lỗi phát âm từ trình duyệt (${errCode}).`;
        this.playbackState = 'error';
        this.errorVi = msg;
        this.lastErrorVi = msg;
        this.notify();
        finish({ status: 'error', messageVi: msg, errorCode: errCode });
      } else {
        this.playbackState = 'stopped';
        this.notify();
      }
    };

    try {
      this.synth.speak(utterance);
    } catch (err) {
      const msg = `Không thể gọi SpeechSynthesis (${err instanceof Error ? err.message : 'lỗi không xác định'}).`;
      this.isSpeaking = false;
      this.playbackState = 'error';
      this.errorVi = msg;
      this.lastErrorVi = msg;
      this.notify();
      finish({ status: 'error', messageVi: msg });
      return false;
    }

    return true;
  }

  private speakWithSpeechSynthesis(
    hanziText: string,
    speed: 'normal' | 'slow',
    targetId: string | null,
    priority: AudioSourcePriority,
    noticeVi: string | null,
    explicitVoice: VoiceLike | null,
    onEnd?: () => void
  ): boolean {
    if (!this.synth || !this.createUtteranceFn) {
      this.playbackState = 'unavailable';
      const msg = 'Trình duyệt không hỗ trợ phát âm thanh.';
      this.errorVi = msg;
      this.lastErrorVi = msg;
      this.notify();
      return false;
    }

    const trimmed = (hanziText || '').trim();
    if (!trimmed || !HANZI_REGEX.test(trimmed)) {
      this.playbackState = 'unavailable';
      this.activeSourcePriority = 'unavailable';
      this.activeNoticeVi = 'Chưa có âm thanh riêng cho âm này.';
      this.errorVi = 'Chưa có âm thanh riêng cho âm này.';
      this.notify();
      return false;
    }

    this.clearActiveStream();
    const token = this.playbackToken;

    this.activeTargetId = targetId;
    this.activeSourcePriority = priority;
    this.activeNoticeVi = noticeVi;
    this.playbackState = 'loading';
    this.errorVi = null;
    this.notify();

    const utterance = this.createUtteranceFn(trimmed);
    if (explicitVoice) {
      utterance.voice = explicitVoice;
      utterance.lang = explicitVoice.lang || 'zh-CN';
    } else {
      // Browser-managed Mandarin playback: set lang to zh-CN and leave voice unset
      utterance.lang = 'zh-CN';
    }
    utterance.rate = speed === 'slow' ? 0.75 : 1.0;
    utterance.pitch = 1.0;

    // Watchdog timeout in case Android TTS silently ignores utterance
    this.activeWatchdogTimerId = setTimeout(() => {
      if (this.playbackToken !== token) return;
      if (this.playbackState === 'loading') {
        this.isSpeaking = false;
        this.playbackState = 'error';
        this.activeTargetId = null;
        const msg = 'Hết thời gian chờ phát âm từ bộ tổng hợp giọng nói.';
        this.errorVi = msg;
        this.lastErrorVi = msg;
        this.notify();
      }
    }, 5000);

    utterance.onstart = () => {
      if (this.playbackToken !== token) return;
      this.clearWatchdog();
      this.isSpeaking = true;
      this.playbackState = 'playing';
      this.errorVi = null;
      this.notify();
    };

    utterance.onend = () => {
      if (this.playbackToken !== token) return;
      this.clearWatchdog();
      this.isSpeaking = false;
      this.playbackState = 'idle';
      this.activeTargetId = null;
      this.notify();
      if (onEnd) onEnd();
    };

    utterance.onerror = (event) => {
      if (this.playbackToken !== token) return;
      this.clearWatchdog();
      this.isSpeaking = false;
      this.activeTargetId = null;
      const errCode = event?.error || 'unknown';
      if (errCode !== 'canceled' && errCode !== 'interrupted') {
        const msg = `Không thể phát âm thanh (${errCode}).`;
        this.playbackState = 'error';
        this.errorVi = msg;
        this.lastErrorVi = msg;
      } else {
        this.playbackState = 'stopped';
      }
      this.notify();
    };

    try {
      this.synth.speak(utterance);
    } catch (err) {
      this.clearWatchdog();
      const msg = `Lỗi SpeechSynthesis (${err instanceof Error ? err.message : 'unknown'}).`;
      this.isSpeaking = false;
      this.playbackState = 'error';
      this.errorVi = msg;
      this.lastErrorVi = msg;
      this.notify();
      return false;
    }

    return true;
  }

  /**
   * Direct Hanzi speech method (used by AudioTriggerButton and sentence/word triggers).
   * Respects the full 5-tier fallback architecture.
   */
  public speak(
    text: string,
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onEnd?: () => void,
    targetId: string | null = null
  ): boolean {
    return this.playTarget(
      {
        id: targetId || `direct-${text}`,
        displayText: text,
        pinyin: '',
        hanzi: text,
        audioType: text.length > 3 ? 'sentence' : 'word',
      },
      speed,
      onEnd
    );
  }

  /**
   * Plays a sequence of PronunciationTargets with controlled pause between items.
   */
  public playSequence(
    targets: PronunciationTarget[],
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onItemChange?: (index: number | null) => void,
    pauseMs = 350
  ): void {
    if (targets.length === 0) {
      if (onItemChange) onItemChange(null);
      return;
    }

    this.activeSequenceId += 1;
    const sequenceId = this.activeSequenceId;
    this.clearActiveStream();
    let currentIndex = 0;

    const playNext = () => {
      if (this.activeSequenceId !== sequenceId) {
        if (onItemChange) onItemChange(null);
        return;
      }
      if (currentIndex >= targets.length) {
        if (onItemChange) onItemChange(null);
        return;
      }
      const idx = currentIndex;
      const target = targets[idx];
      currentIndex += 1;
      if (onItemChange) onItemChange(idx);

      const started = this.playTarget(
        target,
        speed,
        () => {
          if (this.activeSequenceId !== sequenceId) return;
          this.sequenceTimerId = setTimeout(() => {
            if (this.activeSequenceId !== sequenceId) return;
            playNext();
          }, pauseMs);
        },
        true
      );

      if (!started) {
        if (onItemChange) onItemChange(null);
      }
    };

    playNext();
  }

  /**
   * Plays minimal pair comparison: plays first item, waits for completion, pauses briefly, then plays second item.
   */
  public playMinimalPairComparison(
    first: PronunciationTarget,
    second: PronunciationTarget,
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onComplete?: () => void
  ): void {
    this.playSequence(
      [first, second],
      speed,
      (idx) => {
        if (idx === null && onComplete) {
          onComplete();
        }
      },
      420
    );
  }

  /**
   * Sequentially speaks an array of Mandarin strings (used in Conversations).
   */
  public speakSequence(
    texts: string[],
    speed: 'normal' | 'slow' = this.defaultSpeed,
    onTurnChange?: (index: number | null) => void
  ): void {
    const targets: PronunciationTarget[] = texts.map((hanzi, index) => ({
      id: `seq-turn-${index}`,
      displayText: hanzi,
      pinyin: '',
      hanzi,
      audioType: 'sentence',
    }));
    this.playSequence(targets, speed, onTurnChange, 350);
  }
}

export const audioService = new MandarinAudioService();
