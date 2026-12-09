// Contact sheets of the review queue, one sheet per kind, every cell labelled with its asset id.
// Bodies are shown with a neutral face composited (as they appear on screen); faces on a plain head;
// rooms as wide (bg + fg), medium and close cameras; fg layers over their bg plate.
import fs from "node:fs";
import path from "node:path";
import { grid, write, setOut, inner, vb, composeNib, style } from "./preview.mjs";
import * as nib from "./providers/procedural/nib.mjs";
import * as R from "./providers/procedural/rooms.mjs";

const OUT = "assets/library/preview/sheets";
const read = (e) => fs.readFileSync(path.join("assets", e.file), "utf8");

export async function queueSheets(entries) {
  setOut(OUT);
  for (const f of fs.readdirSync(OUT)) if (f.startsWith("queue_")) fs.rmSync(path.join(OUT, f));
  const files = [];
  const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
  const by = (pred) => entries.filter(pred);
  const V = nib.VIEWBOX, vbs = `${V.x} ${V.y} ${V.w} ${V.h}`;

  const bodies = by((e) => e.kind === "character" && e.request.part === "body");
  chunk(bodies, 40).forEach((c, i) => {
    const cells = c.map((e) => ({ viewBox: vbs, body: composeNib(nib, e.request.pose, "neutral", { debug: false }), label: e.id.replace("character/nib__body__", "body ") }));
    files.push(write(`queue_bodies_${i + 1}.png`, grid(cells, { cols: 8, cw: 300, ch: 300, title: `Nib bodies (shown with the neutral face) ${i + 1}` }), 2400) ?? path.resolve(OUT, `queue_bodies_${i + 1}.png`));
  });

  const faces = by((e) => e.kind === "character" && e.request.part === "face");
  const F = nib.FACE_VIEWBOX, fvb = `${F.x} ${F.y} ${F.w} ${F.h}`;
  const head = (view) => {
    const pose = view === "side" ? "side" : "stand";
    const m = nib.poseMeta(pose);
    const { svg } = nib.nibBodySvg({ pose, style });
    return `<g transform="translate(0 100) translate(${-m.head.x} ${-m.head.y})">${inner(svg)}</g>`;
  };
  chunk(faces, 80).forEach((c, i) => {
    const cells = c.map((e) => {
      const svg = read(e);
      return { viewBox: fvb, body: head(e.request.view) + `<svg x="${F.x}" y="${F.y}" width="${F.w}" height="${F.h}" viewBox="${vb(svg)}" overflow="visible">${inner(svg)}</svg>`, label: e.id.replace("character/nib__face__", "").replaceAll("__", " ") };
    });
    files.push(path.resolve(OUT, `queue_faces_${i + 1}.png`));
    write(`queue_faces_${i + 1}.png`, grid(cells, { cols: 8, cw: 260, ch: 300, title: `Nib faces ${i + 1} (face  view  eyes  mouth)` }), 2080);
  });

  const bgs = by((e) => e.kind === "bg");
  const cells = [];
  for (const e of bgs) {
    const { room, variant, layer } = e.request;
    const bg = R.roomSvg({ room, variant, layer: "bg", style });
    let fg = null;
    try { fg = R.roomSvg({ room, variant, layer: "fg", style }); } catch {}
    if (layer === "fg") {
      cells.push({ viewBox: "0 0 1920 1080", body: `<g opacity="0.35">${inner(bg.svg)}</g>` + inner(read(e)), label: `${e.id} (over faded bg)`, bg: "#FFF" });
      continue;
    }
    const both = inner(read(e)) + (fg ? inner(fg.svg) : "");
    const m = e.meta ?? bg.meta;
    cells.push({ viewBox: "0 0 1920 1080", body: both, label: `${e.id} wide`, bg: "#FFF" });
    for (const cam of ["medium", "close"]) if (m.cams?.[cam]) { const r = m.cams[cam]; cells.push({ viewBox: `${r.x} ${r.y} ${r.w} ${r.h}`, body: both, label: `${e.id} ${cam}`, bg: "#FFF" }); }
  }
  chunk(cells, 24).forEach((c, i) => {
    files.push(path.resolve(OUT, `queue_rooms_${i + 1}.png`));
    write(`queue_rooms_${i + 1}.png`, grid(c, { cols: 3, cw: 800, ch: 450, title: `Backgrounds ${i + 1}` }), 2400);
  });

  const props = by((e) => e.kind === "prop" || e.kind === "icon");
  chunk(props, 96).forEach((c, i) => {
    const pc = c.map((e) => { const svg = read(e); return { viewBox: vb(svg), body: inner(svg), label: e.id }; });
    files.push(path.resolve(OUT, `queue_props_${i + 1}.png`));
    write(`queue_props_${i + 1}.png`, grid(pc, { cols: 12, cw: 200, ch: 200, title: `Props and icons ${i + 1}` }), 2400);
  });
  return [...new Set(files.filter(Boolean))];
}
