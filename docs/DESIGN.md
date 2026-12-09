# DESIGN: goal-setting brief for the architecture phase

Status: **pre-architecture**. Written 2026-12-08 from a full read of the repository as received.
The first build now lives on branch `first-cut`. Code paths below (`src/`, `pipeline/`, `scripts/`,
`.claude/`, `videos/`, `data/`, `config/`) refer to that branch: `git show first-cut:<path>`. `main`
keeps only `docs/`, `assets/style/`, `assets/fonts/` and `reference/`.
Purpose: collect everything worth keeping from the first build so the goals, tools and approach can
be decided again, possibly from scratch. Nothing in this file is a decision unless it says
**Decided**. Tags: **[Fact]** checked in the repo, **[Owner]** an owner decision on record,
**[Assessment]** our reading, **[Open]** needs a decision.

## 1. What the project is

**[Fact]** A pipeline that produces long "Every X Explained" compilation videos for YouTube: a
narrated list of items in one category, each explained briefly over flat cartoon visuals with a
mascot. It was built over 2026-12-07..08 by one developer working mostly through AI agents, and
arrived as a single commit ("Initial commit: my-video project").

**[Fact]** Intended flow, end to end, run by AI agents with an owner in the loop:

1. **Find ideas**: research demand and outlier videos, score 15 topics, owner picks one.
2. **Write script**: researched narration with sources, checked by fact-checker and retention-editor agents.
3. **Storyboard**: turn the script into a `video.json` (chapters → shots → beats, poses, props, captions, diagrams).
4. **Make assets**: procedural SVG art (character, rooms, props), reviewed by an asset-reviewer agent.
5. **Voice and mix**: local TTS narration, Whisper check, music bed and SFX, loudness-normalised mix.
6. **Render and QA**: Remotion render in cached chapter chunks, automatic rule checks, frame review by agents.
7. **Package**: titles, thumbnail, description with chapters, AI-disclosure note.
8. **Learn**: owner feedback and analytics become dated rules in `docs/lessons.md`.

