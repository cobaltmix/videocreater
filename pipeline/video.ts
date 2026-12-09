// Video JSON tools.  npm run video -- <command> videos/<id>/video.json [options]
//   validate    schema + every referenced asset approved + every cue found + timeline summary (exit 1 on any error)
//   tts         narrate every shot: scripts/voice.py (Kokoro, cache, pronunciations, Whisper check, durations, word timings)
//               options: only=id,id  --force  --prune
//   mix         final soundtrack: narration + ducked music + sparse SFX at -14 LUFS (scripts/mix.py) -> audio.mix
//   captions    out/<id>.srt and out/<id>.vtt from the word timings (upload as the closed-caption track)
//   render      chunked render, one chunk per chapter, cached: only changed chunks re-render; muxes audio.mix
//               -> out/<id>-raw.mp4   (--qa: idle animation off, half scale -> out/<id>-qarender.mp4)
//   chapters    YouTube description timestamps from the timeline (checks 00:00 start, >= 3, each >= 10 s)
//   at          what is on screen and being said at given times:  at <file> 1:23 95.5 ...  (for the learn skill)
//   qa          all automatic rule checks (pacing, repetition, framing, captions, typos, audio); exit 1 on any failure
//   usage       write videos/<id>/usage.json (every visual state) and report repeats; --commit also updates data/asset-usage.json
//   suggest     least-recently-used assets not yet used in this video:  suggest <file> kind=bg|pose|face|prop|layout
//   finish      loudness-normalise out/<id>-raw.mp4 -> out/<id>.mp4 (-14 LUFS integrated, true peak <= -1 dBTP)
//   measure     on rendered files: frame-differencing pacing (QA render), loudness, frames at every visual change,
//               contact sheets -> out/<id>-qa/
//   schema      write videos/video.schema.json
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { z } from "zod";
import { Video, parseVideo, type VideoT } from "../src/schema";
import { buildTimeline, resolveShot, visualChanges, gapStats } from "../src/timeline";
import { RULES } from "./qa/checks";
import { audioPlan, planHash, mixProblem } from "./audio-plan";
import { assetRequests, idFor } from "./art/ids.mjs";
import { loadIndex } from "./library.mjs";
import { runChecks, allStates, bgKey } from "./qa/checks";
import { POSES, FACES } from "./art/providers/procedural/nib.mjs";
import { ROOMS } from "./art/providers/procedural/rooms.mjs";

const [cmd, file, ...rest] = process.argv.slice(2);
const kv = Object.fromEntries(rest.filter((a) => a.includes("=")).map((a) => a.split(/=(.*)/s).slice(0, 2)));
const flags = new Set(rest.filter((a) => a.startsWith("--")));
const FPS = 30;

function load(f: string) {
  if (!f || !fs.existsSync(f)) throw new Error(`video file not found: ${f}`);
  let raw: unknown;
  try { raw = JSON.parse(fs.readFileSync(f, "utf8")); } catch (e: any) { throw new Error(`${f} is not valid JSON: ${e.message}`); }
  return { raw: raw as any, video: parseVideo(raw) };
}
const save = (f: string, raw: any) => fs.writeFileSync(f, JSON.stringify(raw, null, 2) + "\n");
const sh = (bin: string, args: string[], opts: any = {}) => execFileSync(bin, args, { maxBuffer: 1 << 28, ...opts });

function validate(f: string) {
  const { video } = load(f);
  const idx = loadIndex();
  const problems: string[] = [];
  for (const r of assetRequests(video)) {
    const id = idFor(r);
    const a = idx.assets[id];
    if (!a) problems.push(`missing asset ${id} (run: npm run art -- prepare ${f})`);
    else if (a.status !== "approved") problems.push(`asset ${id} is ${a.status}${a.reason ? `: ${a.reason}` : ""}`);
  }
  const tl = buildTimeline(video, FPS);
  for (const s of tl.segments) {
    if (s.kind !== "shot") continue;
    if (s.shot.audio && !fs.existsSync(path.join("assets", s.shot.audio))) problems.push(`shot ${s.shot.id}: audio file assets/${s.shot.audio} not found`);
    for (const r of resolveShot(s.shot, s.frames).resolved) if (r.error) problems.push(`shot ${s.shot.id}: ${r.error}`);
  }
  if (video.audio.music && !fs.existsSync(path.join("assets", video.audio.music))) problems.push(`music file assets/${video.audio.music} not found (run: uv run pipeline/music.py)`);
  const mp = mixProblem(video, FPS);
  if (mp && !(video.draft && !video.audio.mix)) problems.push(mp);
  console.log(`${video.id}: ${video.chapters.length} chapters, ${tl.segments.filter((s) => s.kind === "shot").length} shots, ${(tl.totalFrames / FPS).toFixed(1)} s` + (tl.estimatedShots ? ` (${tl.estimatedShots} durations estimated; run tts)` : ""));
  if (problems.length) {
    console.error(`INVALID (${problems.length}):\n` + problems.map((p) => `  - ${p}`).join("\n"));
    process.exit(1);
  }
  console.log("OK: schema valid, all assets approved, all cues found.");
}

