import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, useCurrentFrame } from "remotion";
import type { ChapterT, VideoT } from "../schema";
import { fontsReady, HEADLINE_FONT, INK, RED, splitRed, style, VIDEO_FONT } from "./theme";
import { Badge, PopIn } from "./parts";

import { badgeLabel, fitGrid, type Box } from "../geometry";
export { fitGrid };
export type { Box };

const labelOf = (c: ChapterT) => badgeLabel(c);

export const BadgeGrid: React.FC<{ chapters: ChapterT[]; box: Box; rowDelay?: number; firstDelay?: number; pulseAt?: number[] }> = ({ chapters, box, rowDelay, firstDelay = 0, pulseAt }) => {
  const g = fitGrid(chapters.length, box, chapters.map(labelOf));
  const frame = useCurrentFrame();
  const pulse = (i: number) => {
    const d = pulseAt?.[i] != null ? frame - pulseAt[i] : -1;
    if (d < 0 || d > 12) return { s: 1, r: 0 };
    return { s: interpolate(d, [0, 4, 8, 12], [1, 1.14, 0.98, 1]), r: interpolate(d, [0, 3, 6, 9, 12], [0, -6, 5, -2, 0]) };
  };
  return (
    <AbsoluteFill>
      {g.cells.map((cell) => {
        const ch = chapters[cell.i];
        const node = (
          <div style={{ position: "absolute", left: cell.cx - g.d / 2, top: cell.cy - g.d / 2, width: g.d, display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${pulse(cell.i).s}) rotate(${pulse(cell.i).r}deg)`, transformOrigin: `50% ${g.d / 2}px` }}>
            <Badge color={ch.color} icon={ch.icon} d={g.d} ring={Math.max(3, g.d * 0.045)} />
            <div style={{ marginTop: g.d * 0.05, fontFamily: VIDEO_FONT, fontWeight: 700, fontSize: g.labelSize, lineHeight: 1.05, color: INK, whiteSpace: "nowrap", textAlign: "center" }}>{labelOf(ch)}</div>
          </div>
        );
        return rowDelay != null ? (
          <PopIn key={cell.i} delay={firstDelay + cell.row * rowDelay} origin={`${cell.cx}px ${cell.cy}px`}>{node}</PopIn>
        ) : (
          <React.Fragment key={cell.i}>{node}</React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

// Headline scaled to fill the width: heavy extended caps, black with up to 3 red words (style-bible §8).
export const Headline: React.FC<{ text: string; red: string[]; box: Box }> = ({ text, red, box }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);
  const [handle] = useState(() => delayRender("measure headline"));
  useEffect(() => {
    fontsReady
      .then(() => document.fonts.ready)
      .then(() => {
        const el = ref.current!;
        setScale(Math.min(box.w / el.scrollWidth, box.h / el.scrollHeight));
        continueRender(handle);
      });
  }, [box.w, box.h, handle]);
  const base = 100;
  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div ref={ref} style={{ fontFamily: HEADLINE_FONT, fontWeight: style.fonts.headline.weight, fontStretch: `${style.fonts.headline.width}%`, fontVariationSettings: `"wdth" ${style.fonts.headline.width}`, fontSize: base * (scale ?? 1), lineHeight: 1, color: INK, whiteSpace: "nowrap", letterSpacing: "-0.005em", visibility: scale ? "visible" : "hidden" }}>
        {splitRed(text.toUpperCase(), red).map((t, i) => <span key={i} style={t.red ? { color: RED } : undefined}>{t.tok}</span>)}
      </div>
    </div>
  );
};

// Thumbnail and opening card: same component, so they never drift from the video.
export const ThumbnailLayout: React.FC<{ video: VideoT; width: number; height: number; animate?: { rowDelay: number; firstDelay: number; pulseAt?: number[] } }> = ({ video, width, height, animate }) => {
  const head: Box = { x: width * 0.02, y: height * 0.015, w: width * 0.96, h: height * 0.115 };
  // inside the 5 % safe area (labels and the badge pulse included)
  const grid: Box = { x: width * 0.05, y: height * 0.15, w: width * 0.9, h: height * 0.78 };
  return (
    <AbsoluteFill style={{ background: "#FFFFFF" }}>
      <Headline text={video.thumbnail.headline} red={video.thumbnail.red} box={head} />
      <BadgeGrid chapters={video.chapters} box={grid} rowDelay={animate?.rowDelay} firstDelay={animate?.firstDelay} pulseAt={animate?.pulseAt} />
    </AbsoluteFill>
  );
};

// Chapter change (style-bible §7.3): white menu of all chapter badges, ease-out zoom into the next one, hold, hard cut.
export const ChapterMenu: React.FC<{ chapters: ChapterT[]; target: number; width: number; height: number }> = ({ chapters, target, width, height }) => {
  const frame = useCurrentFrame();
  const box: Box = { x: width * 0.05, y: height * 0.08, w: width * 0.9, h: height * 0.84 };
  const g = fitGrid(chapters.length, box, chapters.map(labelOf));
  const cell = g.cells[target];
  const k = Math.min(145 / 87, (height * 0.62) / g.d);
  const p = interpolate(frame, [0, style.pacing.menuZoomFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ background: style.colors.menuBackground, overflow: "hidden" }}>
      <AbsoluteFill style={{ transformOrigin: `${cell.cx}px ${cell.cy}px`, scale: 1 + (k - 1) * p, translate: `${(width / 2 - cell.cx) * p}px ${(height / 2 - cell.cy) * p}px` }}>
        <BadgeGrid chapters={chapters} box={box} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Disclaimer card (style-bible §6): stage colour, warning sign, centred Sentence case, *starred* words in red.
export const DisclaimerCard: React.FC<{ lines: string[]; warningIcon: React.ReactNode }> = ({ lines, warningIcon }) => (
  <AbsoluteFill style={{ background: style.colors.stage, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 30, padding: "0 12%" }}>
    <PopIn style={{ position: "relative", inset: undefined }}>{warningIcon}</PopIn>
    <div style={{ fontFamily: VIDEO_FONT, fontWeight: 800, fontSize: 64, color: INK }}>Disclaimer</div>
    {lines.map((l, i) => (
      <div key={i} style={{ fontFamily: VIDEO_FONT, fontWeight: 700, fontSize: 46, lineHeight: 1.25, color: INK, textAlign: "center" }}>
        {l.split(/(\*[^*]+\*)/).map((part, j) => (part.startsWith("*") ? <span key={j} style={{ color: RED }}>{part.slice(1, -1)}</span> : <span key={j}>{part}</span>))}
      </div>
    ))}
  </AbsoluteFill>
);