**[Fact]** Output so far: two ~1 min samples ("Every Hot Drink Explained", "Every Sleep Hack
Explained"), a 5-chapter test ("Every 'Useless' Body Part Evolution Left Behind") and three
thumbnail-grid fit tests. No video has been published (`data/published.json` is empty). The rendered
files and review reports lived in `out/`, which is git-ignored, so they are **not** in the repository.

## 2. Goals to set [Open]

The first build never wrote these down. Everything in it follows from the format, not from stated goals.

1. **Business goal.** Monetised channel (YPP), audience growth, an experiment, or a product others use?
   It decides how much policy risk and how much automation are acceptable.
2. **Who runs it.** One owner plus agents, a team, or unattended? It decides the interface (CLI and
   agent skills, a web UI, a job queue).
3. **Cadence and length.** Target videos per week and minutes per video. The research says both
   8–20 min and 30–120 min work (§4.1); the build aimed at 20–60 min and has only made ~1 min samples.
4. **Degree of automation vs. human editorial input.** YouTube's "inauthentic content" policy is the
   main risk for this format (§4.2). Where does a human add the original insight, and how is that recorded?
5. **Budget.** **[Owner]** 2026-12-07: zero cost, with no paid image or voice API. Is that still the
   constraint, or a starting point? (No CUDA GPU on the build machine, so local image diffusion was ruled out.)
6. **Look.** Keep the procedural flat-SVG cartoon with the mascot Nib, or choose another visual approach?
7. **Success metrics.** What counts as working: CTR, average view duration, retention at fixed points, RPM, production hours per video?
8. **Scope of the niche.** `reference/niche.md`, which was meant to define it, never existed; a working
   definition was used instead (§4.1). Confirm or replace it.

## 3. Owner decisions on record

From `docs/lessons.md` (which the first build treats as overriding the playbooks). Keep or revisit each one explicitly.

| Date | Decision | Notes |
|---|---|---|
| 2026-12-07 | **Zero-cost art**: character, rooms, props and diagrams drawn in code (SVG); icons from Twemoji (CC BY 4.0, credit in each description) | Provider kept swappable (`config/art.json`); paid providers stubbed and disabled |
| 2026-12-07 | **Mascot "Nib"**: rounded-square head, navy slab hair with straight fringe, capsule eyes, coral cheek dots, teal tee, tube limbs | Chosen from 3 options in `docs/character-brief.md`; deliberately distinct from the reference channel's character |
| 2026-12-07 | **Fonts**: Playpen Sans (in video: 800 titles, 700 captions); Archivo Expanded Black (thumbnails) | Both SIL OFL |
| 2026-12-08 | **Voice**: Kokoro `am_liam` at speed 1.0, male | From an audition of all 28 English Kokoro voices |
| 2026-12-08 | **v2 house rules** after the owner called the first sample "too slow, too sparse, too repetitive" | See below |

v2 house rules (full table: `docs/style-bible.md` §10):

- **Pacing**: a visible change on average every ≤ 2.0 s, never > 3.5 s; cold open (first 10 s) ≤ 1.5 s.
- **Character**: ≥ 30 poses × ≥ 12 faces, three framings; cut-out look with small life (pop, breathing, blinks, mouth flap), no tweened limbs.
- **Backgrounds**: ≥ 20, detailed rooms (≥ 12 objects in 3 depth layers, 3 cameras each).
- **Visuals**: focal subject ≥ 1/3 of frame height; mechanisms, quantities and comparisons shown as diagrams that build up step by step; all text ≥ 4 % of frame height.
- **No repeats** within a video (background, pose + background + framing, diagram layout), least-recently-used across videos.
- **Text**: no subtitle bar; handwritten captions ≤ 6 words, never overlapping key art; spell-check.
- **Audio**: −14 LUFS integrated, true peak ≤ −1 dBTP; music bed ~20 dB under the voice; sparse SFX.
- **QA gate**: nothing reaches the owner without automatic QA plus an agent review by an agent that did not make the work.

Unresolved question the owner was asked and never answered: "no background in more than one
sequence" needs far more than ~24 backgrounds for a 30–60 min video. Apply it per chapter instead?

## 4. Research worth keeping

These documents are the most valuable part of the repository: sourced, dated and mostly independent
of the code. Keep them; re-verify dated claims before relying on them.

### 4.1 Niche (`docs/playbook/niche-analysis.md`)
Ten channels profiled on 2026-12-07 (subscribers, length, rhythm, top videos). Findings:
- Winning categories: dark history / death / crime; self-relevant psychology and body topics; taxonomies of a whole system; mysteries and icebergs; nature icebergs; history as sleep/background listening.
- Title patterns: "Every X Explained (in N Minutes)", "How Every X Died", "The X Iceberg", "Two Hours of X to fall asleep to", superlatives.
- Both lengths work: 8–20 min videos lead on views (6–13M); 30 min–9 h compilations reach ~2–4M and earn watch time.
- Thumbnails: the labelled grid ("catalogue") is the dominant form.
- **"NO AI" is marketed as a feature** by competitors, and the format is heavily cloned.
- Gaps (interpretation): long-form versions of short-list hits (paradoxes, biases, ideologies); "fall asleep to" framing for educational lists.

### 4.2 Policy (`docs/playbook/policy.md`)
- **Core risk**: YouTube's monetisation policy ("inauthentic content", July 2025) and spam policy describe a careless version of this exact format: templated visuals, the same music, a TTS-read AI script, mass production.
- Mitigation: an original editorial layer per video, varied visuals, music and structure, a record of what a human added, narrated explanation (never slideshows), honest "every" titles.
- AI-use disclosure: not required for animated visuals, AI-assisted scripts or a generic TTS voice; required for photorealistic AI depictions or a cloned real voice. Generic TTS is ambiguous, and disclosing is free.
- YPP changes are announced "starting February 1, 2027" without details: **re-check after that date**.

### 4.3 Playbooks (`docs/playbook/`)
- `ideas.md`: demand signals (autocomplete, Trends, Studio Trends, Wikipedia pageviews), outlier method (views ÷ the channel's median), competition, binge-ability, ad safety, a vetting checklist.
- `scripting.md`: hook in the first 30 s, ordering, a per-item mini-structure, open loops, sentence style, writing for Kokoro (text normalisation, pauses, names), a script template.
- `titles-thumbnails.md`: hard limits, mobile truncation, patterns, thumbnail specs and principles, Test & Compare, a checklist.
- `editing-pacing.md`: change frequency, on-screen text, SFX and music, loudness targets, chapter-marker rules, render and upload specs.

### 4.4 Style bible (`docs/style-bible.md`, evidence in `docs/style-bible-assets/`)
Pixel measurements of one reference video ("Every Drug & Its Effects", a third-party channel): colours, layout,
typography, caption behaviour, pacing (median visual change 1.7 s, cut 6.1 s, chapters ~80–105 s), the
chapter-transition grammar (hard cut → 0.83 s white menu zoom → definition shot), bookends and the thumbnail.
**[Assessment]** Useful as a measured genre reference. The policy note inside it (copy the genre, not the
identity) must stay a hard rule. The reference video itself is not in the repository, so the annotated
frames cannot be regenerated.

### 4.5 Topic shortlist (`docs/ideas.md`, 2026-12-08)
The idea-reviewer passed 4 of 15. Ranked: "Every 'Useless' Body Part Evolution Left Behind" (82), "Every
Weird Thing Your Body Does, Explained" (82), "Every Memory Glitch Explained" (72), "Every Sleep Glitch
Explained" (67). The outlier evidence is dated; refresh it before choosing.

## 5. The system as built

### 5.1 Stack [Fact]
- **Node 20+ / TypeScript + plain `.mjs`**, **npm** (`package-lock.json`): Remotion 4.0.549, React 19, zod 4, tsx.
- **Python 3.12–3.14 via uv**: kokoro-onnx (TTS), faster-whisper `small.en` (narration check), numpy, scipy, pyloudnorm, soundfile. onnxruntime has no 3.15 wheels yet, hence the 3.14 pin.
- **ffmpeg** for loudness, muxing and measurement. Remotion's headless Chrome needs system NSS libraries.
- **Claude Code** project skills (8 stages) and reviewer agents (7) in `.claude/`, plus 14 vendored Remotion skills in `.agents/skills/` (locked by `skills-lock.json`).

### 5.2 Data model [Fact]
`src/schema.ts` (zod) → `videos/video.schema.json`. Video → chapters → shots → beats. A shot has a set
(room@variant with a camera, or a plain stage with a floor), Nib (pose, face, framing, position, flip, moves),
props, captions, an optional diagram (**build**: clock, timeline, meter, compare, bars, steps, crowd,
cutaway) and narration text. TTS writes durations and per-word timings back into the JSON.
**[Assessment]** This model is the clearest single statement of what a video is, and worth keeping in spirit.

### 5.3 Components [Fact]
| Area | Files | Lines | What it does |
|---|---|---|---|
| Template | `src/` (Root, video/*, timeline, geometry, schema, audio) | ~1,800 | Remotion compositions; timeline from beats; camera and framing geometry; captions, diagrams, chapter menu, thumbnail |
| Procedural art | `pipeline/art/providers/procedural/` (nib, rooms, props) | ~2,300 | Nib (35 poses × 17 faces), 19 rooms with day/night and cameras, 122 props (Twemoji plus outline) as SVG |
| Asset library | `pipeline/library.mjs`, `pipeline/art.ts`, `assets/library/` | ~330 + data | Content-addressed library, `index.json` with review status (475 assets approved, 1 flagged), automatic checks, contact sheets |
| Video CLI | `pipeline/video.ts`, `pipeline/qa/checks.ts` | ~840 | validate, tts, mix, captions, chunked render, qa (every v2 rule), usage and least-recently-used, finish, measure, chapters, at |
| Audio | `scripts/voice.py`, `scripts/mix.py`, `pipeline/music.py`, `pipeline/sfx.mjs` | ~830 | Kokoro TTS with cache, pronunciations, Whisper check; ducked mix; synthesised music bed and SFX |
| Research | `scripts/yt_research.py` | ~180 | YouTube search, outlier multiples, autocomplete |
| Orchestration | `.claude/skills/*`, `.claude/agents/*`, `pipeline/state.ts` | docs | Stage skills, reviewer agents, resumable per-video state |

## 6. Salvage assessment [Assessment]

| Part | Verdict | Why |
|---|---|---|
| `docs/playbook/*`, `docs/lessons.md`, `docs/rubrics/*` | **Keep** | Sourced research and owner decisions; independent of the implementation |
| `docs/style-bible.md` + `style-bible-assets/` | **Keep** as reference | Measured genre grammar; contains frames of a third-party video, so keep it private |
| `docs/character-brief.md`, `docs/asset-spec.md` | **Keep** | Nib's identity and the asset contract (poses, faces, rooms, props) |
| `assets/style/` (style.json, Nib reference sheet), fonts, Twemoji cache, `data/pronunciations.json` | **Keep** | Locked look, licensed inputs, hard-won TTS fixes |
| Video data model (`src/schema.ts`) | **Keep the design**, rewrite the code | Clean hierarchy; long single-line definitions |
| Audio chain (Kokoro + Whisper check + loudness mix) | **Keep the approach**, harden | Works end to end; Python-only island with its own environment |
| Asset library and review state | **Rework** | Generated SVGs are committed and `index.json` trusts them, so a missing file is never regenerated; approval is tied to files rather than to generator version and input |
| Procedural art generators | **Rework or replace** | Largest code (~2,300 lines of dense SVG strings, untyped `.mjs`); its quality decides how the channel looks |
| Remotion template (`src/video/*`) | **Rework** | Works and typechecks, but 271 lines are over 200 characters and it isn't formatted with the configured Prettier |
| Video CLI and QA checks | **Rework** | Valuable rule set (pacing, repetition, framing, text) worth porting to tested modules; currently one 470-line command file |
| Agent skills and reviewer agents | **Rework** | Good stage and review separation; hard-coded `/home/cobalt/my-video` paths in all 7 agents; prompts encode rules duplicated from docs and code |
| `videos/` samples and fit tests | **Keep as fixtures** | Useful regression inputs for a rewrite |
| `docs/ideas.md` | **Keep**, refresh | Dated topic evidence |

## 7. Problems found in the first build

1. **No stated goals or architecture**: rules accreted from one owner review; the design is implicit in prompts and code.
2. **No tests and no CI.** Lint failed with 27 errors on arrival (fixed since); Prettier is configured but 30 files are unformatted.
3. **Mixed languages and runtimes** without a boundary: TypeScript, untyped `.mjs` and Python, wired together by shelling out.
4. **npm**, with an ad-hoc `allowScripts` block; no pinned Node version or `packageManager` field.
5. **Machine-specific paths** (`/home/cobalt/my-video`) in agents and tools.
6. **Generated artefacts committed** (library previews, synthesised audio; removed from history since). The remaining generated SVGs are load-bearing because of how `index.json` works.
7. **Evidence outside the repo**: lessons cite `out/` renders, audition reports and reviewer JSON that were never committed, so they can't be re-checked.
8. **Stock Remotion README**, package name `my-video`; no setup guide; system dependencies (NSS libraries for headless Chrome, ffmpeg) undocumented.
9. **Remotion licence** [Open]: Remotion is free for individuals and companies of up to 3 people; larger for-profit organisations need a company licence. Confirm which applies.
10. **Policy exposure**: a fully automated TTS pipeline is the pattern YouTube's policy describes. The design must show where human editorial input enters (§4.2).

## 8. Baseline practices for a restart [Assessment]

- **Package management**: pnpm with a `packageManager` field (Corepack), `onlyBuiltDependencies` for native builds (esbuild, resvg), Node pinned via `.nvmrc` or `engines`. uv with `.python-version` for any Python.
- **One language per concern**: TypeScript (strict) for the template, data model, CLI and QA; Python only where the ML ecosystem requires it (TTS, ASR, audio analysis), behind a narrow, documented CLI or JSON contract.
- **Structure**: a workspace (`packages/schema`, `packages/template`, `packages/pipeline`, `tools/audio`) or at least clear module boundaries; no 400-line command files.
- **Quality gates**: ESLint plus Prettier enforced; `tsc --noEmit`; unit tests (Vitest) for timeline, geometry and QA rules; golden-frame tests (render stills from fixtures and compare); pytest for the audio tools; CI running all of it.
- **Reproducible assets**: generated outputs never committed; a content-addressed cache keyed by generator version + input; review approvals stored as data keyed by that hash; large binary inputs (fonts, reference media) in Git LFS or external storage.
- **Agents**: repository-relative paths only; rules live in one place (docs or code) and prompts link to them; each agent's output goes to a committed or archived location so decisions stay auditable.
- **Docs**: a real README (setup, system dependencies, first run), this design document, an `AGENTS.md`, and dated decision records.
- **Secrets**: paid-provider keys from the environment only, never in config files.

## 9. Open questions for the architecture phase

1. The goals in §2: business goal, operator, cadence, length, budget, success metrics.
2. Keep the zero-cost constraint, or allow paid art or voice providers (the stubs priced ~$0.014–0.034 per image in Dec 2026)?
3. Keep Nib and the procedural flat-SVG look, or another visual approach?
4. Kokoro TTS or a human narrator? The market markets "NO AI" (§4.1); policy is ambiguous on generic TTS (§4.2).
5. How much of the pipeline is agent-driven vs. deterministic code? Which steps need a human gate (topic, script sign-off, final review)?
6. Video length: short-list (8–20 min) or long-form compilation (30–120 min)? It changes the no-repeat rules and the asset volume.
7. Per-chapter vs. per-video "no repeated background" rule (§3).
8. Restart from scratch or refactor in place? §6 lists what carries over either way.
9. Where do renders, review reports and evidence live (artifact storage), so lessons stay verifiable?
10. Remotion licensing for the organisation (§7.9).

## 10. Decisions (goal-setting session, 2026-12-08)

All **Decided** 2026-12-08 by the owner. They answer §2 and §9.

| # | Topic | Decision |
|---|---|---|
| 1 | Business goal (§2.1) | **Growth first**, monetise later. |
| 2 | Length (§2.3, §9.6) | **8–20 min** short-list videos. |
| 3 | Cadence (§2.3) | **1 video per week**. |
| 4 | Human gates (§9.5) | **Topic pick only**. Script, storyboard, render and packaging run without the owner. |
| 5 | Run style | **One command per video** (e.g. `/make-video <topic>`): research → owner picks a topic → finished mp4 plus package, then a short summary. |
| 6 | Look (§2.6, §9.3) | **Keep Nib and the procedural flat-SVG look**; rework it for quality, don't replace it. |
| 7 | Voice (§9.4) | **Kokoro `am_liam` @ 1.0** (unchanged). |
| 8 | Budget (§2.5, §9.2) | **$0** for APIs and services (unchanged). |
| 9 | Code plan (§9.8) | **Port `first-cut` to `main`, then clean up step by step** (repo-relative paths first, tests for QA rules next). This supersedes the "don't merge it back" note in AGENTS.md: port in bulk, not file by file. |
| 10 | Niche (§2.8) | All four: **body & psychology, dark history / death, taxonomies of systems, nature & science**. |
| 11 | Titles | **Vary per topic** ("Every Type of X Explained", "Every X Explained", "How Every X Died", "The X Iceberg"...). |
| 12 | Repeats (§3, §9.7) | **Loose**: only avoid back-to-back repeats of a background. Replaces Rule 5's per-video background rule; the pose+background+framing and diagram-layout rules stay. |
| 13 | Policy (§2.4) | **Auto-varied structure**: the pipeline varies chapter structure, music, rooms and diagrams per video. The owner accepts the remaining YPP risk while growth comes first. Re-check after 2027-02-01. |
| 14 | Upload | **Manual**. The pipeline outputs the mp4, thumbnail, title options, description with chapters, and a `.srt` caption file. |
| 15 | Success metrics (§2.7) | **Views / subscribers** and **low effort per video** (owner hours and Claude tokens). |
| 16 | Reviews | **Automatic code checks plus one agent review** (a script fact-check, with a downscaled contact sheet of the render). The 7 reviewer agents of `first-cut` are retired. |
| 17 | Models | **Sonnet by default** (`.claude/settings.json`); **Opus only for topic research and script writing** (via that stage's subagent `model:` field). |
| 18 | Remotion licence (§9.10) | Owner org has **≤ 3 people**: the free licence applies. |
| 19 | First video | **Fresh topic research** across the four niches, not the 2026-12-08 shortlist. |
