# Rubric: art assets (asset-reviewer)

Basis: `assets/style/style.json`, `assets/style/style-prompt.md`, `assets/style/nib-reference-sheet.png`, `docs/asset-spec.md` (v2 contract), `docs/style-bible.md` §1, §5, §6, §10, `docs/character-brief.md`, and the 2026-12-08 entries in `docs/lessons.md`. Automated checks (transparency, clipping, outline ratio, palette lock, stroke width, foot line, room tags, cameras, fg coverage) have already passed; judge what pixel maths can't.

## Checklist (reject the asset if any item fails)
1. **Style**: thick, even, near-black outline; flat fills, no gradients or photo texture; house palette (Nib) or clean Twemoji-like colours (props). No text, letters, digits or watermarks anywhere (signs, clocks and posters use pictograms or tick marks).
2. **Nib on-model** (bodies and faces): rounded-square head, navy slab hair with a straight fringe, solid capsule eyes (or the expression's variant), coral cheek dots, peach skin, teal tee, charcoal trousers, black shoes, outlined tube limbs, round hands; proportions as on the reference sheet.
3. **Anatomy**: exactly two arms, two legs, two hands, one head; no detached limbs; no limb crossing the face by accident.
4. **Pose matches its name** (`nib__body__<pose>`), readable at phone size.
5. **Face matches its name** (`nib__face__<face>__<view>__<eyes>__<mouth>`): the emotion reads; `side` faces sit toward the facing side; `closed` eyes = a blink; `open` mouth = the same expression talking.
6. **Rooms** (`bg/<room>[__variant]`): recognisable; ≥ 12 visible objects in three depth layers; textured wall/floor split; a window or light source; night variants look like night; centre clear for Nib; medium and close cameras clearly different from the wide and from each other; `__fg` layers only hold items low or at the sides.
7. **Props** (`prop/<name>`, `prop/<name>__b`): recognisable at small size, centred, nothing cut off; variant b clearly different from a (open/closed, full/empty, lit/unlit).
8. **Clarity at 1/4 size** (a phone).

## Verdict
Per asset: approve, or reject with the checklist item and what to change. Score for the stage report = approved / reviewed. The stage passes when every asset the video needs is approved; an asset rejected 3 times stays in `assets/library/FLAGGED.md` for the owner.
