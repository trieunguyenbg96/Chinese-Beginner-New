/**
 * Reusable Audio Library Pipeline CLI (Universal Audio Engine 2.0)
 *
 * Capabilities:
 * - `--scan`     : Scans all curricula (Pinyin, HSK 1, Essential Chinese, Dialogues, Sentences, HSK 2/3)
 *                  and computes deduplicated canonical audio assets.
 * - `--validate` : Audits `public/audio/` for real, valid MP3 files (header magic bytes, non-empty size,
 *                  budget limits) and verifies zero dangling manifest links.
 * - `--manifest` : Generates/updates verified `public/audio/manifest.json` indexing ONLY real validated MP3 files.
 * - `--report`   : Prints coverage breakdown by curriculum + storage & bandwidth estimates.
 *
 * Strict Honesty & Security Rules:
 * - NEVER creates fake/empty/silent MP3 files.
 * - NEVER registers paid APIs or calls unofficial/scraping TTS endpoints.
 * - NEVER exposes API keys to frontend.
 * - Pluggable `AudioSynthesizerProvider` interface with controlled retries ready for verified licensed voices.
 *
 * Usage:
 *   npx tsx scripts/audioPipeline.ts --scan --manifest --validate --report
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildAudioCatalog,
  CanonicalAudioAssetSpec,
} from '../src/utils/audioCatalogBuilder';
import { validateAudioManifestPayload } from '../src/services/audioManifestService';
import {
  AudioCurriculumGroup,
  AudioManifest,
  AudioManifestEntry,
} from '../src/types/curriculum';

const WORKSPACE_ROOT = process.cwd();
const PUBLIC_AUDIO_DIR = path.join(WORKSPACE_ROOT, 'public', 'audio');
const MANIFEST_FILE_PATH = path.join(PUBLIC_AUDIO_DIR, 'manifest.json');
const MANIFEST_VERSION = '2.0.0';

const CURRICULUM_FOLDERS: AudioCurriculumGroup[] = [
  'pinyin',
  'hsk1',
  'essential',
  'dialogues',
  'sentences',
  'hsk2',
  'hsk3',
];

const MIN_VALID_MP3_BYTES = 512;
const MAX_SINGLE_FILE_BYTES = 2 * 1024 * 1024; // 2 MB guardrail per short clip
const GITHUB_SOFT_WARNING_BYTES = 80 * 1024 * 1024; // 80 MB repo hygiene guardrail

export interface Mp3ValidationResult {
  valid: boolean;
  sizeBytes: number;
  sha256?: string;
  reason?: string;
}

/**
 * Validates that a file on disk is a genuine non-empty MP3 binary
 * (starts with ID3v2 header `49 44 33` or valid MPEG audio frame sync `FF E0..FF`).
 */
export function validateMp3File(filePath: string): Mp3ValidationResult {
  if (!fs.existsSync(filePath)) {
    return { valid: false, sizeBytes: 0, reason: 'File does not exist' };
  }

  const stat = fs.statSync(filePath);
  if (!stat.isFile()) {
    return { valid: false, sizeBytes: 0, reason: 'Path is not a file' };
  }
  if (stat.size < MIN_VALID_MP3_BYTES) {
    return {
      valid: false,
      sizeBytes: stat.size,
      reason: `File too small (${stat.size} bytes < ${MIN_VALID_MP3_BYTES} bytes); likely empty or corrupted`,
    };
  }
  if (stat.size > MAX_SINGLE_FILE_BYTES) {
    return {
      valid: false,
      sizeBytes: stat.size,
      reason: `File exceeds single-clip budget (${stat.size} bytes)`,
    };
  }

  const buf = fs.readFileSync(filePath);
  const hasId3Header =
    buf.length >= 3 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
  const hasMpegFrameSync =
    buf.length >= 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;

  if (!hasId3Header && !hasMpegFrameSync) {
    return {
      valid: false,
      sizeBytes: stat.size,
      reason: 'Missing valid MP3 header (ID3 tag or MPEG frame sync)',
    };
  }

  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  return { valid: true, sizeBytes: stat.size, sha256 };
}

/**
 * Pluggable synthesizer provider interface for future verified/licensed Mandarin audio generation
 * (e.g., studio voice actor ingest, Azure/Google Cloud Neural TTS run offline by project owner).
 */
export interface AudioSynthesizerProvider {
  readonly name: string;
  synthesizeMp3(spec: CanonicalAudioAssetSpec): Promise<Buffer>;
}

/**
 * Incremental generator with controlled retry + backoff (only invoked when an explicit
 * verified provider is passed programmatically; never auto-invokes paid/unofficial APIs).
 */
