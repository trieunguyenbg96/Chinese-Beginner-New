# Chinese Beginner — Static Audio Library (`public/audio/`)

This directory holds pre-generated, verified Mandarin Chinese (zh-CN) static MP3 assets indexed by `manifest.json` for **Universal Audio Engine 2.0**.

## Directory Structure

- `public/audio/manifest.json` — Verified manifest (versioned, deduplicated, zero dangling links)
- `public/audio/pinyin/` — Level 0 Hanyu Pinyin syllables, initials/finals samples & tone examples
- `public/audio/hsk1/` — HSK 1 vocabulary (150 official + 3 supplementary) & lesson examples
- `public/audio/essential/` — Essential Chinese Expansion (105 words + 210 examples)
- `public/audio/dialogues/` — Conversation turns & role-play prompts
- `public/audio/sentences/` — Sentence Builder exercises
- `public/audio/hsk2/` — Reserved for HSK 2 expansion
- `public/audio/hsk3/` — Reserved for HSK 3 expansion

## Pipeline Commands

```bash
# Scan curriculum, regenerate verified manifest.json, validate MP3 integrity, and print coverage report
npx tsx scripts/audioPipeline.ts --manifest --validate --report
```

## Policy

- Never commit empty, silent, or unverified MP3 files.
- Recommended encoding: **MP3 Mono · 48 kbps · 24 kHz** (fast mobile load, ~8–12 MB for full Level 0 + HSK 1 + Essential Chinese catalog).
- `manifest.json` only indexes MP3 files that physically exist on disk and pass header/size validation.
