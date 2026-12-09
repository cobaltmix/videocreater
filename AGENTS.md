# videocreater

Long "Every X Explained" compilation videos for YouTube. **Phase: architecture.** The goals, tools and
approach are being decided again; `main` holds the docs and decided assets, and no implementation yet.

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

## The `first-cut` branch

`first-cut` holds the complete first build: Remotion template, procedural art, audio scripts, agent skills and
reviewer agents. Docs on `main` still name its files (`src/schema.ts`, `pipeline/...`); read them with
`git show first-cut:<path>`. Don't merge it back; port what DESIGN.md decides to keep.

## Docs rules

- Owner feedback and analytics go in `docs/lessons.md`, dated, with evidence. Don't edit a playbook to match one result.
- Playbook claims carry a source URL. Mark anything unsourced **[Opinion]** or **[Unverified]**.
- `docs/playbook/niche-analysis.md` was built without `reference/niche.md`; redo it once that file exists.

## Baseline for new code

Until `docs/DESIGN.md` decides otherwise: pnpm for JavaScript/TypeScript, uv for Python, strict TypeScript, tests and
CI from the first commit, no generated artefacts in Git, repository-relative paths only.

## Git

Conventional Commits.
