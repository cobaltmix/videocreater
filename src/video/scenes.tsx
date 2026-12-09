// One shot = one hard cut. Layers: set -> props (back) -> build -> Nib -> props (front) -> room foreground -> fx -> captions.
// The camera snaps (7-frame ease-out) when a beat changes the room camera or Nib's framing (zoom-in to close-up).
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import type { ShotT } from "../schema";
import { resolveShot } from "../timeline";
import { camFor, captionPlan, lerpRect, setInfo } from "../geometry";
import { Stage } from "./parts";
import { Captions } from "./text";
import { BuildView } from "./builds";
import { FxLayer, NibFigure, PropItem, RoomPlate } from "./world";

const CAM_FRAMES = 7;

export const ShotView: React.FC<{ s: ShotT; frames: number; fps: number; qa: boolean }> = ({ s, frames, fps, qa }) => {
  const frame = useCurrentFrame();
  const { states } = React.useMemo(() => resolveShot(s, frames, fps), [s, frames, fps]);
  const plan = React.useMemo(() => captionPlan(s, states), [s, states]);
  const idx = states.reduce((acc, st, i) => (st.from <= frame ? i : acc), 0);
  const st = states[idx];

  // Nib glide (beat with nib.move)
  let x: number | undefined;
  if (st.nib && st.moveFrom) {
    const g = interpolate(frame - st.moveFrom.at, [0, st.moveFrom.dur * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) });
    x = st.moveFrom.x + ((st.nib.x ?? 0.5) - st.moveFrom.x) * g;
  }
  // camera, with a quick snap from the previous camera when it changed
  let cam = camFor(st, s, x);
  const changedAt = Math.max(st.camAt, st.framingAt);
  if (idx > 0 && changedAt === st.from && frame - changedAt < CAM_FRAMES) {
    const prev = camFor(states[idx - 1], s);
    cam = lerpRect(prev, cam, interpolate(frame - changedAt, [0, CAM_FRAMES], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }));
  }
  // shake fx: frames since the latest shake on each target
  const shakeAge = (target: string) => {
    const f = st.fx.filter((q) => q.type === "shake" && q.target === target && q.at <= frame).pop();
    return f ? frame - f.at : -1;
  };
  const info = setInfo(s);
  // a diagram on a card over a detailed room: the room's foreground items go behind the card
  // (inside_body is abstract but busy: blood cells behind labels, so its diagrams get the card too)
  const panel = !!s.build && s.set.kind === "room" && (!info.meta?.abstract || s.set.room.split("@")[0] === "inside_body");
  const maxStep = Math.max(1, ...s.beats.map((b) => b.step ?? 0));
  const facing = st.nib?.flip ? -1 : 1;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {s.set.kind === "room" ? <RoomPlate s={s} cam={cam} layer="bg" /> : <Stage floor={s.set.floor} color={s.set.color} cam={cam} />}
      {st.props.filter((p) => !p.front).map((p) => <PropItem key={p.key} p={p} cam={cam} frame={frame} shake={shakeAge(p.key)} />)}
      {s.build && !panel && <BuildView panel={panel} b={s.build} cam={cam} step={st.step} since={frame - st.stepAt} frame={frame} qa={qa} maxStep={maxStep} />}
      {st.nib && <NibFigure n={st.nib} s={s} cam={cam} frame={frame} fps={fps} qa={qa} x={x} shake={shakeAge("nib")} />}
      {panel && <RoomPlate s={s} cam={cam} layer="fg" />}
      {s.build && panel && <BuildView panel b={s.build} cam={cam} step={st.step} since={frame - st.stepAt} frame={frame} qa={qa} maxStep={maxStep} />}
      {st.props.filter((p) => p.front).map((p) => <PropItem key={p.key} p={p} cam={cam} frame={frame} shake={shakeAge(p.key)} />)}
      {s.set.kind === "room" && !panel && <RoomPlate s={s} cam={cam} layer="fg" />}
      <FxLayer fx={st.fx} s={s} cam={cam} nib={st.nib} props={st.props} frame={frame} fps={fps} qa={qa} x={x} facing={facing} />
      <Captions placed={plan[idx]} frame={frame} />
    </AbsoluteFill>
  );
};
