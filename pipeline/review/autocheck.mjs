// Automated first-pass review. Runs on every new image BEFORE the reviewer subagent sees it.
// Renders a PNG preview with resvg (zero cost) and measures it. The subagent then checks what
// pixels can't: on-model look, anatomy (fingers, limbs), composition, style-bible fit.
import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const PREVIEW_HEIGHT = { character: 640, prop: 400, icon: 300, bg: 540 };
// (face layers render at the character height; the viewBox keeps them proportionate)

export function renderPreview(svg, kind, outFile) {
  const r = new Resvg(svg, { fitTo: { mode: "height", value: PREVIEW_HEIGHT[kind] ?? 500 }, background: "rgba(0,0,0,0)" });
  const img = r.render();
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, img.asPng());
  return { width: img.width, height: img.height, pixels: img.pixels }; // RGBA
}

const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

export function autocheck({ svg, kind, meta, style, previewFile, req = {} }) {
  const isFace = kind === "character" && req.part === "face";
  const checks = [];
  const add = (name, pass, detail) => checks.push({ name, pass, detail });

  // 1. renders at all
  let px;
  try {
    px = renderPreview(svg, kind, previewFile);
    add("renders", true, `${px.width}x${px.height} preview`);
  } catch (e) {
    add("renders", false, String(e.message || e));
    return { pass: false, checks };
  }
  const { width: W, height: H, pixels } = px;
  const A = (x, y) => pixels[(y * W + x) * 4 + 3];
  const RGB = (x, y) => { const i = (y * W + x) * 4; return [pixels[i], pixels[i + 1], pixels[i + 2]]; };

  // 2. no stray text
  add("no text elements", !/<text[\s>]/i.test(svg), /<text[\s>]/i.test(svg) ? "contains <text>" : "none");

  if (kind === "bg" && meta?.layer === "fg") {
    // 3a. foreground layer (asset-spec §2.3): transparent except foreground items, which stay low or at the sides
    let centreOpaque = 0, opaque = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (A(x, y) <= 10) continue;
      opaque++;
      if (y < H * 0.55 && x > W * 0.2 && x < W * 0.8) centreOpaque++;
    }
    add("fg: clear above 55 % in the centre band", centreOpaque === 0, `${centreOpaque} opaque px in the centre band above 55 %`);
    add("fg: covers <= 25 % of the frame", opaque / (W * H) <= 0.25, `${((opaque / (W * H)) * 100).toFixed(1)} % covered`);
    const fgObjs = (svg.match(/data-layer="foreground"/g) ?? []).length;
    add("fg: >= 2 foreground objects", fgObjs >= 2, `${fgObjs} tagged foreground objects`);
    add("16:9", Math.abs(W / H - 16 / 9) < 0.01, `${W}x${H}`);
    return { pass: checks.every((c) => c.pass), checks };
  }
  if (kind === "bg") {
    // 3b. background plates are opaque and 16:9; real rooms carry the detail the owner asked for (2026-12-08)
    let transparent = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 250) transparent++;
    add("opaque plate", transparent === 0, `${transparent} non-opaque px`);
    add("16:9", Math.abs(W / H - 16 / 9) < 0.01, `${W}x${H}`);
    if (!meta?.abstract) {
      const wall = (svg.match(/data-layer="wall"/g) ?? []).length, furn = (svg.match(/data-layer="furniture"/g) ?? []).length;
      const fgN = (meta?.objects ?? []).filter((o) => o.layer === "foreground").length;
      add(">= 12 objects in 3 depth layers", wall >= 4 && furn >= 4 && fgN >= 2 && wall + furn + fgN >= 12, `wall ${wall}, furniture ${furn}, foreground ${fgN} (meta)`);
      add("floor/wall texture", /data-texture=/.test(svg), (svg.match(/data-texture="([^"]+)"/g) ?? []).join(" ") || "none");
      add("window or light source", /data-light=/.test(svg), (svg.match(/data-light="([^"]+)"/g) ?? []).join(" ") || "none");
      const cams = meta?.cams ?? {};
      const camOk = ["wide", "medium", "close"].every((c) => cams[c] && Math.abs(cams[c].w / cams[c].h - 16 / 9) < 0.01 && cams[c].x >= 0 && cams[c].y >= 0 && cams[c].x + cams[c].w <= 1920.5 && cams[c].y + cams[c].h <= 1080.5);
      add("3 cameras, 16:9, inside the room", camOk, JSON.stringify(cams));
    }
    return { pass: checks.every((c) => c.pass), checks };
  }
  if (isFace) {
    const corners = [A(0, 0), A(W - 1, 0), A(0, H - 1), A(W - 1, H - 1)];
    add("transparent background", corners.every((a) => a === 0), `corner alpha ${corners.join(",")}`);
    return { pass: checks.every((c) => c.pass), checks };
  }

  // 3. transparent background (corners) and not clipped (nothing opaque on the border)
  const corners = [A(0, 0), A(W - 1, 0), A(0, H - 1), A(W - 1, H - 1)];
  add("transparent background", corners.every((a) => a === 0), `corner alpha ${corners.join(",")}`);
  let border = 0;
  for (let x = 0; x < W; x++) { if (A(x, 0) > 10) border++; if (A(x, H - 1) > 10) border++; }
  for (let y = 0; y < H; y++) { if (A(0, y) > 10) border++; if (A(W - 1, y) > 10) border++; }
  if (kind !== "icon") add("not clipped at edges", border === 0, `${border} opaque border px`);

  if (kind === "icon") return { pass: checks.every((c) => c.pass), checks }; // badge icons keep Twemoji's own look
  // 4. outline: the silhouette boundary must be dark ink
  let boundary = 0, darkBoundary = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (A(x, y) < 200) continue;
    if (A(x - 1, y) < 20 || A(x + 1, y) < 20 || A(x, y - 1) < 20 || A(x, y + 1) < 20) {
      boundary++;
      if (luma(...RGB(x, y)) < 90) darkBoundary++;
    }
  }
  const ratio = boundary ? darkBoundary / boundary : 0;
  add("thick dark outline on silhouette", ratio >= 0.8, `${(ratio * 100).toFixed(0)}% of boundary px are ink`);

  if (kind === "character") {
    // 5. outline weight = headRatio x head height (style.json)
    const want = meta.headHeight * style.outline.headRatio;
    const widths = [...svg.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => +m[1]);
    const main = widths.filter((w) => Math.abs(w - want) < 0.01).length;
    add("outline weight matches style", Math.abs(meta.outline - want) < 0.05 && main >= 6, `outline ${meta.outline} vs ${want.toFixed(2)} (${main} strokes at house width)`);
    // 6. palette lock: every colour used must be in the character palette
    const used = new Set([...svg.matchAll(/(?:fill|stroke)="(#[0-9A-Fa-f]{6})"/g)].map((m) => m[1].toUpperCase()));
    const allowed = new Set(meta.palette.map((c) => c.toUpperCase()));
    const off = [...used].filter((c) => !allowed.has(c));
    add("palette locked", off.length === 0, off.length ? `off-palette: ${off.join(", ")}` : `${used.size} colours, all on palette`);
    // 7. on the shared baseline: lowest opaque row should sit at the foot line (grounded poses only)
    if (meta.grounded === false) return { pass: checks.every((c) => c.pass), checks };
    let lowest = 0;
    for (let y = H - 1; y >= 0 && !lowest; y--) for (let x = 0; x < W; x++) if (A(x, y) > 128) { lowest = y; break; }
    const footPx = ((meta.footY - meta.viewBox.y) / meta.viewBox.h) * H;
    add("feet on shared baseline", Math.abs(lowest - footPx) <= H * 0.012, `lowest px ${lowest}, baseline ${footPx.toFixed(0)}`);
  }
  return { pass: checks.every((c) => c.pass), checks };
}