export async function generateMissingWithProvider(
  missingSpecs: CanonicalAudioAssetSpec[],
  provider: AudioSynthesizerProvider,
  options: { maxRetries?: number; delayMs?: number } = {}
): Promise<{ generated: number; failed: { id: string; error: string }[] }> {
  const maxRetries = options.maxRetries ?? 2;
  const delayMs = options.delayMs ?? 250;
  let generated = 0;
  const failed: { id: string; error: string }[] = [];

  for (const spec of missingSpecs) {
    const absPath = path.join(WORKSPACE_ROOT, spec.diskRelativePath);
    if (fs.existsSync(absPath) && validateMp3File(absPath).valid) {
      continue; // Incremental skip
    }

    let ok = false;
    let lastErr = '';
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        const audioBuf = await provider.synthesizeMp3(spec);
        fs.mkdirSync(path.dirname(absPath), { recursive: true });
        fs.writeFileSync(absPath, audioBuf);
        const check = validateMp3File(absPath);
        if (!check.valid) {
          fs.unlinkSync(absPath);
          throw new Error(check.reason || 'Generated MP3 failed validation');
        }
        generated += 1;
        ok = true;
        break;
      } catch (err) {
        lastErr = err instanceof Error ? err.message : String(err);
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, delayMs * (attempt + 1)));
        }
      }
    }

    if (!ok) {
      failed.push({ id: spec.id, error: lastErr });
    }
  }

  return { generated, failed };
}

export function buildVerifiedManifestFromDisk(): {
  manifest: AudioManifest;
  catalog: ReturnType<typeof buildAudioCatalog>;
  invalidFilesOnDisk: { path: string; reason: string }[];
  missingAssets: CanonicalAudioAssetSpec[];
} {
  const catalog = buildAudioCatalog();
  const entries: Record<string, AudioManifestEntry> = {};
  const textIndex: Record<string, string> = {};
  const invalidFilesOnDisk: { path: string; reason: string }[] = [];
  const missingAssets: CanonicalAudioAssetSpec[] = [];

  const coverageByCurriculum: AudioManifest['coverageByCurriculum'] = {
    pinyin: {
      expectedItems: catalog.byCurriculum.pinyin.rawItems,
      expectedUnique: catalog.byCurriculum.pinyin.uniqueCanonical,
      available: 0,
      missing: 0,
    },
    hsk1: {
      expectedItems: catalog.byCurriculum.hsk1.rawItems,
      expectedUnique: catalog.byCurriculum.hsk1.uniqueCanonical,
      available: 0,
      missing: 0,
    },
    essential: {
      expectedItems: catalog.byCurriculum.essential.rawItems,
      expectedUnique: catalog.byCurriculum.essential.uniqueCanonical,
      available: 0,
      missing: 0,
    },
    dialogues: {
      expectedItems: catalog.byCurriculum.dialogues.rawItems,
      expectedUnique: catalog.byCurriculum.dialogues.uniqueCanonical,
      available: 0,
      missing: 0,
    },
    sentences: {
      expectedItems: catalog.byCurriculum.sentences.rawItems,
      expectedUnique: catalog.byCurriculum.sentences.uniqueCanonical,
      available: 0,
      missing: 0,
    },
    hsk2: {
      expectedItems: catalog.byCurriculum.hsk2.rawItems,
      expectedUnique: catalog.byCurriculum.hsk2.uniqueCanonical,
      available: 0,
      missing: 0,
    },
    hsk3: {
      expectedItems: catalog.byCurriculum.hsk3.rawItems,
      expectedUnique: catalog.byCurriculum.hsk3.uniqueCanonical,
      available: 0,
      missing: 0,
    },
  };

  let totalSizeBytes = 0;

  for (const spec of catalog.uniqueAssets) {
    const absPath = path.join(WORKSPACE_ROOT, spec.diskRelativePath);
    if (!fs.existsSync(absPath)) {
      missingAssets.push(spec);
      coverageByCurriculum[spec.curriculum].missing += 1;
      continue;
    }

    const check = validateMp3File(absPath);
    if (!check.valid) {
      invalidFilesOnDisk.push({
        path: spec.diskRelativePath,
        reason: check.reason || 'Invalid MP3',
      });
      missingAssets.push(spec);
      coverageByCurriculum[spec.curriculum].missing += 1;
      continue;
    }

    entries[spec.id] = {
      id: spec.id,
      curriculum: spec.curriculum,
      audioType: spec.audioType,
      hanzi: spec.hanzi,
      pinyin: spec.pinyin,
      path: spec.relativePath,
      format: 'mp3',
      bitrateKbps: 48,
      durationMs: Math.round(spec.estimatedDurationSec * 1000),
      sizeBytes: check.sizeBytes,
      sha256: check.sha256,
      version: MANIFEST_VERSION,
      sourceIds: spec.sourceIds,
    };
    textIndex[spec.normalizedHanzi] = spec.id;
    coverageByCurriculum[spec.curriculum].available += 1;
    totalSizeBytes += check.sizeBytes;
  }

  const availableCount = Object.keys(entries).length;
  const manifest: AudioManifest = {
    schemaVersion: 2,
    version: MANIFEST_VERSION,
    generatedAt: new Date().toISOString(),
    basePath: '/audio',
    expectedTotalItems: catalog.totalRawItems,
    expectedUniqueTexts: catalog.uniqueAssets.length,
    availableCount,
    missingCount: Math.max(0, catalog.uniqueAssets.length - availableCount),
    totalSizeBytes,
    coverageByCurriculum,
    entries,
    textIndex,
  };

  return { manifest, catalog, invalidFilesOnDisk, missingAssets };
}

