// Nib, the channel mascot (owner decision 2026-12-07, docs/character-brief.md Option A).
// v2 (docs/asset-spec.md §1): body poses and face layers are separate SVGs that Remotion composites:
//   body  = pose, head shape, hair, ears, clothes; no facial features (except `back`, which has no face)
//   face  = eyes, brows, mouth, cheek dots (+ tears / sweat), drawn in head-local units
// The face lands on the head through meta.head: translate(x y) rotate(rot) scale(scale) translate(0 -100).
// The body draws its head with exactly that transform, so the two match by construction.
//
// Body frame: x = 0 is the body centre, y = 0 is the top of the head skin of a standing figure.
// Head is 190 x 200; outline = 4 % of head height = 8 (style.json outline.headRatio).
// Browser-safe: no Node imports (Remotion imports poseMeta from this file).

export const VIEWBOX = { x: -420, y: -260, w: 840, h: 840 };
export const FOOT_Y = 556;
export const HAIR_TOP = -14;
export const FACE_VIEWBOX = { x: -120, y: -60, w: 240, h: 300 };
const HEAD_H = 200;

export const POSES = [
  "stand", "wave", "point_left", "point_right", "point_up", "shrug", "facepalm", "arms_crossed", "thumbs_up",
  "hands_on_hips", "hands_on_head", "cheer", "think", "present", "hold_left", "hold_right", "hold_both", "drink",
  "eat", "typing", "read", "walk", "run", "jump", "fall", "sit_chair", "sit_floor", "lie", "sleep", "yawn",
  "shiver", "sweat_wipe", "peek", "back", "side",
];
export const CYCLES = { walk: "walk_2", run: "run_2" };
export const FACES = [
  "neutral", "happy", "laugh", "excited", "smug", "sad", "crying", "worried", "scared", "shocked", "angry",
  "disgusted", "confused", "tired", "sleeping", "dizzy", "yawning",
];

// Fallback when no style object is passed (poseMeta in the browser). Mirrors assets/style/style.json.
const DEFAULT_STYLE = {
  outline: { color: "#141414", headRatio: 0.04 },
  character: { nib: { skin: "#F2B98C", hair: "#24385B", shirt: "#2FB39A", trousers: "#3B3B48", cheek: "#F0786A", shoe: "#141414", mouth: "#7A2230", white: "#FFFFFF" } },
};
// Extra flat colours used by some poses/faces (all listed in meta.palette).
const EXTRA = { tongue: "#E86A6A", tear: "#6EC6F0", wood: "#C8833F", woodDark: "#8E5523", pillow: "#E4ECF7", book: "#E8231A", vein: "#E8231A" };

function colours(style) {
  const s = style ?? DEFAULT_STYLE;
  const c = s.character?.nib ?? DEFAULT_STYLE.character.nib;
  const K = s.outline?.color ?? "#141414";
  const SW = +(HEAD_H * (s.outline?.headRatio ?? 0.04)).toFixed(2);
  return { K, SW, skin: c.skin, hair: c.hair, shirt: c.shirt, trousers: c.trousers, cheek: c.cheek, shoe: c.shoe ?? K, mouth: c.mouth, white: c.white ?? "#FFFFFF", ...EXTRA };
}
const paletteOf = (C) => [...new Set([C.K, C.skin, C.hair, C.shirt, C.trousers, C.cheek, C.shoe, C.mouth, C.white, ...Object.values(EXTRA)].map((x) => x.toUpperCase()))];

// ---------------------------------------------------------------- 2D affine helpers
const I = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const T = (x, y) => [1, 0, 0, 1, x, y];
const R = (deg, cx = 0, cy = 0) => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return mul(T(cx, cy), mul([c, s, -s, c, 0, 0], T(-cx, -cy)));
};
const S = (sx, sy = sx) => [sx, 0, 0, sy, 0, 0];
const ap = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const r2 = (v) => Math.round(v * 100) / 100;
const mstr = (m) => `matrix(${m.map(r2).join(" ")})`;
const P = (pts) => pts.map((p) => `${r2(p[0])},${r2(p[1])}`);

