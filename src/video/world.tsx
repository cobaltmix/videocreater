// The "world" layer of a shot: room plates through the camera, Nib with life, props with entrances, accent fx.
// Owner rules 2026-12-08: cut-out stills with life (squash-and-stretch pop on pose change, breathing bob, blinks,
// 2-frame mouth flap while narrating, accent fx), props enter with a pop or slide, no tweened limbs.
import React from "react";
import { Img, interpolate, Easing } from "remotion";
import { VIEWBOX, FOOT_Y, FACE_VIEWBOX, CYCLES, poseMeta } from "../../pipeline/art/providers/procedural/nib.mjs";
import { idFor, parseRoom } from "../../pipeline/art/ids.mjs";
import { ROOMS } from "../../pipeline/art/providers/procedural/rooms.mjs";
import { assetUrl, INK, VIDEO_FONT } from "./theme";
import type { ShotT } from "../schema";
import type { NibState, PropState, FxState } from "../timeline";
import { H, HOLD_SIZE, STAND_H, W, headWorld, nibPlace, propWorld, toScreen, type Rect } from "../geometry";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

export const RoomPlate: React.FC<{ s: ShotT; cam: Rect; layer: "bg" | "fg" }> = ({ s, cam, layer }) => {
  if (s.set.kind !== "room") return null;
  const { room, variant } = parseRoom(s.set.room);
  if (layer === "fg" && (ROOMS as any)[room]?.abstract) return null;
  const k = W / cam.w;
  return <Img src={assetUrl(idFor({ kind: "bg", room, variant, layer }))} style={{ position: "absolute", left: -cam.x * k, top: -cam.y * k, width: W * k, height: H * k }} />;
};

// ---------------------------------------------------------------- Nib
const speaking = (words: ShotT["words"], t: number) => !!words?.some(([, a, b]) => t >= a - 0.02 && t <= b + 0.02);

export function faceFor(n: NibState, frame: number, seed: string, words: ShotT["words"], fps: number, qa: boolean) {
  const t = frame / fps;
  const period = Math.round((3.1 + hash(seed) * 1.4) * fps);
  const blink = !qa && (frame + Math.round(hash(seed + "b") * period)) % period < 3;
  const talk = !qa && n.talk !== false && speaking(words, t) && Math.floor(frame / 3) % 2 === 0;
  return { eyes: blink ? "closed" : "open", mouth: talk ? "open" : "rest" };
}

// Body + face composite at a given pixel scale (px per viewBox unit). Used by the main figure and by builds.
export const NibCutout: React.FC<{ pose: string; face: string; px: number; eyes?: string; mouth?: string; hold?: NibState["hold"]; holdPx?: number; frame?: number; qa?: boolean; filter?: string }> = ({ pose, face, px, eyes = "open", mouth = "rest", hold, holdPx, frame = 0, qa = false, filter }) => {
  const m = poseMeta(pose);
  const cyc = (CYCLES as Record<string, string>)[pose];
  const drawPose = cyc && !qa && Math.floor(frame / 6) % 2 === 1 ? cyc : pose;
  const dm = drawPose === pose ? m : poseMeta(drawPose);
  const h = dm.head;
  const F = FACE_VIEWBOX;
  const size = VIEWBOX.w * px;
  const holdD = holdPx ?? HOLD_SIZE * STAND_H * px;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: size, height: size, filter }}>
      <Img src={assetUrl(idFor({ kind: "character", part: "body", pose: drawPose }))} style={{ position: "absolute", inset: 0, width: size, height: size }} />
      {h.view !== "back" && (
        <Img
          src={assetUrl(idFor({ kind: "character", part: "face", face, view: h.view === "side" ? "side" : "front", eyes, mouth }))}
          style={{
            position: "absolute",
            left: (h.x - VIEWBOX.x + F.x) * px,
            top: (h.y - VIEWBOX.y + F.y - 100) * px,
            width: F.w * px,
            height: F.h * px,
            transformOrigin: `${-F.x * px}px ${(100 - F.y) * px}px`,
            transform: `rotate(${h.rot ?? 0}deg) scale(${h.scale ?? 1})`,
          }}
        />
      )}
      {hold &&
        (["l", "r", "both"] as const).map((k) => {
          const ref = hold[k];
          const at = dm.hands?.[k];
          if (!ref || !at) return null;
          const name = typeof ref === "string" ? ref : ref.name;
          const variant = typeof ref === "string" ? "a" : ref.variant;
          const d0 = typeof ref !== "string" && ref.size ? ref.size * H * (px / ((0.64 * H) / STAND_H)) : holdD;
          // at the mouth (drink / eat): smaller, and set below-outside the hand so the prop touches the lips instead of covering the face
          const atMouth = (pose === "drink" || pose === "eat") && k === "r";
          const d = atMouth ? d0 * 0.8 : d0;
          const dx = atMouth ? d * 0.42 : 0, dy = atMouth ? d * 0.32 : 0;
          return <Img key={k} src={assetUrl(idFor({ kind: "prop", name, variant }))} style={{ position: "absolute", width: d, height: d, left: (at[0] - VIEWBOX.x) * px - d / 2 + dx, top: (at[1] - VIEWBOX.y) * px - d / 2 + dy }} />;
        })}
    </div>
  );
};

