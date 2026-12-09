// Automatic QA for a video.json (owner rules 2026-12-08, docs/lessons.md; style-bible §10).
// Every check here is mechanical; judgement calls (is the metaphor good, does the build fit the line) go to the
// owner-approved single review with the frames from `npm run video -- measure`.
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import type { VideoT, ShotT } from "../../src/schema";
import { buildTimeline, gapStats, resolveShot, visualChanges, SHOT_PAD, type ShotState } from "../../src/timeline";
import { buildBox, camFor, captionPlan, keepOut, nibBBoxWorld, textWidth, overlap, overlapArea, propWorld, toScreen, TEXT, W, H, DEFAULT_HEIGHT } from "../../src/geometry";
import { poseMeta } from "../art/providers/procedural/nib.mjs";
import { mixProblem } from "../audio-plan";
import { unmatchedRed } from "../../src/redwords";

export type Check = { rule: string; pass: boolean; detail: string; items?: string[] };

export const RULES = {
  avgGap: 2.0, // s, average time between visual changes
  maxGap: 3.5, // s, longest time without a visual change
  coldOpenAvg: 1.5, // s, average gap in the first 10 s (and below the chapters' average)
  fullBodyMin: 0.6, // standing figure height / frame height in full-body framing
  focalMin: 1 / 3, // focal subject height / frame height
  captionWords: 6,
  minBackgrounds: 8,
  minPoses: 15,
  shotPadMax: SHOT_PAD + 0.06, // s of silence after a shot's narration
  pauseMax: 0.45, // s, longest pause inside narration
  minPoseHold: 0.4, // s, shortest time a pose may be on screen
};

export const bgKey = (s: ShotT) => (s.set.kind === "room" ? s.set.room.split("@")[0] : `stage:${s.set.floor}${s.set.color ? ":" + s.set.color : ""}`);

function shotsInOrder(v: VideoT) {
  const tl = buildTimeline(v);
  const out: { s: ShotT; from: number; frames: number; chapter: number | null; afterCard: boolean }[] = [];
  let afterCard = false;
  for (const seg of tl.segments) {
    if (seg.kind !== "shot") { afterCard = true; continue; }
    out.push({ s: seg.shot, from: seg.from, frames: seg.frames, chapter: seg.chapter, afterCard });
    afterCard = false;
  }
  return { tl, shots: out };
}

// Every visible state of every shot (with the frame range it covers).
export function allStates(v: VideoT) {
  const { shots } = shotsInOrder(v);
  const out: { s: ShotT; st: ShotState; i: number; from: number; to: number; plan: ReturnType<typeof captionPlan>[number]; resolvedErrors: string[] }[] = [];
  for (const sh of shots) {
    const { states, resolved } = resolveShot(sh.s, sh.frames);
    const plan = captionPlan(sh.s, states);
    const errs = resolved.filter((r) => r.error).map((r) => r.error!);
    states.forEach((st, i) => {
      const to = i + 1 < states.length ? states[i + 1].from : sh.frames;
      if (to <= st.from || st.from >= sh.frames) return;
      out.push({ s: sh.s, st, i, from: sh.from + st.from, to: sh.from + to, plan: plan[i], resolvedErrors: i === 0 ? errs : [] });
    });
  }
  return out;
}

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean);
const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
const fmt = (t: number) => `${t.toFixed(2)}s`;

export function onScreenText(v: VideoT): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [{ where: "thumbnail", text: v.thumbnail.headline }];
  for (const c of v.chapters) out.push({ where: `chapter ${c.id} title`, text: c.title }, { where: `chapter ${c.id} label`, text: c.label ?? c.title });
  const shots = [...v.coldOpen, ...v.chapters.flatMap((c) => c.scenes)];
  for (const s of shots) {
    for (const c of s.captions) out.push({ where: `${s.id} caption`, text: c.text });
    for (const b of s.beats) if (b.caption) out.push({ where: `${s.id} caption`, text: b.caption.text });
    const B: any = s.build;
    if (B) {
      for (const k of ["label", "verdict", "low", "high"]) if (B[k]) out.push({ where: `${s.id} build`, text: B[k] });
      for (const m of B.marks ?? []) out.push({ where: `${s.id} build`, text: m.label });
      for (const z of [B.zone, B.zone2]) if (z) out.push({ where: `${s.id} build`, text: z.label });
      for (const side of [B.left, B.right]) if (side) out.push({ where: `${s.id} build`, text: side.label });
      for (const it of [...(B.items ?? []), ...(B.bars ?? []), ...(B.callouts ?? [])]) { if (it.label) out.push({ where: `${s.id} build`, text: it.label }); if (it.text) out.push({ where: `${s.id} build`, text: it.text }); }
    }
  }
  if (v.disclaimer) for (const l of v.disclaimer.lines) out.push({ where: "disclaimer", text: l.replace(/\*/g, "") });
  return out;
}

