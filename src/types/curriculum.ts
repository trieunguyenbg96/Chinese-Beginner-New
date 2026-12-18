export type LevelId = 'pinyin-0' | 'hsk-1' | 'hsk-2' | 'hsk-3';

export type VocabularyLevelTag = LevelId | 'essential';

export type VocabularyCategoryGroup =
  | 'hsk1_official'
  | 'supplementary'
  | 'essential_chinese';

export type EssentialCategoryId =
  | 'greetings_farewells'
  | 'daily_communication'
  | 'time_routine'
  | 'dining_restaurant'
  | 'shopping_prices'
  | 'directions_transport'
  | 'emotions_care';

export interface EssentialChineseCategory {
  id: EssentialCategoryId;
  order: number;
  titleVi: string;
  shortTitleVi: string;
  hanziBadge: string;
  descriptionVi: string;
}

export type NavigationTab =
  | 'dashboard'
  | 'curriculum'
  | 'pinyin'
  | 'vocabulary'
  | 'review'
  | 'sentences'
  | 'conversations'
  | 'assessments'
  | 'hanzi'
  | 'settings';

export interface Level {
  id: LevelId;
  code: string;
  titleVi: string;
  subtitleVi: string;
  targetWordsCumulative: number;
  status: 'starter' | 'complete' | 'in_development';
  descriptionVi: string;
  outlineTopicsVi: string[];
}

export type AudioTargetType =
  | 'initial'
  | 'final'
  | 'syllable'
  | 'word'
  | 'phrase'
  | 'sentence';

export type AudioPlaybackState =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'stopped'
  | 'unavailable'
  | 'error';

export type AudioPlaybackMode = 'auto' | 'static_first' | 'native_tts';

export type AudioSourcePriority =
  | 'cached_static'
  | 'hosted_static'
  | 'recorded'
  | 'system_mandarin_voice'
  | 'browser_managed'
  | 'server_tts'
  | 'sample_fallback'
  | 'unavailable';

export type AudioCurriculumGroup =
  | 'pinyin'
  | 'hsk1'
  | 'essential'
  | 'dialogues'
  | 'sentences'
  | 'hsk2'
  | 'hsk3';

export interface AudioManifestEntry {
  id: string;
  curriculum: AudioCurriculumGroup;
  audioType: AudioTargetType;
  hanzi: string;
  pinyin: string;
  path: string; // Public relative path, e.g. /audio/hsk1/voc-hsk1-01.mp3
  format: 'mp3';
  bitrateKbps?: number;
  durationMs?: number;
  sizeBytes: number;
  sha256?: string;
  version: string;
  sourceIds?: string[]; // Deduplicated curriculum item IDs sharing this canonical audio
}

export interface AudioManifest {
  schemaVersion: number;
  version: string;
  generatedAt: string;
  basePath: string;
  expectedTotalItems: number;
  expectedUniqueTexts: number;
  availableCount: number;
  missingCount: number;
  totalSizeBytes: number;
  coverageByCurriculum: Record<
    AudioCurriculumGroup,
    {
      expectedItems: number;
      expectedUnique: number;
      available: number;
      missing: number;
    }
  >;
  entries: Record<string, AudioManifestEntry>;
  textIndex: Record<string, string>; // Normalized Hanzi -> canonical manifest entry ID
}

export interface AudioLatencyMetrics {
  source: AudioSourcePriority;
  startupLatencyMs: number;
  cacheHit: boolean;
  measuredAtIso: string;
  targetId?: string;
}

export interface AudioCacheStats {
  version: string;
  cacheStorageSupported: boolean;
  memoryEntryCount: number;
  memoryBytes: number;
  persistentEntryCount: number;
  persistentBytes: number;
  totalUniqueEntries: number;
  totalEstimatedBytes: number;
  hits: number;
  misses: number;
}

export type AudioDiagnosticStatus =
  | 'not_run'
  | 'pass'
  | 'warn'
  | 'fail'
  | 'info';

export interface AudioDiagnosticCheckItem {
  id: string;
  labelVi: string;
  status: AudioDiagnosticStatus;
  detailVi: string;
}

export interface AudioDiagnosticsReport {
  executedAtIso: string;
  engineVersion: string;
  audioMode: AudioPlaybackMode;
  activeSource: AudioSourcePriority;
  browserVi: string;
  osVi: string;
  checks: AudioDiagnosticCheckItem[];
  mandarinVoiceCount: number;
  totalVoiceCount: number;
  manifestLoaded: boolean;
  manifestVersion: string | null;
  manifestAvailableCount: number;
  manifestExpectedCount: number;
  networkProbeStatus: number | null;
  networkProbeMimeType: string | null;
  lastStartupLatencyMs: number | null;
  lastErrorVi: string | null;
}

export type VoiceInitStatus =
  | 'unsupported'
  | 'initializing'
  | 'voices_found'
  | 'empty_after_retries';

export type MandarinVoiceQuality = 'mainland_mandarin' | 'other_mandarin';

