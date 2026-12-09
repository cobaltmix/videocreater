---
name: make-assets
description: Fill every scene of videos/<id>/video.json with art: search the library first, generate only what is missing (zero-cost procedural provider), and review new assets on one contact sheet, fixing the generator on rejection (max 2 rounds, then flagged). Use after the storyboard is approved, or as stage 4 of make-video.
---

# Make assets

## 0. Read first (every time)
1. `docs/lessons.md` (2026-12-07 zero-cost art decision; 2026-12-08 rules 2–4).
2. `docs/playbook/editing-pacing.md` (visual rules) and `docs/playbook/policy.md` (reused/third-party material: everything we show is drawn in code or Twemoji CC BY 4.0).
3. `docs/asset-spec.md`, `docs/rubrics/assets.md`, `config/art.json` (provider; paid providers stay disabled).

## Procedure
1. `npm run art -- prepare videos/<id>/video.json`: searches `assets/library/index.json` first, generates only what is missing, and prints the review queue.
2. If the queue is empty, skip to step 5.
3. Round N (max 2; no reviewer agent: DESIGN.md §10 #16): `npm run -s art -- sheets`, then Read **only the contact sheets** (never individual previews) and judge them against `docs/rubrics/assets.md`. Approve or reject: `npm run -s art -- review <id|pattern*> approve` / `reject "<reason>"`. Record: `npm run -s state -- review <slug> assets self N "<approved>/<reviewed>" <PASS|FAIL>`.
4. For every rejection: fix the **generator** in `pipeline/art/providers/procedural/` (the provider is deterministic, so regenerating without a code change gives the same image), `npm run art -- reset <id>`, then `npm run art -- prepare videos/<id>/video.json` again and go back to step 3. After 2 rounds an asset stays in `assets/library/FLAGGED.md`: flag it (`npm run -s state -- flag <slug> "asset <id> rejected twice: <reason>" stage=assets`) and change the storyboard to use an approved alternative (`npm run -s video -- suggest videos/<id>/video.json kind=...`).
5. `npm run video -- validate videos/<id>/video.json` must report every asset approved.
6. Done: `npm run -s state -- done <slug> assets generated=<n> reused=<n> rejected=<n> flagged=<n>`.
