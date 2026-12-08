# Character Brief: original channel mascot

Status: **Decided: Option A "Nib"** (owner, 2026-12-07; see `docs/lessons.md`).
Sketches: `docs/style-bible-assets/mascots/option_A.png`, `option_B.png`, `option_C.png`. The SVG sources sit next to them and `docs/style-bible-assets/tools/mascots.py` regenerates them.

## Why we need our own
- The reference channel's character is part of its identity. Reusing or lightly re-skinning it is copying, and an interchangeable look works against us under YouTube's inauthentic and reused content rules (`docs/playbook/policy.md` §1–2).
- We keep the **genre** (thick outline, flat fill, minimal features, cut-out pose swaps). We change the **identity**.

## Genre constraints (shared by all options)
Taken from the measured reference style in `docs/style-bible.md` §5:
- **Outline** near-black #141414, about **4 % of head height**. That is ≈0.6–0.8 % of frame height on a full-body shot (6–9 px at 1080p) and ≈1.1–1.4 % on a big bust. Scale the line with camera zoom.
- **Flat fills only.** No gradients. A soft grey contact shadow under the feet is allowed.
- **About 2.7–3 heads tall.** A big head is what keeps expressions readable at phone size.
- **Minimal face.** Eyes, a mouth and optional brows. Every expression has to read from those alone.
- **Built as swappable parts:** head, eyes, mouth, brows, torso, arms, legs, props. Poses change by cut-out replacement every ~2 s (`style-bible.md` §7.1), so each part needs a library of states, not frame-by-frame animation.
- **Has to work on a flat yellow-family stage.** Skin and clothing must not blend into the background or into the #EAEAEA / #9E7100 floor bands.

## What must differ from the reference character
For reference, the reference character is described in `style-bible.md` §5. In short:
- round or egg-shaped head
- bald with 3–5 thin wavy hair strands
- white-sclera eyes with black pupils
- C-shaped ears
- single-line stick limbs
- nude cream body, one fill for skin and body

The reference's Era C character is a white bean-shaped body with a brown mop of hair, navy tee and khaki shorts. We must avoid that one too.

| Requirement | Option A "Nib" | Option B "Ozzy" | Option C "Pebble" |
|---|---|---|---|
| **Head shape** | rounded **square** (squircle), 0.95:1 w:h | **wide horizontal oval**, 1.4:1 w:h | **gumdrop**: narrow crown, wide jaw |
| **Hair** | solid navy **slab** with a dead-straight fringe at 35–40 % of head height | **three tall orange spikes** in a crest | **no visible hair**: red knit **beanie with pompom** |
| **Signature feature** | **coral cheek dots**, always on | **headphones resting around the neck** | **yellow and blue striped scarf** with one hanging tail |
| Eyes | solid black **vertical capsules**, no white | white circles with dot pupils under **flat heavy lids** | small **solid dots** under thick bar brows |
| Limbs | **outlined tube limbs** with round hands | same | same |
| Body | teal tee, charcoal trousers, black shoes | violet tee, dark slate trousers | off-white tee, denim trousers |
| Skin | warm peach #F2B98C | tan #C98A5E | light #FBE3C8 |

All three replace the reference's stick limbs with tube limbs and give the mascot clothes by default. Together with the head and hair changes, the silhouette is different even when filled solid black.

## Option details

### A. "Nib": friendly and tidy, the "explainer kid"
- Palette: skin #F2B98C, hair #24385B, shirt #2FB39A, trousers #3B3B48, cheeks #F0786A, outline #141414.
- Expression system:
  - Eyes are capsules that change by height: tall = alert, squashed = tired, arcs = happy.
  - Brows show up only for worried or angry.
  - Cheek dots always stay on screen, so the character is recognisable even as a tiny icon.
- Strength: reads cleanly at thumbnail size, and the square head is distinctive in silhouette.
- Risk: the capsule eyes give a smaller range for "high" or "bloodshot" effects. Do those with eye tints and lid shapes.

### B. "Ozzy": energetic and a bit cynical, the "been there" narrator
- Palette: skin #C98A5E, crest #E2621B, shirt #5B4FC4, trousers #2E3A3F, headphones #1FA4D8.
- Expression system:
  - The lid height on the white eyes does most of the work.
  - Wide open = shock, half-lidded = default deadpan, closed arcs = happy.
- Strength: a big expressive range through the eye whites, and the strongest silhouette of the three (crest plus wide head).
- Risk: the reference also leans on half-lidded eyes. Keep Ozzy's default lids higher than the sketch (open eyes), and use heavy lids only as an expression.

### C. "Pebble": calm and cosy, the "curious friend"
- Palette: skin #FBE3C8, beanie #E5484D / cuff #B8323A, scarf #F4B400 + #2C7DA0 stripes, shirt #F2EFE6, trousers #4A6FA5.
- Expression system:
  - The bar brows carry the emotion (angle and height). The dot eyes stay simple and change only to arcs or Xs.
- Strength: the most ownable look. Beanie and scarf form a brand colour block (red, yellow, blue) that can carry into badges and thumbnails.
- Risk:
  - The light skin and off-white shirt are close to the reference's cream body. If chosen, move the shirt to a saturated colour.
  - The beanie must never come off, or the hair question returns.

## Production spec for whichever option is chosen
- Master art is SVG at a 1000 px figure height. Stroke is 10 px on the 1000 px master (= 1 %); scale strokes with the figure.
- **Required part library (v1):**
  - eyes: 8 states (neutral, happy arcs, wide, tired, closed, worried, X, tinted "affected" variant)
  - mouths: 8 (neutral, smile, open laugh, o, frown, wavy, teeth-gritted, scream)
  - brows: 4
  - arms: 10 poses (down, wave, point, both up, hands on head, crossed, hold prop, thumbs up, shrug, typing)
  - bodies: 6 (stand, sit, lie top-down, slump, walk, back view)
  - 3 head turns: front, ¾ left, ¾ right
- **Effects allowed:** colour tint on the whole figure (sick or drained), ghost duplicate, exposed-brain overlay. All three are genre-standard; draw them in our own style.
- Remotion: build it as a React component with props `{expression, armPose, bodyPose, facing, tint}`, so scripts can call poses by name.

## Decision
**Pick A, B or C (or mix: e.g. A's head and hair with C's scarf).** Record the choice and the reason in `docs/lessons.md` as owner feedback.