export interface PronunciationTarget {
  id: string;
  displayText: string;
  pinyin: string;
  spokenPinyin?: string;
  hanzi: string;
  meaningVi?: string;
  audioType: AudioTargetType;
  audioAsset?: string;
  isSampleFallback?: boolean;
  fallbackLabelVi?: string;
  tone?: 1 | 2 | 3 | 4 | 5;
  unavailableReasonVi?: string;
}

export interface MinimalPairComparisonItem {
  id: string;
  labelVi: string;
  first: PronunciationTarget;
  second: PronunciationTarget;
}

export interface LessonExample {
  hanzi: string;
  pinyin: string;
  contextualPinyin?: string;
  meaningVi: string;
  noteVi?: string;
  audioTypeLabelVi?: string; // e.g. 'Nghe từ mẫu' vs 'Nghe cụm từ ngữ cảnh'
  targets?: PronunciationTarget[];
}

export interface LessonSection {
  headingVi: string;
  bodyVi: string;
  examples?: LessonExample[];
}

export interface Lesson {
  id: string;
  legacyAliasId?: string;
  levelId: LevelId;
  order: number;
  titleVi: string;
  subtitleVi: string;
  status: 'available' | 'in_development';
  objectivesVi: string[];
  sections: LessonSection[];
  vocabIds: string[];
  exerciseIds: string[];
  commonMistakesVi?: string[];
  summaryVi?: string;
  completionCriteriaVi?: string;
}

export interface VocabExample {
  hanzi: string;
  pinyin: string;
  spokenPinyin?: string;
  meaningVi: string;
  segments?: PronunciationTarget[];
  alignedTokens?: AlignedSpeechToken[];
}

export interface WordFormationPart {
  morpheme: string;
  pinyin: string;
  meaningVi: string;
}

export interface WordFormationNote {
  components: WordFormationPart[];
  explanationVi: string;
  isLiteral: boolean;
}

export interface VocabularyItem {
  id: string;
  level: VocabularyLevelTag;
  topic: string;
  hanzi: string;
  pinyin: string;
  spokenPinyin?: string;
  pinyinSearchable?: string;
  meaningVi: string;
  partOfSpeech: string;
  examples: VocabExample[];
  wordFormation?: WordFormationNote;
  usageNoteVi?: string;
  audioAsset?: string;
  isOfficialHsk1?: boolean;
  lessonId?: string;
  vocabularyCategory?: VocabularyCategoryGroup;
  isEssentialChinese?: boolean;
  essentialCategories?: EssentialCategoryId[];
  alignedTokens?: AlignedSpeechToken[];
}

export interface PinyinItem {
  id: string;
  symbol: string;
  category:
    | 'initial'
    | 'zero_initial'
    | 'final'
    | 'syllable'
    | 'tone'
    | 'sandhi'
    | 'spelling_rule'
    | 'minimal_pair';
  groupVi: string;
  ipa: string;
  exampleHanzi: string;
  examplePinyin: string;
  lexicalPinyin?: string;
  contextualPinyin?: string;
  meaningVi: string;
  articulationVi: string;
  cautionVi: string;
  audioText: string;
  isolatedAudioAsset?: string; // Only if verified isolated recording exists; otherwise marked unavailable
  sampleSyllableHanzi?: string;
  sampleSyllablePinyin?: string;
  subTargets?: PronunciationTarget[];
  exampleTargets?: PronunciationTarget[];
  minimalPairs?: MinimalPairComparisonItem[];
}

export interface SyllableCombo {
  initial: string;
  final: string;
  writtenPinyin: string;
  pinyinTone1: string;
  hanzi: string;
  meaningVi: string;
  spellingNoteVi?: string;
  toneVariants?: PronunciationTarget[];
}

export interface AlignedSpeechToken {
  id: string;
  hanzi: string;
  pinyin: string; // Dictionary Pinyin (preserved without rewriting tone sandhi)
  displayPinyin?: string; // Sentence-cased display version of dictionary Pinyin
  spokenPinyin?: string; // Actual contextual pronunciation when tone sandhi applies
  meaningVi?: string; // Validated Vietnamese meaning from existing dataset
  audioText?: string; // Authentic Hanzi text for AudioService playback
  vocabId?: string; // Optional reference to HSK1_VOCABULARY item ID
  type: 'word' | 'punctuation';
}

export interface AlignedSentenceResult {
  tokens: AlignedSpeechToken[];
  aligned: boolean;
  unresolvedReason?: string;
}

export interface DialogueTurn {
  id: string;
  speakerVi: string;
  speakerRole: 'A' | 'B';
  hanzi: string;
  pinyin: string;
  contextualPinyin?: string;
  meaningVi: string;
  grammarNoteVi?: string;
  segments?: PronunciationTarget[];
  alignedTokens?: AlignedSpeechToken[];
}

