// Turns a validated video into frame ranges, resolves every beat to a frame, and lists every visual change.
// Pure: shared by the Remotion template, the CLI and the QA checks, so what QA measures is what renders.
import type { BeatT, BuildT, CaptionT, NibT, PropT, ShotT, VideoT } from "./schema";
import style from "../assets/style/style.json";
import { badgeLabel, openingSchedule } from "./geometry";

export const FPS = 30;
export const MENU_FRAMES = style.pacing.menuZoomFrames + style.pacing.menuHoldFrames; // 25 = 0.83 s (style-bible §7.3)
export const SHOT_PAD = 0.14; // s of air after each shot's narration (owner 2026-12-08: no long silences)
const EST_WPS = 3.1;

export type Segment =
  | { kind: "shot"; shot: ShotT; chapter: number | null; from: number; frames: number; estimated: boolean }
  | { kind: "disclaimer"; from: number; frames: number }
  | { kind: "opening"; from: number; frames: number }
  | { kind: "menu"; chapter: number; from: number; frames: number };

export function shotSeconds(s: ShotT): { seconds: number; estimated: boolean } {
  if (s.duration) return { seconds: s.duration, estimated: false };
  const words = s.narration.trim() ? s.narration.trim().split(/\s+/).length : 0;
  return { seconds: Math.max(1.2, words / EST_WPS + SHOT_PAD), estimated: true };
}

// The menu card is the silence between chapters: stretched so scene pause + card = audio.pauses.chapter.
export const menuFrames = (v: VideoT, fps = FPS) => Math.max(MENU_FRAMES, Math.round((v.audio.pauses.chapter - v.audio.pauses.scene) * fps));

export function buildTimeline(v: VideoT, fps = FPS) {
  const segs: Segment[] = [];
  let t = 0;
  const push = (s: Segment) => { segs.push(s); t += s.frames; };
  const shot = (sc: ShotT, chapter: number | null) => {
    const { seconds, estimated } = shotSeconds(sc);
    push({ kind: "shot", shot: sc, chapter, from: t, frames: Math.max(1, Math.round(seconds * fps)), estimated });
  };
  for (const s of v.coldOpen) shot(s, null);
  if (v.disclaimer) push({ kind: "disclaimer", from: t, frames: Math.round(v.disclaimer.seconds * fps) });
  if (v.openingCard.enabled) push({ kind: "opening", from: t, frames: Math.round(v.openingCard.seconds * fps) });
  v.chapters.forEach((c, i) => {
    if (v.chapterIntro === "menu") push({ kind: "menu", chapter: i, from: t, frames: menuFrames(v, fps) });
    for (const s of c.scenes) shot(s, i);
  });
  return { segments: segs, totalFrames: t, estimatedShots: segs.filter((s) => s.kind === "shot" && s.estimated).length };
}

// ---------------------------------------------------------------- cue resolution
const norm = (w: string) => w.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9']/g, "");
const NUM: Record<string, string> = { "0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine", "10": "ten", "20": "twenty", "24": "twentyfour", "26": "twentysix", "30": "thirty", "34": "thirtyfour" };
const same = (a: string, b: string) => a === b || NUM[a] === b || NUM[b] === a || (a.length > 3 && b.startsWith(a)) || (b.length > 3 && a.startsWith(b));

// Seconds at which `cue` is spoken, searching from word index `fromIdx`. Uses aligned word timings when present,
// otherwise spreads the narration's characters over the shot (estimate before TTS).
export function cueTime(s: ShotT, cue: string, fromIdx: number, seconds: number): { t: number; idx: number } | null {
  const target = cue.split(/\s+/).map(norm).filter(Boolean);
  if (!target.length) return null;
  if (s.words?.length) {
    const ws = s.words.map(([w]) => norm(w));
    for (let i = Math.max(0, fromIdx); i <= ws.length - target.length; i++)
      if (target.every((tw, j) => same(ws[i + j], tw))) return { t: s.words[i][1], idx: i + target.length };
    return null;
  }
  const toks = s.narration.split(/\s+/);
  let chars = 0;
  const starts = toks.map((tk) => { const c = chars; chars += tk.length + 1; return c; });
  const ws = toks.map(norm);
  for (let i = Math.max(0, fromIdx); i <= ws.length - target.length; i++)
    if (target.every((tw, j) => same(ws[i + j], tw))) return { t: (starts[i] / Math.max(1, chars)) * (seconds - SHOT_PAD), idx: i + target.length };
  return null;
}

