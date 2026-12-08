// Pure geometry shared by the Remotion template and the QA checks: cameras, framing, and the on-screen
// rectangles of Nib, props, builds and captions. QA measures exactly what Remotion draws.
import { VIEWBOX, FOOT_Y, HAIR_TOP, poseMeta } from "../pipeline/art/providers/procedural/nib.mjs";
import { roomMeta } from "../pipeline/art/providers/procedural/rooms.mjs";
import metrics from "./video/fontmetrics.json";
import style from "../assets/style/style.json";
import type { BuildT, CaptionT, ShotT } from "./schema";
import type { NibState, PropState, ShotState, CapState } from "./timeline";
import { parseRoom } from "../pipeline/art/ids.mjs";

export const W = 1920, H = 1080;
export type Rect = { x: number; y: number; w: number; h: number };
export const FULL: Rect = { x: 0, y: 0, w: W, h: H };
export const STAND_H = FOOT_Y - HAIR_TOP; // 570 viewBox units
export const DEFAULT_HEIGHT = 0.64;
export const HOLD_SIZE = 0.24; // held prop diameter, fraction of standing height

// Caption sizes in px at 1080p. Owner rule 2026-12-08: no on-screen text under 4 % of frame height (43.2 px).
export const TEXT = { note: 60, statement: 76, label: 50, buildLabel: 50, min: Math.ceil(0.04 * H) };

export function setInfo(s: ShotT) {
  if (s.set.kind === "room") {
    const { room, variant } = parseRoom(s.set.room);
    const m = roomMeta(room, variant);
    return { kind: "room" as const, room, variant, meta: m, floorY: m.floorY ?? 0.88, clamp: true };
  }
  return { kind: "stage" as const, room: null, variant: null, meta: null, floorY: s.set.floor === "none" ? 0.93 : style.floors[s.set.floor].top + 0.045, clamp: false };
}

export function baseCam(s: ShotT, cam: string): Rect {
  const si = setInfo(s);
  if (si.kind === "room") return (si.meta!.cams as Record<string, Rect> | undefined)?.[cam] ?? FULL;
  return FULL;
}

// Nib placement in world (set) pixels.
export function nibPlace(n: NibState, s: ShotT, xOverride?: number) {
  const si = setInfo(s);
  const sc = ((n.height ?? DEFAULT_HEIGHT) * H) / STAND_H;
  const ground = (n.y ?? si.floorY) * H;
  const cx = (xOverride ?? n.x ?? 0.5) * W;
  const left = cx + VIEWBOX.x * sc;
  const top = ground - (FOOT_Y - VIEWBOX.y) * sc;
  return { sc, left, top, cx, ground, w: VIEWBOX.w * sc, h: VIEWBOX.h * sc };
}

// viewBox point -> world point (flip mirrors around the figure centre line x = 0)
export function vbToWorld(p: { sc: number; cx: number; ground: number }, x: number, y: number, flip?: boolean) {
  return { x: p.cx + (flip ? -x : x) * p.sc, y: p.ground + (y - FOOT_Y) * p.sc };
}

export function nibBBoxWorld(n: NibState, s: ShotT, xOverride?: number): Rect {
  const m = poseMeta(n.pose);
  const p = nibPlace(n, s, xOverride);
  const [x0, y0, x1, y1] = m.bbox;
  const a = vbToWorld(p, x0, y0, n.flip), b = vbToWorld(p, x1, y1, n.flip);
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
}

export function headWorld(n: NibState, s: ShotT, xOverride?: number) {
  const m = poseMeta(n.pose);
  const p = nibPlace(n, s, xOverride);
  const c = vbToWorld(p, m.head.x, m.head.y, n.flip);
  return { ...c, r: 110 * (m.head.scale ?? 1) * p.sc, rot: m.head.rot ?? 0, sc: p.sc };
}

function fit16x9(cx: number, cy: number, h: number, focusY: number): Rect {
  const w = (h * 16) / 9;
  return { x: cx - w / 2, y: cy - focusY * h, w, h };
}
function clampRect(r: Rect): Rect {
  if (r.w >= W) return { x: (W - r.w) / 2, y: Math.min(Math.max(r.y, H - r.h), 0), w: r.w, h: r.h };
  return { ...r, x: Math.min(Math.max(r.x, 0), W - r.w), y: Math.min(Math.max(r.y, 0), H - r.h) };
}

