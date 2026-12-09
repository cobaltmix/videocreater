// Asset library: assets/library/index.json. Search first, generate only on a miss.
// Status flow: pending_review -> approved | rejected -> (regenerate, max attempts) -> flagged (owner decides).
import fs from "node:fs";
import path from "node:path";
import { getProvider, loadConfig, loadStyle } from "./art/providers/index.mjs";
import { autocheck } from "./review/autocheck.mjs";
import { idFor, tagsFor } from "./art/ids.mjs";
export { idFor, tagsFor };

const LIB = "assets/library";
const INDEX = path.join(LIB, "index.json");
const FLAGGED = path.join(LIB, "FLAGGED.md");

// Several processes (the main agent preparing art, a reviewer recording verdicts) can update the index at once.
// Each load remembers a snapshot of every entry; a save writes only the entries this process changed and takes
// every other entry from the file as it is on disk now (3-way merge), so nobody's verdicts are lost.
const SNAP = new WeakMap();
function readDisk() {
  if (!fs.existsSync(INDEX)) return { version: 1, assets: {} };
  return JSON.parse(fs.readFileSync(INDEX, "utf8"));
}
export function loadIndex() {
  const idx = readDisk();
  SNAP.set(idx, new Map(Object.entries(idx.assets).map(([k, v]) => [k, JSON.stringify(v)])));
  return idx;
}
function saveIndex(idx) {
  const snap = SNAP.get(idx) ?? new Map();
  const disk = readDisk();
  const merged = { ...disk, assets: { ...disk.assets } };
  for (const [id, e] of Object.entries(idx.assets)) if (snap.get(id) !== JSON.stringify(e)) merged.assets[id] = e;
  for (const id of snap.keys()) if (!(id in idx.assets)) delete merged.assets[id];
  for (const [id, e] of Object.entries(merged.assets)) idx.assets[id] = e;
  SNAP.set(idx, new Map(Object.entries(merged.assets).map(([k, v]) => [k, JSON.stringify(v)])));
  idx = merged;
  idx.assets = Object.fromEntries(Object.entries(idx.assets).sort(([a], [b]) => a.localeCompare(b)));
  // atomic: write a temp file then rename, so a concurrent reader never sees a half-written index
  const tmp = `${INDEX}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(idx, null, 2) + "\n");
  fs.renameSync(tmp, INDEX);
}

// Search by tag filter, e.g. { kind: "character", pose: "wave", emotion: "happy" }, { prop: "coffee" }, { setting: "office" }.
export function search(filter = {}) {
  const idx = loadIndex();
  return Object.values(idx.assets).filter((a) => {
    for (const [k, v] of Object.entries(filter)) {
      if (v == null || v === "") continue;
      if (k === "kind" && a.kind !== v) return false;
      else if (k === "status" && a.status !== v) return false;
      else if (k === "prop" && !(a.tags.props ?? []).includes(v)) return false;
      else if (!["kind", "status", "prop"].includes(k) && a.tags[k] !== v) return false;
    }
    return true;
  });
}

async function attempt(req, entry, idx, feedback) {
  const style = loadStyle();
  const cfg = loadConfig();
  const { provider, providerCfg } = getProvider(cfg);
  const id = idFor(req);
  const n = (entry?.attempts ?? 0) + 1;
  let out;
  try {
    out = await provider.generate({ ...req, attempt: n, feedback }, { style, cfg: providerCfg });
  } catch (e) {
    throw new Error(`[${id}] generation failed: ${e.message}`);
  }
  const ext = out.svg ? "svg" : "png";
  const file = path.join(LIB, `${id}.${ext}`);
  const preview = path.join(LIB, "preview", `${id.replace("/", "__")}.png`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (out.svg) fs.writeFileSync(file, out.svg); else fs.writeFileSync(file, out.png);
  const check = out.svg
    ? autocheck({ svg: out.svg, kind: req.kind, meta: out.meta, style, previewFile: preview, req })
    : { pass: false, checks: [{ name: "raster autocheck", pass: false, detail: "raster providers need a PNG autocheck: not implemented (zero-cost pipeline is vector)" }] };
  const now = new Date().toISOString();
  const e = entry ?? { id, kind: req.kind, request: req, tags: tagsFor(req), createdAt: now, history: [] };
  Object.assign(e, {
    file: file.replace(/^assets\//, ""), // path as served by Remotion (public dir = assets/)
    preview,
    meta: out.meta,
    provider: provider.name,
    styleVersion: style.styleVersion,
    attempts: n,
    updatedAt: now,
  });
  e.history.push({ attempt: n, at: now, autocheck: check.pass ? "pass" : "fail", failed: check.checks.filter((c) => !c.pass), feedback: feedback ?? null });
  e.status = check.pass ? "pending_review" : "rejected";
  e.reason = check.pass ? null : "autocheck: " + check.checks.filter((c) => !c.pass).map((c) => `${c.name} (${c.detail})`).join("; ");
  idx.assets[id] = e;
  return e;
}

function flag(e, idx) {
  e.status = "flagged";
  const line = `- **${e.id}** — ${e.attempts} attempts failed. Last reason: ${e.reason}. Preview: \`${e.preview}\`\n`;
  if (!fs.existsSync(FLAGGED)) fs.writeFileSync(FLAGGED, "# Flagged assets (need owner decision)\n\nEach failed review 3 times. Approve manually (`npm run art -- review <id> approve`), change the request, or fix the generator.\n\n");
  fs.appendFileSync(FLAGGED, line);
  idx.assets[e.id] = e;
}

