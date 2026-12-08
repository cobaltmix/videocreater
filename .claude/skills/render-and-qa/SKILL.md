---
name: render-and-qa
description: Render videos/<id>/video.json in cached per-chapter chunks, loudness-finish it, extract a frame per scene and at every visual change, then run the render-qa-reviewer (text overflow, overlaps, missing assets, off-model Nib, caption/narration mismatch, clipping, silence gaps) and the storyboard-reviewer Part B in parallel; fix and re-render only the affected chapters until both pass (max 3 rounds). Use after voice-and-mix, or as stage 6 of make-video.
---

# Render and QA

## 0. Read first (every time)
1. `docs/lessons.md` (rule 8: nothing reaches the owner without full QA).
2. `docs/playbook/editing-pacing.md` §6 (render specs) and the pre-render checklist.
3. `docs/rubrics/render-qa.md` and `docs/rubrics/storyboard.md` Part B.

## Procedure
1. Gate: `npm run video -- validate videos/<id>/video.json` and `npm run video -- qa videos/<id>/video.json` must pass (fix first; never render around a failure).
2. Final render: `npm run video -- render videos/<id>/video.json` → `out/<id>-raw.mp4`. It renders one chunk per chapter (chunk 0 = cold open + cards) and reuses every chunk whose content, frame range, template code and library are unchanged, then muxes `audio.mix`. Then `npm run video -- finish videos/<id>/video.json` → `out/<id>.mp4` (−14 LUFS, TP ≤ −1 dBTP).
3. QA render (idle animation off, half scale, same chunk cache idea): `npm run video -- render videos/<id>/video.json --qa` → `out/<id>-qarender.mp4`.
4. `npm run video -- measure videos/<id>/video.json` → `out/<id>-qa/`: measured pacing, a frame at every change (`frames/`), **one full-size frame per scene** (`shots/` + `shots.json` with narration and captions), contact sheets, loudness, sample peak (clipping) and silence gaps.
5. Round N (max 3): spawn **render-qa-reviewer** and **storyboard-reviewer** (Part B) in parallel; neither made the video. Report paths: `out/<slug>/reviews/render-qa-reviewer-rN.json`, `out/<slug>/reviews/storyboard-reviewer-B-rN.json`. Record both with `npm run -s state -- review <slug> render <agent> N "<score>" <PASS|FAIL> report=<path>`.
6. Both PASS → step 8. Otherwise fix video.json from their `fixes` (layout, captions, faces, props, beats). If a fix touches narration text, run voice-and-mix steps 2–3 again. Re-run qa, then steps 2–4: only chunks containing changed shots (and later chunks, if a duration changed) re-render — the render output lists which. Then the next round, with the reviewers looking at the affected shots first.
7. After round 3 without a double PASS: flag every remaining defect (`npm run -s state -- flag <slug> "render: <defect>" stage=render`). Never present it as passed.
8. Done: `npm run -s state -- done <slug> render video=out/<id>.mp4 seconds=<s> lufs=<I> tp=<TP> avg_gap=<measured> rounds=<n> chunks_rerendered=<total>`.
