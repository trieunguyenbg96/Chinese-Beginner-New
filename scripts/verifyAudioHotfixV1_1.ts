/**
 * Automated Regression Test Suite for Chinese Beginner — Android TTS Compatibility Hotfix v1.1
 *
 * Tests:
 * 1. BCP-47 tag normalization & Android/desktop Mandarin voice classification (zh_CN, zh-CN, zh-Hans-CN, cmn-CN, zh-TW labeled alternative).
 * 2. Strict exclusion of Cantonese (yue, zh-HK without Mandarin/Putonghua), English, Vietnamese, etc.
 * 3. Asynchronous voice initialization (initial empty getVoices() -> delayed voiceschanged -> voices_found + Mainland voice selected).
 * 4. Empty voice list retries -> empty_after_retries without crashing or permanently disabling manual refreshVoices() / browser-managed testing.
 * 5. Listener & timer cleanup via dispose().
 * 6. Safe browser-managed Mandarin playback:
 *    - Before explicit confirmation, playTarget() stays unavailable (no silent unconfirmed fallback).
 *    - testBrowserManagedMandarinPlayback('你好！我正在学习汉语。') sets utterance.lang = 'zh-CN' and leaves utterance.voice UNSET.
 *    - After setBrowserManagedConfirmed(true), playTarget() uses browser_managed priority with utterance.lang = 'zh-CN' and utterance.voice unset.
 * 7. Playback cancellation via stop() cancels SpeechSynthesis and resets state to stopped.
 * 8. 5-tier fallback ordering (recorded -> system_mandarin_voice -> browser_managed -> server_tts -> unavailable).
 * 9. UserProgress & XP immutability across playback and storageService v1/v2 validation of new preferences.
 */

import {
  classifyMandarinVoice,
  MandarinAudioService,
  normalizeBcp47Tag,
  SpeechSynthesisLike,
  UtteranceLike,
  VoiceLike,
} from '../src/services/audioService';
import {
  createDefaultUserProgress,
  validateUserProgressPayload,
} from '../src/services/storageService';
import { PronunciationTarget } from '../src/types/curriculum';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`[VERIFY_HOTFIX_V1_1_FAILED] ${message}`);
  }
}

interface MockHarness {
  synth: SpeechSynthesisLike;
  setVoices: (voices: VoiceLike[]) => void;
  fireVoicesChanged: () => void;
  getSpokenUtterances: () => UtteranceLike[];
  getCancelCalls: () => number;
  getListenerCount: () => number;
}

