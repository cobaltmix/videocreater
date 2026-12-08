# Channel knowledge base

This repo produces long "every X explained" compilation videos for YouTube (Remotion, TTS narration).
Nothing carries over between sessions except files, so the docs below are the channel's memory.

## Required reading

Before any skill or task that touches **ideas, scripts, visuals or packaging**, read the matching playbook file below,
**and read `docs/lessons.md` first**. When the two conflict, lessons.md wins (it holds owner feedback and real analytics).

| Task | Read first |
|---|---|
| Picking or vetting a topic | `docs/playbook/ideas.md`, `docs/playbook/niche-analysis.md` |
| Reviewing any stage | its rubric in `docs/rubrics/` |
| Titles, thumbnails, descriptions (packaging) | `docs/playbook/titles-thumbnails.md` |
| Writing or revising a script / TTS text | `docs/playbook/scripting.md` |
| Visuals, editing, music, SFX, audio levels, chapters, render settings | `docs/playbook/editing-pacing.md` |
| Anything that affects monetization or upload: AI use, reused footage, disclosure, metadata | `docs/playbook/policy.md` |

`policy.md` applies to every video before upload.

## Production pipeline (zero cost; owner decision 2026-12-07; v2 rules 2026-12-08; skills 2026-12-08)

Run it with the **make-video** skill (`/make-video`, `/make-video test`, `/make-video <slug>` to resume). It runs the stage skills in order and keeps `out/<slug>/state.json` (`npm run -s state -- …`, `pipeline/state.ts`), so a failed run resumes at the failed stage, and it ends with `out/<slug>/report.md` (outputs, every reviewer score, flags).

| # | Stage skill (`.claude/skills/`) | Reviewer agent (`.claude/agents/`) | Rubric (`docs/rubrics/`) |
|---|---|---|---|
| 1 | find-ideas → `ideas.md`; **stops for the owner to pick the topic** | idea-reviewer | ideas.md |
| 2 | write-script → `out/<slug>/script.md`, `sources.md` | fact-checker + retention-editor (parallel, ≤ 3 rounds) | fact-check.md, retention.md |
| 3 | storyboard → `videos/<id>/video.json` | storyboard-reviewer (Part A) | storyboard.md |
| 4 | make-assets (library first, generate the rest) | asset-reviewer | assets.md |
| 5 | voice-and-mix (`scripts/voice.py`, `scripts/mix.py`) | — (Whisper check + qa) | — |
| 6 | render-and-qa (chunked render, frames, audio checks) | render-qa-reviewer + storyboard-reviewer (Part B) | render-qa.md, storyboard.md |
| 7 | package → `out/<slug>/package.md`, thumbnail | package-reviewer | package.md |
| — | learn: owner feedback / analytics → dated rules in `docs/lessons.md` | — | — |

Every skill starts by reading its playbook and `docs/lessons.md`. A reviewer never judges work it produced, writes `out/<slug>/reviews/<agent>-r<N>.json` (format: `docs/rubrics/README.md`) and returns PASS/FAIL with concrete fixes. Topics already made are in `data/published.json`.

Specs: `docs/style-bible.md` (look and pacing; §10 = the owner's v2 rules), `docs/asset-spec.md` (Nib poses × faces, rooms, props), `docs/character-brief.md` (Nib), `assets/style/` (locked style). Schema v2: `src/schema.ts` (video → chapters → shots → beats; JSON Schema `videos/video.schema.json`).

Tools the skills use:
- `npm run video -- usage | suggest` (repeat log, least-recently-used assets), `validate`, `qa` (every automatic v2 rule; exit 1 on failure).
- `npm run art -- prepare | queue | sheets | review | reset` (provider in `config/art.json`; deterministic, so a rejection means fixing the generator; after 3 rounds an asset stays in `assets/library/FLAGGED.md`).
- Audio (Python env: `uv sync` once; models in `models/`, `uv run scripts/voice.py setup` checks or downloads them; music and SFX are synthesised, not committed: `uv run pipeline/music.py`, `node pipeline/sfx.mjs`):
  - `npm run video -- tts` runs `scripts/voice.py`: local Kokoro (default `am_liam` 1.0, owner pick 2026-12-08), pronunciations from `data/pronunciations.json`, a clip cache keyed by text hash (`assets/audio/<id>/<hash>.wav`), a Whisper check against the script (3 attempts, then flagged in `videos/<id>/voice-report.json`), trimmed silence, scene/chapter pauses (`audio.pauses`), durations and per-word timings written back.
  - `npm run video -- mix` runs `scripts/mix.py`: equal-loudness narration, music ducked `audio.bedBelowVoice` dB under the voice (default 20), sparse SFX, master at −14 LUFS / TP ≤ −1.5 dBTP → `audio.mix`. `validate` and `qa` fail when the mix is stale.
  - `npm run video -- captions` → `out/<id>.srt` / `.vtt`. Voice audition: `uv run scripts/voice.py audition` → `out/voices/all/index.html`.
- `npm run video -- render [--qa]`: one cached chunk per chapter, only changed chunks re-render, then `audio.mix` is muxed → `out/<id>-raw.mp4` (`--qa`: idle animation off, half scale → `out/<id>-qarender.mp4`). `finish` (−14 LUFS, TP ≤ −1 dBTP → `out/<id>.mp4`). `measure` (pixel pacing, a frame per change and per scene, loudness, clipping, silence gaps). Thumbnail: `npx remotion still Thumbnail out/<id>-thumb.png --props=videos/<id>/video.json`. Remotion's static dir is `assets/`.
- `npm run video -- chapters` (YouTube timestamps), `at <file> <times>` (what was on screen and said at a retention drop).
- After a final (non-test) render: `npm run video -- usage videos/<id>/video.json --commit`. Copy the Twemoji credit from `assets/LICENSES.md` into the description; audio licenses are in `assets/audio/LICENSES.md`.

## Updating the docs

- Owner feedback and analytics go in `docs/lessons.md` (dated, with evidence). Don't edit the playbook to match one result.
- Playbook claims must carry a source URL. Mark anything unsourced **[Opinion]** or **[Unverified]**.
- `docs/playbook/niche-analysis.md` was built without `reference/niche.md` (missing on 2026-12-07); redo it once that file exists.
