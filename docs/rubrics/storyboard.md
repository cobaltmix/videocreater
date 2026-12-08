# Rubric: storyboard (storyboard-reviewer)

Basis: `docs/lessons.md` 2026-12-08 rules 1–8 (owner: the first sample was "too slow, too sparse, too repetitive"), `docs/style-bible.md` §7 and §10, `docs/asset-spec.md`, `docs/playbook/editing-pacing.md`. Part A runs in the **storyboard** stage on the plan; Part B runs in **render-and-qa** on the rendered frames. Both use the same automatic list.

## Automatic fails (from `npm run -s video -- qa`; confirm and report)
1. Average gap between visual changes > 2.0 s, any gap > 3.5 s, or a cold open that is not faster than the chapters (avg ≤ 1.5 s). In Part B also check `measure.json` (pixels); if plan and pixels differ by > 0.4 s on the average, say so.
2. A background in more than one scene sequence.
3. The same pose + background + framing twice.
4. A diagram layout (`kind:variant`) used twice.
5. A prop as the main subject in more than two shots.
6. A caption over 6 words, a caption repeating the narration sentence, or a caption overlapping Nib, a key prop, a build or the header.
7. A typo or a two-dot ellipsis in on-screen text.
8. Full-body Nib under 60 % of frame height, or cropped in a full-body shot.
9. A frame without a focal subject ≥ 1/3 of frame height; a single prop on an empty background.
10. Nib covering the chapter title or badge.
11. Narration not verified (flagged lines) or the final mix stale or out of range (Part B).

## Part A: the plan (video.json, usage.json, checks.json; read every shot)
12. **Illustrates its line**: for every shot, the visual shows what the narration says at that moment (the object, mechanism or emotion named), not a generic pose. List each shot where it doesn't, with a better visual.
13. **Specific direction**: every shot names a pose, a face (emotion) and the props it needs; no shot leaves Nib in a default pose with a default face unless the line calls for neutral.
14. **No identical composition twice in a row**: consecutive shots differ in set or camera, *and* in Nib's framing or pose. (Two shots in one room are fine when the camera or framing changes.)
15. **A caption per narration beat**: every sentence-level idea gets one caption (≤ 6 words, a summary, a new caption replaces the last). Extra visual-only beats added for pacing need none.
16. **Builds where the narration explains**: every mechanism, quantity, comparison or timeline line has a build that assembles step by step and visibly changes state (tip, fill, swap).
17. **Metaphors and gags**: where a line allows exaggeration, is there one? Fail only when a line is shown as a literal floating icon.
18. **Interaction**: props held or used by Nib where it makes sense, not floating beside him.
19. **Close-ups on emotion**: shock, relief, exhaustion and similar lines use waist or face framing.
20. **Cold open faster and denser** than the chapters, and Nib present and reacting in every chapter.

## Part B: the rendered frames (out/<id>-qa/frames/, changes_*.png, contact sheet)
21. **Rich frames**: clear focal subject plus supporting elements; rooms look detailed; nothing looks like a placeholder.
22. **Readable at phone size** (imagine each frame at 1/4): every label readable, nothing important lost.
23. **Rendering defects**: misplaced faces, props off hands, half-visible elements, text clipped at the edge, captions on busy art. (A "DRAFT" tag is not a defect, but a draft is never shown to the owner.)
24. **Life**: poses change with intent across consecutive frames; Nib is not frozen for a long stretch.
25. **Audio** (measure.json, checks.json): no long silences, music far under the voice, SFX light and sparse.

## Verdict
**PASS** only if every automatic rule passes and no judgement item fails. Score = items passed / items checked. Every failure goes in `fixes` with the shot id (and frame file in Part B), what is wrong, and a concrete change (e.g. "ch2-3 @41.2s: caption 'sweet spot' sits on the timeline label; move it to y 0.22 or drop it").