const uv = (args: string[], opts: any = {}) => spawnSync("uv", ["run", "--project", ".", ...args], { stdio: "inherit", maxBuffer: 1 << 28, ...opts });

function tts(f: string) {
  load(f); // schema check first
  const args = ["scripts/voice.py", "narrate", f, ...(kv.only ? ["--only", kv.only] : []), ...[...flags].filter((x) => x === "--force" || x === "--prune")];
  const r = uv(args);
  if (r.status === 3) { console.error("Some lines are flagged (see above); qa will fail until they pass."); process.exitCode = 1; }
  else if (r.status !== 0) throw new Error(`scripts/voice.py failed (exit ${r.status})`);
  if (load(f).video.audio.mix) console.log("note: the narration timing may have changed; run: npm run video -- mix " + f);
}

function mix(f: string) {
  const { raw, video } = load(f);
  const missing = audioPlan(video, FPS).voice.filter((v) => !fs.existsSync(v.file));
  if (missing.length || !audioPlan(video, FPS).voice.length) throw new Error(`narration missing for ${missing.length ? missing.map((m) => m.shot).join(", ") : "every shot"} (run: npm run video -- tts ${f})`);
  const plan = audioPlan(video, FPS);
  const r = uv(["scripts/mix.py"], { input: JSON.stringify(plan), stdio: ["pipe", "pipe", "inherit"] });
  if (r.status !== 0) throw new Error(`scripts/mix.py failed (exit ${r.status})`);
  const rep = JSON.parse(r.stdout.toString());
  raw.audio = { ...(raw.audio ?? {}), mix: plan.out.replace(/^assets\//, ""), mixHash: planHash(plan) };
  save(f, raw);
  console.log(`${plan.out}: ${rep.final.I} LUFS integrated, true peak ${rep.final.TP} dBTP (${rep.normalisation}); ` +
    `${rep.clips} narration clips, ${rep.sfx} SFX` + (rep.music ? `; music ${rep.bed_under_voice_db} dB under the voice while speaking, ${rep.bed_under_voice_in_pauses_db ?? "-"} dB under in pauses` : "; no music"));
  if (!rep.pass) { console.error("FAIL:\n" + rep.failures.map((x: string) => `  - ${x}`).join("\n")); process.exitCode = 1; }
}

// Closed-caption files from the word timings: <= 2 lines of <= 42 characters, >= 0.8 s each (Netflix timed-text
// guide, editing-pacing.md §2). Upload one of them; YouTube's auto-sync is not recommended past an hour.
function captions(f: string) {
  const { video } = load(f);
  const tl = buildTimeline(video, FPS);
  const words: [string, number, number][] = [];
  for (const seg of tl.segments) if (seg.kind === "shot" && seg.shot.words) for (const [w, a, b] of seg.shot.words) words.push([w, seg.from / FPS + a, seg.from / FPS + b]);
  if (!words.length) throw new Error(`no word timings in ${f} (run: npm run video -- tts ${f})`);
  const cues: { a: number; b: number; text: string }[] = [];
  let cur: typeof words = [];
  const flush = () => { if (cur.length) cues.push({ a: cur[0][1], b: cur[cur.length - 1][2], text: cur.map((w) => w[0]).join(" ") }); cur = []; };
  words.forEach((w, i) => {
    const prev = cur[cur.length - 1];
    if (prev && (w[1] - prev[2] > 0.6 || [...cur, w].map((x) => x[0]).join(" ").length > 84)) flush();
    cur.push(w);
    const next = words[i + 1];
    if (/[.!?]["')]?$/.test(w[0]) && (cur.length >= 3 || !next || next[1] - w[2] > 0.3)) flush();
  });
  flush();
  const lines = (t: string) => { if (t.length <= 42) return t; const mid = t.length / 2; let best = -1; for (let i = 0; i < t.length; i++) if (t[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i; return best < 0 ? t : t.slice(0, best) + "\n" + t.slice(best + 1); };
  for (let i = 0; i < cues.length; i++) { const nextA = cues[i + 1]?.a ?? Infinity; cues[i].b = Math.min(Math.max(cues[i].b, cues[i].a + 0.8), nextA - 2 / FPS); }
  const ts = (t: number, sep: string) => { const ms = Math.round(t * 1000); const p = (n: number, w = 2) => String(n).padStart(w, "0"); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${sep}${p(ms % 1000, 3)}`; };
  fs.mkdirSync("out", { recursive: true });
  fs.writeFileSync(`out/${video.id}.srt`, cues.map((c, i) => `${i + 1}\n${ts(c.a, ",")} --> ${ts(c.b, ",")}\n${lines(c.text)}\n`).join("\n"));
  fs.writeFileSync(`out/${video.id}.vtt`, "WEBVTT\n\n" + cues.map((c) => `${ts(c.a, ".")} --> ${ts(c.b, ".")}\n${lines(c.text)}\n`).join("\n"));
  console.log(`out/${video.id}.srt and out/${video.id}.vtt: ${cues.length} cues from ${words.length} timed words`);
}

function qa(f: string) {
  const { video } = load(f);
  const { checks, stats } = runChecks(video);
  const dir = `out/${video.id}-qa`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/checks.json`, JSON.stringify({ at: new Date().toISOString(), checks, stats }, null, 2));
  let fails = 0;
  for (const c of checks) {
    if (!c.pass) fails++;
    console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.rule}\n      ${c.detail}`);
    for (const it of (c.items ?? []).slice(0, 12)) console.log(`        - ${it}`);
    if ((c.items?.length ?? 0) > 12) console.log(`        ... ${c.items!.length - 12} more`);
  }
  console.log(`\n${checks.length - fails}/${checks.length} checks pass. Report: ${dir}/checks.json`);
  if (fails) process.exit(1);
}

// Usage log: every visual state of the video, so the storyboard can check before choosing each visual.
function usageLog(video: VideoT) {
  const states = allStates(video);
  const rows = states.map((x) => ({
    t: +(x.from / FPS).toFixed(2),
    shot: x.s.id,
    bg: bgKey(x.s) + (x.s.set.kind === "room" && x.s.set.room.includes("@") ? "@" + x.s.set.room.split("@")[1] : ""),
    cam: x.st.cam,
    pose: x.st.nib && !x.st.nib.hidden ? x.st.nib.pose : null,
    face: x.st.nib && !x.st.nib.hidden ? x.st.nib.face : null,
    framing: x.st.nib && !x.st.nib.hidden ? x.st.nib.framing : null,
    props: x.st.props.map((p) => `${p.name}${p.variant === "b" ? "__b" : ""}`),
    held: Object.values(x.st.nib?.hold ?? {}).map((h: any) => (typeof h === "string" ? h : h.name)),
    layout: x.s.build ? `${x.s.build.kind}:${(x.s.build as any).variant}` : null,
  }));
  const count = (key: (r: any) => any) => rows.reduce((m: Record<string, number>, r) => { const k = key(r); if (k) m[k] = (m[k] ?? 0) + 1; return m; }, {});
  return { rows, summary: { backgrounds: count((r) => r.bg), poses: count((r) => r.pose), faces: count((r) => r.face), layouts: count((r) => r.layout) } };
}

function usage(f: string) {
  const { video } = load(f);
  const log = usageLog(video);
  const out = path.join(path.dirname(f), "usage.json");
  fs.writeFileSync(out, JSON.stringify({ video: video.id, at: new Date().toISOString(), ...log }, null, 2));
  console.log(`wrote ${out}: ${log.rows.length} visual states`);
  const { checks } = runChecks(video);
  for (const c of checks.filter((c) => /background|combination|layout|main subject/.test(c.rule))) {
    console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.rule}: ${c.detail}`);
    for (const it of c.items ?? []) console.log(`        - ${it}`);
  }
  if (flags.has("--commit")) {
    const gf = "data/asset-usage.json";
    const g = fs.existsSync(gf) ? JSON.parse(fs.readFileSync(gf, "utf8")) : { _note: "Cross-video asset usage (owner rule 2026-12-08: prefer least-recently-used). Updated by `npm run video -- usage <file> --commit` after each final render.", assets: {} };
    const today = new Date().toISOString().slice(0, 10);
    const keys = new Set<string>();
    for (const r of log.rows) {
      keys.add(`bg:${r.bg}`);
      if (r.pose) keys.add(`pose:${r.pose}`);
      if (r.face) keys.add(`face:${r.face}`);
      for (const p of [...r.props, ...r.held]) keys.add(`prop:${p.replace(/__b$/, "")}`);
      if (r.layout) keys.add(`layout:${r.layout}`);
    }
    for (const k of keys) {
      const e = (g.assets[k] ??= { uses: 0, videos: [], lastUsed: null });
      if (!e.videos.includes(video.id)) { e.videos.push(video.id); e.uses++; }
      e.lastUsed = today;
    }
    fs.mkdirSync("data", { recursive: true });
    fs.writeFileSync(gf, JSON.stringify(g, null, 2) + "\n");
    console.log(`updated ${gf} (${keys.size} assets marked as used by ${video.id} on ${today})`);
  }
}

function suggest(f: string) {
  const { video } = load(f);
  const kind = kv.kind;
  const g = fs.existsSync("data/asset-usage.json") ? JSON.parse(fs.readFileSync("data/asset-usage.json", "utf8")).assets : {};
  const log = usageLog(video);
  const usedHere = new Set<string>();
  for (const r of log.rows) { usedHere.add(`bg:${r.bg.split("@")[0]}`); if (r.pose) usedHere.add(`pose:${r.pose}`); if (r.face) usedHere.add(`face:${r.face}`); for (const p of [...r.props, ...r.held]) usedHere.add(`prop:${p.replace(/__b$/, "")}`); if (r.layout) usedHere.add(`layout:${r.layout}`); }
  let pool: string[] = [];
  if (kind === "bg") pool = Object.entries(ROOMS).flatMap(([r, d]: any) => (d.variants ?? ["day"]).map((v: string) => `bg:${r}${v === "day" ? "" : "@" + v}`));
  else if (kind === "pose") pool = POSES.map((p: string) => `pose:${p}`);
  else if (kind === "face") pool = FACES.map((p: string) => `face:${p}`);
  else if (kind === "layout") pool = ["clock:clock", "clock:calendar", "timeline:line", "meter:bar", "meter:battery", "meter:thermometer", "compare:split", "compare:scale", "bars:vertical", "steps:row", "steps:cycle", "crowd:grid", "cutaway:callouts", "cutaway:particles"].map((l) => `layout:${l}`);
  else if (kind === "prop") pool = Object.values(loadIndex().assets).filter((a: any) => a.kind === "prop").map((a: any) => `prop:${a.request.name}`);
  else throw new Error("usage: suggest <file> kind=bg|pose|face|prop|layout");
  pool = [...new Set(pool)].filter((k) => !usedHere.has(k.split("@")[0]));
  pool.sort((a, b) => (g[a]?.lastUsed ?? "0000").localeCompare(g[b]?.lastUsed ?? "0000") || (g[a]?.uses ?? 0) - (g[b]?.uses ?? 0));
  console.log(`not used in ${video.id} yet, least recently used first:`);
  for (const k of pool) console.log(`  ${k.padEnd(28)} ${g[k] ? `last ${g[k].lastUsed}, ${g[k].uses} video(s)` : "never used"}`);
}

function loudness(file: string) {
  const out = spawnSync("ffmpeg", ["-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 }).stderr;
  const summary = out.slice(out.lastIndexOf("Summary:"));
  const I = +(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1] ?? NaN);
  const LRA = +(summary.match(/LRA:\s+(-?[\d.]+) LU/)?.[1] ?? NaN);
  const TP = +(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1] ?? NaN);
  return { I, LRA, TP };
}

// Two-pass loudnorm to the house target (editing-pacing.md §4; owner 2026-12-08: about -14 LUFS, TP < -1 dB).
function finish(f: string) {
  const { video } = load(f);
  if (video.draft || video.qa) throw new Error(`${f} is a draft/QA render description (draft or qa is true); finish only the final render of the approved video.json`);
  const src = kv.in ?? `out/${video.id}-raw.mp4`;
  const dst = kv.out ?? `out/${video.id}.mp4`;
  const target = "I=-14:TP=-1.5:LRA=11";
  const p1 = spawnSync("ffmpeg", ["-nostats", "-i", src, "-af", `loudnorm=${target}:print_format=json`, "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 }).stderr;
  const j = JSON.parse(p1.slice(p1.lastIndexOf("{"), p1.lastIndexOf("}") + 1));
  const af = `loudnorm=${target}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000`;
  sh("ffmpeg", ["-y", "-loglevel", "error", "-i", src, "-c:v", "copy", "-af", af, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", dst]);
  const m = loudness(dst);
  console.log(`${dst}: ${m.I} LUFS integrated, true peak ${m.TP} dBTP, LRA ${m.LRA} LU (before: ${j.input_i} LUFS, ${j.input_tp} dBTP)`);
  if (Math.abs(m.I + 14) > 1 || m.TP > -1) { console.error("FAIL: outside -14 +/- 1 LUFS or true peak above -1 dBTP"); process.exit(1); }
}

// ---------------------------------------------------------------- chunked render
// Chunk 0 = everything before the first chapter (cold open, disclaimer, opening card); then one chunk per chapter
// (its menu card + scenes). A chunk's cache key covers everything that can change its pixels: its segments (shots,
// beats, words, frame range), the chapter list (menus, header), video-level look fields, and a stamp of the template
// code, style and asset library. Unchanged chunks are reused; the soundtrack is the separate audio.mix file.
function treeStamp(paths: string[]) {
  const h = crypto.createHash("sha256");
  const walk = (p: string) => {
    if (!fs.existsSync(p)) return;
    const st = fs.statSync(p);
    if (st.isDirectory()) for (const x of fs.readdirSync(p).sort()) walk(path.join(p, x));
    else h.update(`${p}:${st.size}:${st.mtimeMs}\n`);
  };
  paths.forEach(walk);
  return h.digest("hex");
}

function render(f: string) {
  const { raw } = load(f);
  const qaMode = flags.has("--qa");
  const props = qaMode ? { ...raw, qa: true } : raw;
  const video = parseVideo(props);
  const mp = mixProblem(video, FPS);
  if (mp) throw new Error(mp);
  const tl = buildTimeline(video, FPS);
  const chunks: { key: string; from: number; to: number; segs: any[] }[] = [];
  for (const seg of tl.segments) {
    const key = seg.kind === "menu" ? `ch${seg.chapter}` : seg.kind === "shot" && seg.chapter != null ? `ch${seg.chapter}` : "open";
    const last = chunks[chunks.length - 1];
    if (last && last.key === key) { last.to = seg.from + seg.frames - 1; last.segs.push(seg); }
    else chunks.push({ key, from: seg.from, to: seg.from + seg.frames - 1, segs: [seg] });
  }
  const mode = qaMode ? "qa" : "final";
  const dir = path.join("out", video.id, "chunks", mode);
  fs.mkdirSync(dir, { recursive: true });
  const propsFile = path.resolve(dir, "props.json");
  fs.writeFileSync(propsFile, JSON.stringify(props));
  const stamp = treeStamp(["src", "assets/style", "assets/library/index.json", "assets/fonts", "remotion.config.ts", "package-lock.json"]);
  const look = { chapters: video.chapters.map((c) => ({ id: c.id, title: c.title, icon: c.icon, color: c.color, label: c.label })), thumbnail: video.thumbnail, openingCard: video.openingCard, disclaimer: video.disclaimer, chapterIntro: video.chapterIntro, draft: video.draft, qa: video.qa };
  const todo = chunks.map((c, i) => {
    const hash = crypto.createHash("sha256").update(JSON.stringify([stamp, mode, look, c.from, c.to, c.segs])).digest("hex").slice(0, 12);
    return { ...c, i, file: path.join(dir, `${String(i).padStart(2, "0")}-${c.key}-${hash}.mp4`) };
  });
  const need = todo.filter((c) => !fs.existsSync(c.file));
  if (need.length) {
    const bundle = path.join("out", ".bundle");
    console.log(`bundling the template -> ${bundle}`);
    sh("npx", ["remotion", "bundle", "--out-dir", bundle], { stdio: ["ignore", "ignore", "inherit"] });
    for (const c of need) {
      console.log(`rendering chunk ${c.i} (${c.key}, frames ${c.from}-${c.to}, ${((c.to - c.from + 1) / FPS).toFixed(1)} s)`);
      const tmp = c.file.replace(/\.mp4$/, ".part.mp4");
      sh("npx", ["remotion", "render", bundle, "Video", tmp, `--props=${propsFile}`, `--frames=${c.from}-${c.to}`, "--muted", "--log=error", ...(qaMode ? ["--scale=0.5"] : [])], { stdio: ["ignore", "inherit", "inherit"] });
      fs.renameSync(tmp, c.file);
    }
  }
  const keep = new Set(todo.map((c) => path.basename(c.file)));
  for (const x of fs.readdirSync(dir)) if (x.endsWith(".mp4") && !keep.has(x)) fs.rmSync(path.join(dir, x));
  const list = path.join(dir, "concat.txt");
  fs.writeFileSync(list, todo.map((c) => `file '${path.resolve(c.file)}'`).join("\n") + "\n");
  const silent = path.join(dir, "video.mp4");
  sh("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", silent]);
  const out = qaMode ? `out/${video.id}-qarender.mp4` : `out/${video.id}-raw.mp4`;
  sh("ffmpeg", ["-y", "-loglevel", "error", "-i", silent, "-i", `assets/${video.audio.mix}`, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", out]);
  console.log(`${out}: ${todo.length} chunks, ${need.length} rendered (${need.map((c) => c.key).join(", ") || "none"}), ${todo.length - need.length} reused`);
}

// YouTube description chapters (editing-pacing.md §5): first at 00:00, >= 3, ascending, each >= 10 s.
function chapters(f: string) {
  const { video } = load(f);
  const tl = buildTimeline(video, FPS);
  const starts: { t: number; title: string }[] = [{ t: 0, title: "Intro" }];
  video.chapters.forEach((c, i) => {
    const seg = tl.segments.find((s) => (s.kind === "menu" && s.chapter === i) || (s.kind === "shot" && s.chapter === i));
    if (seg) starts.push({ t: seg.from / FPS, title: c.label ?? c.title.replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase()) });
  });
  if (starts[1] && starts[1].t < 10) { starts[1].t = 0; starts.shift(); } // a cold open under 10 s folds into chapter 1
  const total = tl.totalFrames / FPS;
  const fmt = (t: number) => { const s = Math.floor(t); const h = Math.floor(s / 3600); return (h ? `${h}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}` : `${String(Math.floor(s / 60)).padStart(2, "0")}`) + `:${String(s % 60).padStart(2, "0")}`; };
  const problems: string[] = [];
  starts.forEach((c, i) => { const len = (starts[i + 1]?.t ?? total) - c.t; if (len < 10) problems.push(`"${c.title}" is ${len.toFixed(1)} s (YouTube needs >= 10 s)`); });
  if (starts.length < 3) problems.push(`only ${starts.length} timestamps (YouTube needs >= 3)`);
  console.log(starts.map((c) => `${fmt(c.t)} ${c.title}`).join("\n"));
  if (problems.length) { console.error("PROBLEMS:\n" + problems.map((p) => `  - ${p}`).join("\n")); process.exitCode = 1; }
}

// What the viewer saw and heard at a time (retention drops -> script and visual choices).
function at(f: string) {
  const { video } = load(f);
  const tl = buildTimeline(video, FPS);
  const { rows } = usageLog(video);
  const parseT = (x: string) => x.split(":").reduce((a, b) => a * 60 + +b, 0);
  for (const arg of rest.filter((a) => /^[\d:.]+$/.test(a))) {
    const t = parseT(arg);
    const seg = tl.segments.find((s) => t * FPS >= s.from && t * FPS < s.from + s.frames);
    console.log(`\n=== ${arg} (${t.toFixed(1)} s)`);
    if (!seg) { console.log("after the end"); continue; }
    if (seg.kind !== "shot") { console.log(`${seg.kind} card${seg.kind === "menu" ? ` -> ${video.chapters[seg.chapter].title}` : ""}`); continue; }
    const t0 = seg.from / FPS;
    const ch = seg.chapter != null ? video.chapters[seg.chapter] : null;
    console.log(`chapter: ${ch ? ch.title : "cold open"} · shot ${seg.shot.id} (${t0.toFixed(1)}-${((seg.from + seg.frames) / FPS).toFixed(1)} s, ${(t - t0).toFixed(1)} s in)`);
    console.log(`narration: ${seg.shot.narration}`);
    const near = (seg.shot.words ?? []).filter(([, a]) => Math.abs(t0 + a - t) <= 3).map(([w]) => w).join(" ");
    if (near) console.log(`spoken around t (±3 s): ${near}`);
    const row = [...rows].reverse().find((r) => r.t <= t + 1e-6);
    if (row) console.log(`on screen: ${JSON.stringify(row)}`);
    const before = rows.filter((r) => r.t > t - 10 && r.t <= t);
    console.log(`visual states in the 10 s before: ${before.length} (${before.map((r) => r.t).join(", ")})`);
  }
}

// Measured pacing from pixels on a QA render (idle animation off), plus frames at every planned change.
function measure(f: string) {
  const { video } = load(f);
  const dir = `out/${video.id}-qa`;
  const qaFile = kv.qa ?? `out/${video.id}-qarender.mp4`;
  const final = kv.final ?? `out/${video.id}.mp4`;
  fs.mkdirSync(`${dir}/frames`, { recursive: true });
  for (const x of fs.readdirSync(`${dir}/frames`)) fs.rmSync(`${dir}/frames/${x}`);
  const report: any = {};
  // 1. frame differencing at 15 fps, 160x90 grey (method of style-bible §7.1: >= 0.4 % of pixels change, merge < 0.5 s)
  if (fs.existsSync(qaFile)) {
    const w = 160, h = 90, rate = 15;
    const buf = sh("ffmpeg", ["-loglevel", "error", "-i", qaFile, "-vf", `fps=${rate},scale=${w}:${h},format=gray`, "-f", "rawvideo", "-"]) as unknown as Buffer;
    const n = Math.floor(buf.length / (w * h));
    const events: number[] = [0];
    for (let i = 1; i < n; i++) {
      let changed = 0;
      for (let p = 0; p < w * h; p++) if (Math.abs(buf[i * w * h + p] - buf[(i - 1) * w * h + p]) > 12) changed++;
      if (changed / (w * h) >= 0.004) { const t = i / rate; if (t - events[events.length - 1] >= 0.5) events.push(t); }
    }
    const dur = n / rate;
    const g = gapStats(events, dur);
    const cold = gapStats(events.filter((t) => t < 10), 10);
    report.measured = { method: "frame differencing on the QA render (no breathing/blinking/mouth), 15 fps 160x90, >=0.4% px changed by >12/255, merged <0.5 s", seconds: +dur.toFixed(2), changes: events.length, avgGap: +g.avg.toFixed(2), maxGap: +g.max.toFixed(2), maxGapAt: +g.maxAt.toFixed(2), coldOpenAvgGap: +cold.avg.toFixed(2), events: events.map((t) => +t.toFixed(2)) };
  }
  // 2. planned changes (what the timeline says), frames at each one (0.3 s after, so pops have settled)
  const { changes, totalSeconds } = visualChanges(video);
  const g = gapStats(changes.map((c) => c.t), totalSeconds);
  report.planned = { changes: changes.length, avgGap: +g.avg.toFixed(2), maxGap: +g.max.toFixed(2), maxGapAt: +g.maxAt.toFixed(2) };
  const src = [kv.frames, final, `out/${video.id}-raw.mp4`, qaFile].find((p) => p && fs.existsSync(p)) ?? null;
  report.framesFrom = src;
  if (src) {
    const manifest: any[] = [];
    changes.forEach((c, i) => {
      const next = changes[i + 1]?.t ?? totalSeconds;
      const t = Math.min(c.t + 0.3, (c.t + next) / 2);
      const name = `${String(i).padStart(3, "0")}_${t.toFixed(2)}s_${c.seg}.png`;
      sh("ffmpeg", ["-loglevel", "error", "-y", "-ss", t.toFixed(3), "-i", src, "-frames:v", "1", "-vf", "scale=960:-1", `${dir}/frames/${name}`]);
      manifest.push({ file: `frames/${name}`, t: +t.toFixed(2), change_at: +c.t.toFixed(2), shot: c.seg, changed: [...new Set(c.kinds)] });
    });
    fs.writeFileSync(`${dir}/frames.json`, JSON.stringify(manifest, null, 2));
    // contact sheet of every change (labelled), and one frame per shot
    sh("ffmpeg", ["-loglevel", "error", "-y", "-pattern_type", "glob", "-i", `${dir}/frames/*.png`, "-vf", "scale=480:-1,drawtext=fontfile=assets/fonts/PlaypenSans-Variable.ttf:text='%{n}':x=8:y=8:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.6,tile=6x8:padding=4:color=white", `${dir}/changes_%02d.png`]);
    const tl = buildTimeline(video);
    const shotFrames: string[] = [];
    fs.rmSync(`${dir}/shots`, { recursive: true, force: true });
    fs.mkdirSync(`${dir}/shots`, { recursive: true });
    tl.segments.forEach((s, i) => {
      if (s.kind !== "shot") return;
      const { states } = resolveShot(s.shot, s.frames);
      const lastBeat = states[states.length - 1].from;
      const t = (s.from + Math.min(s.frames - 3, lastBeat + 12)) / FPS;
      const name = `${dir}/shot_${String(i).padStart(2, "0")}_${s.shot.id}.png`;
      sh("ffmpeg", ["-loglevel", "error", "-y", "-ss", t.toFixed(3), "-i", src, "-frames:v", "1", "-vf", `scale=640:-1,drawtext=fontfile=assets/fonts/PlaypenSans-Variable.ttf:text='${s.shot.id}':x=10:y=h-42:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6`, name]);
      shotFrames.push(name);
      // one full-size frame per scene for the render QA agent (shots.json: time, narration, captions)
      sh("ffmpeg", ["-loglevel", "error", "-y", "-ss", t.toFixed(3), "-i", src, "-frames:v", "1", "-vf", "scale=1920:-1", `${dir}/shots/${String(i).padStart(2, "0")}_${s.shot.id}.png`]);
    });
    fs.writeFileSync(`${dir}/shots.json`, JSON.stringify(tl.segments.flatMap((s, i) => s.kind !== "shot" ? [] : [{
      file: `shots/${String(i).padStart(2, "0")}_${s.shot.id}.png`, shot: s.shot.id, from: +(s.from / FPS).toFixed(2), to: +((s.from + s.frames) / FPS).toFixed(2),
      narration: s.shot.narration, captions: [...s.shot.captions.map((c) => c.text), ...s.shot.beats.filter((b) => b.caption).map((b) => b.caption!.text)],
    }]), null, 2));
    sh("ffmpeg", ["-loglevel", "error", "-y", "-pattern_type", "glob", "-i", `${dir}/shot_*.png`, "-vf", `tile=4x${Math.max(1, Math.ceil(shotFrames.length / 4))}:padding=6:color=white`, "-frames:v", "1", `out/${video.id}-contact-sheet.png`]);
    shotFrames.forEach((p) => fs.rmSync(p));
    report.frames = manifest.length;
  }
  if (fs.existsSync(final)) {
    report.loudness = loudness(final);
    // clipping: sample peaks at full scale; silence: gaps where neither voice nor music plays
    const st = spawnSync("ffmpeg", ["-nostats", "-i", final, "-af", "astats=measure_perchannel=none:measure_overall=Peak_level+Number_of_samples", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 }).stderr;
    report.samplePeakDb = +(st.match(/Peak level dB:\s*(-?[\d.]+|-inf)/)?.[1] ?? NaN);
    const sd = spawnSync("ffmpeg", ["-nostats", "-i", final, "-af", "silencedetect=noise=-50dB:d=0.6", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 }).stderr;
    const starts = [...sd.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
    const durs = [...sd.matchAll(/silence_duration: ([\d.]+)/g)].map((m) => +m[1]);
    report.silences = starts.map((t, i) => ({ at: +t.toFixed(2), seconds: +(durs[i] ?? 0).toFixed(2) })).filter((x) => x.at > 0.5 && x.at < (report.measured?.seconds ?? 1e9) - 1.5);
  }
  // the measured (pixel) pacing must pass the same rules as the plan: changes too small to see do not count
  const fails: string[] = [];
  if (report.measured) {
    if (report.measured.avgGap > RULES.avgGap) fails.push(`measured average gap ${report.measured.avgGap}s > ${RULES.avgGap}s`);
    if (report.measured.maxGap > RULES.maxGap) fails.push(`measured longest gap ${report.measured.maxGap}s at ${report.measured.maxGapAt}s > ${RULES.maxGap}s (planned changes there are too small to see)`);
    if (report.measured.coldOpenAvgGap > RULES.coldOpenAvg) fails.push(`measured cold-open gap ${report.measured.coldOpenAvgGap}s > ${RULES.coldOpenAvg}s`);
  }
  if (report.loudness && (Math.abs(report.loudness.I + 14) > 1 || report.loudness.TP > -1)) fails.push(`loudness ${report.loudness.I} LUFS / TP ${report.loudness.TP} dBTP outside -14 +/- 1 LUFS, TP <= -1`);
  if (report.samplePeakDb > -0.1) fails.push(`clipping: sample peak ${report.samplePeakDb} dBFS`);
  if (report.silences?.length) fails.push(`silence gaps (no voice or music, > 0.6 s): ${report.silences.map((x: any) => `${x.at}s (${x.seconds}s)`).join(", ")}`);
  report.pass = fails.length === 0;
  report.failures = fails;
  fs.writeFileSync(`${dir}/measure.json`, JSON.stringify(report, null, 2));
  for (const f of fails) console.error(`FAIL  ${f}`);
  if (fails.length) process.exitCode = 1;
  console.log(JSON.stringify({ ...report, measured: report.measured && { ...report.measured, events: `${report.measured.events.length} events` } }, null, 2));
}

try {
  if (cmd === "validate") validate(file);
  else if (cmd === "tts") tts(file);
  else if (cmd === "mix") mix(file);
  else if (cmd === "captions") captions(file);
  else if (cmd === "render") render(file);
  else if (cmd === "chapters") chapters(file);
  else if (cmd === "at") at(file);
  else if (cmd === "qa") qa(file);
  else if (cmd === "usage") usage(file);
  else if (cmd === "suggest") suggest(file);
  else if (cmd === "finish") finish(file);
  else if (cmd === "measure") measure(file);
  else if (cmd === "schema") {
    fs.writeFileSync("videos/video.schema.json", JSON.stringify(z.toJSONSchema(Video, { io: "input", unrepresentable: "any" }), null, 2) + "\n");
    console.log("wrote videos/video.schema.json");
  } else {
    console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(0, 17).join("\n"));
    process.exit(cmd ? 1 : 0);
  }
} catch (e: any) {
  console.error(`ERROR: ${e.message}`);
  process.exit(1);
}
