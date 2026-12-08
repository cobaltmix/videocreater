// Builds: diagrams that assemble piece by piece as the narration explains them (owner rule 2026-12-08, §4).
// Drawn flat with the house outline, in world pixels inside the build's box, so camera zooms stay crisp.
// Every label is >= TEXT.buildLabel world px (>= 4 % of frame height on screen at zoom >= 1).
import React from "react";
import { interpolate, Easing } from "remotion";
import { idFor } from "../../pipeline/art/ids.mjs";
import { VIEWBOX, FOOT_Y, poseMeta } from "../../pipeline/art/providers/procedural/nib.mjs";
import { assetUrl, INK, RED, VIDEO_FONT } from "./theme";
import type { BuildT } from "../schema";
import { buildBox, TEXT, textWidth, toScreen, W, type Rect } from "../geometry";
import { NibCutout } from "./world";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SW = 8;
const TEAL = "#2FB39A", GREEN = "#5CC46A", AMBER = "#F2A900", PANEL = "#FFF7E0", GREY = "#BDBDBD";
const popT = (d: number) => interpolate(d, [0, 4, 7], [0, 1.15, 1], clamp);
const ease = (d: number, n: number) => interpolate(d, [0, n], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

type P<K extends BuildT["kind"] = BuildT["kind"]> = { b: Extract<BuildT, { kind: K }> & { maxStep: number }; w: number; h: number; step: number; since: number; frame: number; qa: boolean };

const Label: React.FC<{ x: number; y: number; text: string; size?: number; color?: string; anchor?: "middle" | "start" | "end"; weight?: number; s?: number }> = ({ x, y, text, size = TEXT.buildLabel, color = INK, anchor = "middle", weight = 700, s = 1 }) => (
  <text x={x} y={y} fontFamily={VIDEO_FONT} fontWeight={weight} fontSize={size} fill={color} textAnchor={anchor} dominantBaseline="middle" transform={s !== 1 ? `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})` : undefined}>{text}</text>
);
const PropImg: React.FC<{ name: string; variant?: string; cx: number; cy: number; d: number; s?: number; filter?: string }> = ({ name, variant = "a", cx, cy, d, s = 1, filter }) => (
  <image href={assetUrl(idFor({ kind: "prop", name, variant }))} x={cx - (d * s) / 2} y={cy - (d * s) / 2} width={d * s} height={d * s} style={filter ? { filter } : undefined} />
);
// appear-time of step k (frames since it appeared), or -1 if not yet
const age = (p: P, k: number) => (p.step > k ? 999 : p.step === k ? p.since : -1);

// ---------------------------------------------------------------- clock / calendar
const Clock: React.FC<P<"clock">> = (p) => {
  const { b, w, h } = p;
  const r = Math.min(w, h) * 0.4, cx = w / 2, cy = h * 0.44;
  const a1 = age(p, 1), a2 = age(p, 2), a3 = age(p, 3);
  if (a1 < 0) return null;
  const s = popT(a1);
  const unit = b.unit === "h" ? 12 : 60;
  const sweep = a2 < 0 ? 0 : ease(a2, 24);
  const cur = b.from + (b.to - b.from) * sweep;
  const ang = (v: number) => (v / unit) * 2 * Math.PI - Math.PI / 2;
  const arc = (v0: number, v1: number) => {
    if (v1 - v0 < 0.01) return "";
    const large = (v1 - v0) / unit > 0.5 ? 1 : 0;
    const p0 = [cx + Math.cos(ang(v0)) * r * 0.86, cy + Math.sin(ang(v0)) * r * 0.86], p1 = [cx + Math.cos(ang(v1)) * r * 0.86, cy + Math.sin(ang(v1)) * r * 0.86];
    return `M${cx},${cy} L${p0[0]},${p0[1]} A${r * 0.86},${r * 0.86} 0 ${large} 1 ${p1[0]},${p1[1]} Z`;
  };
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})`}>
      <circle cx={cx} cy={cy} r={r * 1.06} fill="#E8231A" stroke={INK} strokeWidth={SW} />
      <circle cx={cx - r * 0.7} cy={cy - r * 0.95} r={r * 0.22} fill="#E8231A" stroke={INK} strokeWidth={SW} />
      <circle cx={cx + r * 0.7} cy={cy - r * 0.95} r={r * 0.22} fill="#E8231A" stroke={INK} strokeWidth={SW} />
      <circle cx={cx} cy={cy} r={r * 0.92} fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
      {a2 >= 0 && <path d={arc(b.from, cur)} fill="#8EE3C8" stroke={INK} strokeWidth={SW * 0.6} />}
      {Array.from({ length: 12 }).map((_, i) => {
        const t = (i / 12) * 2 * Math.PI;
        const r0 = r * (i % 3 === 0 ? 0.7 : 0.78);
        return <line key={i} x1={cx + Math.cos(t) * r0} y1={cy + Math.sin(t) * r0} x2={cx + Math.cos(t) * r * 0.86} y2={cy + Math.sin(t) * r * 0.86} stroke={INK} strokeWidth={i % 3 === 0 ? SW * 1.2 : SW * 0.7} strokeLinecap="round" />;
      })}
      <line x1={cx} y1={cy} x2={cx + Math.cos(ang(b.unit === "h" ? cur : 2)) * r * 0.42} y2={cy + Math.sin(ang(b.unit === "h" ? cur : 2)) * r * 0.42} stroke={INK} strokeWidth={SW * 1.8} strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={cx + Math.cos(ang(b.unit === "h" ? 0 : cur)) * r * 0.72} y2={cy + Math.sin(ang(b.unit === "h" ? 0 : cur)) * r * 0.72} stroke={INK} strokeWidth={SW * 1.2} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={SW * 1.6} fill={INK} />
      {b.label && a3 >= 0 && <Label x={cx} y={cy + r * 1.32} text={b.label} size={TEXT.buildLabel * 1.15} weight={800} s={popT(a3)} />}
    </g>
  );
};

// ---------------------------------------------------------------- timeline
const Timeline: React.FC<P<"timeline">> = (p) => {
  const { b, w, h } = p;
  const x0 = w * 0.06, x1 = w * 0.94, y = h * 0.55;
  const X = (v: number) => x0 + ((v - b.min) / (b.max - b.min)) * (x1 - x0);
  const a1 = age(p, 1);
  if (a1 < 0) return null;
  const draw = ease(a1, 10);
  const n = b.marks.length;
  const zone = (z: P<"timeline">["b"]["zone"], k: number) => {
    const a = age(p, k);
    if (!z || a < 0) return null;
    const grow = ease(a, 10);
    const zx0 = X(z.from), zx1 = zx0 + (X(z.to) - zx0) * grow;
    const col = z.bad ? "#F28B82" : GREEN;
    return (
      <g key={k}>
        <rect x={zx0} y={y - h * 0.16} width={Math.max(0, zx1 - zx0)} height={h * 0.32} rx={14} fill={col} stroke={INK} strokeWidth={SW} />
        <Label x={(X(z.from) + X(z.to)) / 2} y={y - h * 0.3} text={z.label} weight={800} color={z.bad ? RED : INK} s={popT(a)} />
      </g>
    );
  };
  return (
    <g>
      {zone(b.zone, n + 2)}
      {zone(b.zone2, n + 3)}
      <line x1={x0} y1={y} x2={x0 + (x1 - x0) * draw} y2={y} stroke={INK} strokeWidth={SW * 1.5} strokeLinecap="round" />
      {draw >= 1 && <path d={`M${x1 - 26},${y - 20} L${x1 + 6},${y} L${x1 - 26},${y + 20}`} fill="none" stroke={INK} strokeWidth={SW * 1.5} strokeLinecap="round" strokeLinejoin="round" />}
      {b.marks.map((m, i) => {
        const a = age(p, i + 2);
        if (a < 0) return null;
        const s = popT(a);
        return (
          <g key={i}>
            <line x1={X(m.at)} y1={y - 26 * s} x2={X(m.at)} y2={y + 26 * s} stroke={INK} strokeWidth={SW} strokeLinecap="round" />
            <Label x={X(m.at)} y={y + h * 0.26} text={m.label} s={s} />
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- meter
const Meter: React.FC<P<"meter">> = (p) => {
  const { b, w, h } = p;
  const a1 = age(p, 1);
  if (a1 < 0) return null;
  const s = popT(a1);
  const lvl = (k: number) => (k <= 1 ? b.levels[0] ?? 0 : b.levels[Math.min(k - 1, b.levels.length - 1)]);
  const cur = p.step <= 1 ? lvl(1) * ease(a1, 14) : lvl(p.step - 1) + (lvl(p.step) - lvl(p.step - 1)) * ease(p.since, 14);
  const col = cur > 0.7 ? "#E8231A" : cur > 0.4 ? AMBER : GREEN;
  const cx = w / 2;
  let body: React.ReactNode;
  if (b.variant === "battery") {
    const bw = w * 0.8, bh = h * 0.36, bx = cx - bw / 2, by = h * 0.3;
    const bcol = cur < 0.25 ? "#E8231A" : cur < 0.5 ? AMBER : GREEN;
    body = (
      <g>
        <rect x={bx + bw} y={by + bh * 0.3} width={bw * 0.06} height={bh * 0.4} rx={6} fill={GREY} stroke={INK} strokeWidth={SW} />
        <rect x={bx} y={by} width={bw} height={bh} rx={22} fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
        <rect x={bx + 16} y={by + 16} width={Math.max(0, (bw - 32) * cur)} height={bh - 32} rx={12} fill={bcol} />
      </g>
    );
  } else if (b.variant === "thermometer") {
    const tw = w * 0.22, th = h * 0.62, tx = cx - tw / 2, ty = h * 0.06, br = tw * 0.95;
    body = (
      <g>
        <rect x={tx} y={ty} width={tw} height={th} rx={tw / 2} fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
        <circle cx={cx} cy={ty + th + br * 0.55} r={br} fill={col} stroke={INK} strokeWidth={SW} />
        <rect x={tx + 14} y={ty + th - (th - 28) * cur} width={tw - 28} height={(th - 28) * cur + br * 0.5} rx={(tw - 28) / 2} fill={col} />
      </g>
    );
  } else {
    const mw = w * 0.38, mh = h * 0.7, mx = cx - mw / 2, my = h * 0.04;
    body = (
      <g>
        <rect x={mx} y={my} width={mw} height={mh} rx={26} fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
        <rect x={mx + 16} y={my + 16 + (mh - 32) * (1 - cur)} width={mw - 32} height={(mh - 32) * cur} rx={14} fill={col} />
        {[0.25, 0.5, 0.75].map((t) => <line key={t} x1={mx + mw - 8} x2={mx + mw + 26} y1={my + mh * (1 - t)} y2={my + mh * (1 - t)} stroke={INK} strokeWidth={SW * 0.8} strokeLinecap="round" />)}
        {b.high && <Label x={mx + mw + 40} y={my + 40} text={b.high} anchor="start" />}
        {b.low && <Label x={mx + mw + 40} y={my + mh - 30} text={b.low} anchor="start" />}
      </g>
    );
  }
  return (
    <g transform={`translate(${cx} ${h / 2}) scale(${s}) translate(${-cx} ${-h / 2})`}>
      {body}
      {b.label && <Label x={cx} y={h * 0.92} text={b.label} weight={800} size={TEXT.buildLabel * 1.1} />}
    </g>
  );
};

// ---------------------------------------------------------------- compare (split panels or a balance scale)
type SideT = P<"compare">["b"]["left"];
const SideArt: React.FC<{ side: SideT; cx: number; cy: number; d: number; frame: number }> = ({ side, cx, cy, d }) => {
  if (side.nib) {
    const px = d / 570;
    const size = VIEWBOX.w * px;
    return (
      <foreignObject x={cx - size / 2} y={cy + d / 2 - (FOOT_Y - VIEWBOX.y) * px} width={size} height={size}>
        <div style={{ position: "relative", width: size, height: size }}><NibCutout pose={side.nib.pose} face={side.nib.face} px={px} /></div>
      </foreignObject>
    );
  }
  if (side.prop) return <PropImg name={side.prop} variant={side.variant} cx={cx} cy={cy} d={d * 0.8} />;
  return null;
};
const Compare: React.FC<P<"compare">> = (p) => {
  const { b, w, h, frame } = p;
  const a1 = age(p, 1), a2 = age(p, 2), a3 = age(p, 3);
  if (b.variant === "scale") {
    const cx = w / 2, py = h * 0.3;
    // the beam dips toward the first loaded pan, then swings to the real balance when the second pan lands
    const final = Math.max(-14, Math.min(14, ((b.right.value ?? 0) - (b.left.value ?? 0)) * 6));
    const tilt = a2 < 0 ? -12 * ease(Math.max(0, a1 - 6), 14) : -12 + (final + 12) * ease(a2, 16);
    const L = w * 0.36;
    const panAt = (side: -1 | 1) => { const t = (tilt * Math.PI) / 180; return { x: cx + side * L * Math.cos(t), y: py + side * L * Math.sin(t) }; };
    const pan = (side: -1 | 1, s: SideT, a: number) => {
      if (a < 0) return null;
      const q = panAt(side);
      return (
        <g key={side} transform={`translate(${q.x} ${q.y}) scale(${popT(a)}) translate(${-q.x} ${-q.y})`}>
          <line x1={q.x} y1={q.y} x2={q.x - w * 0.11} y2={q.y + h * 0.22} stroke={INK} strokeWidth={SW * 0.7} />
          <line x1={q.x} y1={q.y} x2={q.x + w * 0.11} y2={q.y + h * 0.22} stroke={INK} strokeWidth={SW * 0.7} />
          <path d={`M${q.x - w * 0.14},${q.y + h * 0.22} h${w * 0.28} q${-w * 0.02},${h * 0.08} ${-w * 0.14},${h * 0.08} q${-w * 0.12},0 ${-w * 0.14},${-h * 0.08}z`} fill={AMBER} stroke={INK} strokeWidth={SW} />
          <SideArt side={s} cx={q.x} cy={q.y + h * 0.1} d={h * 0.26} frame={frame} />
          <Label x={q.x} y={q.y + h * 0.42} text={s.label} weight={800} />
        </g>
      );
    };
    if (a1 < 0) return null;
    return (
      <g>
        <path d={`M${cx - 70},${h * 0.92} h140 l-40,-30 v${-(h * 0.92 - 30 - py)} h-60 v${h * 0.92 - 30 - py}z`} fill="#8E5A2B" stroke={INK} strokeWidth={SW} />
        <g transform={`rotate(${tilt} ${cx} ${py})`}><rect x={cx - L - 20} y={py - 14} width={2 * L + 40} height={28} rx={14} fill="#8E5A2B" stroke={INK} strokeWidth={SW} /></g>
        <circle cx={cx} cy={py} r={26} fill={AMBER} stroke={INK} strokeWidth={SW} />
        {pan(-1, b.left, a1)}
        {pan(1, b.right, a2)}
        {b.verdict && a3 >= 0 && <Label x={cx} y={h * 0.06} text={b.verdict} size={TEXT.buildLabel * 1.3} weight={800} color={RED} s={popT(a3)} />}
      </g>
    );
  }
  const pw = w * 0.42, ph = h * 0.86, py = h * 0.04;
  const panel = (x: number, s: SideT, a: number) => {
    if (a < 0) return null;
    const cx = x + pw / 2;
    return (
      <g key={x} transform={`translate(${cx} ${py + ph / 2}) scale(${popT(a)}) translate(${-cx} ${-(py + ph / 2)})`}>
        <rect x={x} y={py} width={pw} height={ph} rx={30} fill={PANEL} stroke={INK} strokeWidth={SW} />
        {(() => {
          // split panels: a side's optional value (0.5-1) shrinks its art, standing on the same floor ("smaller jaw")
          const k = s.value == null ? 1 : Math.max(0.5, Math.min(1, s.value)), d0 = ph * 0.78, d = d0 * k;
          return <SideArt side={s} cx={cx} cy={py + ph * 0.43 + (d0 - d) / 2} d={d} frame={frame} />;
        })()}
        <Label x={cx} y={py + ph * 0.88} text={s.label} weight={800} size={TEXT.buildLabel * 1.1} />
      </g>
    );
  };
  return (
    <g>
      {panel(0, b.left, a1)}
      {panel(w - pw, b.right, a2)}
      {a2 >= 0 && (
        <g transform={`translate(${w / 2} ${h * 0.45}) scale(${popT(a2)}) translate(${-w / 2} ${-h * 0.45})`}>
          <circle cx={w / 2} cy={h * 0.45} r={62} fill={INK} />
          <Label x={w / 2} y={h * 0.45} text="vs" color="#FFFFFF" weight={800} size={58} />
        </g>
      )}
      {b.verdict && a3 >= 0 && (
        <g transform={`rotate(-4 ${w * 0.79} ${-h * 0.02})`}>
          <rect x={w * 0.64} y={-h * 0.1} width={w * 0.3} height={h * 0.16} rx={18} fill={RED} stroke={INK} strokeWidth={SW} transform={`translate(${w * 0.79} ${-h * 0.02}) scale(${popT(a3)}) translate(${-w * 0.79} ${h * 0.02})`} />
          <Label x={w * 0.79} y={-h * 0.015} text={b.verdict} color="#FFFFFF" weight={800} size={TEXT.buildLabel * 1.15} s={popT(a3)} />
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- bars
const Bars: React.FC<P<"bars">> = (p) => {
  const { b, w, h } = p;
  const n = b.bars.length;
  const max = Math.max(...b.bars.map((x) => x.value));
  const base = h * 0.78, top = h * 0.12, slot = (w * 0.9) / n, bw = slot * 0.56;
  if (age(p, 1) < 0) return null;
  const cols = [TEAL, "#E8231A", AMBER, "#2F6FDE", "#7E57C2"];
  return (
    <g>
      <line x1={w * 0.04} x2={w * 0.96} y1={base} y2={base} stroke={INK} strokeWidth={SW * 1.4} strokeLinecap="round" />
      {b.bars.map((bar, i) => {
        const a = age(p, i + 1);
        if (a < 0) return null;
        const g = ease(a, 14);
        const bh = ((base - top) * bar.value * g) / max;
        const x = w * 0.05 + slot * i + (slot - bw) / 2;
        return (
          <g key={i}>
            <rect x={x} y={base - bh} width={bw} height={bh} rx={10} fill={bar.color ?? cols[i % cols.length]} stroke={INK} strokeWidth={SW} />
            {bar.text && g > 0.6 && <Label x={x + bw / 2} y={base - bh - 40} text={bar.text} weight={800} size={TEXT.buildLabel * 1.1} />}
            <Label x={x + bw / 2} y={base + 52} text={bar.label} />
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- steps (row or cycle)
const Steps: React.FC<P<"steps">> = (p) => {
  const { b, w, h } = p;
  const n = b.items.length;
  const pts = b.variant === "cycle"
    ? b.items.map((_, i) => { const t = -Math.PI / 2 + (i / n) * 2 * Math.PI; return { x: w / 2 + Math.cos(t) * w * 0.3, y: h * 0.4 + Math.sin(t) * h * 0.26 }; }) // the bottom node's label stays inside the card
    : b.items.map((_, i) => ({ x: w * (0.1 + (0.8 * i) / Math.max(1, n - 1)), y: h * 0.4 }));
  const d = b.variant === "cycle" ? h * 0.26 : Math.min(h * 0.5, (w / n) * 0.62);
  return (
    <g>
      {b.items.map((it, i) => {
        const a = age(p, i + 1);
        if (a < 0) return null;
        const s = popT(a);
        const q = pts[i];
        const prev = i > 0 ? pts[i - 1] : b.variant === "cycle" && p.step > n ? pts[n - 1] : null;
        let arrow = null;
        if (prev) {
          const ang = Math.atan2(q.y - prev.y, q.x - prev.x);
          const r0 = d * 0.62;
          const ax0 = prev.x + Math.cos(ang) * r0, ay0 = prev.y + Math.sin(ang) * r0, ax1 = q.x - Math.cos(ang) * r0, ay1 = q.y - Math.sin(ang) * r0;
          const g = ease(a, 8);
          const ex = ax0 + (ax1 - ax0) * g, ey = ay0 + (ay1 - ay0) * g;
          arrow = (
            <g>
              <line x1={ax0} y1={ay0} x2={ex} y2={ey} stroke={INK} strokeWidth={SW * 1.3} strokeLinecap="round" />
              {g >= 1 && <path d={`M${ex - Math.cos(ang - 0.5) * 30},${ey - Math.sin(ang - 0.5) * 30} L${ex},${ey} L${ex - Math.cos(ang + 0.5) * 30},${ey - Math.sin(ang + 0.5) * 30}`} fill="none" stroke={INK} strokeWidth={SW * 1.3} strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          );
        }
        return (
          <g key={i}>
            {arrow}
            <g transform={`translate(${q.x} ${q.y}) scale(${s}) translate(${-q.x} ${-q.y})`}>
              <circle cx={q.x} cy={q.y} r={d * 0.55} fill={PANEL} stroke={INK} strokeWidth={SW} />
              <PropImg name={it.prop} variant={it.variant} cx={q.x} cy={q.y} d={d * 0.78} />
              <Label x={q.x} y={q.y + d * 0.55 + 44} text={it.label} weight={800} />
            </g>
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- crowd ("most people")
const Crowd: React.FC<P<"crowd">> = (p) => {
  const { b, w, h, frame } = p;
  const a1 = age(p, 1), a2 = age(p, 2), a3 = age(p, 3);
  if (a1 < 0) return null;
  const cellW = w / b.cols, rowH = (h * 0.78) / b.rows;
  const figH = Math.min(rowH * 1.25, cellW * 1.5);
  const px = figH / 570;
  const size = VIEWBOX.w * px;
  const els: React.ReactNode[] = [];
  for (let r = 0; r < b.rows; r++)
    for (let c = 0; c < b.cols; c++) {
      const i = r * b.cols + c;
      const d = a1 - r * 3 - c;
      if (d < 0) continue;
      const lit = a2 >= 0 && i < b.highlight;
      const dim = a2 >= 0 && !lit;
      const cx = cellW * (c + 0.5) + (r % 2 ? cellW * 0.2 : 0), ground = h * 0.1 + rowH * (r + 1);
      const s = popT(d) * (lit ? interpolate(a2, [0, 4, 8], [1, 1.12, 1.05], clamp) : 1);
      els.push(
        <foreignObject key={i} x={cx - size / 2} y={ground - (FOOT_Y - VIEWBOX.y) * px} width={size} height={size} transform={`translate(${cx} ${ground}) scale(${s}) translate(${-cx} ${-ground})`}>
          <div style={{ position: "relative", width: size, height: size }}>
            <NibCutout pose={b.pose} face={lit ? b.face : "neutral"} px={px} frame={frame} qa filter={dim ? "grayscale(1) brightness(1.15) opacity(0.55)" : undefined} />
          </div>
        </foreignObject>,
      );
    }
  return (
    <g>
      {els}
      {b.label && a3 >= 0 && <Label x={w / 2} y={h * 0.97} text={b.label} weight={800} size={TEXT.buildLabel * 1.2} color={RED} s={popT(a3)} />}
    </g>
  );
};

// ---------------------------------------------------------------- cutaway (labelled callouts, particles piling up)
const Cutaway: React.FC<P<"cutaway">> = (p) => {
  const { b, w, h, frame, qa } = p;
  const a1 = age(p, 1);
  if (a1 < 0) return null;
  const d = Math.min(w, h) * (b.size ?? 0.5) * 1.6;
  const cx = w / 2, cy = h * 0.5;
  const n = b.callouts.length;
  const els: React.ReactNode[] = [];
  b.callouts.forEach((c, i) => {
    const a = age(p, i + 2);
    if (a < 0) return;
    const ax = cx + c.at[0] * d * 0.5, ay = cy + c.at[1] * d * 0.5;
    const lx = c.side === "left" ? w * 0.02 : w * 0.98;
    const ly = ay - 40;
    const g = ease(a, 8);
    // the leader stops just short of the label's near edge, so it never strikes through the text
    const tw = textWidth(c.label, TEXT.buildLabel, "800");
    const near = c.side === "left" ? lx + tw + 14 : lx - tw - 14;
    const ex = ax + (near - ax) * g;
    els.push(
      <g key={i}>
        <circle cx={ax} cy={ay} r={14} fill={RED} stroke={INK} strokeWidth={SW * 0.7} />
        <path d={`M${ax},${ay} Q${(ax + ex) / 2},${ly - 30} ${ex},${ly}`} fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
        {g >= 1 && <Label x={lx} y={ly - 4} text={c.label} anchor={c.side === "left" ? "start" : "end"} weight={800} s={popT(a - 8)} />}
      </g>,
    );
  });
  // particles: dots piling up inside the subject, more with every step after the callouts
  const pSteps = Math.max(0, p.step - 1 - n);
  const pTotalSteps = Math.max(1, (b.maxStep ?? 1) - 1 - n);
  const prevN = Math.round((b.particles * Math.max(0, pSteps - 1)) / pTotalSteps);
  const curN = Math.round((b.particles * Math.min(pSteps, pTotalSteps)) / pTotalSteps);
  const total = !b.particles ? 0 : prevN + Math.round((curN - prevN) * (pSteps > 0 ? ease(p.since, 12) : 0));
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < total; i++) {
    const r1 = Math.sin(i * 12.9898) * 43758.5453, r2 = Math.sin(i * 78.233) * 12345.678;
    const fx = (r1 - Math.floor(r1)) * 2 - 1, fy = (r2 - Math.floor(r2)) * 2 - 1;
    const wob = qa ? 0 : Math.sin(frame * 0.15 + i) * 4;
    dots.push(<circle key={i} cx={cx + fx * d * 0.3 + wob} cy={cy + fy * d * 0.22 - d * 0.05} r={d * 0.028} fill={b.particleColor} stroke={INK} strokeWidth={SW * 0.6} />);
  }
  return (
    <g>
      <g transform={`translate(${cx} ${cy}) scale(${popT(a1)}) translate(${-cx} ${-cy})`}><PropImg name={b.prop} variant={b.propVariant} cx={cx} cy={cy} d={d} /></g>
      {dots}
      {els}
    </g>
  );
};

const KINDS: { [K in BuildT["kind"]]: React.FC<P<K>> } = { clock: Clock, timeline: Timeline, meter: Meter, compare: Compare, bars: Bars, steps: Steps, crowd: Crowd, cutaway: Cutaway };

// panel: over a detailed room the diagram gets a cream card behind it, so it never camouflages into the art
export const BuildView: React.FC<{ b: BuildT; cam: Rect; step: number; since: number; frame: number; qa: boolean; maxStep: number; panel?: boolean }> = ({ b, cam, step, since, frame, qa, maxStep, panel }) => {
  const box = buildBox(b);
  const r = toScreen(cam, box);
  const K = KINDS[b.kind] as React.FC<P>;
  const pad = 36;
  return (
    <svg style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, overflow: "visible" }} viewBox={`0 0 ${box.w} ${box.h}`}>
      {panel && <rect x={-pad} y={-pad} width={box.w + 2 * pad} height={box.h + 2 * pad} rx={40} fill="#FFF8E7" stroke={INK} strokeWidth={10} opacity={Math.min(1, (since + (step > 1 ? 99 : 0)) / 5)} />}
      <K b={{ ...b, maxStep }} w={box.w} h={box.h} step={step} since={since} frame={frame} qa={qa} />
    </svg>
  );
};
export const buildW = (cam: Rect) => W / cam.w;
export { poseMeta };
