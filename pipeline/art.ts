// Art pipeline CLI.  npm run art -- <command>
//   search [kind=character] [part=body] [pose=wave] [face=happy] [setting=office] [prop=coffee] [status=approved]
//   ensure character pose=wave | ensure character face=happy [view=side] | ensure prop coffee [variant=b] | ensure bg office [variant=night] [layer=fg]
//   stale [--reset]                  list (and reset) assets whose generator output changed
//   prepare-all                      generate the whole library (every pose, face frame, room, prop variant) for review
//   prepare videos/<id>/video.json   ensure every asset the video needs (search first), print the review queue
//   queue                            assets waiting for the reviewer subagent (with preview paths)
//   review <id|pattern*> approve | review <id|pattern*> reject "<reason>"
//   sheets                           contact sheets of the review queue, labelled with ids
//   reset <id>...                    forget assets after a generator fix (next prepare regenerates)
//   flagged                          assets that failed 3 times (owner decides)
//   sheet                            rebuild the Nib reference sheet in assets/style/
import fs from "node:fs";
import path from "node:path";
import { ensure, search, queue, review, reset, loadIndex, matchIds } from "./library.mjs";
import { assetRequests } from "./art/ids.mjs";
import { POSES, FACES, CYCLES } from "./art/providers/procedural/nib.mjs";
import { ROOMS } from "./art/providers/procedural/rooms.mjs";
import { CATALOG } from "./art/providers/procedural/props.mjs";
import { faceRequests } from "./art/ids.mjs";
import { queueSheets } from "./art/sheets.mjs";
import { parseVideo } from "../src/schema";

const [cmd, ...rest] = process.argv.slice(2);
// key=value options are single tokens like `only=nap-*`; anything else (e.g. a review reason containing "=") is positional
const isKv = (a: string) => /^[A-Za-z_]+=\S*$/.test(a);
const kv = Object.fromEntries(rest.filter(isKv).map((a) => a.split(/=(.*)/s).slice(0, 2)));
const pos = rest.filter((a) => !isKv(a));
const abs = (p: string) => path.resolve(p);

function line(e: any) {
  return `${e.status.padEnd(15)} ${e.id.padEnd(44)} ${e.status === "pending_review" || e.status === "flagged" ? abs(e.preview) : ""}${e.reason ? `  (${e.reason})` : ""}`;
}