export const NibFigure: React.FC<{ n: NibState; s: ShotT; cam: Rect; frame: number; fps: number; qa: boolean; x?: number; shake: number }> = ({ n, s, cam, frame, fps, qa, x, shake }) => {
  if (n.hidden) return null;
  const p = nibPlace(n, s, x);
  const k = W / cam.w;
  const px = p.sc * k;
  const size = VIEWBOX.w * px;
  const left = (p.left - cam.x) * k, top = (p.top - cam.y) * k;
  const footY = (FOOT_Y - VIEWBOX.y) * px;
  // squash-and-stretch pop when the pose changes (cut-out swap with a little bounce)
  const d = frame - n.poseAt;
  let sx = 1, sy = 1;
  if (n.poseAt > 0 && d >= 0 && d < 9) {
    sx = interpolate(d, [0, 3, 6, 9], [1.1, 0.95, 1.02, 1], clamp);
    sy = interpolate(d, [0, 3, 6, 9], [0.88, 1.07, 0.99, 1], clamp);
  }
  // slow breathing bob while idle
  const breath = qa ? 0 : Math.sin((frame / fps) * ((2 * Math.PI) / 2.6) + hash(s.id) * 6);
  sy *= 1 + 0.011 * breath;
  sx *= 1 - 0.004 * breath;
  const jitter = shake > 0 ? Math.sin(shake * 2.6) * 14 * Math.max(0, 1 - shake / 14) : 0;
  const { eyes, mouth } = faceFor(n, frame, s.id, s.words, fps, qa);
  return (
    <div style={{ position: "absolute", left: left + jitter, top, width: size, height: size, transformOrigin: `${size / 2}px ${footY}px`, transform: `scale(${(n.flip ? -1 : 1) * sx}, ${sy})` }}>
      <NibCutout pose={n.pose} face={n.face} px={px} eyes={eyes} mouth={mouth} hold={n.hold} frame={frame} qa={qa} />
    </div>
  );
};

// ---------------------------------------------------------------- props
export const PropItem: React.FC<{ p: PropState; cam: Rect; frame: number; shake: number }> = ({ p, cam, frame, shake }) => {
  const r = toScreen(cam, propWorld(p));
  const d = frame - p.at;
  if (d < 0) return null;
  let tx = 0, ty = 0, sc = 1, op = 1;
  if (p.at > 0) {
    const e = Easing.out(Easing.back(1.8));
    if (p.enter === "pop") { sc = interpolate(d, [0, 4, 7], [0.2, 1.15, 1], clamp); op = interpolate(d, [0, 1], [0, 1], clamp); }
    else if (p.enter === "slide_left") tx = interpolate(d, [0, 9], [-(r.x + r.w + 40), 0], { ...clamp, easing: e });
    else if (p.enter === "slide_right") tx = interpolate(d, [0, 9], [W - r.x + 40, 0], { ...clamp, easing: e });
    else if (p.enter === "slide_up") ty = interpolate(d, [0, 9], [H - r.y + 40, 0], { ...clamp, easing: e });
    else if (p.enter === "drop") { ty = interpolate(d, [0, 7, 10, 13], [-(r.y + r.h + 40), 0, -r.h * 0.12, 0], clamp); sc = interpolate(d, [6, 8, 11], [1, 0.92, 1], clamp); }
  }
  const jitter = shake > 0 ? Math.sin(shake * 2.9) * 10 * Math.max(0, 1 - shake / 14) : 0;
  return (
    <Img
      src={assetUrl(idFor({ kind: "prop", name: p.name, variant: p.variant }))}
      style={{ position: "absolute", left: r.x + tx + jitter, top: r.y + ty, width: r.w, height: r.h, opacity: op, transform: `rotate(${p.rot}deg) scale(${sc})` }}
    />
  );
};

// ---------------------------------------------------------------- accent fx (flat, thick outline, looping)
export function fxAnchor(f: FxState, s: ShotT, cam: Rect, nib: NibState | null, props: PropState[], x?: number) {
  if (f.target === "nib" && nib) {
    const hw = headWorld(nib, s, x);
    const k = W / cam.w;
    return { x: (hw.x - cam.x) * k, y: (hw.y - cam.y) * k, r: hw.r * k };
  }
  const p = props.find((q) => q.key === f.target);
  if (p) { const r = toScreen(cam, propWorld(p)); return { x: r.x + r.w / 2, y: r.y + r.h * 0.2, r: r.w / 2 }; }
  const [fx, fy] = f.target.split(",").map(Number);
  return { x: (fx || 0.5) * W, y: (fy || 0.5) * H, r: 80 };
}

