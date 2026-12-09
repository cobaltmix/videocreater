---
name: render-and-qa
description: Render videos/<id>/video.json in cached per-chapter chunks, loudness-finish it, extract a frame per scene and at every visual change, then check it with the automatic checks plus one look at a downscaled contact sheet; fix and re-render only the affected chapters (max 2 rounds). Use after voice-and-mix, or as stage 6 of make-video.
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
5. Round N (max 2; no reviewer agents: DESIGN.md §10 #16). Automatic first: `measure` must pass (pacing, loudness, clipping, silence). Then make one small sheet of the per-scene frames, `ffmpeg -y -loglevel error -pattern_type glob -i 'out/<id>-qa/shots/*.png' -vf "scale=320:-1,tile=6x6" -frames:v 1 out/<id>-qa/review.png` (more scenes than 36: add `-start_number`/a second sheet), and Read **only that sheet**. Check it against `docs/rubrics/render-qa.md`: text overflow, overlaps, missing or off-model art, empty frames. Record: `npm run -s state -- review <slug> render self N "<defects>" <PASS|FAIL>`.
6. Defects: fix video.json (layout, captions, faces, props, beats). If a fix touches narration text, run voice-and-mix steps 2–3 again. Re-run qa, then steps 2–4: only chunks with changed shots re-render.
7. After round 2 with defects left: flag each (`npm run -s state -- flag <slug> "render: <defect>" stage=render`). Never present it as passed.
8. Done: `npm run -s state -- done <slug> render video=out/<id>.mp4 seconds=<s> lufs=<I> tp=<TP> avg_gap=<measured> rounds=<n> chunks_rerendered=<total>`.
