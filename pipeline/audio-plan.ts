// The final mix's input plan (narration clips, speech intervals, SFX, music, levels) and a hash of it plus every
// referenced file, so `validate` and `qa` can tell when the mix no longer matches the video.json.
import fs from "node:fs";
import crypto from "node:crypto";
import type { VideoT } from "../src/schema";
import { narration, sfxEvents } from "../src/audio";

export const MIX_TARGET = { lufs: -14, tp: -1.5, lra: 11 }; // editing-pacing.md §4; lessons.md rule 7 (TP <= -1 dBTP)

export function audioPlan(video: VideoT, fps: number) {
  const A = video.audio;
  const { clips, speech, totalSeconds } = narration(video, fps);
  const sfx = sfxEvents(video, fps).map((e) => ({ file: `assets/sfx/${e.name}.wav`, start: +(e.frame / fps).toFixed(4), vol: e.vol }));
  return {
    id: video.id,
    out: `assets/audio/${video.id}/mix.wav`,
    seconds: +totalSeconds.toFixed(4),
    voice: clips.map((c) => ({ ...c, file: `assets/${c.file}` })),
    speech,
    music: A.music ? `assets/${A.music}` : null,
    sfx,
    levels: { voiceLufs: -18, bedBelowVoice: A.bedBelowVoice, bedGapBelowVoice: A.bedGapBelowVoice, sfxBelowVoice: A.sfxBelowVoice },
    target: MIX_TARGET,
  };
}

export function planHash(plan: ReturnType<typeof audioPlan>) {
  const files = [...new Set([...plan.voice.map((v) => v.file), ...plan.sfx.map((s) => s.file), ...(plan.music ? [plan.music] : [])])].sort();
  const stamp = files.map((f) => (fs.existsSync(f) ? `${f}:${fs.statSync(f).size}:${fs.statSync(f).mtimeMs}` : `${f}:missing`));
  return crypto.createHash("sha256").update(JSON.stringify([plan, stamp])).digest("hex").slice(0, 16);
}

// Problems with the stored mix, for validate/qa ("" = current).
export function mixProblem(video: VideoT, fps: number): string {
  if (!video.audio.mix) return "no final mix (run: npm run video -- mix <file>)";
  if (!fs.existsSync(`assets/${video.audio.mix}`)) return `mix file assets/${video.audio.mix} not found (run: npm run video -- mix <file>)`;
  if (video.audio.mixHash !== planHash(audioPlan(video, fps))) return "the mix is stale: narration, timing, SFX, music or levels changed since it was made (run: npm run video -- mix <file>)";
  return "";
}
