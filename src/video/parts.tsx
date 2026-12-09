import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { idFor } from "../../pipeline/art/ids.mjs";
import { assetUrl, H, INK, RED, splitRed, style, VIDEO_FONT, W } from "./theme";
import type { Rect } from "../geometry";

// Subtle pop-in used for cards and menus.
export const PopIn: React.FC<{ delay?: number; children: React.ReactNode; origin?: string; style?: React.CSSProperties }> = ({ delay = 0, children, origin = "50% 50%", style: st }) => {
  const frame = useCurrentFrame();
  const f = frame - delay;
  if (f < 0) return null;
  const n = style.pacing.popInFrames;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transformOrigin: origin,
        scale: interpolate(f, [0, n], [0.86, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(2.2)) }),
        opacity: interpolate(f, [0, 2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        ...st,
      }}
    >
      {children}
    </div>
  );
};

export const Badge: React.FC<{ color: string; icon: string; d: number; ring?: number }> = ({ color, icon, d, ring }) => {
  const r = ring ?? Math.max(3, Math.round(d * (style.layout.badge.ring / style.layout.badge.diameter)));
  const iconSize = d * style.layout.badge.iconRatio;
  return (
    <div style={{ width: d, height: d, borderRadius: "50%", background: color, border: `${r}px solid ${INK}`, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Img src={assetUrl(idFor({ kind: "icon", name: icon }))} style={{ width: iconSize, height: iconSize }} />
    </div>
  );
};

// Persistent chapter header: centred title + round icon badge top right (style-bible §2).
export const Header: React.FC<{ title: string; color: string; icon: string }> = ({ title, color, icon }) => {
  const L = style.layout;
  const fontSize = L.title.capHeight / style.fonts.video.capHeightRatio;
  const capOffset = fontSize * ((1.17 - 0.764) - (1.17 + 0.34 - 1) / 2);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: L.title.top - capOffset, left: 0, right: 0, textAlign: "center", fontFamily: VIDEO_FONT, fontWeight: style.fonts.video.titleWeight, fontSize, lineHeight: 1, color: INK, letterSpacing: "0.01em", WebkitTextStroke: "16px #FFFFFF", paintOrder: "stroke fill" }}>
        {title.toUpperCase()}
      </div>
      <div style={{ position: "absolute", top: L.badge.top, right: L.badge.right }}>
        <Badge color={color} icon={icon} d={L.badge.diameter} ring={L.badge.ring} />
      </div>
    </AbsoluteFill>
  );
};

export type FloorName = "none" | "grey" | "desk" | "counter" | "orange_room" | "pavement";
type Floor = { top: number; fill: string; line: number; front?: string; baseboard?: string; baseboardHeight?: number };

// Flat stage with optional floor band (style-bible §1.2), following the camera.
export const Stage: React.FC<{ floor?: FloorName; color?: string; cam: Rect }> = ({ floor = "none", color, cam }) => {
  const f: Floor | null = floor !== "none" ? style.floors[floor] : null;
  const k = W / cam.w;
  const Y = (y: number) => (y - cam.y) * k;
  return (
    <AbsoluteFill style={{ background: color ?? style.colors.stage }}>
      {f && (
        <>
          {f.baseboard && f.baseboardHeight != null && <div style={{ position: "absolute", left: 0, right: 0, top: Y(f.top * H - f.baseboardHeight * H), height: f.baseboardHeight * H * k, background: f.baseboard, borderTop: `${6 * k}px solid ${INK}` }} />}
          <div style={{ position: "absolute", left: 0, right: 0, top: Y(f.top * H), bottom: 0, background: f.fill, borderTop: `${f.line * k}px solid ${INK}` }} />
          {f.front && <div style={{ position: "absolute", left: 0, right: 0, top: Y(f.top * H + 70), bottom: 0, background: f.front, borderTop: `${6 * k}px solid ${INK}` }} />}
        </>
      )}
    </AbsoluteFill>
  );
};

export const RedText: React.FC<{ text: string; red: string[] }> = ({ text, red }) => (
  <>
    {splitRed(text, red).map((t, i) => (
      <span key={i} style={t.red ? { color: RED } : undefined}>{t.tok}</span>
    ))}
  </>
);