function formatMB(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function runCli() {
  const args = new Set(process.argv.slice(2));
  const shouldWriteManifest = args.has('--manifest');
  const shouldValidate = args.has('--validate');
  const shouldReport = args.has('--report') || args.size === 0;

  const { manifest, catalog, invalidFilesOnDisk } = buildVerifiedManifestFromDisk();

  if (shouldWriteManifest) {
    fs.mkdirSync(PUBLIC_AUDIO_DIR, { recursive: true });
    for (const group of CURRICULUM_FOLDERS) {
      fs.mkdirSync(path.join(PUBLIC_AUDIO_DIR, group), { recursive: true });
    }
    fs.writeFileSync(
      MANIFEST_FILE_PATH,
      `${JSON.stringify(manifest, null, 2)}\n`,
      'utf8'
    );
    console.log(
      `✓ Wrote verified manifest to public/audio/manifest.json (${manifest.availableCount}/${manifest.expectedUniqueTexts} static MP3 assets available).`
    );
  }

  if (shouldValidate) {
    if (!fs.existsSync(MANIFEST_FILE_PATH)) {
      console.error('✗ public/audio/manifest.json does not exist. Run with --manifest first.');
      process.exit(1);
    }
    const rawJson = JSON.parse(fs.readFileSync(MANIFEST_FILE_PATH, 'utf8'));
    const validation = validateAudioManifestPayload(rawJson);
    if (!validation.valid || !validation.manifest) {
      console.error('✗ Manifest validation failed:', validation.issues);
      process.exit(1);
    }
    // Verify EVERY manifest entry exists on disk and passes MP3 validation
    let brokenLinks = 0;
    for (const entry of Object.values(validation.manifest.entries)) {
      const diskPath = path.join(WORKSPACE_ROOT, 'public', entry.path.replace(/^\/+/, ''));
      const check = validateMp3File(diskPath);
      if (!check.valid) {
        brokenLinks += 1;
        console.error(`✗ Broken manifest entry [${entry.id}] -> ${entry.path}: ${check.reason}`);
      }
    }
    if (invalidFilesOnDisk.length > 0) {
      for (const inv of invalidFilesOnDisk) {
        console.error(`✗ Invalid MP3 on disk: ${inv.path} (${inv.reason})`);
      }
      process.exit(1);
    }
    if (brokenLinks > 0) {
      console.error(`✗ Found ${brokenLinks} broken manifest references.`);
      process.exit(1);
    }
    if (validation.manifest.totalSizeBytes > GITHUB_SOFT_WARNING_BYTES) {
      console.warn(
        `⚠ Audio library size (${formatMB(validation.manifest.totalSizeBytes)}) exceeds 80 MB GitHub repo hygiene threshold — consider R2/Cloudflare CDN hosting.`
      );
    }
    console.log(
      `✓ Manifest & disk validation passed: 0 broken links, 0 invalid MP3 files (${validation.manifest.availableCount} verified static assets).`
    );
  }

  if (shouldReport) {
    console.log('\n=== CHINESE BEGINNER — AUDIO LIBRARY COVERAGE & CAPACITY REPORT ===');
    console.log(`Total raw curriculum audio references : ${catalog.totalRawItems}`);
    console.log(`Deduplicated canonical audio assets   : ${catalog.uniqueAssets.length}`);
    console.log(`Duplicates eliminated by dedup        : ${catalog.deduplicatedSavedCount}`);
    console.log(`Verified static MP3 files on disk     : ${manifest.availableCount}`);
    console.log(`Missing static MP3 files              : ${manifest.missingCount}`);
    console.log(`Current static audio size on disk     : ${formatMB(manifest.totalSizeBytes)}`);
    console.log('\nBreakdown by Curriculum:');
    for (const group of CURRICULUM_FOLDERS) {
      const c = manifest.coverageByCurriculum[group];
      console.log(
        `  - ${group.padEnd(10)} | raw=${String(c.expectedItems).padStart(4)} | unique=${String(
          c.expectedUnique
        ).padStart(4)} | available=${String(c.available).padStart(4)} | missing=${String(
          c.missing
        ).padStart(4)}`
      );
    }
    console.log('\nProjected Full Static MP3 Library Storage Budget (when populated):');
    console.log(`  - Estimated total spoken duration : ${catalog.estimatedTotalDurationSec}s (~${(catalog.estimatedTotalDurationSec / 60).toFixed(1)} min)`);
    console.log(`  - At 48 kbps Mono MP3 (24 kHz)    : ~${formatMB(catalog.estimatedSizeBytes48kbps)} (Recommended for Vercel/GitHub)`);
    console.log(`  - At 64 kbps Mono MP3 (24 kHz)    : ~${formatMB(catalog.estimatedSizeBytes64kbps)}`);
    console.log(`  - Est. 1st-session bandwidth/user : ~0.4–1.2 MB (context-scoped preload + Smart Cache)`);
  }
}

const isDirectRun =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].endsWith('audioPipeline.ts');

if (isDirectRun) {
  runCli();
}
