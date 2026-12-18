/**
 * Deterministic Audio Catalog Builder (Universal Audio Engine 2.0)
 *
 * Scans the entire Chinese Beginner curriculum (Pinyin, HSK 1, Essential Chinese,
 * Dialogues, Sentences, and future HSK 2/3) to compute:
 * - Stable, deterministic audio IDs (NEVER based on volatile array indices)
 * - Canonical `public/audio/{curriculum}/{id}.mp3` paths
 * - Deduplicated unique spoken Hanzi inventory (sharing one MP3 across repeated texts)
 * - Exact curriculum coverage & storage budget estimates
 */

import { CURRICULUM_LESSONS } from '../data/curriculumData';
import { DIALOGUES, SENTENCE_EXERCISES } from '../data/exercisesAndDialoguesData';
import { PINYIN_ITEMS, VALID_SYLLABLE_COMBOS } from '../data/pinyinData';
import {
  ESSENTIAL_CHINESE_NEW_ENTRIES,
  OFFICIAL_HSK1_VOCABULARY,
  SUPPLEMENTARY_HSK1_VOCABULARY,
} from '../data/vocabData';
import { normalizeSpokenHanziKey } from '../services/audioManifestService';
import { AudioCurriculumGroup, AudioTargetType } from '../types/curriculum';

const CJK_REGEX = /[\u4e00-\u9fff]/;

export interface RawCurriculumAudioItem {
  sourceId: string;
  curriculum: AudioCurriculumGroup;
  audioType: AudioTargetType;
  hanzi: string;
  pinyin: string;
}

export interface CanonicalAudioAssetSpec {
  id: string;
  curriculum: AudioCurriculumGroup;
  audioType: AudioTargetType;
  hanzi: string;
  normalizedHanzi: string;
  pinyin: string;
  relativePath: string; // e.g. /audio/hsk1/voc-hsk1-01.mp3
  diskRelativePath: string; // e.g. public/audio/hsk1/voc-hsk1-01.mp3
  sourceIds: string[];
  estimatedDurationSec: number;
}

export interface AudioCatalogSummary {
  totalRawItems: number;
  uniqueAssets: CanonicalAudioAssetSpec[];
  deduplicatedSavedCount: number;
  byCurriculum: Record<
    AudioCurriculumGroup,
    {
      rawItems: number;
      uniqueCanonical: number;
    }
  >;
  estimatedTotalDurationSec: number;
  estimatedSizeBytes48kbps: number;
  estimatedSizeBytes64kbps: number;
}

/**
 * Deterministic FNV-1a 32-bit hex hash (8 chars) for stable content-derived IDs
 * when an example sentence does not carry its own explicit ID.
 */
