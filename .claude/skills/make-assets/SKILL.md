---
name: make-assets
description: Fill every scene of videos/<id>/video.json with art: search the library first, generate only what is missing (zero-cost procedural provider), and pass every new asset through the asset-reviewer agent, fixing the generator on rejection (max 3 rounds, then flagged for the owner). Use after the storyboard is approved, or as stage 4 of make-video.
---

# Make assets

## 0. Read first (every time)
1. `docs/lessons.md` (2026-12-07 zero-cost art decision; 2026-12-08 rules 2–4).
2. `docs/playbook/editing-pacing.md` (visual rules) and `docs/playbook/policy.md` (reused/third-party material: everything we show is drawn in code or Twemoji CC BY 4.0).
3. `docs/asset-spec.md`, `docs/rubrics/assets.md`, `config/art.json` (provider; paid providers stay disabled).

## Procedure
1. `npm run art -- prepare videos/<id>/video.json`: searches `assets/library/index.json` first, generates only what is missing, and prints the review queue.
2. If the queue is empty, skip to step 5.
3. Round N (max 3): `npm run -s art -- sheets` (contact sheets), then spawn the **asset-reviewer** agent (it did not make the assets) with report path `out/<slug>/reviews/asset-reviewer-rN.json`. Record it: `npm run -s state -- review <slug> assets asset-reviewer N "<approved>/<reviewed>" <PASS|FAIL> report=<path>` (PASS = everything approved).
4. For every rejection: fix the **generator** in `pipeline/art/providers/procedural/` (the provider is deterministic, so regenerating without a code change gives the same image), `npm run art -- reset <id>`, then `npm run art -- prepare videos/<id>/video.json` again and go back to step 3. After 3 rounds an asset stays in `assets/library/FLAGGED.md`: flag it (`npm run -s state -- flag <slug> "asset <id> rejected 3 times: <reason>" stage=assets`) and change the storyboard to use an approved alternative (`npm run -s video -- suggest videos/<id>/video.json kind=...`).
5. `npm run video -- validate videos/<id>/video.json` must report every asset approved.
6. Done: `npm run -s state -- done <slug> assets generated=<n> reused=<n> rejected=<n> flagged=<n>`.
