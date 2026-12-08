// Contact sheets straight from the generators (no library, no approval): for building and eyeballing art.
//   node pipeline/art/preview.mjs nib   [outDir]   every pose with a neutral face, every face front/side/blink/talk, a mixed sample
//   node pipeline/art/preview.mjs rooms [outDir]   every room/variant: wide shot with the fg layer + the three cameras
//   node pipeline/art/preview.mjs props [outDir]   every prop, variant a and b side by side
// Default outDir: assets/library/preview/sheets
import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { pathToFileURL } from "node:url";

const style = JSON.parse(fs.readFileSync("assets/style/style.json", "utf8"));
const cfg = JSON.parse(fs.readFileSync("config/art.json", "utf8")).providers.procedural;
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
const [what, outArg] = isMain ? process.argv.slice(2) : [];
let OUT = outArg ?? "assets/library/preview/sheets";
export const setOut = (d) => { OUT = d; fs.mkdirSync(OUT, { recursive: true }); };
setOut(OUT);

export const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
export const vb = (svg) => svg.match(/viewBox="([^"]+)"/)[1];
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
export function write(name, svg, width) {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: true }, background: "#FFFFFF" }).render().asPng();
  fs.writeFileSync(path.join(OUT, name), png);
  console.log(path.resolve(OUT, name));
}
// Grid of cells; each cell: nested svg + label under it.
export function grid(cells, { cols, cw, ch, label = 40, bg = "#FFFFFF", title = "" }) {
  const rows = Math.ceil(cells.length / cols);
  const W = cols * cw, H = rows * (ch + label) + 70;
  let body = `<rect width="${W}" height="${H}" fill="${bg}"/><text x="20" y="48" font-family="sans-serif" font-size="36" font-weight="700" fill="#141414">${esc(title)}</text>`;
  cells.forEach((c, i) => {
    const x = (i % cols) * cw, y = 70 + Math.floor(i / cols) * (ch + label);
    body += `<rect x="${x + 4}" y="${y + 4}" width="${cw - 8}" height="${ch - 8}" fill="${c.bg ?? "#FFE9A8"}" stroke="#DDD"/>`;
    body += `<svg x="${x + 6}" y="${y + 6}" width="${cw - 12}" height="${ch - 12}" viewBox="${c.viewBox}" preserveAspectRatio="xMidYMid meet">${c.body}</svg>`;
    body += `<text x="${x + cw / 2}" y="${y + ch + 28}" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#333">${esc(c.label)}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
}

// Body with a face composited at meta.head (same maths Remotion uses).
export function composeNib(nib, pose, face, { eyes = "open", mouth = "rest", debug = true } = {}) {
  const { svg, meta } = nib.nibBodySvg({ pose, style });
  let out = inner(svg);
  const h = meta.head;
  if (h.view !== "back") {
    const f = nib.nibFaceSvg({ face, view: h.view === "side" ? "side" : "front", eyes, mouth, style });
    const F = nib.FACE_VIEWBOX;
    out += `<g transform="translate(${h.x} ${h.y}) rotate(${h.rot}) scale(${h.scale}) translate(0 -100)"><svg x="${F.x}" y="${F.y}" width="${F.w}" height="${F.h}" viewBox="${vb(f.svg)}" overflow="visible">${inner(f.svg)}</svg></g>`;
  }
  if (!debug) return out;
  // hand anchors as small rings, bbox as a thin box (debug overlay)
  for (const k of ["l", "r", "both"]) if (meta.hands?.[k]) out += `<circle cx="${meta.hands[k][0]}" cy="${meta.hands[k][1]}" r="10" fill="none" stroke="#E8231A" stroke-width="4"/>`;
  const [x0, y0, x1, y1] = meta.bbox;
  out += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="#2F6FDE" stroke-width="2" stroke-dasharray="8 6"/>`;
  out += `<line x1="${nib.VIEWBOX.x}" x2="${nib.VIEWBOX.x + nib.VIEWBOX.w}" y1="${nib.FOOT_Y}" y2="${nib.FOOT_Y}" stroke="#3FAE6A" stroke-width="2"/>`;
  return out;
}

export { style };
async function main() {
  if (what === "nib") {
    const nib = await import("./providers/procedural/nib.mjs");
    const V = nib.VIEWBOX, vbs = `${V.x} ${V.y} ${V.w} ${V.h}`;
    const poses = [...nib.POSES, ...Object.values(nib.CYCLES ?? {})];
    write("nib_poses.png", grid(poses.map((p) => ({ viewBox: vbs, body: composeNib(nib, p, "neutral"), label: p })), { cols: 8, cw: 300, ch: 300, title: `Nib poses (${nib.POSES.length} + cycles), neutral face. Red rings = hand anchors, blue = bbox, green = FOOT_Y` }), 2400);
    const F = nib.FACE_VIEWBOX, fvb = `${F.x} ${F.y} ${F.w} ${F.h}`;
    const headOnly = (face, view, eyes, mouth) => {
      const { svg } = nib.nibBodySvg({ pose: view === "side" ? "side" : "stand", style });
      const m = nib.poseMeta(view === "side" ? "side" : "stand");
      const f = nib.nibFaceSvg({ face, view, eyes, mouth, style });
      // crop the body to the head area, face on top
      return `<g transform="translate(0 100) translate(${-m.head.x} ${-m.head.y})">${inner(svg)}</g><svg x="${F.x}" y="${F.y}" width="${F.w}" height="${F.h}" viewBox="${vb(f.svg)}" overflow="visible">${inner(f.svg)}</svg>`;
    };
    const faceCells = [];
    for (const face of nib.FACES)
      for (const [view, eyes, mouth] of [["front", "open", "rest"], ["front", "closed", "rest"], ["front", "open", "open"], ["side", "open", "rest"], ["side", "open", "open"]])
        faceCells.push({ viewBox: fvb, body: headOnly(face, view, eyes, mouth), label: `${face} ${view}${eyes === "closed" ? " blink" : ""}${mouth === "open" ? " talk" : ""}` });
    write("nib_faces.png", grid(faceCells, { cols: 10, cw: 220, ch: 260, title: `Nib faces (${nib.FACES.length}): front, blink, talk, side, side talk` }), 2200);
    const mix = [["wave", "happy"], ["facepalm", "tired"], ["run", "scared"], ["sit_chair", "smug"], ["drink", "excited"], ["point_up", "confused"], ["shiver", "worried"], ["fall", "shocked"], ["side", "angry"], ["sleep", "sleeping"], ["yawn", "yawning"], ["peek", "laugh"]];
    write("nib_mix.png", grid(mix.map(([p, f]) => ({ viewBox: vbs, body: composeNib(nib, p, f), label: `${p} + ${f}` })), { cols: 6, cw: 320, ch: 320, title: "Poses x faces combined freely" }), 1920);
  } else if (what === "rooms") {
    const R = await import("./providers/procedural/rooms.mjs");
    const cells = [];
    for (const [room, def] of Object.entries(R.ROOMS))
      for (const variant of def.variants ?? ["day"]) {
        const bg = R.roomSvg({ room, variant, layer: "bg", style });
        let fg = null;
        try { fg = R.roomSvg({ room, variant, layer: "fg", style }); } catch {}
        const both = inner(bg.svg) + (fg ? inner(fg.svg) : "");
        const m = bg.meta;
        const n = m.objects?.length ?? 0;
        // character-size guide: a 0.6H tall figure standing at floorY, centred
        const guide = m.abstract ? "" : `<rect x="${960 - 140}" y="${m.floorY * 1080 - 648}" width="280" height="648" fill="none" stroke="#E8231A" stroke-width="6" stroke-dasharray="20 12"/>`;
        cells.push({ viewBox: "0 0 1920 1080", body: both + guide, label: `${room}@${variant} wide (${n} obj)`, bg: "#FFF" });
        for (const cam of ["medium", "close"]) {
          const c = m.cams?.[cam];
          if (c) cells.push({ viewBox: `${c.x} ${c.y} ${c.w} ${c.h}`, body: both, label: `${room}@${variant} ${cam}`, bg: "#FFF" });
        }
      }
    write("rooms.png", grid(cells, { cols: 6, cw: 480, ch: 270, title: "Rooms: wide (+ red 60% character guide), medium, close" }), 2880);
  } else if (what === "props") {
    const P = await import("./providers/procedural/props.mjs");
    const cells = [];
    for (const name of Object.keys(P.CATALOG))
      for (const variant of ["a", "b"]) {
        const { svg } = await P.propSvg({ name, variant, style, cfg });
        cells.push({ viewBox: vb(svg), body: inner(svg), label: `${name} ${variant}` });
      }
    write("props.png", grid(cells, { cols: 12, cw: 200, ch: 200, title: `Props (${Object.keys(P.CATALOG).length} x 2 variants)` }), 2400);
  } else {
    console.log("usage: node pipeline/art/preview.mjs nib|rooms|props [outDir]");
    process.exit(1);
  }
}
if (isMain) main().catch((e) => { console.error(e); process.exit(1); });
