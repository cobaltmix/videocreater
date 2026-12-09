// What is heard and when: narration clips, speech intervals and sound-effect events, all from the timeline.
// Pure: shared by the Remotion template (preview mix) and `npm run video -- mix` (the final ducked mix).
import type { VideoT } from "./schema";
import { buildTimeline, resolveShot } from "./timeline";
import { badgeLabel, openingSchedule } from "./geometry";

export type SfxEvent = { frame: number; name: string; vol: number; keep?: boolean };

// Sound effects (owner 2026-12-08: light sounds on pops, cuts and chapter changes; 2026-12-08 audio brief: "sparse
// sound effects on pops and chapter changes"). So: chapter whoosh + chime, pops when props enter, a swish only on cuts
// that change the set (not every cut), accents (shake, fall, sparkle), and any sfx a beat names. Build steps are
// silent unless the beat asks. Never two within audio.sfxMinGap (chapter-change sounds excepted); the mix sets levels.
export function sfxEvents(video: VideoT, fps: number): SfxEvent[] {
  const tl = buildTimeline(video, fps);
  const ev: SfxEvent[] = [];
  let afterCard = true;
  let popN = 0;
  let lastSet = "";
  const setKey = (sh: { set: VideoT["coldOpen"][number]["set"] }) => (sh.set.kind === "room" ? sh.set.room.split("@")[0] : `stage:${sh.set.floor}`);
  for (const seg of tl.segments) {
    if (seg.kind === "menu") { ev.push({ frame: seg.from, name: "whoosh", vol: 1, keep: true }, { frame: seg.from + 10, name: "chime", vol: 0.7, keep: true }); afterCard = true; continue; }
    if (seg.kind === "opening") { const sch = openingSchedule(video.chapters.length, seg.frames, video.chapters.map(badgeLabel)); sch.pops.forEach((f) => ev.push({ frame: seg.from + f, name: "pop", vol: 0.8 })); afterCard = true; continue; }
    if (seg.kind !== "shot") continue;
    if (!afterCard && setKey(seg.shot) !== lastSet) ev.push({ frame: seg.from, name: "swish", vol: 0.45 });
    afterCard = false;
    lastSet = setKey(seg.shot);
    const { resolved } = resolveShot(seg.shot, seg.frames, fps);
    for (const { frame, beat } of resolved) {
      const f = seg.from + frame;
      if (frame >= seg.frames) continue;
      if (beat.sfx) { if (beat.sfx !== "none") ev.push({ frame: f, name: beat.sfx, vol: 0.9 }); continue; }
      if (beat.fx.some((x) => x.type === "shake")) ev.push({ frame: f, name: "boing", vol: 0.8 });
      else if (beat.nib?.pose === "fall") ev.push({ frame: f, name: "thud", vol: 0.9 });
      else if (beat.fx.some((x) => x.type === "sparkle")) ev.push({ frame: f, name: "chime", vol: 0.55 });
      else if (beat.add.some((p) => p.enter.startsWith("slide"))) ev.push({ frame: f, name: "swish", vol: 0.5 });
      else if (beat.add.length) ev.push({ frame: f, name: ["pop", "pop2", "pop3"][popN++ % 3], vol: 0.75 });
    }
  }
  // the opening card's pops are one designed sequence, so the gap rule skips them
  const opening = tl.segments.find((s) => s.kind === "opening");
  const inOpening = (f: number) => !!opening && f >= opening.from && f < opening.from + opening.frames;
  ev.sort((a, b) => a.frame - b.frame);
  const out: SfxEvent[] = [];
  let last = -1e9;
  const gap = video.audio.sfxMinGap * fps;
  for (const e of ev) if (e.frame - last >= gap || e.keep || inOpening(e.frame)) { out.push(e); last = e.frame; }
  return out;
}

// Narration clips at their timeline position, and the speech intervals (from word timings) that duck the music.
export function narration(video: VideoT, fps: number) {
  const tl = buildTimeline(video, fps);
  const clips: { shot: string; file: string; start: number }[] = [];
  const speech: [number, number][] = [];
  for (const seg of tl.segments) {
    if (seg.kind !== "shot" || !seg.shot.audio) continue;
    const t0 = seg.from / fps;
    clips.push({ shot: seg.shot.id, file: seg.shot.audio, start: +t0.toFixed(4) });
    const w = seg.shot.words;
    if (w?.length) for (const [, a, b] of w) speech.push([+(t0 + a).toFixed(3), +(t0 + Math.max(b, a + 0.05)).toFixed(3)]);
    else speech.push([+t0.toFixed(3), +(t0 + seg.frames / fps).toFixed(3)]);
  }
  return { clips, speech, totalSeconds: tl.totalFrames / fps };
}