// Camera for a state: the set's camera, overridden by Nib's framing (waist / face close-up).
export function camFor(st: ShotState, s: ShotT, xOverride?: number): Rect {
  const base = baseCam(s, st.cam);
  const n = st.nib;
  if (!n || n.hidden || n.framing === "full") return base;
  const m = poseMeta(n.pose);
  const hw = headWorld(n, s, xOverride);
  const p = nibPlace(n, s, xOverride);
  let r: Rect;
  if (Math.abs(m.head.rot ?? 0) > 30 || m.head.view === "back") {
    const bb = nibBBoxWorld(n, s, xOverride);
    r = n.framing === "face" ? fit16x9(hw.x, hw.y, (230 * p.sc) / 0.5, 0.55) : fit16x9(bb.x + bb.w / 2, bb.y + bb.h / 2, Math.max(bb.h / 0.7, ((bb.w / 0.75) * 9) / 16), 0.55);
  } else if (n.framing === "face") {
    r = fit16x9(hw.x, hw.y, (225 * p.sc * (m.head.scale ?? 1)) / 0.52, 0.6);
  } else {
    const headTop = hw.y - 114 * p.sc;
    const waist = hw.y + 280 * p.sc;
    const h = (waist - headTop) / 0.74;
    // top margin from the highest point (raised hands included) keeps hair and arms clear of the chapter title (y < 0.2 H)
    const top = Math.min(headTop, nibBBoxWorld(n, s, xOverride).y);
    r = { ...fit16x9(hw.x, 0, h, 0), y: top - 0.22 * h };
  }
  return setInfo(s).clamp ? clampRect(r) : r;
}

export const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t });
export const toScreen = (cam: Rect, r: Rect): Rect => {
  const k = W / cam.w;
  return { x: (r.x - cam.x) * k, y: (r.y - cam.y) * k, w: r.w * k, h: r.h * k };
};

export function propWorld(p: PropState): Rect {
  const d = p.size * H;
  return { x: p.x * W - d / 2, y: p.y * H - d / 2, w: d, h: d };
}

// Nominal box of a build (diagram) in world pixels; the build draws inside it.
export function buildBox(b: BuildT): Rect {
  const base: Record<string, [number, number]> = { clock: [0.36, 0.6], timeline: [0.8, 0.42], meter: [0.3, 0.62], compare: [0.84, 0.62], bars: [0.62, 0.6], steps: [0.84, 0.42], crowd: [0.72, 0.6], cutaway: [0.7, 0.66] };
  const [bw, bh] = base[b.kind];
  const w = bw * W * b.scale, h = bh * H * b.scale;
  return { x: b.x * W - w / 2, y: b.y * H - h / 2, w, h };
}

export function textWidth(text: string, size: number, weight: "700" | "800" = "700") {
  const m: Record<string, number> = metrics[weight];
  let w = 0;
  for (const ch of text) w += m[ch] ?? 0.6;
  return w * size;
}
export const capSize = (c: CaptionT) => (c.style === "statement" ? TEXT.statement : c.style === "label" ? TEXT.label : TEXT.note);
export const LINE = 1.22;

export const overlap = (a: Rect, b: Rect, pad = 0) => !(a.x + a.w + pad <= b.x || b.x + b.w + pad <= a.x || a.y + a.h + pad <= b.y || b.y + b.h + pad <= a.y);
export const overlapArea = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

// Everything a caption must not cover, in screen pixels, for a state.
export function keepOut(st: ShotState, s: ShotT, cam: Rect, xOverride?: number): { what: string; r: Rect }[] {
  const out: { what: string; r: Rect }[] = [];
  if (st.nib && !st.nib.hidden) out.push({ what: "Nib", r: toScreen(cam, nibBBoxWorld(st.nib, s, xOverride)) });
  for (const p of st.props) if (p.focus || p.size >= 0.14) out.push({ what: `prop ${p.key}`, r: toScreen(cam, propWorld(p)) });
  if (s.build) out.push({ what: `build ${s.build.kind}`, r: toScreen(cam, buildBox(s.build)) });
  // persistent header (chapter title + badge) and the frame's safe area
  out.push({ what: "header", r: { x: 560, y: 30, w: 800, h: 190 } }, { what: "badge", r: { x: W - 120 - 186 - 10, y: 32, w: 206, h: 206 } });
  return out;
}