export function stableHash8(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function sanitizeAudioSlug(rawId: string): string {
  return rawId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Estimates spoken Mandarin audio duration in seconds from Hanzi character count
 * (used strictly for storage/bandwidth capacity planning, never faking audio duration).
 */
export function estimateSpokenDurationSec(hanzi: string, audioType: AudioTargetType): number {
  const cjkCount = (hanzi.match(/[\u4e00-\u9fff]/g) || []).length;
  if (audioType === 'initial' || audioType === 'final' || audioType === 'syllable') {
    return 0.9;
  }
  if (cjkCount <= 1) return 1.0;
  if (cjkCount <= 2) return 1.3;
  if (cjkCount <= 4) return 1.8;
  return Math.min(10, Math.round((0.8 + cjkCount * 0.34) * 10) / 10);
}

const CURRICULUM_PRIORITY: Record<AudioCurriculumGroup, number> = {
  pinyin: 1,
  hsk1: 2,
  essential: 3,
  sentences: 4,
  dialogues: 5,
  hsk2: 6,
  hsk3: 7,
};

export function collectCurriculumAudioItems(): RawCurriculumAudioItem[] {
  const raw: RawCurriculumAudioItem[] = [];

  const pushIfValid = (item: RawCurriculumAudioItem) => {
    const cleanHanzi = (item.hanzi || '').trim();
    if (!cleanHanzi || !CJK_REGEX.test(cleanHanzi)) return;
    raw.push({
      ...item,
      hanzi: cleanHanzi,
      pinyin: (item.pinyin || '').trim(),
    });
  };

  // 1. Level 0 — Hanyu Pinyin
  for (const item of PINYIN_ITEMS) {
    if (item.sampleSyllableHanzi) {
      pushIfValid({
        sourceId: `py-${sanitizeAudioSlug(item.id)}-sample`,
        curriculum: 'pinyin',
        audioType: 'syllable',
        hanzi: item.sampleSyllableHanzi,
        pinyin: item.sampleSyllablePinyin || item.symbol,
      });
    }
    if (item.audioText) {
      pushIfValid({
        sourceId: `py-${sanitizeAudioSlug(item.id)}-audio`,
        curriculum: 'pinyin',
        audioType: 'word',
        hanzi: item.audioText,
        pinyin: item.examplePinyin || item.symbol,
      });
    }
    for (const sub of item.subTargets || []) {
      pushIfValid({
        sourceId: `py-${sanitizeAudioSlug(sub.id)}`,
        curriculum: 'pinyin',
        audioType: sub.audioType,
        hanzi: sub.hanzi,
        pinyin: sub.pinyin,
      });
    }
    for (const ex of item.exampleTargets || []) {
      pushIfValid({
        sourceId: `py-${sanitizeAudioSlug(ex.id)}`,
        curriculum: 'pinyin',
        audioType: ex.audioType,
        hanzi: ex.hanzi,
        pinyin: ex.pinyin,
      });
    }
  }

  for (const combo of VALID_SYLLABLE_COMBOS) {
    const comboKey = sanitizeAudioSlug(combo.writtenPinyin);
    pushIfValid({
      sourceId: `py-syl-${comboKey}`,
      curriculum: 'pinyin',
      audioType: 'syllable',
      hanzi: combo.hanzi,
      pinyin: combo.pinyinTone1,
    });
    for (const variant of combo.toneVariants || []) {
      pushIfValid({
        sourceId: `py-${sanitizeAudioSlug(variant.id)}`,
        curriculum: 'pinyin',
        audioType: variant.audioType,
        hanzi: variant.hanzi,
        pinyin: variant.pinyin,
      });
    }
  }

  // 2. HSK 1 Vocabulary (150 official + 3 supplementary) & examples
  for (const vocab of [...OFFICIAL_HSK1_VOCABULARY, ...SUPPLEMENTARY_HSK1_VOCABULARY]) {
    const baseId = `voc-${sanitizeAudioSlug(vocab.id)}`;
    pushIfValid({
      sourceId: baseId,
      curriculum: 'hsk1',
      audioType: 'word',
      hanzi: vocab.hanzi,
      pinyin: vocab.pinyin,
    });
    for (const ex of vocab.examples || []) {
      const exHash = stableHash8(normalizeSpokenHanziKey(ex.hanzi));
      pushIfValid({
        sourceId: `${baseId}-ex-${exHash}`,
        curriculum: 'hsk1',
        audioType: 'sentence',
        hanzi: ex.hanzi,
        pinyin: ex.pinyin,
      });
    }
  }

  // 3. Essential Chinese Expansion (105 words + 210 examples)
  for (const vocab of ESSENTIAL_CHINESE_NEW_ENTRIES) {
    const baseId = `voc-${sanitizeAudioSlug(vocab.id)}`;
    pushIfValid({
      sourceId: baseId,
      curriculum: 'essential',
      audioType: 'word',
      hanzi: vocab.hanzi,
      pinyin: vocab.pinyin,
    });
    for (const ex of vocab.examples || []) {
      const exHash = stableHash8(normalizeSpokenHanziKey(ex.hanzi));
      pushIfValid({
        sourceId: `${baseId}-ex-${exHash}`,
        curriculum: 'essential',
        audioType: 'sentence',
        hanzi: ex.hanzi,
        pinyin: ex.pinyin,
      });
    }
  }

  // 4. Sentence Builder Exercises (105 sentences)
  for (const ex of SENTENCE_EXERCISES) {
    const text = ex.audioText || ex.hanziContext || '';
    if (text) {
      pushIfValid({
        sourceId: `sent-${sanitizeAudioSlug(ex.id)}`,
        curriculum: 'sentences',
        audioType: 'sentence',
        hanzi: text,
        pinyin: ex.pinyinContext || '',
      });
    }
  }

  // 5. Conversations & Role-play Prompts (20 dialogues)
  for (const dlg of DIALOGUES) {
    const dlgSlug = sanitizeAudioSlug(dlg.id);
    for (const turn of dlg.turns) {
      pushIfValid({
        sourceId: `dlg-${dlgSlug}-${sanitizeAudioSlug(turn.id)}`,
        curriculum: 'dialogues',
        audioType: 'sentence',
        hanzi: turn.hanzi,
        pinyin: turn.pinyin,
      });
    }
    for (const prompt of dlg.rolePlayPrompts || []) {
      pushIfValid({
        sourceId: `dlg-${dlgSlug}-${sanitizeAudioSlug(prompt.id)}`,
        curriculum: 'dialogues',
        audioType: 'sentence',
        hanzi: prompt.suggestedHanzi,
        pinyin: prompt.suggestedPinyin,
      });
    }
  }

  // 6. Lesson Examples (Pinyin & HSK 1 lessons)
  for (const lesson of CURRICULUM_LESSONS) {
    if (lesson.status !== 'available') continue;
    const curriculum: AudioCurriculumGroup =
      lesson.levelId === 'pinyin-0'
        ? 'pinyin'
        : lesson.levelId === 'hsk-2'
        ? 'hsk2'
        : lesson.levelId === 'hsk-3'
        ? 'hsk3'
        : 'hsk1';
    const lessonSlug = sanitizeAudioSlug(lesson.id);

    for (const sec of lesson.sections || []) {
      for (const ex of sec.examples || []) {
        const exHash = stableHash8(normalizeSpokenHanziKey(ex.hanzi));
        pushIfValid({
          sourceId: `les-${lessonSlug}-${exHash}`,
          curriculum,
          audioType: ex.hanzi.length <= 3 ? 'word' : 'sentence',
          hanzi: ex.hanzi,
          pinyin: ex.pinyin,
        });
      }
    }
  }

  return raw;
}

/**
 * Builds the deduplicated canonical audio catalog across all curricula.
 * Guarantees stable IDs, zero duplicates, and accurate storage estimates.
 */
export function buildAudioCatalog(): AudioCatalogSummary {
  const rawItems = collectCurriculumAudioItems();

  const byCurriculum: AudioCatalogSummary['byCurriculum'] = {
    pinyin: { rawItems: 0, uniqueCanonical: 0 },
    hsk1: { rawItems: 0, uniqueCanonical: 0 },
    essential: { rawItems: 0, uniqueCanonical: 0 },
    dialogues: { rawItems: 0, uniqueCanonical: 0 },
    sentences: { rawItems: 0, uniqueCanonical: 0 },
    hsk2: { rawItems: 0, uniqueCanonical: 0 },
    hsk3: { rawItems: 0, uniqueCanonical: 0 },
  };

  // Deduplicate by normalized Hanzi text, keeping highest-priority curriculum canonical ID
  const canonicalByText = new Map<string, CanonicalAudioAssetSpec>();

  for (const item of rawItems) {
    byCurriculum[item.curriculum].rawItems += 1;
    const normKey = normalizeSpokenHanziKey(item.hanzi);
    if (!normKey) continue;

    const existing = canonicalByText.get(normKey);
    if (!existing) {
      const id = item.sourceId;
      canonicalByText.set(normKey, {
        id,
        curriculum: item.curriculum,
        audioType: item.audioType,
        hanzi: item.hanzi,
        normalizedHanzi: normKey,
        pinyin: item.pinyin,
        relativePath: `/audio/${item.curriculum}/${id}.mp3`,
        diskRelativePath: `public/audio/${item.curriculum}/${id}.mp3`,
        sourceIds: [item.sourceId],
        estimatedDurationSec: estimateSpokenDurationSec(item.hanzi, item.audioType),
      });
    } else {
      if (!existing.sourceIds.includes(item.sourceId)) {
        existing.sourceIds.push(item.sourceId);
      }
      // Prefer canonical placement in the more foundational curriculum group
      if (CURRICULUM_PRIORITY[item.curriculum] < CURRICULUM_PRIORITY[existing.curriculum]) {
        const nextId = item.sourceId;
        existing.id = nextId;
        existing.curriculum = item.curriculum;
        existing.relativePath = `/audio/${item.curriculum}/${nextId}.mp3`;
        existing.diskRelativePath = `public/audio/${item.curriculum}/${nextId}.mp3`;
      }
      if (!existing.pinyin && item.pinyin) {
        existing.pinyin = item.pinyin;
      }
    }
  }

  // Ensure canonical IDs are strictly unique even if two different texts somehow shared an ID
  const usedIds = new Set<string>();
  const uniqueAssets: CanonicalAudioAssetSpec[] = [];

  for (const spec of canonicalByText.values()) {
    let finalId = spec.id;
    if (usedIds.has(finalId)) {
      finalId = `${finalId}-${stableHash8(spec.normalizedHanzi)}`;
      spec.id = finalId;
      spec.relativePath = `/audio/${spec.curriculum}/${finalId}.mp3`;
      spec.diskRelativePath = `public/audio/${spec.curriculum}/${finalId}.mp3`;
    }
    usedIds.add(finalId);
    byCurriculum[spec.curriculum].uniqueCanonical += 1;
    uniqueAssets.push(spec);
  }

  uniqueAssets.sort((a, b) => {
    const pDiff = CURRICULUM_PRIORITY[a.curriculum] - CURRICULUM_PRIORITY[b.curriculum];
    if (pDiff !== 0) return pDiff;
    return a.id.localeCompare(b.id);
  });

  const estimatedTotalDurationSec = Math.round(
    uniqueAssets.reduce((sum, item) => sum + item.estimatedDurationSec, 0)
  );
  // 48 kbps = 6,000 bytes/sec; 64 kbps = 8,000 bytes/sec (+ ~400 bytes container/ID3 overhead per file)
  const overheadBytes = uniqueAssets.length * 400;
  const estimatedSizeBytes48kbps = estimatedTotalDurationSec * 6000 + overheadBytes;
  const estimatedSizeBytes64kbps = estimatedTotalDurationSec * 8000 + overheadBytes;

  return {
    totalRawItems: rawItems.length,
    uniqueAssets,
    deduplicatedSavedCount: Math.max(0, rawItems.length - uniqueAssets.length),
    byCurriculum,
    estimatedTotalDurationSec,
    estimatedSizeBytes48kbps,
    estimatedSizeBytes64kbps,
  };
}
