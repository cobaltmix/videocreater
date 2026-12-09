// On-screen text. Owner rules 2026-12-08: the dark subtitle bar is gone; only handwritten captions remain, as
// short summaries (<= 6 words), placed where they never cover Nib or a key prop (positions come from
// geometry.captionPlan, which the QA overlap check also uses).
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { INK, VIDEO_FONT } from "./theme";
import { RedText } from "./parts";
import { capSize, LINE, W, H, type Rect } from "../geometry";
import type { CapState } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const Captions: React.FC<{ placed: { cap: CapState; r: Rect }[]; frame: number }> = ({ placed, frame }) => (
  <AbsoluteFill>
    {placed.map(({ cap, r }, i) => {
      const d = frame - cap.at;
      if (d < 0) return null;
      const s = cap.at > 0 ? interpolate(d, [0, 4, 7], [0.6, 1.08, 1], clamp) : 1;
      const op = cap.at > 0 ? interpolate(d, [0, 2], [0, 1], clamp) : 1;
      const size = capSize(cap);
      let arrow: React.ReactNode = null;
      if (cap.arrow) {
        const [ax, ay] = [cap.arrow[0] * W, cap.arrow[1] * H];
        const sx = ax < r.x ? r.x - 10 : ax > r.x + r.w ? r.x + r.w + 10 : r.x + r.w / 2;
        const sy = ay > r.y + r.h ? r.y + r.h + 6 : ay < r.y ? r.y - 6 : r.y + r.h / 2;
        const mx = (sx + ax) / 2 + (ay - sy) * 0.25, my = (sy + ay) / 2 - (ax - sx) * 0.25;
        const ang = Math.atan2(ay - my, ax - mx);
        const g = interpolate(d, [3, 10], [0, 1], clamp);
        const len = Math.hypot(ax - sx, ay - sy) * 1.2;
        arrow = (
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            <path d={`M${sx},${sy} Q${mx},${my} ${ax},${ay}`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - g)} />
            {g >= 1 && <path d={`M${ax - 30 * Math.cos(ang - 0.5)},${ay - 30 * Math.sin(ang - 0.5)} L${ax},${ay} L${ax - 30 * Math.cos(ang + 0.5)},${ay - 30 * Math.sin(ang + 0.5)}`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />}
          </svg>
        );
      }
      return (
        <React.Fragment key={i}>
          {arrow}
          <div
            style={{
              position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, opacity: op, transform: `scale(${s})`, transformOrigin: "50% 50%",
              fontFamily: VIDEO_FONT, fontWeight: 700, fontSize: size, lineHeight: LINE, color: INK, WebkitTextStroke: `${Math.round(size * 0.22)}px #FFFFFF`, paintOrder: "stroke fill", whiteSpace: "pre", textAlign: cap.style === "note" ? "left" : "center",
            }}
          >
            <RedText text={cap.text} red={cap.red} />
          </div>
        </React.Fragment>
      );
    })}
  </AbsoluteFill>
);