// Search first; generate only on a miss. Retries autocheck failures up to maxAttempts, then flags.
export async function ensure(req) {
  const idx = loadIndex();
  const id = idFor(req);
  const hit = idx.assets[id];
  const style = loadStyle();
  if (hit && hit.status !== "rejected" && hit.styleVersion === style.styleVersion) return { entry: hit, generated: false };
  const max = loadConfig().maxAttempts ?? 3;
  let e = hit && hit.styleVersion === style.styleVersion ? hit : undefined;
  if (e?.status === "flagged") return { entry: e, generated: false };
  do {
    e = await attempt(req, e, idx, e?.reason);
  } while (e.status === "rejected" && e.attempts < max);
  if (e.status === "rejected") flag(e, idx);
  saveIndex(idx);
  return { entry: e, generated: true };
}

// Verdict from the reviewer subagent (or the owner).
// Pattern support: "character/nib__face__happy__*" reviews every matching asset waiting for review.
export function matchIds(pattern, status = "pending_review") {
  const idx = loadIndex();
  if (!pattern.includes("*")) return [pattern];
  const re = new RegExp("^" + pattern.split("*").map((p) => p.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$");
  return Object.values(idx.assets).filter((a) => re.test(a.id) && (!status || a.status === status)).map((a) => a.id);
}

export async function review(id, verdict, reason) {
  const idx = loadIndex();
  const e = idx.assets[id];
  if (!e) throw new Error(`No asset ${id}`);
  const now = new Date().toISOString();
  e.history.push({ attempt: e.attempts, at: now, review: verdict, reason: reason ?? null });
  if (verdict === "approve") {
    e.status = "approved";
    e.reason = null;
    saveIndex(idx);
    return e;
  }
  if (!reason) throw new Error("A rejection needs a reason.");
  e.reason = "review: " + reason;
  const max = loadConfig().maxAttempts ?? 3;
  // A deterministic provider would return the same picture, so flag at once instead of burning retries.
  // After fixing the generator code: npm run art -- reset <id>, then prepare again.
  if (e.attempts >= max || getProvider().provider.deterministic) {
    if (getProvider().provider.deterministic) e.reason += " [deterministic provider: fix the generator, then `npm run art -- reset " + e.id + "`]";
    flag(e, idx);
    saveIndex(idx);
    return e;
  }
  let cur = await attempt(e.request, e, idx, reason);
  while (cur.status === "rejected" && cur.attempts < max) cur = await attempt(e.request, cur, idx, cur.reason);
  if (cur.status === "rejected") flag(cur, idx);
  saveIndex(idx);
  return cur;
}

// Forget an asset (after a generator fix) so the next prepare/ensure generates it fresh.
export function reset(id) {
  const idx = loadIndex();
  const e = idx.assets[id];
  if (!e) throw new Error(`No asset ${id}`);
  for (const f of [path.join("assets", e.file), e.preview]) if (f && fs.existsSync(f)) fs.rmSync(f);
  delete idx.assets[id];
  saveIndex(idx);
  if (fs.existsSync(FLAGGED)) fs.writeFileSync(FLAGGED, fs.readFileSync(FLAGGED, "utf8").split("\n").filter((l) => !l.startsWith(`- **${id}**`)).join("\n"));
}

export function queue() {
  return search({ status: "pending_review" });
}