// Caption rectangle (screen px). Explicit x/y are honoured; otherwise the caption is placed automatically in the
// first free slot (top-left staircase on the side away from Nib, then other candidates), never over a keep-out box.
export function layoutCaptions(caps: CapState[], keep: { what: string; r: Rect }[]): { cap: CapState; r: Rect; auto: boolean }[] {
  const placed: { cap: CapState; r: Rect; auto: boolean }[] = [];
  const safe = { x: 0.05 * W, y: 0.05 * H, w: 0.9 * W, h: 0.9 * H };
  const nib = keep.find((k) => k.what === "Nib")?.r;
  const nibSide = nib ? (nib.x + nib.w / 2 < W / 2 ? "left" : "right") : null;
  for (const cap of caps) {
    const size = capSize(cap);
    const lines = cap.text.split("\n");
    const halo = size * 0.22; // white sticker halo around the ink (text.tsx)
    const tw = Math.max(...lines.map((l) => textWidth(l, size))) + 8 + halo;
    const th = lines.length * size * LINE + halo;
    const mk = (x: number, y: number, centred: boolean): Rect => ({ x: centred ? x - tw / 2 : x, y, w: tw, h: th });
    if (cap.x != null && cap.y != null) {
      placed.push({ cap, r: mk(cap.x * W, cap.y * H, cap.style !== "note"), auto: false });
      continue;
    }
    const cands: Rect[] = [];
    const xs = nibSide === "left" ? [0.55, 0.6, 0.5, 0.07] : nibSide === "right" ? [0.07, 0.1, 0.14, 0.55] : [0.5];
    for (let row = 0; row < 9; row++) {
      const y = (0.22 + row * 0.085) * H;
      for (const fx of xs) cands.push(nibSide ? mk(fx * W + (cap.style === "note" ? row * 0 : 0), y, false) : mk(fx * W, y, true));
    }
    // also try centred positions and the far side
    for (let row = 0; row < 9; row++) for (const fx of [0.5, 0.25, 0.75]) cands.push(mk(fx * W, (0.22 + row * 0.085) * H, true));
    // and flush against the left / right safe edges (shots without Nib, wide builds)
    for (let row = 0; row < 9; row++) { const y = (0.22 + row * 0.085) * H; cands.push(mk(0.06 * W, y, false), mk(0.94 * W - tw, y, false)); }
    const ok = (r: Rect) =>
      r.x >= safe.x && r.y >= safe.y && r.x + r.w <= safe.x + safe.w && r.y + r.h <= safe.y + safe.h &&
      !keep.some((k) => overlap(r, k.r, 14)) && !placed.some((p) => overlap(r, p.r, 10));
    const r = cands.find(ok) ?? cands[0];
    placed.push({ cap, r, auto: true });
  }
  return placed;
}

// Caption positions are decided when each caption appears and never move afterwards (style-bible §4 staircase).
// Returns, per state index, the visible captions with their fixed rectangles.
export function captionPlan(s: ShotT, states: ShotState[]): { cap: CapState; r: Rect; auto: boolean }[][] {
  const fixed = new Map<CapState, { cap: CapState; r: Rect; auto: boolean }>();
  return states.map((st) => {
    const cam = camFor(st, s);
    const visible = st.captions;
    const keep = keepOut(st, s, cam);
    for (const c of visible) {
      if (fixed.has(c)) continue;
      const others = visible.filter((o) => fixed.has(o)).map((o) => ({ what: `caption ${o.text}`, r: fixed.get(o)!.r }));
      const [p] = layoutCaptions([c], [...keep, ...others]);
      fixed.set(c, p);
    }
    return visible.map((c) => fixed.get(c)!);
  });
}

export type Box = Rect;
export type Cell = { i: number; row: number; cx: number; cy: number };

// Choose the column count that gives the biggest badges for n items in the box.
// Each cell holds a circle (d) plus a label band (labelRatio * d) and gaps (gapRatio * d).
// Badge label text (menus, opening card, thumbnail): the chapter's label, else its title in Title Case.
export const badgeLabel = (c: { label?: string; title: string }) => c.label ?? c.title.toLowerCase().replace(/(^|\s|-)\p{L}/gu, (m) => m.toUpperCase());

// labels: when given, a layout only counts if every label (drawn at d * 0.2) fits its cell, so long labels never collide.
export function fitGrid(n: number, box: Box, labels?: string[], labelRatio = 0.34, gapRatio = 0.16) {
  let best = { d: 0, cols: 1, rows: n };
  const widest = labels?.length ? Math.max(...labels.map((l) => textWidth(l, 1))) : 0; // width per px of font size
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    let d = Math.min(box.w / cols / (1 + gapRatio), box.h / rows / (1 + labelRatio + gapRatio * 0.6));
    if (widest) d = Math.min(d, (box.w / cols) * 0.86 / (widest * 0.2 * 1.14)); // room for the 1.14x badge pulse
    if (d > best.d + 0.5) best = { d, cols, rows };
  }
  const { d, cols, rows } = best;
  const cellW = box.w / cols, cellH = box.h / rows;
  const cells: Cell[] = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const col = i % cols;
    const rowLeft = box.x + (box.w - inRow * cellW) / 2; // last row centred
    cells.push({ i, row, cx: rowLeft + cellW * (col + 0.5), cy: box.y + cellH * row + (cellH - d * (1 + labelRatio)) / 2 + d / 2 });
  }
  return { d, cols, rows, cells, labelSize: d * 0.2 };
}


// Opening badge card: when each row pops in and when each badge pulses (shared by Remotion and QA).
export function openingSchedule(nChapters: number, frames: number, labels?: string[]) {
  const rows = fitGrid(nChapters, { x: 0, y: 0, w: W * 0.9, h: H * 0.78 }, labels).rows;
  const rowDelay = Math.max(2, Math.round((frames * 0.45) / rows));
  const pops = Array.from({ length: rows }, (_, r) => 6 + r * rowDelay);
  const pulses = Array.from({ length: nChapters }, (_, i) => Math.round(frames * (0.55 + (0.4 * i) / Math.max(1, nChapters))));
  return { rows, rowDelay, firstDelay: 6, pops, pulses };
}