async function main() {
  switch (cmd) {
    case "search": {
      const r = search(kv);
      console.log(r.length ? r.map(line).join("\n") : "no match");
      break;
    }
    case "ensure": {
      const kind = pos[0];
      const req: any =
        kind === "character"
          ? kv.face ? { kind, part: "face", face: kv.face, view: kv.view ?? "front", eyes: kv.eyes ?? "open", mouth: kv.mouth ?? "rest" } : { kind, part: "body", pose: kv.pose }
          : kind === "bg" ? { kind, room: pos[1] ?? kv.room, variant: kv.variant ?? "day", layer: kv.layer ?? "bg" }
          : { kind, name: pos[1] ?? kv.name, variant: kv.variant ?? "a" };
      const { entry, generated } = await ensure(req);
      console.log(`${generated ? "generated" : "found in library"}: ${line(entry)}`);
      break;
    }
    case "prepare": {
      const file = pos[0];
      if (!file) throw new Error("usage: prepare videos/<id>/video.json");
      const video = parseVideo(JSON.parse(fs.readFileSync(file, "utf8")));
      const reqs = assetRequests(video);
      let made = 0, found = 0;
      for (const r of reqs) {
        const { generated } = await ensure(r);
        generated ? made++ : found++;
      }
      console.log(`${reqs.length} assets needed: ${found} found in library, ${made} generated.`);
      const q = queue();
      const flagged = search({ status: "flagged" });
      if (q.length) console.log(`\nWaiting for the asset-reviewer subagent (${q.length}):\n` + q.map(line).join("\n"));
      if (flagged.length) console.log(`\nFLAGGED for owner (${flagged.length}):\n` + flagged.map(line).join("\n"));
      if (!q.length && !flagged.length) console.log("All assets approved.");
      break;
    }
    case "sheets": {
      // Contact sheets of everything waiting for review, labelled with asset ids (for the asset-reviewer subagent).
      const files = await queueSheets(queue());
      console.log(files.length ? files.join("\n") : "review queue empty");
      break;
    }
    case "prepare-all": {
      // Every library asset: all poses (+ cycle frames), every face frame, every room/variant/layer, every prop variant.
      const reqs: any[] = [];
      for (const pose of [...POSES, ...Object.values(CYCLES as Record<string, string>)]) reqs.push({ kind: "character", part: "body", pose });
      for (const face of FACES) reqs.push(...faceRequests(face));
      for (const [room, d] of Object.entries<any>(ROOMS)) for (const variant of d.variants ?? ["day"]) { reqs.push({ kind: "bg", room, variant, layer: "bg" }); if (!d.abstract) reqs.push({ kind: "bg", room, variant, layer: "fg" }); }
      for (const name of Object.keys(CATALOG)) for (const variant of ["a", "b"]) reqs.push({ kind: "prop", name, variant });
      let made = 0;
      for (const r of reqs) if ((await ensure(r)).generated) made++;
      console.log(`${reqs.length} library assets: ${made} generated, ${reqs.length - made} already in the library. Queue: ${queue().length}. Flagged: ${search({ status: "flagged" }).length}.`);
      break;
    }
    case "stale": {
      // Assets whose generator output changed since they were made (after a generator fix). --reset sends them back
      // through generation + autocheck + review; flagged ones are included (a fix is exactly what they wait for).
      const { getProvider, loadStyle, loadConfig } = await import("./art/providers/index.mjs");
      const cfg = loadConfig();
      const { provider, providerCfg } = getProvider(cfg);
      const style = loadStyle();
      const idx = loadIndex();
      const stale: string[] = [];
      for (const e of Object.values<any>(idx.assets)) {
        if (!e.request) continue;
        const file = `assets/library/${e.id}.svg`;
        if (!fs.existsSync(file)) { stale.push(e.id); continue; }
        let out: any;
        try { out = await provider.generate({ ...e.request, attempt: e.attempts ?? 1 }, { style, cfg: providerCfg }); } catch { continue; }
        if (out.svg && out.svg !== fs.readFileSync(file, "utf8")) stale.push(e.id);
      }
      for (const id of stale) console.log(`stale  ${id}  (${idx.assets[id].status})`);
      if (process.argv.includes("--reset")) for (const id of stale) reset(id);
      console.log(`${stale.length} stale asset(s)${process.argv.includes("--reset") ? " reset; run prepare-all to regenerate" : "; add --reset to regenerate them"}`);
      break;
    }
    case "queue": {
      const q = queue();
      console.log(q.length ? q.map(line).join("\n") : "review queue empty");
      break;
    }
    case "review": {
      const [id, verdict, ...why] = pos;
      if (!id || !["approve", "reject"].includes(verdict)) throw new Error('usage: review <id|pattern*> approve | review <id|pattern*> reject "<reason>"');
      const ids = matchIds(id);
      if (!ids.length) throw new Error(`nothing waiting for review matches ${id}`);
      for (const one of ids) console.log(line(await review(one, verdict, why.join(" ") || undefined)));
      break;
    }
    case "reset": {
      if (!pos.length) throw new Error("usage: reset <id> [<id> ...]");
      for (const id of pos) { reset(id); console.log(`reset ${id}`); }
      break;
    }
    case "flagged": {
      const f = search({ status: "flagged" });
      console.log(f.length ? f.map(line).join("\n") : "nothing flagged");
      break;
    }
    case "stats": {
      const idx = loadIndex();
      const by: Record<string, number> = {};
      for (const a of Object.values<any>(idx.assets)) by[`${a.kind}:${a.status}`] = (by[`${a.kind}:${a.status}`] ?? 0) + 1;
      console.log(by);
      break;
    }
    case "sheet": {
      // Reference sheet: every pose (neutral face) and every face, written to assets/style/.
      const { execFileSync } = await import("node:child_process");
      execFileSync("node", ["pipeline/art/preview.mjs", "nib", "assets/style/sheet"], { stdio: "inherit" });
      fs.copyFileSync("assets/style/sheet/nib_poses.png", "assets/style/nib-reference-sheet.png");
      console.log(`reference sheet: ${POSES.length} poses, ${FACES.length} faces -> assets/style/nib-reference-sheet.png (+ assets/style/sheet/)`);
      break;
    }
    default:
      console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(0, 9).join("\n"));
      process.exit(cmd ? 1 : 0);
  }
}

main().catch((e) => {
  console.error(`ERROR: ${e.message}`);
  process.exit(1);
});