// ---------------------------------------------------------------- pen: SVG strings + extent tracking
class Pen {
  constructor(C, root) { this.C = C; this.m = root; this.box = [Infinity, Infinity, -Infinity, -Infinity]; }
  ext(x, y, r = 0) {
    const [X, Y] = ap(this.m, [x, y]);
    const b = this.box;
    b[0] = Math.min(b[0], X - r); b[1] = Math.min(b[1], Y - r); b[2] = Math.max(b[2], X + r); b[3] = Math.max(b[3], Y + r);
  }
  g(m, fn) {
    const old = this.m; this.m = mul(old, m);
    const s = fn(); this.m = old;
    return s ? `<g transform="${mstr(m)}">${s}</g>` : "";
  }
  // outlined tube polyline; outline first, then fill, so joints are seamless
  tube(pts, fill, w = 22) { return this.tubeOutline(pts, w) + this.tubeFill(pts, fill, w); }
  tubeOutline(pts, w = 22) {
    const { K, SW } = this.C;
    pts.forEach((p) => this.ext(p[0], p[1], w / 2 + SW));
    return `<path d="M${P(pts).join(" L")}" fill="none" stroke="${K}" stroke-width="${w + 2 * SW}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  tubeFill(pts, fill, w = 22) {
    return `<path d="M${P(pts).join(" L")}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  circle(x, y, r, fill) {
    const { K, SW } = this.C; this.ext(x, y, r + SW / 2);
    return `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r}" fill="${fill}" stroke="${K}" stroke-width="${SW}"/>`;
  }
  ellipse(x, y, rx, ry, fill) {
    const { K, SW } = this.C;
    for (const [dx, dy] of [[-rx, 0], [rx, 0], [0, -ry], [0, ry], [-rx * 0.71, -ry * 0.71], [rx * 0.71, -ry * 0.71], [-rx * 0.71, ry * 0.71], [rx * 0.71, ry * 0.71]]) this.ext(x + dx, y + dy, SW / 2);
    return `<ellipse cx="${r2(x)}" cy="${r2(y)}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${K}" stroke-width="${SW}"/>`;
  }
  rect(x, y, w, h, rx, fill) {
    const { K, SW } = this.C;
    this.ext(x, y, SW / 2); this.ext(x + w, y, SW / 2); this.ext(x, y + h, SW / 2); this.ext(x + w, y + h, SW / 2);
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ry="${rx}" fill="${fill}" stroke="${K}" stroke-width="${SW}"/>`;
  }
  extRect(pts, r) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    this.ext(x0, y0, r); this.ext(x1, y0, r); this.ext(x0, y1, r); this.ext(x1, y1, r);
  }
  // filled outlined path; pts = points whose bounding box contains the shape (for the bbox)
  shape(d, pts, fill) {
    const { K, SW } = this.C; this.extRect(pts, SW / 2);
    return `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  // unfilled ink line (motion marks, details)
  ink(d, pts, w = 6) {
    this.extRect(pts, w / 2);
    return `<path d="${d}" fill="none" stroke="${this.C.K}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
}

// ---------------------------------------------------------------- body parts
const SHOE_D = "M-22,0 L40,0 Q40,-26 6,-26 L-8,-26 Q-22,-26 -22,0 Z"; // toe to +x, ankle above x = 0, sole on y = 0
const PIVOT = { heel: -22, mid: 0, toe: 40 };
// shoe transform: (x, y) is where the pivot point of the sole sits; dir 1 = toe right; rot in screen degrees
const shoeM = ({ x, y, dir = 1, rot = 0, pivot = "mid" }) => mul(T(x, y), mul(R(rot), mul(S(dir, 1), T(-PIVOT[pivot], 0))));
const ankleOf = (sh) => ap(shoeM(sh), [0, -22]);

function drawShoe(pen, sh) {
  return pen.g(shoeM(sh), () => pen.shape(SHOE_D, [[-22, 0], [40, 0], [-22, -26], [40, -26]], pen.C.shoe));
}
function drawLeg(pen, leg) {
  const C = pen.C;
  const pts = [leg.hip, ...(leg.knee ? [leg.knee] : []), ankleOf(leg.shoe)];
  return pen.tube(pts, C.trousers, 28) + drawShoe(pen, leg.shoe);
}

function drawHand(pen, h, at) {
  const C = pen.C;
  if (!h || h.type === "none") return "";
  const [x, y] = h.at ?? at;
  const r = h.r ?? 17;
  if (h.type === "point" || h.type === "thumb") {
    const a = ((h.dir ?? (h.type === "thumb" ? -90 : 0)) * Math.PI) / 180;
    const L = h.len ?? (h.type === "thumb" ? 40 : 32);
    const tip = [x + L * Math.cos(a), y + L * Math.sin(a)];
    return pen.tube([[x, y], tip], C.skin, h.w ?? (h.type === "thumb" ? 17 : 12)) + pen.circle(x, y, h.type === "thumb" ? 19 : r, C.skin);
  }
  if (h.type === "palm") {
    // flat open palm seen from the front, fingers pointing along dir (degrees), finger creases at the finger end
    const rx = h.rx ?? 34, ry = h.ry ?? 23, d = h.dir ?? 180;
    return pen.g(mul(T(x, y), R(d)), () => pen.ellipse(0, 0, rx, ry, C.skin) +
      pen.ink(`M${rx * 0.25},${-ry * 0.42} h${rx * 0.6} M${rx * 0.25},${ry * 0.08} h${rx * 0.66} M${rx * 0.25},${ry * 0.55} h${rx * 0.5}`, [[rx * 0.25, -ry * 0.42], [rx * 0.91, ry * 0.55]], 5));
  }
  return pen.circle(x, y, r, C.skin);
}

// Arm spec: { pts: [shoulder, elbow?, hand], layer: back|front|split|splitover|over, hand: {type, at, dir, r, layer} }
// split: whole arm behind the torso, forearm redrawn in front (seamless elbow). splitover: forearm redrawn over the head.
function forearm(pen, pts, fill) {
  const [s, e, h] = pts;
  const L = Math.hypot(s[0] - e[0], s[1] - e[1]);
  const k = Math.min(26, L * 0.5) / L;
  const back = [e[0] + (s[0] - e[0]) * k, e[1] + (s[1] - e[1]) * k];
  return pen.tubeOutline([e, h]) + pen.tubeFill([back, e, h], fill);
}
function armLayer(pen, arms, layer) {
  let s = "";
  for (const a of arms) {
    const L = a.layer ?? "back";
    if (layer === "back" && (L === "back" || L === "split" || L === "splitover")) s += pen.tube(a.pts, pen.C.skin);
    if (layer === L && (L === "front" || L === "over")) s += pen.tube(a.pts, pen.C.skin);
    if (layer === "front" && L === "split") s += forearm(pen, a.pts, pen.C.skin);
    if (layer === "over" && L === "splitover") s += forearm(pen, a.pts, pen.C.skin);
    const hl = a.hand?.layer ?? (L === "split" ? "front" : L === "splitover" ? "over" : L);
    if (hl === layer) s += drawHand(pen, a.hand ?? { type: "round" }, a.pts[a.pts.length - 1]);
  }
  return s;
}

function drawHead(pen, view) {
  const C = pen.C;
  let s = "";
  const hairFront = "M-102,84 L-102,48 Q-102,-14 -40,-14 L40,-14 Q102,-14 102,48 L102,84 L82,84 L82,72 L-82,72 L-82,84 Z";
  if (view === "front") {
    s += pen.ellipse(-99, 118, 17, 24, C.skin) + pen.ellipse(99, 118, 17, 24, C.skin);
    s += pen.rect(-95, 0, 190, 200, 62, C.skin);
    s += pen.shape(hairFront, [[-102, -14], [102, -14], [-102, 84], [102, 84]], C.hair);
  } else if (view === "side") {
    s += pen.rect(-95, 0, 190, 200, 62, C.skin);
    s += pen.shape("M-102,140 L-102,48 Q-102,-14 -40,-14 L40,-14 Q102,-14 102,48 L102,82 L88,82 L88,72 L-26,72 Q-34,72 -36,82 L-42,132 Q-44,146 -58,146 L-96,146 Q-102,146 -102,140 Z",
      [[-102, -14], [102, -14], [-102, 146], [102, 84]], C.hair);
    s += pen.ellipse(-50, 120, 16, 23, C.skin);
  } else {
    s += pen.ellipse(-99, 118, 17, 24, C.skin) + pen.ellipse(99, 118, 17, 24, C.skin);
    s += pen.rect(-95, 0, 190, 200, 62, C.skin);
    s += pen.shape("M-84,170 Q-100,150 -101,110 L-102,48 Q-102,-14 -40,-14 L40,-14 Q102,-14 102,48 L101,110 Q100,150 84,170 Z",
      [[-102, -14], [102, -14], [-102, 170], [102, 170]], C.hair);
  }
  return s;
}

function drawTorso(pen, view, len = 374) {
  const C = pen.C;
  if (len !== 374) {
    const d = `M-60,${len} L-64,246 Q-62,206 -22,206 L22,206 Q62,206 64,246 L60,${len} Z`;
    return pen.shape(d, [[-64, 206], [64, 206], [-64, len], [64, len]], C.shirt) + pen.ink("M-20,210 q20,22 40,0", [[-20, 210], [20, 222]], 6);
  }
  if (view === "side") {
    return pen.shape("M-40,374 L-46,246 Q-44,206 -14,206 L14,206 Q44,206 46,246 L40,374 Z", [[-46, 206], [46, 206], [-46, 374], [46, 374]], C.shirt) +
      pen.ink("M8,210 q12,14 26,2", [[8, 210], [34, 226]], 6);
  }
  const body = pen.shape("M-60,374 L-64,246 Q-62,206 -22,206 L22,206 Q62,206 64,246 L60,374 Z", [[-64, 206], [64, 206], [-64, 374], [64, 374]], C.shirt);
  return body + (view === "back" ? pen.ink("M-22,212 q22,8 44,0", [[-22, 212], [22, 216]], 6) : pen.ink("M-20,210 q20,22 40,0", [[-20, 210], [20, 222]], 6));
}

// ---------------------------------------------------------------- pose library
// Coordinates: arms, hands, head in the UPPER frame (moves with spec.lean / spec.uy); legs and props in the BODY frame.
// Shoulders (+-52, 236), hips (+-27, 366), torso 206..374, head centre (0, 100).
const DOWN = (s) => ({ pts: [[s * 52, 236], [s * 80, 334]], hand: { type: "round", at: [s * 82, 342] } });
const HIP = (s) => ({ pts: [[s * 52, 236], [s * 122, 298], [s * 70, 346]], hand: { type: "round", at: [s * 70, 348], layer: "front" } });
const LEG = (s, o = {}) => ({ hip: [s * 27, 366], knee: o.knee, shoe: { x: o.x ?? s * 30, y: o.y ?? FOOT_Y, dir: o.dir ?? s, rot: o.rot ?? 0, pivot: o.pivot ?? "mid" } });
const STANCE = (w = 30) => [LEG(-1, { x: -w }), LEG(1, { x: w })];
// mirror a pose spec left/right (point_left from point_right, hold_left from hold_right)
const mirrorPts = (a) => a.map(([x, y]) => [-x, y]);
function mirrorSpec(sp) {
  const m = JSON.parse(JSON.stringify(sp));
  m.arms = m.arms.map((a) => ({ ...a, pts: mirrorPts(a.pts), hand: a.hand && { ...a.hand, at: a.hand.at && [-a.hand.at[0], a.hand.at[1]], dir: a.hand.dir != null ? 180 - a.hand.dir : undefined } }));
  if (m.head?.rot) m.head.rot = -m.head.rot;
  if (m.hands) m.hands = { l: m.hands.r && [-m.hands.r[0], m.hands.r[1]], r: m.hands.l && [-m.hands.l[0], m.hands.l[1]], both: m.hands.both && [-m.hands.both[0], m.hands.both[1]] };
  m.marks = sp.marks && ((pen) => pen.g(S(-1, 1), () => sp.marks(pen)));
  return m;
}

// a point given in head-local units (head top = 0, centre x = 0) -> upper frame, for a pose's head spec
const headPt = (hd, [x, y]) => ap(mul(T(hd.dx ?? 0, 100 + (hd.dy ?? 0)), mul(R(hd.rot ?? 0), T(0, -100))), [x, y]).map(r2);

const SPEC = {};
SPEC.stand = { arms: [DOWN(-1), DOWN(1)], legs: STANCE(), hands: { l: [-82, 342], r: [82, 342] } };
SPEC.wave = {
  head: { rot: 5 },
  arms: [DOWN(-1), { pts: [[52, 236], [136, 198], [158, 88]], hand: { type: "round", r: 19, at: [160, 78], layer: "over" } }],
  legs: STANCE(),
  marks: (pen) => pen.ink("M124,46 q-12,-18 0,-38 M110,64 q-22,-26 -2,-60 M196,46 q12,-18 0,-38 M210,64 q22,-26 2,-60", [[100, 2], [222, 66]], 6),
  hands: { l: [-82, 342], r: null },
};
SPEC.point_right = {
  head: { rot: 4 },
  arms: [DOWN(-1), { pts: [[52, 236], [204, 214]], hand: { type: "point", at: [212, 212], dir: -4, layer: "over" } }],
  legs: STANCE(),
  hands: { l: [-82, 342], r: null },
};
SPEC.point_left = mirrorSpec(SPEC.point_right);
SPEC.point_up = {
  head: { rot: -4 },
  // arm raised clear of the head, out to the side; finger well above the hair line
  arms: [DOWN(-1), { pts: [[52, 236], [140, 112], [160, -52]], hand: { type: "point", at: [161, -62], dir: -88, len: 42, w: 15, r: 19, layer: "over" } }],
  legs: STANCE(),
  hands: { l: [-82, 342], r: null },
};
SPEC.shrug = {
  head: { rot: 9 },
  arms: [
    { pts: [[-52, 236], [-122, 318], [-186, 252]], hand: { type: "round", r: 19, at: [-192, 246] } },
    { pts: [[52, 236], [122, 318], [186, 252]], hand: { type: "round", r: 19, at: [192, 246] } },
  ],
  legs: STANCE(),
  marks: (pen) => pen.ink("M-206,206 l-14,-16 M-178,198 l-2,-22 M206,206 l14,-16 M178,198 l2,-22", [[-222, 174], [222, 208]], 6),
  hands: { l: null, r: null },
};
const FACEPALM_HEAD = { rot: 4, dy: 16 }; // head dropped and tilted, palm flat over the centre of the fringe
const FACEPALM_HAND = headPt(FACEPALM_HEAD, [-4, 50]);
SPEC.facepalm = {
  head: FACEPALM_HEAD,
  arms: [DOWN(-1), { layer: "splitover", pts: [[52, 236], [166, 74], [FACEPALM_HAND[0] + 30, FACEPALM_HAND[1] + 2]], hand: { type: "palm", at: FACEPALM_HAND, rx: 44, ry: 28, dir: 184 } }],
  legs: STANCE(),
  hands: { l: [-82, 342], r: null },
};
SPEC.arms_crossed = {
  arms: [
    { layer: "split", pts: [[-52, 236], [-82, 306], [30, 282]], hand: { type: "round", at: [36, 282] } },
    { layer: "split", pts: [[52, 236], [82, 300], [-30, 270]], hand: { type: "round", at: [-36, 270] } },
  ],
  legs: STANCE(34),
  hands: { l: null, r: null },
};
SPEC.thumbs_up = {
  head: { rot: -4 },
  arms: [HIP(-1), { pts: [[52, 236], [128, 300], [146, 214]], hand: { type: "thumb", at: [148, 206], len: 44, w: 18, layer: "over" } }],
  legs: STANCE(),
  marks: (pen) => pen.ink("M118,138 l-10,-14 M150,128 v-18 M182,138 l10,-14", [[106, 108], [194, 140]], 6),
  hands: { l: null, r: null },
};
SPEC.hands_on_hips = { arms: [HIP(-1), HIP(1)], legs: STANCE(44), hands: { l: null, r: null } };
SPEC.hands_on_head = {
  arms: [
    { pts: [[-52, 236], [-156, 192], [-104, 78]], hand: { type: "round", r: 19, at: [-100, 70], layer: "over" } },
    { pts: [[52, 236], [156, 192], [104, 78]], hand: { type: "round", r: 19, at: [100, 70], layer: "over" } },
  ],
  legs: STANCE(),
  hands: { l: null, r: null },
};
SPEC.cheer = {
  arms: [
    { pts: [[-52, 236], [-150, 176], [-162, 52]], hand: { type: "round", r: 20, at: [-164, 40], layer: "over" } },
    { pts: [[52, 236], [150, 176], [162, 52]], hand: { type: "round", r: 20, at: [164, 40], layer: "over" } },
  ],
  legs: [LEG(-1, { x: -54, knee: [-40, 452] }), LEG(1, { x: 54, knee: [40, 452] })],
  marks: (pen) => pen.ink("M-196,8 l-16,-16 M-164,-6 v-24 M-132,8 l16,-16 M196,8 l16,-16 M164,-6 v-24 M132,8 l-16,-16", [[-212, -30], [212, 8]], 6),
  hands: { l: null, r: null },
};
SPEC.think = {
  head: { rot: 8 },
  arms: [
    { layer: "split", pts: [[-52, 236], [-74, 330], [60, 328]], hand: { type: "round", at: [62, 326] } },
    { layer: "split", pts: [[52, 236], [84, 322], [40, 214]], hand: { type: "round", r: 18, at: [38, 212], layer: "over" } },
  ],
  legs: STANCE(),
  marks: (pen) => pen.circle(134, 40, 9, pen.C.white) + pen.circle(160, 0, 13, pen.C.white) + pen.circle(196, -48, 19, pen.C.white),
  hands: { l: null, r: null },
};
SPEC.present = {
  head: { rot: 6 },
  arms: [HIP(-1), { pts: [[52, 236], [124, 304], [204, 264]], hand: { type: "round", r: 19, at: [212, 258] } }],
  legs: STANCE(),
  hands: { l: null, r: [214, 226] },
};
SPEC.hold_right = {
  arms: [DOWN(-1), { pts: [[52, 236], [108, 330], [104, 262]], hand: { type: "round", r: 18, at: [104, 258], layer: "front" } }],
  legs: STANCE(),
  hands: { l: [-82, 342], r: [104, 244] },
};
SPEC.hold_left = mirrorSpec(SPEC.hold_right);
SPEC.hold_both = {
  arms: [
    { layer: "split", pts: [[-52, 236], [-92, 318], [-26, 292]], hand: { type: "round", at: [-24, 290] } },
    { layer: "split", pts: [[52, 236], [92, 318], [26, 292]], hand: { type: "round", at: [24, 290] } },
  ],
  legs: STANCE(),
  hands: { l: null, r: null, both: [0, 276] },
};
SPEC.drink = {
  head: { rot: -7 },
  arms: [DOWN(-1), { layer: "split", pts: [[52, 236], [116, 300], [46, 196]], hand: { type: "round", r: 18, at: [42, 190], layer: "over" } }],
  legs: STANCE(),
  hands: { l: [-82, 342], r: [12, 168] },
};
SPEC.eat = {
  head: { rot: 5 },
  arms: [
    { layer: "split", pts: [[-52, 236], [-94, 322], [-48, 340]], hand: { type: "round", at: [-46, 340] } },
    { layer: "split", pts: [[52, 236], [116, 300], [44, 196]], hand: { type: "round", r: 18, at: [40, 190], layer: "over" } },
  ],
  legs: STANCE(),
  hands: { l: [-46, 326], r: [10, 168] },
};
SPEC.typing = {
  head: { dy: 6 },
  arms: [
    { layer: "split", pts: [[-52, 236], [-92, 318], [-40, 352]], hand: { type: "round", at: [-38, 354] } },
    { layer: "split", pts: [[52, 236], [92, 318], [40, 352]], hand: { type: "round", at: [38, 354] } },
  ],
  legs: STANCE(),
  marks: (pen) => pen.ink("M-70,392 l-8,14 M-46,398 v16 M70,392 l8,14 M46,398 v16", [[-78, 392], [78, 414]], 6),
  hands: { l: null, r: null },
};
SPEC.read = {
  head: { dy: 16, rot: 6 }, // dropped and tilted toward the book
  arms: [
    { layer: "split", pts: [[-52, 236], [-96, 322], [-74, 300]], hand: { type: "none" } },
    { layer: "split", pts: [[52, 236], [96, 322], [74, 300]], hand: { type: "none" } },
  ],
  legs: STANCE(),
  front: (pen) => {
    const C = pen.C;
    return pen.shape("M-86,250 L-4,262 L4,262 L86,250 L86,334 L4,344 L-4,344 L-86,334 Z", [[-86, 250], [86, 250], [-86, 344], [86, 344]], C.book) +
      pen.shape("M-76,244 Q-38,240 0,256 L0,336 Q-38,322 -76,326 Z", [[-76, 240], [0, 256], [-76, 326], [0, 336]], C.white) +
      pen.shape("M76,244 Q38,240 0,256 L0,336 Q38,322 76,326 Z", [[76, 240], [0, 256], [76, 326], [0, 336]], C.white) +
      pen.ink("M-62,266 q28,-4 50,6 M-62,286 q28,-4 50,6 M62,266 q-28,-4 -50,6 M62,286 q-28,-4 -50,6", [[-62, 262], [62, 292]], 5) +
      pen.circle(-82, 300, 17, C.skin) + pen.circle(82, 300, 17, C.skin);
  },
  hands: { l: null, r: null, both: [0, 292] },
};
// ----- side views (face viewer-right)
const SIDE_LEG = (hipX, knee, shoe) => ({ hip: [hipX, 366], knee, shoe: { dir: 1, pivot: "mid", ...shoe } });
SPEC.side = {
  view: "side",
  arms: [
    { pts: [[-4, 236], [-10, 342]], hand: { type: "round", at: [-10, 346] } },
    { layer: "front", pts: [[6, 238], [8, 340]], hand: { type: "round", at: [8, 346] } },
  ],
  legs: [SIDE_LEG(-6, null, { x: -14, y: FOOT_Y }), SIDE_LEG(8, null, { x: 6, y: FOOT_Y })],
  hands: { l: null, r: [10, 346] },
};
SPEC.walk = {
  view: "side", lean: 3,
  arms: [
    { pts: [[-4, 236], [-34, 296], [-62, 336]], hand: { type: "round", at: [-64, 338] } },
    { layer: "front", pts: [[6, 238], [30, 298], [58, 336]], hand: { type: "round", at: [60, 338] } },
  ],
  legs: [
    SIDE_LEG(4, [44, 448], { x: 66, y: FOOT_Y, rot: -16, pivot: "heel" }),
    SIDE_LEG(-4, [-26, 452], { x: -54, y: FOOT_Y, rot: 24, pivot: "toe" }),
  ],
  hands: { l: null, r: null },
};
SPEC.walk_2 = {
  view: "side", lean: 2, uy: -8,
  arms: [
    { pts: [[-4, 236], [-16, 300], [-22, 342]], hand: { type: "round", at: [-22, 344] } },
    { layer: "front", pts: [[6, 238], [12, 300], [22, 340]], hand: { type: "round", at: [24, 342] } },
  ],
  legs: [
    SIDE_LEG(4, [46, 430], { x: 26, y: 510, rot: 18 }),
    SIDE_LEG(-4, [2, 448], { x: -4, y: FOOT_Y }),
  ],
  hands: { l: null, r: null },
};
SPEC.run = {
  view: "side", lean: 14,
  arms: [
    { pts: [[-4, 236], [-54, 270], [-66, 326]], hand: { type: "round", at: [-66, 330] } },
    { layer: "front", pts: [[6, 238], [46, 300], [92, 262]], hand: { type: "round", r: 18, at: [96, 258] } },
  ],
  legs: [
    SIDE_LEG(4, [74, 430], { x: 82, y: FOOT_Y, rot: -6, pivot: "heel" }),
    SIDE_LEG(-4, [-44, 446], { x: -112, y: 452, rot: 64, pivot: "mid" }),
  ],
  marks: (pen) => pen.ink("M-250,250 h70 M-280,300 h90 M-250,350 h70", [[-280, 250], [-180, 350]], 7),
  hands: { l: null, r: null },
};
SPEC.run_2 = {
  view: "side", lean: 14, uy: -6,
  arms: [
    { pts: [[-4, 236], [36, 296], [80, 262]], hand: { type: "round", r: 18, at: [84, 258] } },
    { layer: "front", pts: [[6, 238], [-48, 274], [-58, 330]], hand: { type: "round", at: [-58, 334] } },
  ],
  legs: [
    SIDE_LEG(4, [84, 392], { x: 70, y: 470, rot: 26 }),
    SIDE_LEG(-4, [16, 456], { x: -6, y: FOOT_Y, rot: 0 }),
  ],
  marks: (pen) => pen.ink("M-250,250 h70 M-280,300 h90 M-250,350 h70", [[-280, 250], [-180, 350]], 7),
  hands: { l: null, r: null },
};
// ----- whole-body moves
SPEC.jump = {
  B: T(0, -70), grounded: false,
  arms: [
    { pts: [[-52, 236], [-128, 170], [-158, 66]], hand: { type: "round", r: 20, at: [-160, 56], layer: "over" } },
    { pts: [[52, 236], [128, 170], [158, 66]], hand: { type: "round", r: 20, at: [160, 56], layer: "over" } },
  ],
  legs: [LEG(-1, { knee: [-70, 430], x: -40, y: 500, rot: 28 }), LEG(1, { knee: [70, 430], x: 40, y: 500, rot: -28 })],
  marks: (pen) => pen.ink("M-50,560 v40 M0,570 v50 M50,560 v40", [[-50, 560], [50, 620]], 7),
  hands: { l: null, r: null },
};
SPEC.fall = {
  B: mul(T(150, -50), R(-35, 0, 556)), grounded: false,
  head: { rot: 12 },
  arms: [
    { pts: [[-52, 236], [-148, 210], [-176, 112]], hand: { type: "round", r: 19, at: [-178, 100] } },
    { pts: [[52, 236], [150, 186], [208, 108]], hand: { type: "round", r: 19, at: [214, 100] } },
  ],
  legs: [LEG(-1, { knee: [-34, 452] }), { hip: [27, 366], knee: [118, 380], shoe: { x: 196, y: 372, dir: 1, rot: -70, pivot: "mid" } }],
  marks: (pen) => pen.ink("M-214,70 q-18,20 -8,46 M-226,150 q-14,16 -6,36 M252,70 q20,12 18,40 M256,150 q16,10 12,32", [[-232, 70], [270, 186]], 6),
  hands: { l: null, r: null },
};
// ----- sitting / lying
SPEC.sit_chair = {
  uy: 84,
  arms: [
    { pts: [[-52, 236], [-88, 300], [-100, 356]], hand: { type: "round", at: [-102, 360], layer: "front" } },
    { pts: [[52, 236], [88, 300], [100, 356]], hand: { type: "round", at: [102, 360], layer: "front" } },
  ],
  legs: [
    { hip: [-26, 444], knee: [-74, 472], shoe: { x: -74, y: FOOT_Y, dir: -1 } },
    { hip: [26, 444], knee: [74, 472], shoe: { x: 74, y: FOOT_Y, dir: 1 } },
  ],
  behind: (pen) => {
    const C = pen.C;
    return pen.rect(-118, 296, 20, 160, 6, C.woodDark) + pen.rect(98, 296, 20, 160, 6, C.woodDark) +
      pen.rect(-126, 290, 252, 40, 10, C.wood) +
      pen.rect(-114, 470, 20, 86 - 4, 5, C.woodDark) + pen.rect(94, 470, 20, 86 - 4, 5, C.woodDark) +
      pen.rect(-134, 448, 268, 28, 8, C.wood);
  },
  hands: { l: [-102, 350], r: [102, 350] },
};
SPEC.sit_floor = {
  uy: 156,
  arms: [
    { pts: [[-52, 236], [-108, 296], [-136, 340]], hand: { type: "round", at: [-138, 344], layer: "front" } },
    { pts: [[52, 236], [108, 296], [136, 340]], hand: { type: "round", at: [138, 344], layer: "front" } },
  ],
  legsFront: true,
  legs: [
    { hip: [22, 512], knee: [146, 512], shoe: { x: -64, y: FOOT_Y, dir: -1 } },
    { hip: [-22, 512], knee: [-146, 512], shoe: { x: 64, y: FOOT_Y, dir: 1 } },
  ],
  hands: { l: [-138, 344], r: [138, 344] },
};
SPEC.lie = {
  B: R(-90), autoGround: true, centerX: true,
  arms: [
    { pts: [[-52, 236], [-128, 176], [-70, 70]], hand: { type: "none" } },
    { pts: [[52, 236], [128, 176], [70, 70]], hand: { type: "none" } },
  ],
  legs: [LEG(-1, { x: -30, dir: 1 }), { hip: [27, 366], knee: [128, 438], shoe: { x: 70, y: FOOT_Y, dir: 1, rot: 0 } }],
  hands: { l: null, r: null },
};
SPEC.sleep = {
  B: R(-90), autoGround: true, centerX: true,
  head: { dx: 96, rot: 0 },
  neck: [[0, 216], [70, 176]],
  arms: [
    { layer: "split", pts: [[52, 236], [96, 316], [40, 352]], hand: { type: "round", at: [36, 354] } },
    { pts: [[-52, 236], [-70, 300]], hand: { type: "none" } },
  ],
  legs: [
    { hip: [-27, 366], knee: [24, 456], shoe: { x: -24, y: FOOT_Y, dir: 1, rot: 90 } },
    { hip: [27, 366], knee: [76, 452], shoe: { x: 26, y: FOOT_Y - 2, dir: 1, rot: 90 } },
  ],
  behind: (pen) => pen.rect(-50, -40, 46, 260, 22, pen.C.pillow),
  hands: { l: null, r: null },
};
SPEC.yawn = {
  arms: [
    { pts: [[-52, 236], [-150, 18]], hand: { type: "round", r: 19, at: [-156, 6], layer: "over" } },
    { pts: [[52, 236], [150, 18]], hand: { type: "round", r: 19, at: [156, 6], layer: "over" } },
  ],
  legs: STANCE(24),
  hands: { l: null, r: null },
};
SPEC.shiver = {
  head: { dy: 10 },
  arms: [
    { layer: "split", pts: [[-52, 236], [-78, 324], [46, 268]], hand: { type: "round", at: [50, 266] } },
    { layer: "split", pts: [[52, 236], [78, 316], [-46, 280]], hand: { type: "round", at: [-50, 278] } },
  ],
  legs: [
    { hip: [-27, 366], knee: [-6, 452], shoe: { x: -40, y: FOOT_Y, dir: -1 } },
    { hip: [27, 366], knee: [6, 452], shoe: { x: 40, y: FOOT_Y, dir: 1 } },
  ],
  marks: (pen) => pen.ink("M-150,120 l-12,14 l12,14 l-12,14 l12,14 M-170,260 l-12,14 l12,14 l-12,14 l12,14 M150,120 l12,14 l-12,14 l12,14 l-12,14 M170,260 l12,14 l-12,14 l12,14 l-12,14", [[-182, 120], [182, 316]], 6),
  hands: { l: null, r: null },
};
SPEC.sweat_wipe = {
  head: { rot: -5 },
  arms: [HIP(-1), { layer: "splitover", pts: [[52, 236], [158, 116], [36, 48]], hand: { type: "round", r: 19, at: [28, 46] } }],
  legs: STANCE(),
  marks: (pen) => {
    const drop = (x, y, s) => pen.g(mul(T(x, y), S(s)), () => pen.shape("M0,-18 C6,-8 12,-2 12,6 A12,12 0 0 1 -12,6 C-12,-2 -6,-8 0,-18 Z", [[-12, -18], [12, -18], [-12, 18], [12, 18]], pen.C.tear));
    return drop(-138, 30, 1.1) + drop(-170, 76, 0.8);
  },
  hands: { l: null, r: null },
};
SPEC.back = { view: "back", arms: [DOWN(-1), DOWN(1)], legs: STANCE(), hands: { l: [-82, 342], r: [82, 342] } };
SPEC.peek = {
  // leaning in from the right edge; the torso runs on past the hem so it leaves the frame through the cut line
  B: mul(T(76, 0), R(-30, 0, 380)), grounded: false, edge: "right", clipX: 60, torsoLen: 480,
  arms: [],
  noLegs: true,
  top: (pen) => "",
  hands: { l: null, r: null },
};

// ---------------------------------------------------------------- body renderer
function render(pose, C, Broot) {
  const sp = SPEC[pose];
  const view = sp.view ?? "front";
  const pen = new Pen(C, Broot);
  const U = mul(T(0, sp.uy ?? 0), R(sp.lean ?? 0, 0, 366));
  const hd = sp.head ?? {};
  const HM = mul(T(hd.dx ?? 0, 100 + (hd.dy ?? 0)), mul(R(hd.rot ?? 0), T(0, -100)));
  const arms = sp.arms ?? [];
  let s = "";
  if (sp.behind) s += sp.behind(pen);
  s += pen.g(U, () => armLayer(pen, arms, "back"));
  const legs = sp.noLegs ? "" : (sp.legs ?? []).map((l) => drawLeg(pen, l)).join("");
  if (!sp.legsFront) s += legs;
  s += pen.g(U, () => pen.tube(sp.neck ?? (view === "side" ? [[-4, 180], [-4, 214]] : [[0, 180], [0, 214]]), C.skin, 26) + drawTorso(pen, view, sp.torsoLen));
  if (sp.legsFront) s += legs;
  s += pen.g(U, () => armLayer(pen, arms, "front"));
  if (sp.front) s += pen.g(U, () => sp.front(pen));
  s += pen.g(U, () => pen.g(HM, () => drawHead(pen, view === "side" ? "side" : view === "back" ? "back" : "front")));
  s += pen.g(U, () => armLayer(pen, arms, "over"));
  if (sp.marks) s += pen.g(U, () => sp.marks(pen));
  if (pose === "peek") s += pen.g(U, () => peekHand(pen));

  const HG = mul(Broot, mul(U, HM));
  const [hx, hy] = ap(HG, [0, 100]);
  const rot = (Math.atan2(HG[1], HG[0]) * 180) / Math.PI;
  const toG = (p) => p && ap(mul(Broot, U), p).map(r2);
  const hands = { l: toG(sp.hands?.l) ?? null, r: toG(sp.hands?.r) ?? null, both: toG(sp.hands?.both) ?? null };
  return { body: s, box: pen.box, head: { x: r2(hx), y: r2(hy), rot: r2(Math.abs(rot) < 1e-6 ? 0 : rot), scale: 1, view }, hands, sp };
}

// peek: a hand curling round the (invisible) edge at x = clipX, drawn in the upper frame but placed in final coords
function peekHand(pen) {
  return "";
}

const META_CACHE = new Map();
function build(pose, style) {
  if (!SPEC[pose]) throw new Error(`Unknown Nib pose "${pose}". Valid: ${[...POSES, ...Object.values(CYCLES)].join(", ")}`);
  const C = colours(style);
  const sp = SPEC[pose];
  let B = sp.B ?? I;
  let out = render(pose, C, B);
  if (sp.autoGround) {
    const dy = FOOT_Y + C.SW / 2 - out.box[3];
    const dx = sp.centerX ? -(out.box[0] + out.box[2]) / 2 : 0;
    B = mul(T(dx, dy), B);
    out = render(pose, C, B);
  }
  let body = `<g transform="${mstr(B)}">${out.body}</g>`;
  let box = out.box.slice();
  if (pose === "peek") {
    // everything right of the edge line is cut off cleanly; the cut edge gets an ink band so the silhouette stays outlined
    const X = sp.clipX;
    const hand = peekGrip(C, X);
    const ink = body.replace(/(fill|stroke)="#[0-9A-Fa-f]{6}"/g, (m, a) => `${a}="${C.K}"`);
    body = `<defs><clipPath id="nibPeekCut"><rect x="-420" y="-260" width="${X + 420}" height="840"/></clipPath>` +
      `<clipPath id="nibPeekBand"><rect x="${X - C.SW}" y="-260" width="${C.SW}" height="840"/></clipPath></defs>` +
      `<g clip-path="url(#nibPeekCut)">${body}</g><g clip-path="url(#nibPeekBand)">${ink}</g>${hand.svg}`;
    box[2] = X;
    box = [Math.min(box[0], hand.box[0]), Math.min(box[1], hand.box[1]), X, Math.min(VIEWBOX.y + VIEWBOX.h, Math.max(box[3], hand.box[3]))];
  }
  const meta = {
    viewBox: VIEWBOX, footY: FOOT_Y, headHeight: HEAD_H, outline: C.SW, palette: paletteOf(C),
    head: out.head, hands: out.hands,
    bbox: box.map((v) => Math.round(v)),
    grounded: sp.grounded ?? true,
    edge: sp.edge ?? null,
  };
  return { body, meta };
}

// fingers wrapped round a vertical edge at x = X: a mitten shape with finger creases, flat right side on the edge
function peekGrip(C, X) {
  const y = 262;
  const pen = new Pen(C, I);
  const svg = pen.shape(`M${X},${y - 30} L${X - 26},${y - 30} Q${X - 46},${y - 30} ${X - 46},${y - 12} L${X - 46},${y + 26} Q${X - 46},${y + 44} ${X - 26},${y + 44} L${X},${y + 44} Z`,
    [[X - 46, y - 30], [X, y - 30], [X - 46, y + 44], [X, y + 44]], C.skin) +
    pen.ink(`M${X - 46},${y - 6} h18 M${X - 46},${y + 18} h18`, [[X - 46, y - 6], [X - 28, y + 18]], 5) +
    `<path d="M${X},${y - 34} V${y + 48}" stroke="${C.K}" stroke-width="${C.SW}" fill="none"/>`;
  return { svg, box: pen.box };
}

export function nibBodySvg({ pose = "stand", style } = {}) {
  const { body, meta } = build(pose, style);
  const { x, y, w, h } = VIEWBOX;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">` +
    `<g id="nib" data-pose="${pose}">${body}</g></svg>`;
  return { svg, meta };
}

export function poseMeta(pose, style) {
  const key = pose + (style ? "|s" : "");
  if (!style && META_CACHE.has(key)) return META_CACHE.get(key);
  const { meta } = build(pose, style);
  if (!style) META_CACHE.set(key, meta);
  return meta;
}

// ---------------------------------------------------------------- face layer
const VIEWS = {
  front: { eyes: [-38, 38], ey: 114, mx: 0, my: 166, ms: 1, cheeks: [-62, 62], cy: 148, sweat: [104, 46], sweat2: [-104, 46] },
  side: { eyes: [30, 66], ey: 114, mx: 46, my: 166, ms: 0.82, cheeks: [4], cy: 150, sweat: [108, 46], sweat2: [-8, 40] },
};

export function nibFaceSvg({ face = "neutral", view = "front", eyes = "open", mouth = "rest", style } = {}) {
  if (!FACES.includes(face)) throw new Error(`Unknown Nib face "${face}". Valid: ${FACES.join(", ")}`);
  if (!VIEWS[view]) throw new Error(`Unknown face view "${view}" (front | side)`);
  const C = colours(style);
  const { K } = C;
  const V = VIEWS[view];
  const ey = V.ey;
  const cx = (V.eyes[0] + V.eyes[1]) / 2;
  const open = mouth === "open";
  const blink = eyes === "closed";

  const line = (d, w = 8, col = K) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const fillP = (d, fill, w = 6) => `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const each = (fn) => V.eyes.map((x, i) => fn(x, Math.sign(cx - x) || 1, i)).join("");
  const cap = (h = 34, w = 16, dy = 0) => each((x) => `<rect x="${x - w / 2}" y="${ey - h / 2 + dy}" width="${w}" height="${h}" rx="${w / 2}" fill="${K}"/>`);
  const capI = (i, h = 34, w = 16, dy = 0) => { const x = V.eyes[i]; return `<rect x="${x - w / 2}" y="${ey - h / 2 + dy}" width="${w}" height="${h}" rx="${w / 2}" fill="${K}"/>`; };
  const shine = (dy = 0, r = 4.5) => each((x) => `<circle cx="${x - 2}" cy="${ey - 8 + dy}" r="${r}" fill="${C.white}"/>`);
  const arcUp = () => each((x) => line(`M${x - 15},${ey + 6} q15,-22 30,0`, 9));
  const arcDown = (w = 8) => each((x) => line(`M${x - 15},${ey - 2} q15,15 30,0`, w));
  const squeeze = () => each((x, s) => line(`M${x - s * 11},${ey - 12} L${x + s * 11},${ey} L${x - s * 11},${ey + 12}`, 8));
  const brow = (x, s, inner, outer, y, w = 8) => line(`M${x - s * 18},${y + outer} L${x + s * 12},${y + inner}`, w);
  const brows = (inner, outer, y = ey - 34) => each((x, s) => brow(x, s, inner, outer, y));
  const archBrow = (x, y, h = 10) => line(`M${x - 16},${y} q16,${-h} 32,0`, 8);
  const cheeks = (dx = 0) => V.cheeks.map((x) => `<circle cx="${x + dx}" cy="${V.cy}" r="13" fill="${C.cheek}"/>`).join("");
  const M = (inner, dx = 0) => `<g transform="translate(${V.mx + dx * V.ms} ${V.my}) scale(${V.ms})">${inner}</g>`;
  const drop = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${fillP("M0,-18 C6,-8 12,-2 12,6 A12,12 0 0 1 -12,6 C-12,-2 -6,-8 0,-18 Z", C.tear, 5)}</g>`;
  const spiral = (x) => {
    const pts = [];
    for (let t = 0; t <= 1; t += 0.04) { const a = t * Math.PI * 4.4, r = 2 + 15 * t; pts.push(`${(x + r * Math.cos(a)).toFixed(1)},${(ey + r * Math.sin(a)).toFixed(1)}`); }
    return line(`M${pts.join(" L")}`, 5);
  };
  const tongue = (y, w = 14, h = 9) => `<path d="M${-w},${y} Q0,${y - h * 2} ${w},${y} Q0,${y + h * 0.6} ${-w},${y} Z" fill="${C.tongue}"/>`;
  const D = (w, h, t = 0) => fillP(`M${-w},${-6} Q0,${h} ${w},${-6} Z`, C.mouth) + (t ? `<path d="M${-w * 0.5},${h * 0.36} Q0,${h * 0.18} ${w * 0.5},${h * 0.36} Q0,${h * 0.52} ${-w * 0.5},${h * 0.36} Z" fill="${C.tongue}"/>` : "");

  // each face: eyes (open), keep (eyes stay as drawn when blinking), brows, mouth {rest, open}, top (drawn last)
  const F = {
    neutral: { eyes: () => cap(), mouth: [line("M-17,0 q17,9 34,0"), fillP("M-15,-3 Q0,-6 15,-3 Q14,16 0,16 Q-14,16 -15,-3 Z", C.mouth)] },
    happy: {
      eyes: arcUp, keep: true,
      // blink: flat closed lids with lashes, clearly unlike the open happy arcs
      blinkEyes: () => each((x, s) => line(`M${x - 16},${ey + 2} h32`, 8) + line(`M${x - s * 16},${ey + 2} l${-s * 8},${9} M${x - s * 2},${ey + 4} l${-s * 3},${10}`, 5)),
      mouth: [D(26, 40), D(30, 54, 1)],
    },
    laugh: {
      eyes: squeeze, keep: true,
      brows: () => each((x) => archBrow(x, ey - 34, 8)),
      mouth: [D(36, 62, 1), D(38, 76, 1)],
      top: () => each((x, s) => drop(x - s * 26, ey + 2, 0.55)),
    },
    excited: {
      eyes: () => cap(44, 22, 4) + shine(0, 6) + each((x) => `<circle cx="${x + 4}" cy="${ey + 12}" r="3" fill="${C.white}"/>`),
      brows: () => each((x) => archBrow(x, ey - 26, 10)),
      mouth: [D(32, 50, 1), D(34, 64, 1)],
    },
    smug: {
      eyes: () => cap(18, 16, 6) + each((x) => line(`M${x - 15},${ey - 2} h30`, 6)),
      brows: () => archBrow(V.eyes[1], ey - 30, 10) + brow(V.eyes[0], 1, 0, 0, ey - 22, 7),
      mouth: [line("M-14,6 q22,4 32,-12"), fillP("M-14,2 Q6,16 22,-12 Q6,4 -14,2 Z", C.mouth)],
    },
    sad: {
      eyes: () => cap(30, 16, 4) + shine(4, 4),
      brows: () => brows(-10, 6, ey - 30),
      mouth: [line("M-18,10 q18,-18 36,0"), fillP("M-20,12 Q0,-14 20,12 Q0,6 -20,12 Z", C.mouth)],
    },
    crying: {
      eyes: () => cap(26, 16, 2),
      brows: () => brows(-12, 6, ey - 30),
      mouth: [fillP("M-24,14 Q0,-24 24,14 Q0,8 -24,14 Z", C.mouth), fillP("M-26,16 Q0,-34 26,16 Q0,12 -26,16 Z", C.mouth)],
      under: () => view === "side"
        // side view: the near eye's stream angles forward, clear of the mouth; the far eye only wells a short drop.
        // The cheek dot moves back (cheekDx) so neither tear cuts it.
        ? fillP(`M61,${ey + 12} L69,${ey + 46} Q75,${ey + 58} 83,${ey + 46} L75,${ey + 12} Z`, C.tear, 5) +
          fillP(`M17,${ey + 12} L16,${ey + 28} Q23,${ey + 40} 30,${ey + 28} L29,${ey + 12} Z`, C.tear, 5)
        : each((x, s) => { const t = x - s * 8; return fillP(`M${t - 7},${ey + 12} L${t - 11},${226} Q${t},${240} ${t + 11},${226} L${t + 7},${ey + 12} Z`, C.tear, 5); }),
      cheekDx: view === "side" ? -10 : 0,
    },
    worried: {
      eyes: () => cap(34),
      brows: () => brows(-13, 4, ey - 36),
      // talking: a small open oval, slightly lower on the left (no lip lobes: those read as a kiss)
      mouth: [line("M-20,8 q10,-12 20,-3 t20,-3"), `<g transform="rotate(-6 0 6)">${fillP("M-13,6 A13,9 0 1 0 13,6 A13,9 0 1 0 -13,6 Z", C.mouth)}</g>`],
    },
    scared: {
      eyes: () => cap(18, 15, -2),
      brows: () => brows(-18, 0, ey - 28),
      mouth: [fillP("M-22,2 q5.5,-8 11,0 t11,0 t11,0 t11,0 L22,10 q-5.5,8 -11,0 t-11,0 t-11,0 t-11,0 Z", C.mouth),
        fillP("M-22,-2 q5.5,-8 11,0 t11,0 t11,0 t11,0 L22,16 q-5.5,8 -11,0 t-11,0 t-11,0 t-11,0 Z", C.mouth)],
      top: () => drop(V.sweat[0], V.sweat[1], 1.1),
    },
    shocked: {
      eyes: () => cap(46, 20, 2),
      brows: () => each((x) => archBrow(x, ey - 28, 7)),
      mouth: [fillP("M0,-12 A14,19 0 1 1 -0.1,-12 Z", C.mouth), fillP("M0,-16 A18,25 0 1 1 -0.1,-16 Z", C.mouth)],
    },
    angry: {
      eyes: () => cap(30),
      brows: () => brows(12, -6, ey - 30),
      mouth: [fillP("M-22,-6 h44 v20 h-44 Z", C.white, 6) + line("M-22,4 h44", 3) + line("M-7,-6 v20 M8,-6 v20", 3),
        fillP("M-24,-6 L24,-6 Q22,26 0,26 Q-22,26 -24,-6 Z", C.mouth) + fillP("M-20,-6 L20,-6 L18,3 L-18,3 Z", C.white, 3)],
      top: () => line(`M54,28 q9,4 7,13 M76,28 q-9,4 -7,13 M54,56 q9,-4 7,-13 M76,56 q-9,-4 -7,-13`, 6, C.vein),
    },
    disgusted: {
      eyes: () => capI(0, 34) + capI(1, 14, 18, 6),
      brows: () => archBrow(V.eyes[0], ey - 30, 12) + brow(V.eyes[1], -1, 8, -2, ey - 16),
      mouth: [`<path d="M2,4 Q2,24 12,24 Q22,24 22,4 Z" fill="${C.tongue}" stroke="${K}" stroke-width="5"/>` + line("M-24,4 l8,-8 l8,8 l8,-8 l8,8 l8,-8 l8,6", 7),
        fillP("M-24,0 l8,-8 l8,8 l8,-8 l8,8 l8,-8 l8,6 Q20,18 0,18 Q-20,18 -24,0 Z", C.mouth) + `<path d="M2,10 Q2,30 12,30 Q22,30 22,10 Z" fill="${C.tongue}" stroke="${K}" stroke-width="5"/>`],
    },
    confused: {
      eyes: () => capI(0, 40, 17) + capI(1, 24, 15, 4),
      brows: () => archBrow(V.eyes[0], ey - 32, 12) + brow(V.eyes[1], -1, -2, 4, ey - 18),
      mouth: [line("M4,6 q6,-7 12,0 t12,0"), fillP("M16,-6 A9,10 0 1 1 15.9,-6 Z", C.mouth)],
      top: () => drop(V.sweat2[0], V.sweat2[1], 1),
    },
    tired: {
      eyes: () => cap(14, 18, 5) + each((x) => line(`M${x - 16},${ey - 3} h32`, 6) + line(`M${x - 12},${ey + 20} q12,7 24,0`, 4)),
      brows: () => brows(-2, 6, ey - 24),
      mouth: [line("M-14,4 h28"), fillP("M-13,0 h26 Q12,12 0,12 Q-12,12 -13,0 Z", C.mouth)],
    },
    sleeping: {
      eyes: () => arcDown(8), keep: true,
      mouth: [fillP("M0,-6 A8,7 0 1 1 -0.1,-6 Z", C.mouth) + drop(14, 20, 0.45), fillP("M0,-9 A11,11 0 1 1 -0.1,-9 Z", C.mouth) + drop(16, 24, 0.45)],
    },
    dizzy: {
      eyes: () => each((x) => spiral(x)),
      mouth: [line("M-22,4 q7,-10 14,0 t14,0 t14,0"), fillP("M-22,0 q7,-10 14,0 t14,0 t14,0 Q14,18 0,18 Q-14,18 -22,0 Z", C.mouth)],
    },
    yawning: {
      eyes: () => arcDown(9) + each((x, s) => drop(x - s * 24, ey + 8, 0.5)), keep: true,
      brows: () => brows(-6, 4, ey - 30),
      mouth: [fillP("M0,-30 A22,30 0 1 1 -0.1,-30 Z", C.mouth) + tongue(20, 14, 6), fillP("M0,-32 A24,34 0 1 1 -0.1,-32 Z", C.mouth) + tongue(24, 15, 7)],
    },
  }[face];

  let s = cheeks(F.cheekDx ?? 0);
  if (F.under) s += F.under();
  s += !blink ? F.eyes() : F.blinkEyes ? F.blinkEyes() : F.keep ? F.eyes() : arcDown();
  if (F.brows) s += F.brows();
  s += M(F.mouth[open ? 1 : 0]);
  if (F.top) s += F.top();
  const { x, y, w, h } = FACE_VIEWBOX;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">` +
    `<g id="nib-face" data-face="${face}" data-view="${view}" data-eyes="${eyes}" data-mouth="${mouth}">${s}</g></svg>`;
  return { svg, meta: { viewBox: FACE_VIEWBOX, palette: paletteOf(C) } };
}

// ---------------------------------------------------------------- v1 compatibility
// nibSvg composes body + face into one SVG (reference sheet, old callers). v1 names are mapped.
export const EMOTIONS = [...FACES, "talking"];
const V1_POSE = { point: "point_right", crossed: "arms_crossed", hold: "hold_right" };
export const ANCHORS = { hold: [104, 244], point: [244, 210] };

export function nibSvg({ pose = "stand", emotion = "neutral", style, eyes = "open", mouth } = {}) {
  const p = V1_POSE[pose] ?? pose;
  const face = emotion === "talking" ? "neutral" : emotion;
  const mo = mouth ?? (emotion === "talking" ? "open" : "rest");
  if (!FACES.includes(face)) throw new Error(`Unknown Nib emotion "${emotion}". Valid: ${EMOTIONS.join(", ")}`);
  const { body, meta } = build(p, style);
  let faceSvg = "";
  const hd = meta.head;
  if (hd.view !== "back") {
    const f = nibFaceSvg({ face, view: hd.view === "side" ? "side" : "front", eyes, mouth: mo, style });
    const inner = f.svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    faceSvg = `<g transform="translate(${hd.x} ${hd.y}) rotate(${hd.rot}) scale(${hd.scale}) translate(0 -100)">${inner}</g>`;
    if (p === "peek") faceSvg = `<g clip-path="url(#nibPeekCut)">${faceSvg}</g>`;
  }
  const { x, y, w, h } = VIEWBOX;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">` +
    `<g id="nib" data-pose="${p}" data-emotion="${emotion}">${body}${faceSvg}</g></svg>`;
  const anchors = {};
  if (meta.hands.r) anchors.hand = meta.hands.r;
  return { svg, meta: { ...meta, anchors } };
}