// ---------------------------------------------------------------- shot state machine
export type PropState = PropT & { key: string; at: number };
export type CapState = CaptionT & { at: number; slot: number };
export type FxState = { type: string; target: string; at: number; until: number };
export type NibState = Required<Pick<NibT, "pose" | "face">> & NibT & { poseAt: number; framing: "full" | "waist" | "face" };
export type ShotState = {
  from: number; // frame within the shot
  nib: NibState | null;
  cam: "wide" | "medium" | "close";
  camAt: number;
  framingAt: number;
  props: PropState[];
  captions: CapState[];
  fx: FxState[];
  step: number;
  stepAt: number;
  moveFrom?: { x: number; at: number; dur: number };
};
export type ResolvedBeat = { frame: number; beat: BeatT; error?: string };
export type ChangeKind = "cut" | "pulse" | "pose" | "face" | "framing" | "cam" | "move" | "prop" | "caption" | "fx" | "build" | "hold" | "remove";

export function resolveShot(s: ShotT, frames: number, fps = FPS) {
  const seconds = frames / fps;
  let idx = 0;
  const resolved: ResolvedBeat[] = s.beats.map((b) => {
    if (b.at != null) return { frame: Math.round((b.at + b.offset) * fps), beat: b };
    const r = cueTime(s, b.cue!, idx, seconds);
    if (!r) return { frame: 0, beat: b, error: `cue "${b.cue}" not found in the narration (after the previous cue)` };
    idx = r.idx;
    return { frame: Math.max(0, Math.round((r.t + b.offset) * fps)), beat: b };
  });
  resolved.sort((a, b) => a.frame - b.frame);

  const init: ShotState = {
    from: 0,
    nib: s.nib ? ({ ...s.nib, pose: s.nib.pose!, face: s.nib.face!, framing: s.nib.framing ?? "full", poseAt: 0 } as NibState) : null,
    cam: s.set.kind === "room" ? s.set.cam : "wide",
    camAt: -999,
    framingAt: -999,
    props: s.props.map((p) => ({ ...p, key: p.id ?? p.name, at: 0 })),
    captions: s.captions.map((c, i) => ({ ...c, at: 0, slot: i })),
    fx: [],
    step: s.build ? 1 : 0, // a build shows step 1 at the cut unless a beat sets step 0 at frame 0
    stepAt: 0,
  };
  const states: ShotState[] = [init];
  const changes: { frame: number; kinds: ChangeKind[] }[] = [{ frame: 0, kinds: ["cut"] }];
  let cur = init;
  for (const { frame, beat: b } of resolved) {
    const n: ShotState = { ...cur, from: frame, props: [...cur.props], captions: [...cur.captions], fx: cur.fx.filter((f) => f.until > frame) };
    const kinds: ChangeKind[] = [];
    if (b.nib && cur.nib) {
      const nn = { ...cur.nib, ...b.nib } as NibState;
      if (b.nib.pose && b.nib.pose !== cur.nib.pose) { nn.poseAt = frame; kinds.push("pose"); }
      if (b.nib.face && b.nib.face !== cur.nib.face) kinds.push("face");
      if (b.nib.framing && b.nib.framing !== cur.nib.framing) { n.framingAt = frame; kinds.push("framing"); }
      if (b.nib.x != null && b.nib.x !== cur.nib.x) {
        kinds.push("move");
        if (b.nib.move) n.moveFrom = { x: cur.nib.x ?? 0.5, at: frame, dur: b.nib.move };
        else nn.poseAt = frame;
      }
      if (b.nib.hold) kinds.push("hold");
      if (b.nib.flip != null && b.nib.flip !== cur.nib.flip) { nn.poseAt = frame; kinds.push("pose"); }
      if (b.nib.hidden != null && b.nib.hidden !== cur.nib.hidden) kinds.push("pose");
      delete (nn as any).move;
      n.nib = nn;
    } else if (b.nib && !cur.nib) {
      n.nib = { framing: "full", ...b.nib, poseAt: frame } as NibState;
      kinds.push("pose");
    }
    if (b.cam && b.cam !== cur.cam) { n.cam = b.cam; n.camAt = frame; kinds.push("cam"); }
    if (b.remove.length) { n.props = n.props.filter((p) => !b.remove.includes(p.key)); kinds.push("remove"); }
    for (const p of b.add) { n.props = n.props.filter((q) => q.key !== (p.id ?? p.name)); n.props.push({ ...p, key: p.id ?? p.name, at: frame }); kinds.push("prop"); }
    if (b.clear) n.captions = [];
    if (b.caption) { n.captions.push({ ...b.caption, at: frame, slot: n.captions.length }); kinds.push("caption"); }
    for (const f of b.fx) { n.fx.push({ type: f.type, target: f.target, at: frame, until: f.dur ? frame + Math.round(f.dur * fps) : frames + 1 }); kinds.push("fx"); }
    if (b.step != null && b.step !== cur.step) { n.step = b.step; n.stepAt = frame; kinds.push("build"); }
    states.push(n);
    const last = changes[changes.length - 1];
    if (kinds.length) { if (last.frame === frame) last.kinds.push(...kinds); else changes.push({ frame, kinds }); }
    cur = n;
  }
  return { resolved, states, changes };
}