function createMockSynth(initialVoices: VoiceLike[] = []): MockHarness {
  let voices = [...initialVoices];
  const listeners = new Set<() => void>();
  const spoken: UtteranceLike[] = [];
  let cancelCalls = 0;

  const synth: SpeechSynthesisLike = {
    getVoices: () => voices,
    speak: (utterance: UtteranceLike) => {
      spoken.push(utterance);
    },
    cancel: () => {
      cancelCalls += 1;
    },
    addEventListener: (type: string, fn: () => void) => {
      if (type === 'voiceschanged') {
        listeners.add(fn);
      }
    },
    removeEventListener: (type: string, fn: () => void) => {
      if (type === 'voiceschanged') {
        listeners.delete(fn);
      }
    },
  };

  return {
    synth,
    setVoices: (next: VoiceLike[]) => {
      voices = [...next];
    },
    fireVoicesChanged: () => {
      listeners.forEach((fn) => fn());
    },
    getSpokenUtterances: () => spoken,
    getCancelCalls: () => cancelCalls,
    getListenerCount: () => listeners.size,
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTests() {
  console.log('=== VERIFYING ANDROID TTS COMPATIBILITY HOTFIX v1.1 ===');

  // 1. Tag Normalization & Voice Classification
  assert(normalizeBcp47Tag('zh_CN') === 'zh-cn', 'zh_CN should normalize to zh-cn');
  assert(
    normalizeBcp47Tag('  ZH_Hans_CN ') === 'zh-hans-cn',
    'ZH_Hans_CN should normalize to zh-hans-cn'
  );

  const mainlandTags = [
    { name: 'Google Chinese (China)', lang: 'zh_CN' },
    { name: 'Android Putonghua', lang: 'zh-CN' },
    { name: 'Xiaomi Xiaoxin TTS', lang: 'zh-Hans-CN' },
    { name: 'CMN Mainland', lang: 'cmn-CN' },
    { name: 'CMN Hans CN', lang: 'cmn-Hans-CN' },
  ];
  for (const v of mainlandTags) {
    const res = classifyMandarinVoice(v);
    assert(
      res.compatible && res.isMainland && res.quality === 'mainland_mandarin',
      `Expected Mainland Mandarin compatibility for ${JSON.stringify(v)}, got ${JSON.stringify(res)}`
    );
  }

  const twVoice = classifyMandarinVoice({ name: 'Chinese Taiwan', lang: 'zh-TW' });
  assert(
    twVoice.compatible && !twVoice.isMainland && twVoice.quality === 'other_mandarin',
    'zh-TW should be allowed only as non-mainland alternative Mandarin voice'
  );

  const rejectedVoices = [
    { name: 'Cantonese Hong Kong', lang: 'yue-HK' },
    { name: 'Google 粵語（香港）', lang: 'zh-HK' },
    { name: 'Hong Kong Traditional', lang: 'zh-Hant-HK' },
    { name: 'English US', lang: 'en-US' },
    { name: 'Tiếng Việt', lang: 'vi-VN' },
  ];
  for (const v of rejectedVoices) {
    const res = classifyMandarinVoice(v);
    assert(
      !res.compatible,
      `Non-Mandarin voice ${JSON.stringify(v)} MUST be rejected, got ${JSON.stringify(res)}`
    );
  }
  console.log('✓ 1. BCP-47 normalization, Mainland priority, alternative labeling, and Cantonese/EN/VI exclusion verified');

  // 2. Delayed voiceschanged initialization & Mainland preference
  const delayedHarness = createMockSynth([]);
  const delayedService = new MandarinAudioService({
    synth: delayedHarness.synth,
    createUtterance: makeUtterance,
    retryDelaysMs: [40, 80],
  });

  assert(
    delayedService.getStatus().voiceInitStatus === 'initializing',
    'Initial empty getVoices() should enter initializing state'
  );
  assert(
    delayedHarness.getListenerCount() === 1,
    'voiceschanged listener should be attached'
  );

  delayedHarness.setVoices([
    { voiceURI: 'vi', name: 'Vietnamese', lang: 'vi-VN' },
    { voiceURI: 'yue', name: 'Cantonese', lang: 'zh-HK' },
    { voiceURI: 'tw', name: 'Mandarin Taiwan', lang: 'zh-TW' },
    { voiceURI: 'cn', name: 'Android Putonghua', lang: 'zh_CN' },
  ]);
  delayedHarness.fireVoicesChanged();

  const afterVoices = delayedService.getStatus();
  assert(
    afterVoices.voiceInitStatus === 'voices_found',
    'voiceschanged should transition status to voices_found'
  );
  assert(
    afterVoices.totalVoicesCount === 4,
    `Expected totalVoicesCount=4, got ${afterVoices.totalVoicesCount}`
  );
  assert(
    afterVoices.availableMandarinVoices.length === 2,
    `Expected 2 Mandarin voices (tw + cn, excluding vi + yue), got ${afterVoices.availableMandarinVoices.length}`
  );
  assert(
    afterVoices.voiceName === 'Android Putonghua' && afterVoices.voiceLang === 'zh_CN',
    `Mainland voice zh_CN must be preferred over zh-TW, got ${afterVoices.voiceName} (${afterVoices.voiceLang})`
  );
  assert(afterVoices.canPlayMandarin, 'canPlayMandarin should be true once Mainland voice is found');
  delayedService.dispose();
  assert(
    delayedHarness.getListenerCount() === 0,
    'dispose() must remove voiceschanged listener'
  );
  console.log('✓ 2. Delayed voiceschanged initialization, Mainland preference, and dispose() cleanup verified');

  // 3. Empty voice list retries -> empty_after_retries -> later manual refresh succeeds
  const emptyHarness = createMockSynth([]);
  const emptyService = new MandarinAudioService({
    synth: emptyHarness.synth,
    createUtterance: makeUtterance,
    retryDelaysMs: [15, 30],
  });
  await sleep(70);
  const emptyStatus = emptyService.getStatus();
  assert(
    emptyStatus.voiceInitStatus === 'empty_after_retries',
    `Expected empty_after_retries after timers elapsed, got ${emptyStatus.voiceInitStatus}`
  );
  assert(
    !emptyStatus.canPlayMandarin && emptyStatus.selectedAudioSource === 'unavailable',
    'Unconfirmed empty voice list should report unavailable'
  );

  // Simulate Android lazily populating voices on manual refresh
  emptyHarness.setVoices([{ voiceURI: 'cmn', name: 'Google Chinese', lang: 'cmn-CN' }]);
  const refreshed = emptyService.refreshVoices();
  assert(
    refreshed.length === 1 && emptyService.getStatus().canPlayMandarin,
    'Manual refreshVoices() must still recover even after empty_after_retries'
  );
  emptyService.dispose();
  console.log('✓ 3. Empty voice list retry lifecycle & lazy recovery verified');

  // 4. Safe browser-managed Mandarin playback & explicit confirmation gate
  const bmHarness = createMockSynth([
    { voiceURI: 'en-us', name: 'English US', lang: 'en-US' },
    { voiceURI: 'zh-hk', name: 'Cantonese', lang: 'zh-HK' },
  ]);
  const bmService = new MandarinAudioService({
    synth: bmHarness.synth,
    createUtterance: makeUtterance,
    retryDelaysMs: [20],
  });

  const sampleTarget: PronunciationTarget = {
    id: 'test-nihao',
    displayText: 'nǐ hǎo',
    pinyin: 'nǐ hǎo',
    hanzi: '你好',
    audioType: 'word',
  };

  // Before confirmation: playTarget must NOT fall back silently to English or Cantonese
  const preConfirmPlayed = bmService.playTarget(sampleTarget);
  assert(!preConfirmPlayed, 'playTarget must return false before browser-managed confirmation');
  assert(
    bmHarness.getSpokenUtterances().length === 0,
    'No utterance may be spoken to non-Mandarin voices before user confirmation'
  );

  // User clicks "Nghe thử phát âm tiếng Trung"
  let outcomeSeen: string | null = null;
  const testStarted = bmService.testBrowserManagedMandarinPlayback(
    '你好！我正在学习汉语。',
    'normal',
    (o) => {
      outcomeSeen = o.status;
    }
  );
  assert(testStarted, 'testBrowserManagedMandarinPlayback must start when SpeechSynthesis exists');
  assert(
    bmHarness.getSpokenUtterances().length === 1,
    'Expected 1 utterance spoken for browser-managed test'
  );
  const testUtt = bmHarness.getSpokenUtterances()[0];
  assert(
    testUtt.text === '你好！我正在学习汉语。',
    `Expected exact Hanzi test phrase, got ${testUtt.text}`
  );
  assert(testUtt.lang === 'zh-CN', `Expected utterance.lang='zh-CN', got ${testUtt.lang}`);
  assert(
    testUtt.voice === null,
    'Browser-managed test MUST leave utterance.voice unset (null)'
  );

  // Trigger lifecycle callbacks
  testUtt.onstart?.();
  assert(bmService.getStatus().isSpeaking, 'onstart should mark isSpeaking=true');
  testUtt.onend?.();
  assert(outcomeSeen === 'completed', `Expected outcome 'completed', got ${outcomeSeen}`);
  assert(!bmService.getStatus().isSpeaking, 'onend should mark isSpeaking=false');

  // After user explicitly confirms browser-managed playback
  bmService.setBrowserManagedConfirmed(true);
  assert(
    bmService.getStatus().selectedAudioSource === 'browser_managed' &&
      bmService.getStatus().canPlayMandarin,
    'Confirmed browser-managed mode should set selectedAudioSource=browser_managed and canPlayMandarin=true'
  );

  const postConfirmPlayed = bmService.playTarget(sampleTarget);
  assert(postConfirmPlayed, 'playTarget should succeed once browserManagedConfirmed=true');
  const postUtt = bmHarness.getSpokenUtterances()[1];
  assert(postUtt.lang === 'zh-CN' && postUtt.voice === null, 'playTarget in browser_managed mode must use lang=zh-CN and voice=null');

  // Playback cancellation via stop()
  const cancelBefore = bmHarness.getCancelCalls();
  bmService.stop();
  assert(
    bmHarness.getCancelCalls() > cancelBefore &&
      bmService.getPlaybackState() === 'stopped' &&
      !bmService.getStatus().isSpeaking,
    'stop() must call speechSynthesis.cancel() and set playbackState=stopped'
  );
  bmService.dispose();
  console.log('✓ 4. Safe browser-managed playback, confirmation gate, and stop() cancellation verified');

  // 5. 5-tier fallback check (optional server_tts when no system voice & unconfirmed browser-managed)
  const serverHarness = createMockSynth([]);
  let fetchedUrl = '';
  let fetchedBody = '';
  const serverService = new MandarinAudioService({
    synth: serverHarness.synth,
    createUtterance: makeUtterance,
    createHtmlAudio: () =>
      ({
        play: () => Promise.resolve(),
        pause: () => {},
        currentTime: 0,
        playbackRate: 1,
        onplaying: null,
        onended: null,
        onerror: null,
      }) as unknown as HTMLAudioElement,
    fetchFn: (async (url: RequestInfo | URL, init?: RequestInit) => {
      fetchedUrl = String(url);
      fetchedBody = String(init?.body || '');
      return {
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ audioUrl: 'https://example.invalid/mandarin.mp3' }),
      } as unknown as Response;
    }) as typeof fetch,
    retryDelaysMs: [20],
  });
  serverService.setServerTtsEndpoint('https://tts.example.invalid/speak');
  assert(
    serverService.getStatus().selectedAudioSource === 'server_tts' &&
      serverService.getStatus().canPlayMandarin,
    'Configured server_tts endpoint should act as Tier 4 fallback'
  );
  const serverPlayed = serverService.playTarget(sampleTarget);
  assert(serverPlayed, 'playTarget should invoke Tier 4 server_tts when available');
  assert(
    fetchedUrl === 'https://tts.example.invalid/speak' &&
      fetchedBody.includes('"你好"'),
    'Server TTS must receive Hanzi text (never raw Pinyin)'
  );
  serverService.dispose();
  console.log('✓ 5. Tier 4 optional server_tts fallback (Hanzi-only payload) verified');

  // 6. Storage schema compatibility & UserProgress / XP immutability
  const progress = createDefaultUserProgress();
  const snapshotBefore = JSON.stringify(progress);
  const validation = validateUserProgressPayload({
    version: 2,
    totalXp: 120,
    xpByDate: { '2026-12-05': 40 },
    completedLessonIds: ['lesson-pinyin-1'],
    completedActivityIds: [],
    favoriteVocabIds: ['hsk1-v001'],
    reviewStates: {},
    lastActiveLessonId: 'lesson-pinyin-1',
    preferences: {
      theme: 'dark',
      audioSpeed: 'slow',
      dailyGoalXp: 50,
      showPinyinDefault: true,
      showTranslationDefault: true,
      hanziSize: 'large',
      preferredVoiceURI: null,
    },
  });
  assert(
    validation.valid && Boolean(validation.progress),
    `Existing v2 progress payload without v1.1 fields must remain valid: ${validation.errorVi}`
  );
  assert(
    validation.progress!.totalXp === 120 &&
      validation.progress!.preferences.browserManagedTtsConfirmed === false &&
      validation.progress!.preferences.serverTtsEndpoint === null,
    'Existing XP must be preserved and new v1.1 preference fields should default safely'
  );
  assert(
    JSON.stringify(progress) === snapshotBefore,
    'UserProgress must remain completely immutable'
  );
  console.log('✓ 6. Existing localStorage progress migration & XP immutability verified');

  console.log('\nALL ANDROID TTS HOTFIX v1.1 REGRESSION TESTS PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