// Every red word must match a whole word of its caption (or the thumbnail headline), or it never shows.
export function redWordCheck(v: VideoT): Check {
  const issues: string[] = [];
  const shots = [...v.coldOpen, ...v.chapters.flatMap((c) => c.scenes)];
  for (const s of shots) {
    const caps = [...s.captions.map((c) => ({ where: `${s.id} caption`, c })), ...s.beats.filter((b) => b.caption).map((b) => ({ where: `${s.id} beat "${b.cue ?? b.at}"`, c: b.caption! }))];
    for (const { where, c } of caps) for (const w of unmatchedRed(c.text, c.red)) issues.push(`${where}: red word "${w}" is not a whole word of "${c.text}"`);
  }
  for (const w of unmatchedRed(v.thumbnail.headline, v.thumbnail.red)) issues.push(`thumbnail: red word "${w}" is not a whole word of "${v.thumbnail.headline}"`);
  return { rule: "Every red highlight word matches a whole word of its text", pass: issues.length === 0, detail: `${shots.length} shots checked`, items: issues };
}

export function typoCheck(v: VideoT): Check {
  const texts = onScreenText(v);
  const issues: string[] = [];
  const extra = fs.existsSync("data/wordlist.txt") ? fs.readFileSync("data/wordlist.txt", "utf8").split(/\s+/).filter(Boolean) : [];
  for (const { where, text } of texts) {
    if (/(^|[^.])\.\.(?!\.)/.test(text)) issues.push(`${where}: "${text}" has a two-dot ellipsis (use "..." or "…")`);
    if (/ {2,}/.test(text)) issues.push(`${where}: "${text}" has a double space`);
    if (/\b(\w+)\s+\1\b/i.test(text)) issues.push(`${where}: "${text}" repeats a word`);
    if (/\s[,.!?]/.test(text)) issues.push(`${where}: "${text}" has a space before punctuation`);
  }
  const all = texts.map((t) => t.text).join("\n");
  let unknown: string[] = [];
  try {
    const out = execFileSync("aspell", ["--lang=en_US", "--ignore-case", "list"], { input: all }).toString();
    unknown = [...new Set(out.split(/\s+/).filter(Boolean))].filter((w) => !extra.map((e) => e.toLowerCase()).includes(w.toLowerCase()));
  } catch (e: any) {
    issues.push(`aspell failed: ${e.message}`);
  }
  for (const w of unknown) issues.push(`unknown word "${w}" in: ${texts.filter((t) => t.text.includes(w)).map((t) => t.where).join(", ")} (fix it, or add it to data/wordlist.txt if it is right)`);
  return { rule: "Typos (aspell + ellipsis/spacing rules) on all on-screen text", pass: issues.length === 0, detail: `${texts.length} text items checked`, items: issues };
}