const drop = (x: number, y: number, s: number) => `M${x},${y - 22 * s} C${x + 14 * s},${y - 2 * s} ${x + 14 * s},${y + 14 * s} ${x},${y + 14 * s} C${x - 14 * s},${y + 14 * s} ${x - 14 * s},${y - 2 * s} ${x},${y - 22 * s}Z`;
const star4 = (x: number, y: number, s: number) => `M${x},${y - s} Q${x + s * 0.18},${y - s * 0.18} ${x + s},${y} Q${x + s * 0.18},${y + s * 0.18} ${x},${y + s} Q${x - s * 0.18},${y + s * 0.18} ${x - s},${y} Q${x - s * 0.18},${y - s * 0.18} ${x},${y - s}Z`;
const heart = (x: number, y: number, s: number) => `M${x},${y + s * 0.9} C${x - s * 1.4},${y} ${x - s},${y - s} ${x},${y - s * 0.35} C${x + s},${y - s} ${x + s * 1.4},${y} ${x},${y + s * 0.9}Z`;
const zed = (x: number, y: number, s: number) => `M${x - s},${y - s} H${x + s} L${x - s},${y + s} H${x + s}`;

export const FxLayer: React.FC<{ fx: FxState[]; s: ShotT; cam: Rect; nib: NibState | null; props: PropState[]; frame: number; fps: number; qa: boolean; x?: number; facing: number }> = ({ fx, s, cam, nib, props, frame, fps, qa, x, facing }) => {
  const els: React.ReactNode[] = [];
  fx.forEach((f, i) => {
    const age = frame - f.at;
    if (age < 0 || frame >= f.until) return;
    const tt = qa ? 6 : age; // qa: frozen after appearing
    const a0 = fxAnchor(f, s, cam, nib, props, x);
    // glyph size is capped so effects stay accents at close-up framings; when the head is big, the anchor moves
    // out to the head's top corner (facing side) so the effect sits just outside the silhouette
    const R = Math.min(Math.max(40, a0.r), 130);
    const spill = Math.max(0, a0.r - R) * 0.75;
    const a = {
      x: Math.min(W - 2.2 * R, Math.max(2.2 * R, a0.x + facing * spill)),
      // keep the whole effect below the chapter header band (y < 200) and above the bottom edge
      y: Math.min(H - 1.5 * R, Math.max(200 + 2.0 * R, a0.y - spill)),
      r: R,
    };
    const pop = interpolate(age, [0, 4, 7], [0, 1.15, 1], clamp);
    const sw = Math.max(5, R * 0.06);
    const key = `${f.type}-${i}`;
    const loop = (period: number, off = 0) => (((tt + off) % period) + period) % period / period;
    switch (f.type) {
      case "sweat":
        for (let j = 0; j < 3; j++) {
          const ph = loop(20, j * 7);
          els.push(<path key={`${key}-${j}`} d={drop(a.x + R * (0.95 + j * 0.22) * facing, a.y - R * (0.5 - j * 0.25) + ph * R * 0.5, R * 0.02 * pop)} fill="#7FD3F7" stroke={INK} strokeWidth={sw * 0.7} opacity={1 - ph * 0.6} />);
        }
        break;
      case "motion":
        for (let j = 0; j < 4; j++) {
          const len = R * (1.2 + 0.5 * Math.sin(tt * 0.9 + j));
          const yy = a.y + R * (0.4 + j * 0.55);
          const x0 = a.x - facing * R * 1.4;
          els.push(<line key={`${key}-${j}`} x1={x0} x2={x0 - facing * len} y1={yy} y2={yy} stroke={INK} strokeWidth={sw} strokeLinecap="round" />);
        }
        break;
      case "sparkle":
        for (let j = 0; j < 5; j++) {
          const ang = (j / 5) * Math.PI * 2 + 0.4;
          const tw = qa ? 1 : 0.55 + 0.45 * Math.sin(tt * 0.45 + j * 1.7);
          const ring = Math.max(R, a0.r) * 1.5; // around the whole head (big heads at close framing), never on the face
          els.push(<path key={`${key}-${j}`} d={star4(a0.x + Math.cos(ang) * ring, Math.max(200 + R * 0.4, a0.y + Math.sin(ang) * ring * 0.85), R * 0.26 * tw * pop)} fill="#FFE45C" stroke={INK} strokeWidth={sw * 0.6} strokeLinejoin="round" />);
        }
        break;
      case "steam":
        for (let j = 0; j < 3; j++) {
          const ph = loop(36, j * 12);
          const bx = a.x + (j - 1) * R * 0.45, by = a.y - R * 0.6 - ph * R * 0.9;
          els.push(<path key={`${key}-${j}`} d={`M${bx},${by} q${R * 0.18},${-R * 0.22} 0,${-R * 0.44} t0,${-R * 0.44}`} fill="none" stroke="#FFFFFF" strokeWidth={sw * 1.3} strokeLinecap="round" opacity={1 - ph} />);
          els.push(<path key={`${key}-o${j}`} d={`M${bx},${by} q${R * 0.18},${-R * 0.22} 0,${-R * 0.44} t0,${-R * 0.44}`} fill="none" stroke={INK} strokeWidth={sw * 0.5} strokeLinecap="round" opacity={(1 - ph) * 0.8} />);
        }
        break;
      case "shake":
        for (let j = 0; j < 6; j++) {
          const ang = -Math.PI / 2 + ((j - 2.5) / 6) * Math.PI * 1.3;
          const r0 = R * 1.25, r1 = R * (1.6 + 0.12 * Math.sin(tt * 1.3 + j));
          els.push(<line key={`${key}-${j}`} x1={a.x + Math.cos(ang) * r0} y1={a.y + Math.sin(ang) * r0} x2={a.x + Math.cos(ang) * r1} y2={a.y + Math.sin(ang) * r1} stroke={INK} strokeWidth={sw} strokeLinecap="round" opacity={pop} />);
        }
        break;
      case "zzz":
        for (let j = 0; j < 3; j++) {
          const ph = loop(45, j * 15);
          const s2 = R * (0.14 + 0.12 * ph) * pop;
          const zx = a.x + facing * R * (0.8 + ph * 0.9), zy = a.y - R * (0.6 + ph * 1.2);
          els.push(<path key={`${key}-h${j}`} d={zed(zx, zy, s2)} fill="none" stroke="#FFFFFF" strokeWidth={sw * 1.6 + 12} strokeLinejoin="round" strokeLinecap="round" opacity={qa ? 1 : 1 - ph * 0.7} />);
          els.push(<path key={`${key}-${j}`} d={zed(zx, zy, s2)} fill="none" stroke={INK} strokeWidth={sw * 1.6} strokeLinejoin="round" strokeLinecap="round" opacity={qa ? 1 : 1 - ph * 0.7} />);
        }
        break;
      case "hearts":
        for (let j = 0; j < 3; j++) {
          const ph = loop(40, j * 13);
          els.push(<path key={`${key}-${j}`} d={heart(a.x + (j - 1) * R * 0.7, a.y - R * (0.9 + ph), R * 0.2 * pop)} fill="#F0786A" stroke={INK} strokeWidth={sw * 0.6} opacity={1 - ph * 0.6} />);
        }
        break;
      case "question":
      case "exclaim":
        els.push(
          <text key={key} x={a.x + facing * R * 0.9} y={a.y - R * 1.0} fontFamily={VIDEO_FONT} fontWeight={800} fontSize={R * 1.1 * pop} fill={f.type === "exclaim" ? "#E8231A" : INK} stroke={INK} strokeWidth={f.type === "exclaim" ? sw * 0.5 : 0} textAnchor="middle" transform={`rotate(${qa ? 0 : Math.sin(tt * 0.3) * 8} ${a.x + facing * R * 0.9} ${a.y - R})`}>
            {f.type === "exclaim" ? "!" : "?"}
          </text>,
        );
        break;
      case "anger": {
        const s2 = R * 0.28 * pop * (qa ? 1 : 1 + 0.12 * Math.sin(tt * 0.8));
        const cx = a.x + facing * R * 0.75, cy = a.y - R * 0.7;
        const arm = (rot: number) => <path key={`${key}-${rot}`} d={`M${cx - s2 * 0.2},${cy - s2} q${s2 * 0.25},${s2 * 0.8} ${-s2 * 0.8},${s2 * 0.6}`} fill="none" stroke="#E8231A" strokeWidth={sw * 1.2} strokeLinecap="round" transform={`rotate(${rot} ${cx} ${cy})`} />;
        els.push(arm(0), arm(90), arm(180), arm(270));
        break;
      }
      case "dizzy":
        for (let j = 0; j < 3; j++) {
          const ang = (tt * 0.18) + (j / 3) * Math.PI * 2;
          const ring = Math.max(R, a0.r) * 1.2; // above the hairline, around the whole head
          els.push(<path key={`${key}-${j}`} d={star4(a0.x + Math.cos(ang) * ring, Math.max(200 + R * 0.3, a0.y - Math.max(R, a0.r) * 1.15 + Math.sin(ang) * ring * 0.25), R * 0.2 * pop)} fill="#FFE45C" stroke={INK} strokeWidth={sw * 0.6} />);
        }
        break;
    }
  });
  if (!els.length) return null;
  return <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>{els}</svg>;
};
