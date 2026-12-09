# videocreater

Long "Every X Explained" compilation videos for YouTube. **Phase: porting.** The goals are decided
(`docs/DESIGN.md` §10, 2026-12-08); the first build from `first-cut` is ported to `main` and is cleaned up step by step.

## Start here

`docs/DESIGN.md`: the goal-setting brief. It covers what the first build did, the owner decisions on record, what can be
salvaged, the problems found and the open questions. Record architecture decisions there, marked **Decided** with a date.

## Layout

- `docs/lessons.md`: owner decisions and analytics, dated. **Overrides `docs/playbook/` where they conflict.**
- `docs/playbook/`: sourced research (niche, YouTube policy, ideas, scripting, titles and thumbnails, editing and pacing).
- `docs/style-bible.md` and `docs/style-bible-assets/`: measured genre reference. Copy the genre, never the reference
  channel's identity (`docs/playbook/policy.md` §1–2).
- `docs/character-brief.md`, `docs/asset-spec.md`: the mascot Nib and the asset contract.
- `docs/rubrics/`: review criteria per stage from the first build.
- `docs/ideas.md`: topic shortlist of 2026-12-08; refresh the evidence before choosing.
- `assets/style/`: locked style (`style.json`, Nib reference sheet, style prompt). `assets/fonts/`: owner-approved
  fonts with their OFL licences.
- `reference/`: reference material. Footage (`*.mp4`) is git-ignored.

## Pipeline

Run one video with `/make-video` (`.claude/skills/make-video/SKILL.md`): stage skills in `.claude/skills/`, state in
`out/<slug>/state.json`. The only agent is `.claude/agents/fact-checker.md`; every other stage self-checks its rubric
(`docs/rubrics/`) plus the automatic checks (`npm run video -- qa | measure`). Tools: `npm run video -- <cmd>`
(`pipeline/video.ts`), `npm run art -- <cmd>` (`pipeline/art.ts`), audio via `uv run scripts/voice.py|mix.py`.
Data model: `src/schema.ts` → `videos/video.schema.json`. Before editing `src/` (Remotion), read the matching
vendored skill in `.agents/skills/remotion-*/SKILL.md`; they are not auto-loaded, to save tokens.

## Token budget

The owner counts Claude tokens per video. Default model is Sonnet (`.claude/settings.json`); `find-ideas` and
`write-script` run on Opus. Read files in parts (grep, offset/limit) instead of whole; view contact sheets, never
frame-by-frame; don't spawn agents beyond the fact-checker; keep replies short.

## Docs rules

- Owner feedback and analytics go in `docs/lessons.md`, dated, with evidence. Don't edit a playbook to match one result.
- Playbook claims carry a source URL. Mark anything unsourced **[Opinion]** or **[Unverified]**.

## Baseline for new code

Until `docs/DESIGN.md` decides otherwise: pnpm for JavaScript/TypeScript, uv for Python, strict TypeScript, tests and
CI from the first commit, no generated artefacts in Git, repository-relative paths only.

## Git

Conventional Commits.