export function runChecks(v: VideoT): { checks: Check[]; stats: Record<string, any> } {
  const checks: Check[] = [];
  const { changes, totalSeconds } = visualChanges(v);
  const { shots } = shotsInOrder(v);
  const states = allStates(v);
  const fps = 30;

  // --- cues resolve
  // straight from resolveShot: allStates drops errors whose beat lands on a state that never shows (frame 0)
  const cueErr = shots.flatMap((sh) => resolveShot(sh.s, sh.frames).resolved.filter((r) => r.error).map((r) => `${sh.s.id}: ${r.error}`));
  checks.push({ rule: "Every beat cue is found in its narration", pass: cueErr.length === 0, detail: `${cueErr.length} unresolved`, items: cueErr });

  // --- a beat that adds a prop whose key (id ?? name) is already on screen silently replaces it (timeline.ts)
  const dupKey: string[] = [];
  for (const sh of shots) {
    const on = new Set(sh.s.props.map((p) => p.id ?? p.name));
    for (const b of sh.s.beats) {
      for (const k of b.remove) on.delete(k);
      for (const p of b.add) { const k = p.id ?? p.name; if (on.has(k)) dupKey.push(`${sh.s.id} beat "${b.cue ?? b.at}": adds "${k}" while a prop with that key is on screen (it replaces it): give it its own id, or remove the old one`); on.add(k); }
    }
  }
  checks.push({ rule: "Added props never silently replace one on screen (unique ids)", pass: dupKey.length === 0, detail: `${dupKey.length} problems`, items: dupKey });

  // --- key visuals inside the frame: waist/face framing zooms the camera onto Nib (camFor), which can push builds
  // and props beside him off screen; qa's overlap checks can't see what is not drawn. >= 80 % inside, states >= 0.5 s.
  const offFrame: string[] = [];
  const inside = (r: { x: number; y: number; w: number; h: number }) => {
    const ix = Math.max(0, Math.min(W, r.x + r.w) - Math.max(0, r.x)), iy = Math.max(0, Math.min(H, r.y + r.h) - Math.max(0, r.y));
    return (ix * iy) / Math.max(1, r.w * r.h);
  };
  for (const x of states) {
    if ((x.to - x.from) / fps < 0.5) continue;
    const cam = camFor(x.st, x.s);
    const items: [string, { x: number; y: number; w: number; h: number }][] = [];
    if (x.s.build) items.push([`build ${x.s.build.kind}`, toScreen(cam, buildBox(x.s.build))]);
    for (const p of x.st.props) if (p.focus || p.size >= 0.14) items.push([`prop ${p.key}`, toScreen(cam, propWorld(p))]);
    for (const [what, r] of items) {
      const f = inside(r);
      if (f < 0.8) offFrame.push(`${x.s.id} @${(x.from / fps).toFixed(2)}s: ${what} only ${Math.round(f * 100)}% on screen (framing ${x.st.nib?.framing ?? "none"}): move it toward Nib, shrink it, or use full framing`);
    }
  }
  const offUniq = [...new Set(offFrame.map((l) => l.replace(/ @[\d.]+s/, "")))].map((k) => offFrame.find((l) => l.replace(/ @[\d.]+s/, "") === k)!);
  checks.push({ rule: "Builds and key props stay >= 80% inside the frame (camera-aware)", pass: offUniq.length === 0, detail: `${offUniq.length} problems`, items: offUniq });

  // --- 1. pacing
  const times = changes.map((c) => c.t);
  const all = gapStats(times, totalSeconds);
  const coldEnd = Math.min(10, shots.filter((x) => x.chapter == null && !x.afterCard).reduce((a, x) => Math.max(a, (x.from + x.frames) / fps), 0) || 10);
  const cold = gapStats(times.filter((t) => t < coldEnd), coldEnd);
  const chStart = shots.find((x) => x.chapter != null)?.from ?? 0;
  const ch = gapStats(times.filter((t) => t >= chStart / fps), totalSeconds);
  checks.push({ rule: `Average gap between visual changes <= ${RULES.avgGap}s`, pass: all.avg <= RULES.avgGap, detail: `average ${fmt(all.avg)} over ${all.count} changes in ${fmt(totalSeconds)}` });
  const longGaps: string[] = [];
  const pts = [...times, totalSeconds];
  pts.slice(1).forEach((t, i) => { if (t - pts[i] > RULES.maxGap) longGaps.push(`${fmt(t - pts[i])} without a change from ${fmt(pts[i])} (${changes[i]?.seg})`); });
  checks.push({ rule: `Never more than ${RULES.maxGap}s without a visual change`, pass: longGaps.length === 0, detail: `longest ${fmt(all.max)} at ${fmt(all.maxAt)}`, items: longGaps });
  checks.push({ rule: `Cold open (first ${fmt(coldEnd)}) faster and denser than the chapters (avg <= ${RULES.coldOpenAvg}s)`, pass: cold.avg <= RULES.coldOpenAvg && cold.avg < ch.avg, detail: `cold open avg ${fmt(cold.avg)} (${cold.count} changes) vs chapters avg ${fmt(ch.avg)}` });

  // --- 2/4. framing, focal subject, supporting elements, full-body size
  const framing: string[] = [], focal: string[] = [], support: string[] = [];
  for (const x of states) {
    const { s, st } = x;
    const cam = camFor(st, s);
    const k = W / cam.w;
    const where = `${s.id} @${fmt(x.from / fps)}`;
    const cands: { what: string; h: number }[] = [];
    if (st.nib && !st.nib.hidden) {
      const bb = toScreen(cam, nibBBoxWorld(st.nib, s));
      cands.push({ what: "Nib", h: Math.min(bb.y + bb.h, H) - Math.max(bb.y, 0) });
      const m = poseMeta(st.nib.pose);
      if (st.nib.framing === "full") {
        const standH = (st.nib.height ?? DEFAULT_HEIGHT) * k;
        if (standH < RULES.fullBodyMin) framing.push(`${where}: full-body Nib is ${(standH * 100).toFixed(0)}% of frame height (< 60%)`);
        const cut = bb.y < -4 || bb.y + bb.h > H + 4 || ((bb.x < -4 || bb.x + bb.w > W + 4) && !m.edge);
        if (cut && !m.edge) framing.push(`${where}: framing "full" but the body is cut off by the frame (use waist/face or move him)`);
      }
    }
    // only the part actually inside the frame counts (a prop left outside a close camera is not a focal subject)
    const vis = (r: { x: number; y: number; w: number; h: number }) => (Math.min(r.x + r.w, W) - Math.max(r.x, 0) > r.w * 0.5 ? Math.max(0, Math.min(r.y + r.h, H) - Math.max(r.y, 0)) : 0);
    if (s.build) { const r = toScreen(cam, buildBox(s.build)); cands.push({ what: `build ${s.build.kind}`, h: vis(r) }); }
    for (const p of st.props) cands.push({ what: `prop ${p.key}`, h: vis(toScreen(cam, propWorld(p))) });
    const best = cands.sort((a, b) => b.h - a.h)[0];
    if (!best || best.h < RULES.focalMin * H) focal.push(`${where}: largest subject ${best ? `${best.what} ${((best.h / H) * 100).toFixed(0)}%` : "none"} of frame height (< 33%)`);
    if (s.set.kind === "stage") {
      const B: any = s.build;
      const parts = st.props.length + (B ? Math.max(2, (B.items ?? B.bars ?? B.marks ?? B.callouts ?? []).length) : 0) + (st.nib?.hold ? Object.keys(st.nib.hold).length : 0) + st.fx.length + (st.nib && !st.nib.hidden ? 1 : 0);
      if (parts < 3) support.push(`${where}: plain stage with only ${parts} element(s): needs a focal subject plus >= 2 supporting elements`);
    }
  }
  // Nib (body box incl. raised arms) must never cover the chapter title or badge (owner frames 2026-12-08: hair/arms in the header)
  const headerHits: string[] = [];
  const titleSize = 84 / 0.764; // style.json layout.title capHeight / capHeightRatio
  for (const x of states) {
    const sh = shots.find((q) => q.s === x.s);
    if (sh?.chapter == null || !x.st.nib || x.st.nib.hidden) continue;
    const title = v.chapters[sh.chapter].title.toUpperCase();
    const tw = textWidth(title, titleSize, "800");
    const boxes = [
      { what: "chapter title", r: { x: W / 2 - tw / 2 - 10, y: 100, w: tw + 20, h: 110 } },
      { what: "badge", r: { x: W - 120 - 186, y: 42, w: 186, h: 186 } },
    ];
    const bb = toScreen(camFor(x.st, x.s), nibBBoxWorld(x.st.nib, x.s));
    for (const b of boxes) if (overlapArea(bb, b.r) > 400) headerHits.push(`${x.s.id} @${fmt(x.from / fps)}: Nib (${x.st.nib.pose}, ${x.st.nib.framing}) overlaps the ${b.what} by ${Math.round(overlapArea(bb, b.r))} px²: move him, lower the framing or pick a pose without raised arms`);
  }
  // a pose must stay on screen long enough to be seen (storyboard review 2026-12-08: 0.13 s "typing"/"stand" flashes)
  const flashes: string[] = [];
  for (let i = 0; i < states.length; ) {
    const x = states[i];
    if (!x.st.nib || x.st.nib.hidden) { i++; continue; }
    let j = i; // run of consecutive states in the same shot with the same pose
    while (j + 1 < states.length && states[j + 1].s === x.s && states[j + 1].st.nib?.pose === x.st.nib.pose && !states[j + 1].st.nib?.hidden) j++;
    const run = (states[j].to - x.from) / fps;
    if (run < RULES.minPoseHold) flashes.push(`${x.s.id} @${fmt(x.from / fps)}: pose "${x.st.nib.pose}" is on screen only ${fmt(run)} (< ${RULES.minPoseHold}s): hold it longer or drop it`);
    i = j + 1;
  }
  checks.push({ rule: `Every pose stays on screen >= ${RULES.minPoseHold}s`, pass: flashes.length === 0, detail: `${flashes.length} flashes`, items: flashes });
  checks.push({ rule: "Nib never covers the chapter title or badge", pass: headerHits.length === 0, detail: `${headerHits.length} overlaps`, items: headerHits });
  checks.push({ rule: "Full-body shots: Nib >= 60% of frame height and not cropped", pass: framing.length === 0, detail: `${framing.length} problems`, items: framing });
  checks.push({ rule: "Every frame has a focal subject >= 1/3 of frame height", pass: focal.length === 0, detail: `${focal.length} problems`, items: focal });
  checks.push({ rule: "No single prop on an empty background (plain stages need >= 3 elements)", pass: support.length === 0, detail: `${support.length} problems`, items: support });

  // --- 5. repetition
  const seqs: { key: string; shots: string[] }[] = [];
  for (const sh of shots) {
    const key = bgKey(sh.s);
    const last = seqs[seqs.length - 1];
    if (last && last.key === key && !sh.afterCard) last.shots.push(sh.s.id);
    else seqs.push({ key, shots: [sh.s.id] });
  }
  // Owner decision 2026-12-08 (DESIGN.md §10 #12): loose rule, a background may return later but never in two back-to-back sequences (e.g. across a chapter card).
  const bgRepeat = seqs.slice(1).flatMap((q, i) => (q.key === seqs[i].key ? [`${q.key} back to back: ${seqs[i].shots.join("+")} | ${q.shots.join("+")}`] : []));
  checks.push({ rule: "No background in two back-to-back scene sequences", pass: bgRepeat.length === 0, detail: `${seqs.length} sequences, ${new Set(seqs.map((q) => q.key)).size} backgrounds`, items: bgRepeat });

  const combos = new Map<string, string[]>();
  let lastCombo = "";
  for (const x of states) {
    if (!x.st.nib || x.st.nib.hidden) { lastCombo = ""; continue; }
    const key = `${x.st.nib.pose}|${bgKey(x.s)}${x.s.set.kind === "room" ? ":" + x.st.cam : ""}|${x.st.nib.framing}`;
    if (key !== lastCombo) combos.set(key, [...(combos.get(key) ?? []), `${x.s.id}@${fmt(x.from / fps)}`]);
    lastCombo = key;
  }
  const comboRepeat = [...combos.entries()].filter(([, l]) => l.length > 1).map(([k, l]) => `${k.replaceAll("|", " + ")} appears ${l.length}x: ${l.join(", ")}`);
  checks.push({ rule: "No identical pose + background + framing combination twice", pass: comboRepeat.length === 0, detail: `${combos.size} distinct combinations`, items: comboRepeat });

  const layouts = new Map<string, string[]>();
  for (const sh of shots) if (sh.s.build) { const k = `${sh.s.build.kind}:${(sh.s.build as any).variant}`; layouts.set(k, [...(layouts.get(k) ?? []), sh.s.id]); }
  const layoutRepeat = [...layouts.entries()].filter(([, l]) => l.length > 1).map(([k, l]) => `${k} used in ${l.join(", ")}`);
  checks.push({ rule: "No diagram layout reused", pass: layoutRepeat.length === 0, detail: `${layouts.size} layouts: ${[...layouts.keys()].join(", ")}`, items: layoutRepeat });

  const mains = new Map<string, string[]>();
  for (const sh of shots) {
    const ps = [...sh.s.props, ...sh.s.beats.flatMap((b) => b.add)];
    const focusNames = ps.filter((p) => p.focus).map((p) => p.name);
    if (!sh.s.nib && !sh.s.build && !focusNames.length && ps.length) focusNames.push([...ps].sort((a, b) => b.size - a.size)[0].name);
    const B: any = sh.s.build;
    if (B?.kind === "cutaway") focusNames.push(B.prop);
    for (const n of new Set(focusNames)) mains.set(n, [...(mains.get(n) ?? []), sh.s.id]);
  }
  const mainRepeat = [...mains.entries()].filter(([, l]) => l.length > 2).map(([n, l]) => `${n} is the main subject in ${l.length} shots: ${l.join(", ")}`);
  checks.push({ rule: "No prop as the main subject more than twice", pass: mainRepeat.length === 0, detail: `${mains.size} main-subject props`, items: mainRepeat });

  // --- 6. text
  const capIssues: string[] = [], overlapIssues: string[] = [];
  for (const x of states) {
    const cam = camFor(x.st, x.s);
    const keep = keepOut(x.st, x.s, cam);
    const isChapter = shots.find((q) => q.s === x.s)?.chapter != null;
    for (const { cap, r } of x.plan) {
      for (const k of keep) {
        if (!isChapter && (k.what === "header" || k.what === "badge")) continue;
        if (overlap(r, k.r) && overlapArea(r, k.r) > 0) overlapIssues.push(`${x.s.id} @${fmt(x.from / fps)}: caption "${cap.text}" overlaps ${k.what} (${Math.round(overlapArea(r, k.r))} px²)`);
      }
      if (r.x < 0.05 * W - 1 || r.y < 0.05 * H - 1 || r.x + r.w > 0.95 * W + 1 || r.y + r.h > 0.95 * H + 1) overlapIssues.push(`${x.s.id} @${fmt(x.from / fps)}: caption "${cap.text}" leaves the 5% safe area`);
    }
  }
  const shotsAll = [...v.coldOpen, ...v.chapters.flatMap((c) => c.scenes)];
  for (const s of shotsAll) {
    const caps = [...s.captions, ...s.beats.flatMap((b) => (b.caption ? [b.caption] : []))];
    for (const c of caps) {
      const n = words(c.text.replace(/\n/g, " ")).length;
      if (n > RULES.captionWords) capIssues.push(`${s.id}: "${c.text}" has ${n} words (max ${RULES.captionWords})`);
      const nw = words(s.narration).length;
      if (norm(c.text) === norm(s.narration) || (nw > 0 && n >= 0.8 * nw)) capIssues.push(`${s.id}: "${c.text}" repeats the narration sentence`);
    }
  }
  checks.push({ rule: "Captions: max 6 words, short summaries, never the narration sentence", pass: capIssues.length === 0, detail: `${shotsAll.reduce((a, s) => a + s.captions.length + s.beats.filter((b) => b.caption).length, 0)} captions`, items: capIssues });
  checks.push({ rule: "Captions never overlap Nib, key props, builds or the header; inside the safe area", pass: overlapIssues.length === 0, detail: `${overlapIssues.length} overlaps`, items: [...new Set(overlapIssues)] });
  const sizes = [TEXT.note, TEXT.statement, TEXT.label, TEXT.buildLabel];
  checks.push({ rule: "All on-screen text >= 4% of frame height", pass: Math.min(...sizes) >= TEXT.min, detail: `smallest text ${Math.min(...sizes)} px (min ${TEXT.min} px); builds draw labels at >= ${TEXT.buildLabel} px at zoom >= 1` });
  checks.push(typoCheck(v));
  checks.push(redWordCheck(v));

  // --- 7. audio gaps
  const audioIssues: string[] = [];
  for (const sh of shots) {
    const s = sh.s;
    if (!s.audio || !fs.existsSync(`assets/${s.audio}`)) { if (s.narration.trim()) audioIssues.push(`${s.id}: no narration audio (run tts)`); continue; }
    const secs = +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `assets/${s.audio}`]).toString().trim();
    const tail = sh.frames / fps - secs;
    if (tail > RULES.shotPadMax) audioIssues.push(`${s.id}: ${fmt(tail)} of silence after the narration`);
    const sd = spawnSync("ffmpeg", ["-nostats", "-i", `assets/${s.audio}`, "-af", `silencedetect=noise=-38dB:d=${RULES.pauseMax}`, "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 }).stderr;
    const m = [...sd.matchAll(/silence_duration: ([\d.]+)/g)].map((q) => +q[1]);
    if (m.length) audioIssues.push(`${s.id}: pause of ${fmt(Math.max(...m))} inside the narration`);
  }
  checks.push({ rule: `No long silences (<= ${fmt(RULES.shotPadMax)} between shots, no pause > ${fmt(RULES.pauseMax)} inside narration)`, pass: audioIssues.length === 0, detail: `${shots.length} shots checked`, items: audioIssues });

  // --- 7b. narration verified by Whisper (scripts/voice.py), and the final mix current and within levels (scripts/mix.py)
  const repFile = `videos/${v.id}/voice-report.json`;
  const rep = fs.existsSync(repFile) ? JSON.parse(fs.readFileSync(repFile, "utf8")) : null;
  const byAudio = new Map<string, any>((rep?.shots ?? []).map((r: any) => [r.audio, r]));
  const voiceIssues: string[] = [];
  for (const sh of shots) {
    if (!sh.s.audio || !sh.s.narration.trim()) continue;
    const r = byAudio.get(sh.s.audio);
    if (!r) voiceIssues.push(`${sh.s.id}: not checked by scripts/voice.py (run tts)`);
    else if (r.status !== "ok") voiceIssues.push(`${sh.s.id}: flagged after ${r.attempts} attempts: ${r.issues.join("; ")}`);
  }
  checks.push({ rule: "Narration matches the script (Whisper check, no flagged lines)", pass: voiceIssues.length === 0, detail: rep ? `${rep.shots.length} lines in ${repFile}` : `${repFile} missing`, items: voiceIssues });
  const mixIssues: string[] = [];
  const mp = mixProblem(v, fps);
  if (mp) mixIssues.push(mp);
  else {
    const mj = `assets/${v.audio.mix!.replace(/\.wav$/, ".json")}`;
    const m = fs.existsSync(mj) ? JSON.parse(fs.readFileSync(mj, "utf8")) : null;
    if (!m) mixIssues.push(`${mj} missing (run mix)`);
    else mixIssues.push(...m.failures);
  }
  checks.push({ rule: "Final mix current: -14 LUFS +/- 1, true peak <= -1 dBTP, music >= 18 dB under the voice", pass: mixIssues.length === 0, detail: v.audio.mix ?? "no mix", items: mixIssues });

  // --- 8. variety counts
  const bgs = new Set(shots.map((x) => bgKey(x.s)));
  const poses = new Set(states.filter((x) => x.st.nib && !x.st.nib.hidden).map((x) => x.st.nib!.pose));
  const faces = new Set(states.filter((x) => x.st.nib).map((x) => x.st.nib!.face));
  const propNames = new Set(states.flatMap((x) => [...x.st.props.map((p) => p.name), ...Object.values(x.st.nib?.hold ?? {}).map((h: any) => (typeof h === "string" ? h : h.name))]));
  for (const s of shotsAll) { const B: any = s.build; if (B?.prop) propNames.add(B.prop); for (const it of B?.items ?? []) propNames.add(it.prop); for (const sd of [B?.left, B?.right]) if (sd?.prop) propNames.add(sd.prop); }
  checks.push({ rule: `At least ${RULES.minBackgrounds} different backgrounds and ${RULES.minPoses} different poses`, pass: bgs.size >= RULES.minBackgrounds && poses.size >= RULES.minPoses, detail: `${bgs.size} backgrounds, ${poses.size} poses, ${faces.size} faces, ${propNames.size} props` });

  const stats = {
    seconds: +totalSeconds.toFixed(2),
    changes: all.count,
    avgGap: +all.avg.toFixed(2),
    maxGap: +all.max.toFixed(2),
    maxGapAt: +all.maxAt.toFixed(2),
    coldOpen: { seconds: +coldEnd.toFixed(2), avgGap: +cold.avg.toFixed(2), changes: cold.count },
    chapters: { avgGap: +ch.avg.toFixed(2) },
    backgrounds: [...bgs],
    poses: [...poses],
    faces: [...faces],
    props: [...propNames],
    layouts: [...layouts.keys()],
  };
  return { checks, stats };
}
