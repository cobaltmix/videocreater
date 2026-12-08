# Asset spec v2 (character, rooms, props)

Written 2026-12-08 from the owner's review of the first sample (`docs/lessons.md`, 2026-12-08 entries).
This is the contract between the procedural generators (`pipeline/art/providers/procedural/`), the library (`pipeline/library.mjs`), the Remotion template (`src/video/`) and the QA checks (`pipeline/qa/`).
Change it only together with the code that reads it.

Style rules from `assets/style/style-prompt.md` still apply to everything: flat fills, thick even near-black outline (#141414), no gradients, no text, letters or digits inside art.

---

## 1. Nib v2: body poses × faces, combined at render time

File: `pipeline/art/providers/procedural/nib.mjs`. Library ids:

| What | id | Count |
|---|---|---|
| Body (pose, head shape and hair, **no facial features**) | `character/nib__body__<pose>` | ≥ 30 poses (+ cycle frames) |
| Face layer | `character/nib__face__<face>__<view>__<eyes>__<mouth>` | ≥ 12 faces × view {front, side} × eyes {open, closed} × mouth {rest, open} |

Expressions combine freely with poses: any face on any pose that shows its face. Back views show no face.

### 1.1 Coordinates (unchanged from v1 where possible)
- Body viewBox, fixed for every pose: `VIEWBOX = { x: -420, y: -260, w: 840, h: 840 }`.
- Ground line `FOOT_Y = 556`. Standing figure height = `FOOT_Y - HAIR_TOP` = 570 (`HAIR_TOP = -14`).
- Head-local frame (used by the face layer): x = 0 is the head centre line, y = 0 is the top of the head skin, head is 190 × 200, so head centre = (0, 100).
- Face viewBox, fixed: `FACE_VIEWBOX = { x: -120, y: -60, w: 240, h: 300 }` in head-local units.
- Outline 8 units (= 4 % of head height).

### 1.2 Exports
```js
export const VIEWBOX, FOOT_Y, HAIR_TOP, FACE_VIEWBOX;
export const POSES;          // string[] (>= 30), the names below
export const CYCLES;         // { walk: "walk_2", run: "run_2" }  alternate frames, swapped every 6 frames by Remotion
export const FACES;          // string[] (>= 12)
export function nibBodySvg({ pose, style }) -> { svg, meta }
export function nibFaceSvg({ face, view = "front", eyes = "open", mouth = "rest", style }) -> { svg, meta }
export function poseMeta(pose) -> meta      // same meta as nibBodySvg, without drawing (Remotion imports this)
```
`meta` of a body:
```js
{
  viewBox, footY, headHeight: 200, outline: 8, palette: [...hex],
  head: { x, y, rot, scale, view: "front" | "side" | "back" },
  //   maps head-local -> viewBox:  translate(x, y) rotate(rot deg) scale(scale) translate(0, -100)
  //   upright front head: { x: 0, y: 100, rot: 0, scale: 1, view: "front" }
  //   side views face viewer-right; Remotion mirrors the whole figure for "flip"
  hands: { l: [x, y] | null, r: [x, y] | null, both: [x, y] | null },
  //   where a held prop's centre goes (viewBox units). l/r = the hand on the viewer's left/right.
  //   null = that hand is busy/hidden in this pose and cannot hold anything.
  bbox: [x0, y0, x1, y1],      // tight bounds of the drawn figure, viewBox units (QA overlap + framing)
  grounded: true | false,      // true: lowest pixel sits on FOOT_Y (autocheck); false for jump, fall, peek
  edge: null | "left" | "right" // peek poses: which frame edge the figure hides behind
}
```
`meta` of a face: `{ viewBox: FACE_VIEWBOX, palette: [...] }`.

### 1.3 Pose list (all required; names are the API)
`stand, wave, point_left, point_right, point_up, shrug, facepalm, arms_crossed, thumbs_up, hands_on_hips, hands_on_head, cheer, think, present, hold_left, hold_right, hold_both, drink, eat, typing, read, walk, run, jump, fall, sit_chair, sit_floor, lie, sleep, yawn, shiver, sweat_wipe, peek, back, side`
plus cycle frames `walk_2, run_2`.

Notes per pose:
- `point_left/right/up`: the pointing hand ends in a clear pointing shape (round hand + finger nub), arm straight toward that side.
- `hold_left/right`: one arm bent, hand at chest height on that side, ready for a prop at `hands.l` / `hands.r`. The other arm down.
- `hold_both`: both hands together in front of the chest (`hands.both`), for a book, box, pillow.
- `drink`: hand raised to the mouth (`hands.r` at the mouth, a cup will be drawn there). `eat`: same idea, hand at mouth, other hand holding at waist (`hands.l`).
- `typing`: standing behind a desk line, both forearms forward and down (rooms with a desk foreground cover the legs).
- `read`: both hands hold an open book in front of the chest (`hands.both`), head tilted down slightly.
- `walk`, `walk_2`, `run`, `run_2`: side view (head `view: "side"`), mid-stride; `run` leans forward with bent arms. The pairs alternate to read as a cycle.
- `jump`: both feet off the ground, arms up, `grounded: false`.
- `fall`: tipping over backwards, body tilted ~35°, one leg kicked up, arms flailing, `grounded: false`.
- `sit_chair`: sits on a simple wooden chair drawn in the same SVG (chair colours go in `meta.palette`). Feet on `FOOT_Y`.
- `sit_floor`: cross-legged on the ground line.
- `lie`: lying on the back on the ground line, head on the viewer's left, head rotated −90°, awake. `sleep`: lying on the side, knees slightly bent, head on a small pillow (in the SVG). Both `grounded: true` (body rests on `FOOT_Y`).
- `yawn`: both arms stretched up and out. `shiver`: arms wrapped around the torso, knees together. `sweat_wipe`: one hand wiping the brow.
- `peek`: figure leans in from the right frame edge: only head, one shoulder and one hand curling round an invisible edge are drawn; everything right of x ≈ +60 is cut off cleanly at a vertical line. `edge: "right"`, `grounded: false`. Remotion places it at the frame edge (and mirrors it for the left edge).
- `back`: seen from behind: back of the head is all hair (navy) except ears and the neck, no face, `head.view: "back"`.
- `side`: standing in profile facing viewer-right, `head.view: "side"`.

### 1.4 Faces (all required)
`neutral, happy, laugh, excited, smug, sad, crying, worried, scared, shocked, angry, disgusted, confused, tired, sleeping, dizzy, yawning`

- Front view: capsule eyes as in v1 (see `assets/style/nib-reference-sheet.png`), cheek dots always on.
- Side view: the same expression with features shifted toward the facing side (eyes at about x = +30 and +62, mouth at x ≈ +45, one cheek dot), so it reads as a profile or three-quarter face.
- `eyes: "closed"` is the blink frame: eyes become short downward arcs (or stay as they are for faces whose eyes are already closed: `laugh`, `sleeping`, `yawning`).
- `mouth: "open"` is the talking frame: the expression's own mouth, opened a little (a smile becomes an open smile, a frown an open frown). Used for the 2-frame mouth flap.
- Faces that already have props of their own (tears for `crying`, a sweat drop for `scared`) draw them inside the face layer.

---

## 2. Rooms v2

File: `pipeline/art/providers/procedural/rooms.mjs`. Library ids: `bg/<room>`, `bg/<room>__<variant>`, and the same with `__fg` for the foreground layer.

### 2.1 Exports
```js
export const ROOMS;     // { [room]: { variants: ["day", "night"?], abstract?: true, label: "Kitchen" } }
export function roomSvg({ room, variant = "day", layer = "bg" | "fg", style }) -> { svg, meta }
export function roomMeta(room, variant = "day") -> meta   // same as roomSvg().meta, no drawing (Remotion imports this)
```
`meta`:
```js
{
  room, variant, layer, abstract: false,
  floorY: 0.88,          // fraction of 1080 where a standing character's feet go in the wide camera
  cams: {                // 16:9 rects in the 1920x1080 room, each a different-looking shot
    wide:   { x: 0, y: 0, w: 1920, h: 1080 },
    medium: { x, y, w, h },   // ~55-70 % of the width, centred on one side of the room
    close:  { x, y, w, h },   // ~30-45 % of the width, on one feature (the stove, the bed, the window)
  },
  objects: [{ name, layer: "wall" | "furniture" | "foreground" }],  // the same list as the data-obj tags
  light: "window" | "lamp" | "ceiling" | ...,
  textures: ["floorboards", "skirting", "tiles", "rug", ...]
}
```

### 2.2 Room list
Required rooms: `kitchen, bedroom, office, living_room, bathroom, cafe, street, park, shop, classroom, lab, gym, doctor, bar, bus`.
Night variants (at least): `bedroom, kitchen, living_room, street, park, office`. Night = darker, cooler wall and window colours, the window shows a night sky (moon, stars), and a lamp is on.
Abstract (no object minimum, `abstract: true`): `inside_body` (vessel walls, floating blood cells, a few nerve lines), `pattern_dots` (stage yellow with a big soft dot grid), `pattern_rays` (sunburst rays from the centre in two yellows).
Together that is ≥ 24 distinct backgrounds.

### 2.3 Every non-abstract room must have
1. **At least 12 distinct objects** across **three depth layers**: wall items (shelves, frames, clocks, posters, windows), furniture (counters, beds, sofas, desks, machines), and foreground items in the **fg layer**, drawn in front of the character (a plant, a table edge, a chair back, a bin, a counter end). At least 2 foreground items, at least 4 of each of the other two layers.
2. **A wall/floor split with texture**: a skirting board and floorboards, tiles, a rug or a carpet pattern (thin darker strokes, still flat colours).
3. **A window or a visible light source** (lamp, ceiling light, sun in a window).
4. **Tags** for the automatic check: wrap each object in `<g data-obj="fridge" data-layer="wall|furniture|foreground">`; wrap textures in `<g data-texture="floorboards">`; wrap the light source in `<g data-light="window">`.
5. **Three cameras** in `meta.cams` (wide, medium, close) that give genuinely different shots of the same room.

Layout rules:
- Keep the band x 33–67 %, y 25–88 % of the wide shot free of tall furniture in front of the wall line so the character can stand there (objects on the wall behind are fine).
- Wall decor in the wide shot stays below y = 250 (the chapter title and badge sit above it).
- The fg layer is transparent everywhere except its foreground items; foreground items stay in the bottom 30 % of the frame or at the far left/right 20 %, and cover at most 25 % of the frame.
- Wall colours may vary per room (warm, saturated, flat), but must not be the badge white #FFFFFF.
- Outline 8 px in room units, same ink colour; fills flat.

---

## 3. Props v2

File: `pipeline/art/providers/procedural/props.mjs`. Library ids: `prop/<name>` (variant a) and `prop/<name>__b` (variant b). Badge icons stay `icon/<name>` (raw Twemoji).

```js
export const CATALOG;   // { [name]: { a: "☕" | "custom:<key>", b: "🥤" | "custom:<key>", tags: ["drink", ...] } }
export async function propSvg({ name, variant = "a", style, cfg }) -> { svg, meta }
export async function iconSvg({ name, cfg }) -> { svg, meta }
```
- **At least 40 props, each with 2 variants** that look clearly different (a full and an empty glass, a closed and an open book, a phone and a phone showing a notification, a full battery and an empty one). Prefer things the character can hold or use.
- Variants come from Twemoji (CC BY 4.0) or are drawn in the same 36 × 36 unit style as custom SVG (`CUSTOM` map). Custom art: flat colours, no text or digits.
- The house outline (dilated silhouette in ink) is added to every prop, as in v1.
- Badge icons: any CATALOG name or emoji works as an icon (raw Twemoji, no outline).

---

## 4. What the reviewer and the QA check enforce
- Asset reviewer (`.claude/agents/asset-reviewer.md`): the checklist there, including the v2 items (pose and face match their names, room object/layer/texture/light/camera requirements, prop variants clearly different).
- Storyboard reviewer (`.claude/agents/storyboard-reviewer.md`) and `npm run video -- qa`: pacing, repetition, framing, captions, typos, audio. See `docs/style-bible.md` §10.