export function stateAt(states: ShotState[], frame: number): ShotState {
  let s = states[0];
  for (const st of states) if (st.from <= frame) s = st; else break;
  return s;
}

// A face change only counts as a visible change when the face is big on screen (owner rule 2026-12-08).
export function countsAsChange(kinds: ChangeKind[], framing: string | undefined) {
  return kinds.some((k) => k !== "face" && k !== "remove" && k !== "hold") || (kinds.includes("face") && framing !== "full") || kinds.includes("hold");
}

// Every visual change in the whole video, in seconds, with what changed (used by QA and by the frame extractor).
export function visualChanges(v: VideoT, fps = FPS) {
  const tl = buildTimeline(v, fps);
  const out: { t: number; frame: number; seg: string; kinds: string[] }[] = [];
  for (const seg of tl.segments) {
    if (seg.kind === "shot") {
      const { changes, states } = resolveShot(seg.shot, seg.frames, fps);
      for (const c of changes) {
        const st = stateAt(states, c.frame);
        if (c.frame < seg.frames && (c.kinds.includes("cut") || countsAsChange(c.kinds as ChangeKind[], st.nib?.framing)))
          out.push({ t: (seg.from + c.frame) / fps, frame: seg.from + c.frame, seg: seg.shot.id, kinds: c.kinds });
      }
    } else if (seg.kind === "opening") {
      const sch = openingSchedule(v.chapters.length, seg.frames, v.chapters.map(badgeLabel));
      out.push({ t: seg.from / fps, frame: seg.from, seg: "opening", kinds: ["cut"] });
      for (const f of sch.pops) out.push({ t: (seg.from + f) / fps, frame: seg.from + f, seg: "opening", kinds: ["prop"] });
      for (const f of sch.pulses) out.push({ t: (seg.from + f) / fps, frame: seg.from + f, seg: "opening", kinds: ["pulse"] });
    } else if (seg.kind === "menu") {
      out.push({ t: seg.from / fps, frame: seg.from, seg: `menu-${seg.chapter}`, kinds: ["cut"] });
      out.push({ t: (seg.from + style.pacing.menuZoomFrames) / fps, frame: seg.from + style.pacing.menuZoomFrames, seg: `menu-${seg.chapter}`, kinds: ["cam"] });
    } else {
      out.push({ t: seg.from / fps, frame: seg.from, seg: "disclaimer", kinds: ["cut"] });
    }
  }
  out.sort((a, b) => a.frame - b.frame);
  // merge changes closer than 0.25 s: the eye reads them as one
  const merged: typeof out = [];
  for (const e of out) {
    const last = merged[merged.length - 1];
    if (last && e.t - last.t < 0.25) last.kinds.push(...e.kinds);
    else merged.push({ ...e, kinds: [...e.kinds] });
  }
  return { changes: merged, totalSeconds: tl.totalFrames / fps, timeline: tl };
}

export function gapStats(times: number[], end: number) {
  const pts = [...times, end];
  const gaps = pts.slice(1).map((t, i) => t - pts[i]);
  const avg = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0;
  const max = gaps.length ? Math.max(...gaps) : 0;
  const at = gaps.length ? pts[gaps.indexOf(max)] : 0;
  return { avg, max, maxAt: at, count: times.length };
}

export type { BuildT };