export interface ComprehensionQuestion {
  id: string;
  questionVi: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface RolePlayPrompt {
  id: string;
  scenarioVi: string;
  targetVi: string;
  suggestedHanzi: string;
  suggestedPinyin: string;
  segments?: PronunciationTarget[];
  alignedTokens?: AlignedSpeechToken[];
}

export interface Dialogue {
  id: string;
  level: LevelId;
  titleVi: string;
  situationVi: string;
  turns: DialogueTurn[];
  questions: ComprehensionQuestion[];
  rolePlayPrompts: RolePlayPrompt[];
  lessonId?: string;
  vocabIds?: string[];
  supplementaryTerms?: { hanzi: string; pinyin: string; meaningVi: string }[];
}

export type ExerciseType =
  | 'sentence_order'
  | 'meaning_match'
  | 'pinyin_recognition'
  | 'listening_meaning'
  | 'tone_sandhi'
  | 'minimal_pair'
  | 'tone_identification'
  | 'grammar_choice';

export interface Exercise {
  id: string;
  level: LevelId;
  lessonId?: string;
  type: ExerciseType;
  promptVi: string;
  hanziContext?: string;
  pinyinContext?: string;
  audioText?: string;
  requiresVerifiedAudio?: boolean;
  isAudioDependent?: boolean;
  tokens?: string[];
  options?: string[];
  acceptedAnswers: string[];
  explanationVi: string;
  grammarPatternVi?: string;
}

export interface HanziComponentItem {
  id: string;
  character: string;
  strokes: number;
  pinyin: string;
  meaningVi: string;
  roleType:
    | 'dictionary_radical'
    | 'semantic_component'
    | 'phonetic_component'
    | 'both_radical_and_semantic';
  explanationVi: string;
  exampleCharacters: {
    hanzi: string;
    pinyin: string;
    meaningVi: string;
    breakdownVi: string;
  }[];
}

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export interface ReviewState {
  itemId: string;
  itemType: 'vocab' | 'exercise';
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  dueDateIso: string; // YYYY-MM-DD in local calendar date
  lastReviewedIso: string;
  lastRating?: ReviewRating;
  revision?: number;
  updatedAt?: string;
  historyCount?: number;
}

export interface XpEventRecord {
  id: string;
  xp: number;
  dateIso: string; // Local YYYY-MM-DD
  recordedAt: string; // ISO timestamp
  source?: 'lesson' | 'review' | 'assessment' | 'activity' | 'legacy_migration';
}

export type MasteryStatus = 'unseen' | 'learned' | 'mastered';

export type AudioSpeed = 'normal' | 'slow';

export interface UserPreferences {
  audioSpeed: AudioSpeed;
  audioMode?: AudioPlaybackMode;
  dailyGoalXp: number;
  showPinyinDefault: boolean;
  showTranslationDefault: boolean;
  hanziSize: 'normal' | 'large';
  theme: 'light' | 'dark';
  preferredVoiceURI?: string | null;
  showPronunciationIcons?: boolean;
  autoplayNewVocab?: boolean;
  browserManagedTtsConfirmed?: boolean;
  serverTtsEndpoint?: string | null;
}

export type AssessmentQuestionCategory =
  | 'listening'
  | 'vocabulary'
  | 'pinyin'
  | 'reading'
  | 'grammar'
  | 'sentence_construction';

export interface AssessmentQuestion {
  id: string;
  category: AssessmentQuestionCategory;
  promptVi: string;
  hanziContext?: string;
  pinyinContext?: string;
  audioText?: string;
  options?: string[];
  tokens?: string[];
  acceptedAnswers: string[];
  explanationVi: string;
  relatedVocabIds: string[];
  recommendedLessonId?: string;
}

export interface PracticeAssessment {
  id: string;
  level?: LevelId;
  order?: number;
  titleVi: string;
  subtitleVi: string;
  descriptionVi: string;
  scopeVi?: string;
  estimatedMinutes: number;
  passScorePercent: number;
  disclaimerVi: string;
  questions: AssessmentQuestion[];
}

export interface AssessmentRecord {
  assessmentId: string;
  attempts: number;
  bestScorePercent: number;
  lastScorePercent: number;
  passed: boolean;
  lastCompletedIso: string;
  weakVocabIds: string[];
}

export interface UserProgress {
  version: number;
  completedLessonIds: string[];
  completedActivityIds: string[]; // Ensures idempotent XP award
  favoriteVocabIds: string[];
  reviewStates: Record<string, ReviewState>;
  xpByDate: Record<string, number>; // YYYY-MM-DD -> earned XP
  totalXp: number;
  lastActiveLessonId: string;
  preferences: UserPreferences;
  migratedFromVersion?: number;
  assessmentRecords?: Record<string, AssessmentRecord>;
  // Optional Phase 03 sync metadata (backward-compatible with v1/v2 LocalStorage)
  xpEvents?: Record<string, XpEventRecord>;
  favoriteUpdatedAt?: Record<string, string>;
  favoriteRemovedAt?: Record<string, string>;
  preferencesUpdatedAt?: string;
}

