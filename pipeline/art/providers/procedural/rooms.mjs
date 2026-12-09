// Rooms v2: full-frame background plates (1920x1080) drawn flat with the house outline (docs/asset-spec.md §2).
// Every non-abstract room has >= 12 tagged objects in three depth layers (wall, furniture, foreground),
// a textured wall/floor split, a window or light source, and three 16:9 cameras (wide, medium, close).
// The "fg" layer holds only the foreground items, which Remotion draws IN FRONT of the character.
// No Node imports: Remotion imports roomMeta() in the browser.
//
// Tags for the automatic check: <g data-obj="name" data-layer="wall|furniture|foreground">,
// <g data-texture="floorboards">, <g data-light="window">.
// Layout rules: furniture stays out of x 640-1286 / y 270-950 (the character zone), nothing tagged sits above y=250
// (the chapter title and badge live there), fg items stay in the bottom 30 % or the far left/right 20 %.

const W = 1920, H = 1080;
const K = "#141414";
const SW = 8;

// ---------- colour handling: night mode tints every fill towards a cool dark blue ----------
// A fill written as "!#RRGGBB" is "raw": never tinted (lit lamps, the moon, stars, lit windows).
let NIGHT = false;
const NIGHT_TINT = [26, 34, 78];
const NIGHT_MIX = 0.5;
function tone(c) {
  if (!c || c === "none") return "none";
  if (c[0] === "!") return c.slice(1);
  if (!NIGHT || c[0] !== "#") return c;
  const v = parseInt(c.slice(1), 16);
  const rgb = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x, i) => Math.round(x * (1 - NIGHT_MIX) + NIGHT_TINT[i] * NIGHT_MIX));
  return "#" + rgb.map((x) => x.toString(16).padStart(2, "0")).join("");
}
const n = (v) => Math.round(v * 10) / 10;
const strokeAttr = (sw) => (sw ? `stroke="${K}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"` : `stroke="none"`);

// ---------- primitives (outlined in ink unless sw = 0) ----------
const R = (x, y, w, h, f, rx = 0, sw = SW) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${tone(f)}" ${strokeAttr(sw)}/>`;
const P = (d, f, sw = SW) => `<path d="${d}" fill="${tone(f)}" ${strokeAttr(sw)}/>`;
const C = (cx, cy, r, f, sw = SW) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${tone(f)}" ${strokeAttr(sw)}/>`;
const E = (cx, cy, rx, ry, f, sw = SW) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${tone(f)}" ${strokeAttr(sw)}/>`;
// detail stroke (no fill): thin darker lines for texture, grain, folds
const Ln = (d, col = K, w = 4) => `<path d="${d}" fill="none" stroke="${tone(col)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// flat light glow (night lamps): a lighter flat shape, never a gradient
// Glows are collected and drawn just before (behind) the next tagged object, outside its data-obj group:
// a light patch is not part of the object's footprint.
let GLOWS = [];
const glow = (d, op = 0.3) => { if (NIGHT) GLOWS.push(`<path d="${d}" fill="#FFF0A0" fill-opacity="${op}"/>`); return ""; };
const circlePath = (cx, cy, r) => `M${n(cx - r)},${n(cy)} a${n(r)},${n(r)} 0 1,0 ${n(2 * r)},0 a${n(r)},${n(r)} 0 1,0 ${n(-2 * r)},0Z`;
const star = (x, y, s) => `<path d="M${x},${y - s} Q${x},${y} ${x + s},${y} Q${x},${y} ${x},${y + s} Q${x},${y} ${x - s},${y} Q${x},${y} ${x},${y - s}Z" fill="#FFF3B0"/>`;

// ---------- scene collector ----------
class Scene {
  constructor() { this.bg = []; this.fg = []; this.objects = []; this.textures = []; this.lights = []; }
  add(svg) { this.bg.push(svg); }
  o(name, layer, svg) {
    if (this.objects.some((x) => x.name === name)) throw new Error(`duplicate object name ${name}`);
    this.objects.push({ name, layer });
    const g = `<g data-obj="${name}" data-layer="${layer}">${svg}</g>`;
    const list = layer === "foreground" ? this.fg : this.bg;
    if (GLOWS.length) { list.push(`<g data-glow="1">${GLOWS.join("")}</g>`); GLOWS = []; }
    list.push(g);
  }
  tex(name, svg) {
    if (!this.textures.includes(name)) this.textures.push(name);
    this.bg.push(`<g data-texture="${name}">${svg}</g>`);
  }
}
const lit = (kind, svg) => (kind ? `<g data-light="${kind}">${svg}</g>` : svg);

// ---------- walls, floors, textures ----------
function rowYs(top, first = 30, grow = 1.28) {
  const ys = [];
  let y = top, g = first;
  while (y + g < H + 40) { y += g; ys.push(Math.round(y)); g *= grow; }
  return ys;
}
function wallFill(S, wall) { S.add(`<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="${tone(wall)}"/>`); }
function floorBand(top, fill) {
  return `<rect x="-10" y="${top}" width="${W + 20}" height="${H - top + 10}" fill="${tone(fill)}"/>`;
}
const topLine = (top, w = 8) => `<rect x="-10" y="${top - w / 2}" width="${W + 20}" height="${w}" fill="${K}"/>`;
function skirting(S, wb, h, fill) {
  S.tex("skirting", `<rect x="-10" y="${wb - h}" width="${W + 20}" height="${h}" fill="${tone(fill)}"/>` + topLine(wb - h, 6) + Ln(`M-10,${wb - h + 10} H${W + 10}`, shade(fill), 3));
}
function floorboards(S, top, fill, line) {
  let s = floorBand(top, fill);
  const ys = rowYs(top, 34, 1.3);
  let prev = top;
  ys.forEach((y, i) => {
    s += Ln(`M-10,${y} H${W + 10}`, line, 4);
    const step = 300 + i * 70;
    for (let x = ((i * 137) % step) + 40; x < W; x += step) s += Ln(`M${x},${prev + 3} V${y - 3}`, line, 4);
    prev = y;
  });
  S.tex("floorboards", s + topLine(top));
}
function floorTiles(S, top, fill, alt, line, cols = 12) {
  let s = floorBand(top, fill);
  const ys = [top, ...rowYs(top, 40, 1.3)];
  const cw = W / cols;
  if (alt) for (let r = 0; r < ys.length - 1; r++) for (let c = 0; c < cols; c++) if ((r + c) % 2) s += `<rect x="${n(c * cw)}" y="${ys[r]}" width="${n(cw)}" height="${ys[r + 1] - ys[r]}" fill="${tone(alt)}"/>`;
  for (const y of ys.slice(1)) s += Ln(`M-10,${y} H${W + 10}`, line, 4);
  for (let c = 1; c < cols; c++) {
    const x = c * cw, xb = W / 2 + (x - W / 2) * 1.35; // slight perspective fan
    s += Ln(`M${n(x)},${top} L${n(xb)},${H + 10}`, line, 4);
  }
  S.tex("tiles", s + topLine(top));
}
function carpet(S, top, fill, dot) {
  let s = floorBand(top, fill);
  rowYs(top, 26, 1.22).forEach((y, i) => {
    let d = "";
    for (let x = (i % 2) * 40 + 20; x < W; x += 80) d += `M${x},${y} h16`;
    s += Ln(d, dot, 4);
  });
  S.tex("carpet", s + topLine(top));
}
function rug(S, cx, cy, rx, ry, fill, trim) {
  let s = E(cx, cy, rx, ry, fill, 6) + E(cx, cy, rx - 26, ry - 12, "none", 0) + `<ellipse cx="${cx}" cy="${cy}" rx="${rx - 26}" ry="${ry - 12}" fill="none" stroke="${tone(trim)}" stroke-width="6" stroke-dasharray="18 12"/>`;
  s += E(cx, cy, rx * 0.45, ry * 0.4, trim, 0);
  S.tex("rug", s);
}
function wallTiles(S, x, y, w, h, fill, line, size = 60) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${tone(fill)}"/>`;
  let d = "";
  for (let yy = y + size; yy < y + h; yy += size) d += `M${x},${yy} h${w}`;
  for (let xx = x + size; xx < x + w; xx += size) d += `M${xx},${y} v${h}`;
  s += Ln(d, line, 3) + Ln(`M${x},${y} h${w}`, K, 6);
  S.tex("wall_tiles", s);
}
function bricks(S, x, y, w, h, fill, line, bw = 96, bh = 40) {
  let s = fill ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${tone(fill)}"/>` : "";
  let d = "";
  for (let r = 0, yy = y + bh; yy < y + h; yy += bh, r++) {
    d += `M${x},${yy} h${w}`;
    for (let xx = x + ((r % 2) * bw) / 2 + bw / 2; xx < x + w; xx += bw) d += `M${n(xx)},${yy - bh + 3} v${bh - 6}`;
  }
  s += Ln(d, line, 4);
  S.tex("brick", s);
}
function wallpaper(S, x, y, w, h, line, kind = "stripes") {
  let d = "";
  if (kind === "stripes") for (let xx = x + 30; xx < x + w; xx += 70) d += `M${xx},${y} v${h}`;
  else for (let yy = y + 40, r = 0; yy < y + h; yy += 70, r++) for (let xx = x + 40 + (r % 2) * 35; xx < x + w; xx += 70) d += `M${xx - 6},${yy} h12 M${xx},${yy - 6} v12`;
  S.tex("wallpaper", Ln(d, line, 4));
}
function woodPanel(S, x, y, w, h, fill, line) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${tone(fill)}"/>` + Ln(`M${x},${y} h${w}`, K, 8) + Ln(`M${x},${y + 18} h${w}`, line, 4);
  let d = "";
  for (let xx = x + 60; xx < x + w; xx += 120) d += `M${xx},${y + 30} v${h - 40}`;
  S.tex("wood_panel", s + Ln(d, line, 4));
}
// a slightly darker version of a colour, for texture strokes
function shade(c, k = 0.78) {
  const v = parseInt(c.replace("!", "").slice(1), 16);
  return "#" + [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => Math.round(x * k).toString(16).padStart(2, "0")).join("");
}

// ---------- shared objects ----------
function cloud(cx, cy, s) {
  return E(cx, cy, 46 * s, 17 * s, "#FFFFFF", 0) + C(cx - 16 * s, cy - 10 * s, 19 * s, "#FFFFFF", 0) + C(cx + 12 * s, cy - 15 * s, 24 * s, "#FFFFFF", 0);
}
function moonStars(gx, gy, gw, gh, sky) {
  const r = Math.min(gw, gh) * 0.13, mx = gx + gw * 0.7, my = gy + gh * 0.3;
  let s = `<circle cx="${n(mx)}" cy="${n(my)}" r="${n(r)}" fill="#FFF3B0"/><circle cx="${n(mx + r * 0.45)}" cy="${n(my - r * 0.25)}" r="${n(r * 0.85)}" fill="${sky}"/>`;
  for (const [fx, fy, k] of [[0.18, 0.2, 1], [0.35, 0.42, 0.7], [0.12, 0.55, 0.6], [0.52, 0.16, 0.8], [0.86, 0.6, 0.6], [0.45, 0.62, 0.5]])
    s += star(n(gx + gw * fx), n(gy + gh * fy), n(Math.min(gw, gh) * 0.045 * k + 4));
  return s;
}
const NIGHT_SKY = "#22306A";
// Window with a view. view: sky | hills | city | street. panes: cross | vert | none. blinds: horizontal slats.
function windowObj({ x, y, w, h, frame = "#F6EEDC", panes = "cross", view = "hills", curtains = null, blinds = false, sill = true }) {
  const i = 18, gx = x + i, gy = y + i, gw = w - 2 * i, gh = h - 2 * i;
  let s = "";
  if (curtains) s += Ln(`M${x - 66},${y - 14} H${x + w + 66}`, K, 12) + C(x - 70, y - 14, 10, curtains, 5) + C(x + w + 70, y - 14, 10, curtains, 5);
  s += R(x, y, w, h, frame, 8);
  s += R(gx, gy, gw, gh, NIGHT ? "!" + NIGHT_SKY : "#9ED7F5", 2, 6);
  // view, kept inside the glass
  if (NIGHT) s += moonStars(gx, gy, gw, gh, NIGHT_SKY);
  else s += cloud(gx + gw * 0.28, gy + gh * 0.3, gh / 200) + cloud(gx + gw * 0.75, gy + gh * 0.2, gh / 300);
  const b = gy + gh;
  if (view === "hills") {
    s += P(`M${gx},${b} V${n(gy + gh * 0.74)} Q${n(gx + gw * 0.3)},${n(gy + gh * 0.52)} ${n(gx + gw * 0.55)},${n(gy + gh * 0.72)} Q${n(gx + gw * 0.8)},${n(gy + gh * 0.58)} ${gx + gw},${n(gy + gh * 0.66)} V${b}Z`, "#7DB13A", 5);
    s += C(gx + gw * 0.22, gy + gh * 0.66, gh * 0.07, "#4E8B3A", 4) + Ln(`M${n(gx + gw * 0.22)},${n(gy + gh * 0.73)} v${n(gh * 0.08)}`, "#6C431D", 5);
  } else if (view === "city" || view === "street") {
    const bs = [[0, 0.42, 0.16, "#B8C4D6"], [0.15, 0.6, 0.2, "#9FB0C8"], [0.34, 0.36, 0.18, "#C9B8D6"], [0.5, 0.52, 0.22, "#A9BCCB"], [0.71, 0.3, 0.14, "#D6C2B0"], [0.84, 0.5, 0.16, "#9FB0C8"]];
    for (const [fx, fh, fw, col] of bs) {
      const bx = gx + gw * fx, bw = gw * fw, bh = gh * fh * (view === "street" ? 0.7 : 1), by = b - bh;
      s += R(bx, by, bw, bh, col, 0, 5);
      let d = "";
      for (let yy = by + 18; yy < b - 16; yy += 30) for (let xx = bx + 12; xx < bx + bw - 14; xx += 26) d += `M${n(xx)},${n(yy)} h10`;
      s += Ln(d, NIGHT ? "!#FFD86B" : "#6F86A8", 8);
    }
    if (view === "street") s += R(gx, b - gh * 0.12, gw, gh * 0.12, "#C9C9C9", 0, 5);
  }
  if (blinds) {
    let d = "";
    for (let yy = gy + 14; yy < gy + gh * 0.42; yy += 20) d += `M${gx + 4},${yy} H${gx + gw - 4}`;
    s += Ln(d, K, 16) + Ln(d, "#EFE7D2", 9) + Ln(`M${n(gx + gw * 0.8)},${gy} v${n(gh * 0.55)}`, K, 3);
  }
  const bars = [];
  if (panes === "cross" || panes === "vert") bars.push(`M${n(gx + gw / 2)},${gy} V${gy + gh}`);
  if (panes === "cross") bars.push(`M${gx},${n(gy + gh / 2)} H${gx + gw}`);
  if (bars.length) s += Ln(bars.join(""), K, 22) + Ln(bars.join(""), frame, 10);
  if (sill) s += R(x - 22, y + h - 8, w + 44, 26, frame, 6);
  if (curtains) {
    const cw = w * 0.2, dk = shade(curtains);
    s += P(`M${x - 62},${y - 14} H${n(x + cw)} Q${n(x + cw - 34)},${n(y + h * 0.5)} ${n(x + cw - 6)},${y + h + 34} H${x - 62}Z`, curtains, 7);
    s += P(`M${x + w + 62},${y - 14} H${n(x + w - cw)} Q${n(x + w - cw + 34)},${n(y + h * 0.5)} ${n(x + w - cw + 6)},${y + h + 34} H${x + w + 62}Z`, curtains, 7);
    s += Ln(`M${x - 30},${y + 4} V${y + h + 24} M${x},${y + 4} V${y + h + 24} M${x + w + 30},${y + 4} V${y + h + 24} M${x + w},${y + 4} V${y + h + 24}`, dk, 4);
  }
  return s;
}
// Framed picture; art: mountains | sun | abstract | flower | boat | heart | bean | record
function frame(x, y, w, h, art = "mountains", fc = "#8E5A2B", bgc = "#FFF3D6") {
  let s = R(x, y, w, h, fc, 6) + R(x + 14, y + 14, w - 28, h - 28, bgc, 2, 5);
  const ix = x + 14, iy = y + 14, iw = w - 28, ih = h - 28, cx = ix + iw / 2, cy = iy + ih / 2, m = Math.min(iw, ih);
  if (art === "mountains") s += C(ix + iw * 0.72, iy + ih * 0.3, m * 0.12, "#F2A900", 4) + P(`M${ix + 6},${iy + ih - 6} L${n(ix + iw * 0.35)},${n(iy + ih * 0.35)} L${n(ix + iw * 0.58)},${n(iy + ih * 0.7)} L${n(ix + iw * 0.72)},${n(iy + ih * 0.52)} L${ix + iw - 6},${iy + ih - 6}Z`, "#3FAE6A", 5);
  else if (art === "sun") s += R(ix, cy + ih * 0.12, iw, ih * 0.38, "#2F6FDE", 0, 0) + C(cx, cy + ih * 0.1, m * 0.25, "#FF6320", 5) + R(ix, cy + ih * 0.12, iw, ih * 0.38, "#2F6FDE", 0, 0) + Ln(`M${ix},${n(cy + ih * 0.12)} h${iw} M${n(ix + iw * 0.2)},${n(cy + ih * 0.28)} h${n(iw * 0.25)} M${n(ix + iw * 0.55)},${n(cy + ih * 0.38)} h${n(iw * 0.3)}`, "#FFF3D6", 4);
  else if (art === "abstract") s += C(ix + iw * 0.32, iy + ih * 0.4, m * 0.22, "#E8231A", 5) + R(ix + iw * 0.48, iy + ih * 0.38, iw * 0.36, ih * 0.44, "#2F6FDE", 0, 5) + P(`M${n(ix + iw * 0.15)},${n(iy + ih * 0.88)} L${n(ix + iw * 0.38)},${n(iy + ih * 0.55)} L${n(ix + iw * 0.6)},${n(iy + ih * 0.88)}Z`, "#F2A900", 5);
  else if (art === "flower") s += Ln(`M${n(cx)},${n(iy + ih * 0.9)} V${n(cy)}`, "#3FAE6A", 6) + [0, 72, 144, 216, 288].map((a) => C(cx + Math.cos((a * Math.PI) / 180) * m * 0.16, cy - ih * 0.12 + Math.sin((a * Math.PI) / 180) * m * 0.16, m * 0.11, "#FF007D", 4)).join("") + C(cx, cy - ih * 0.12, m * 0.1, "#F2A900", 4);
  else if (art === "boat") s += R(ix, iy + ih * 0.66, iw, ih * 0.34, "#2F6FDE", 0, 0) + P(`M${n(ix + iw * 0.2)},${n(iy + ih * 0.66)} h${n(iw * 0.6)} l${n(-iw * 0.1)},${n(ih * 0.14)} h${n(-iw * 0.4)}Z`, "#C8643B", 5) + P(`M${n(cx)},${n(iy + ih * 0.62)} V${n(iy + ih * 0.15)} L${n(cx + iw * 0.25)},${n(iy + ih * 0.58)}Z`, "#FFFFFF", 5);
  else if (art === "heart") s += P(`M${n(cx)},${n(cy + m * 0.3)} C${n(cx - m * 0.55)},${n(cy - m * 0.05)} ${n(cx - m * 0.25)},${n(cy - m * 0.45)} ${n(cx)},${n(cy - m * 0.15)} C${n(cx + m * 0.25)},${n(cy - m * 0.45)} ${n(cx + m * 0.55)},${n(cy - m * 0.05)} ${n(cx)},${n(cy + m * 0.3)}Z`, "#E8231A", 5);
  else if (art === "bean") s += E(cx, cy, m * 0.26, m * 0.36, "#6C431D", 5) + Ln(`M${n(cx)},${n(cy - m * 0.3)} Q${n(cx - m * 0.12)},${n(cy)} ${n(cx)},${n(cy + m * 0.3)}`, "#3A2412", 5);
  else if (art === "record") s += C(cx, cy, m * 0.4, "#1F1F24", 5) + C(cx, cy, m * 0.28, "none", 0) + `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(m * 0.28)}" fill="none" stroke="#3B3B48" stroke-width="3"/>` + C(cx, cy, m * 0.13, "#E8231A", 4);
  return s;
}
function clock(cx, cy, r, rim = "#E8231A", face = "#FFF7E3") {
  let s = C(cx, cy, r, rim) + C(cx, cy, r - 13, face, 5);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, r1 = r - 20, r2 = r - (i % 3 === 0 ? 34 : 27);
    s += Ln(`M${n(cx + r1 * Math.sin(a))},${n(cy - r1 * Math.cos(a))} L${n(cx + r2 * Math.sin(a))},${n(cy - r2 * Math.cos(a))}`, K, i % 3 === 0 ? 6 : 4);
  }
  return s + Ln(`M${cx},${cy} L${n(cx + r * 0.4)},${n(cy - r * 0.18)}`, K, 8) + Ln(`M${cx},${cy} L${n(cx - r * 0.1)},${n(cy - r * 0.58)}`, K, 6) + C(cx, cy, 7, K, 0);
}
function shelfPlank(x, y, w, col = "#9E520E") {
  return P(`M${x + 30},${y + 22} l18,34 h-18z`, col, 6) + P(`M${x + w - 30},${y + 22} l-18,34 h18z`, col, 6) + R(x, y, w, 24, col, 4);
}
function books(x, base, specs) {
  let s = "", xx = x;
  for (const [w, h, col, lean] of specs) {
    if (lean) s += `<g transform="rotate(${lean} ${xx} ${base})">${R(xx, base - h, w, h, col, 4, 6)}</g>`;
    else s += R(xx, base - h, w, h, col, 4, 6) + Ln(`M${xx + 6},${base - h + 16} h${w - 12} M${xx + 6},${base - 18} h${w - 12}`, shade(col, 0.7), 4);
    xx += w + (lean ? 14 : 0);
  }
  return s;
}
function jar(x, base, w, h, col, lid = "#8E5A2B") {
  return R(x, base - h, w, h, "#DCEAF2", 14, 6) + R(x + 8, base - h * 0.6, w - 16, h * 0.6 - 8, col, 6, 0) + R(x - 5, base - h - 20, w + 10, 22, lid, 6, 6);
}
function bottle(x, base, h, col, w = 34) {
  const neck = h * 0.38;
  return P(`M${x},${base} V${n(base - h + neck + 10)} Q${x},${n(base - h + neck - 6)} ${x + w * 0.3},${n(base - h + neck - 12)} V${base - h} h${n(w * 0.4)} V${n(base - h + neck - 12)} Q${x + w},${n(base - h + neck - 6)} ${x + w},${n(base - h + neck + 10)} V${base}Z`, col, 6) + R(x + 5, base - h * 0.42, w - 10, h * 0.2, "#FFF3D6", 2, 0);
}
function mug(x, base, col, s = 1) {
  return P(`M${x + 44 * s},${base - 38 * s} q${22 * s},0 ${22 * s},${16 * s} q0,${16 * s} ${-22 * s},${16 * s}`, "none", 7 * s) + R(x, base - 48 * s, 46 * s, 48 * s, col, 8, 6);
}
function pottedPlant(x, base, s = 1, pot = "#C8643B", leaf = "#4E8B3A") {
  const leaves = [[-60, -120], [0, -170], [60, -125], [-95, -60], [95, -65]]
    .map(([dx, dy]) => P(`M${x},${n(base - 70 * s)} Q${n(x + dx * s * 0.3)},${n(base - 50 * s + dy * s * 0.6)} ${n(x + dx * s)},${n(base - 50 * s + dy * s)} Q${n(x + dx * s * 0.8)},${n(base - 50 * s + dy * s * 0.2)} ${x},${n(base - 70 * s)}Z`, leaf, 6)).join("");
  return leaves + P(`M${n(x - 46 * s)},${n(base - 80 * s)} h${n(92 * s)} l${n(-12 * s)},${n(80 * s)} h${n(-68 * s)}z`, pot);
}
function cactus(x, base, s = 1) {
  return P(`M${x - 10 * s},${base - 30 * s} V${base - 100 * s} q${10 * s},${-16 * s} ${20 * s},0 V${base - 30 * s}`, "#3FAE6A", 6) + P(`M${x + 10 * s},${base - 60 * s} h${12 * s} V${base - 82 * s} q${7 * s},${-10 * s} ${14 * s},0 V${base - 50 * s} h${-26 * s}`, "#3FAE6A", 5) + P(`M${x - 24 * s},${base - 34 * s} h${48 * s} l${-6 * s},${34 * s} h${-36 * s}z`, "#E0AAEE", 6);
}
function tableLamp(cx, base, on, shadeCol = "#E0AAEE") {
  const sh = on ? "!#FFE58A" : shadeCol;
  return glow(circlePath(cx, base - 100, 150), 0.28) + E(cx, base - 6, 34, 10, "#3B3B48", 6) + Ln(`M${cx},${base - 8} V${base - 80}`, K, 8) + P(`M${cx - 44},${base - 70} L${cx + 44},${base - 70} L${cx + 28},${base - 132} L${cx - 28},${base - 132}Z`, sh);
}
function floorLamp(cx, base, top, on, shadeCol = "#FFF3D6") {
  const sh = on ? "!#FFE58A" : shadeCol;
  return glow(`M${cx - 60},${top + 90} L${cx + 60},${top + 90} L${cx + 230},${base} L${cx - 230},${base}Z`, 0.22) + glow(circlePath(cx, top + 50, 120), 0.3) + E(cx, base - 8, 56, 14, "#3B3B48") + Ln(`M${cx},${base - 14} V${top + 80}`, K, 10) + P(`M${cx - 70},${top + 90} L${cx + 70},${top + 90} L${cx + 46},${top} L${cx - 46},${top}Z`, sh);
}
function sconce(x, y, on) {
  return glow(circlePath(x, y + 10, 110), 0.3) + R(x - 10, y + 40, 20, 40, "#8E5A2B", 4, 6) + P(`M${x - 36},${y + 44} L${x + 36},${y + 44} L${x + 22},${y - 14} L${x - 22},${y - 14}Z`, on ? "!#FFE58A" : "#FFF3D6");
}
function chairSide(x, base, col = "#C8643B", facing = 1) {
  // simple side-view chair; x = seat front-left
  const bx = facing > 0 ? x : x + 110;
  return R(x, base - 150, 120, 20, col, 6) + R(bx - (facing > 0 ? 0 : 10), base - 330, 18, 200, col, 6) + Ln(`M${x + 12},${base - 132} V${base} M${x + 108},${base - 132} V${base}`, K, 12) + Ln(`M${x + 12},${base - 132} V${base} M${x + 108},${base - 132} V${base}`, col, 4);
}
const cam = (x, y, w) => ({ x, y, w, h: (w * 9) / 16 });

// =====================================================================================
// Rooms. Each draw function fills the Scene and returns { wall, wb, floorY, light, cams }.
// wb = y of the wall/floor line. The character zone (x 640-1286, y 270-950) keeps only wall items behind it.
// =====================================================================================

function kitchen(S, o) {
  // night: a pale blue wall so the tint reads cool, not olive
  const wall = o.wall ?? (NIGHT ? "#A8C4E8" : "#FFD54F"), wb = 850;
  wallFill(S, wall);
  wallTiles(S, 20, 450, 610, wb - 450, "#DDF1F4", "#A9CBD3", 52);
  skirting(S, wb, 26, "#C8643B");
  floorTiles(S, wb, "#F3E3C3", "#E2C894", "#B99A62", 14);
  // wall
  S.o("window", "wall", lit(NIGHT ? null : "window", windowObj({ x: 760, y: 300, w: 400, h: 270, curtains: "#E8231A", view: "hills" })));
  S.o("upper_cabinets", "wall", R(30, 280, 375, 160, "#FFF3D6", 8) + Ln("M217,286 V434", K, 6) + C(195, 410, 9, "#8E5A2B", 5) + C(239, 410, 9, "#8E5A2B", 5) + Ln("M60,300 v110 M374,300 v110", "#E8D9B8", 5));
  S.o("range_hood", "wall", R(492, 280, 66, 140, "#B2B2B2", 4) + P("M440,500 L610,500 L578,420 L472,420Z", "#C9C9C9") + Ln("M462,486 h126", "#8C8C8C", 5));
  S.o("utensil_rail", "wall", Ln("M70,470 H380", K, 10) + Ln("M160,470 v58 M250,470 v40 M330,470 v62", K, 5) +
    E(160, 540, 16, 14, "#B2B2B2", 6) + C(250, 524, 18, "#B2B2B2", 6) + R(318, 532, 24, 34, "#F2A900", 4, 6));
  S.o("clock", "wall", clock(1276, 340, 50, "#2F6FDE"));
  S.o("jar_shelf", "wall", shelfPlank(1630, 470, 260) + jar(1650, 470, 60, 90, "#E8231A") + jar(1730, 470, 60, 110, "#3FAE6A") + jar(1810, 470, 60, 80, "#F2A900"));
  S.o("sconce", "wall", lit(NIGHT ? "lamp" : null, sconce(690, 330, NIGHT)));
  // furniture
  S.o("counter", "furniture", R(30, 652, 375, 198, "#FF6320", 6) + Ln("M155,660 V846 M280,660 V846", K, 6) + C(140, 700, 8, K, 0) + C(170, 700, 8, K, 0) + C(295, 700, 8, K, 0) + R(18, 630, 400, 28, "#F1CF91", 6) + Ln("M210,630 V570 Q210,556 236,556 L262,556", K, 14) + Ln("M210,630 V570 Q210,556 236,556 L262,556", "#B2B2B2", 6));
  S.o("kettle", "furniture", P("M58,630 L66,566 Q88,548 110,566 L118,630Z", "#2F6FDE") + P("M110,580 q26,6 22,34", "none", 7) + P("M64,586 l-24,-18", "none", 8) + R(76, 540, 24, 14, K, 4, 0));
  S.o("toaster", "furniture", R(290, 572, 108, 60, "#E0AAEE", 18) + Ln("M318,570 v-10 M360,570 v-10", K, 8) + R(380, 590, 22, 10, K, 4, 0));
  S.o("stove", "furniture", R(418, 612, 206, 238, "#E9E9E9", 6) + R(412, 600, 218, 26, "#3B3B48", 4) + R(444, 676, 154, 130, "#3B3B48", 10) + R(462, 694, 118, 80, "#F2A900", 6, 5) + Ln("M462,650 h118", K, 6) + C(450, 640, 8, K, 0) + C(592, 640, 8, K, 0));
  S.o("pot", "furniture", R(448, 540, 120, 62, "#E8231A", 10) + R(436, 532, 144, 16, "#B8160F", 6, 6) + Ln("M428,560 h-14 M588,560 h14", K, 10) + R(498, 518, 20, 14, K, 4, 0));
  S.o("fridge", "furniture", R(1330, 300, 262, 550, "#DCEAF2", 18) + Ln("M1336,470 H1586", K, 6) + R(1350, 360, 14, 70, "#8C9CA8", 6, 5) + R(1350, 510, 14, 120, "#8C9CA8", 6, 5) +
    R(1420, 540, 110, 84, "#FFF7E3", 2, 5) + C(1450, 568, 14, "#F2A900", 4) + Ln("M1430,606 l30,-14 l26,10 l34,-22", "#3FAE6A", 5) + C(1400, 340, 12, "#E8231A", 5) + R(1500, 330, 26, 26, "#2F6FDE", 4, 5) + C(1540, 420, 12, "#3FAE6A", 5));
    S.o("chair", "furniture", R(1694, 570, 16, 280, "#C8643B", 6) + R(1794, 570, 16, 280, "#C8643B", 6) + R(1686, 566, 132, 26, "#C8643B", 8) + R(1700, 620, 104, 18, "#C8643B", 4, 6) + Ln("M1730,592 v28 M1752,592 v28 M1774,592 v28", K, 5));
  S.o("dining_table", "furniture", R(1612, 680, 290, 26, "#8E5A2B", 6) + Ln("M1640,706 V850 M1874,706 V850", K, 18) + Ln("M1640,706 V850 M1874,706 V850", "#8E5A2B", 8) + E(1700, 668, 30, 12, "#FFF7E3", 5) + mug(1780, 680, "#2FB39A", 0.8));
  // foreground
  S.o("bin", "foreground", R(40, 900, 170, 190, "#3FAE6A", 18) + R(28, 884, 194, 32, "#2E8A52", 10) + Ln("M90,940 v110 M160,940 v110", "#2E8A52", 6));
  S.o("table_edge", "foreground", P("M1460,1090 L1500,968 H1930 V1090Z", "#C99A5B") + Ln("M1478,1010 H1930", "#A57A40", 5) + Ln("M1560,1050 h140 M1760,1032 h120", "#A57A40", 4));
  S.o("fruit_bowl", "foreground", C(1620, 930, 36, "#E8231A", 6) + C(1690, 914, 38, "#F2A900", 6) + C(1752, 934, 32, "#3FAE6A", 6) + Ln("M1690,876 l8,-20", K, 6) + P("M1560,940 H1810 Q1800,990 1685,994 Q1570,990 1560,940Z", "#2F6FDE"));
  return { wall, wb, floorY: 0.89, light: NIGHT ? "lamp" : "window", cams: { medium: cam(0, 396, 1216), close: cam(1216, 320, 704) } };
}

function bedroom(S, o) {
  const wall = o.wall ?? "#8FB3E8", wb = 840;
  wallFill(S, wall);
  wallpaper(S, 0, 0, W, wb - 30, shade(wall, 0.9), "stars");
  skirting(S, wb, 30, "#F4EBD9");
  floorboards(S, wb, "#D3A873", "#B88A55");
  rug(S, 960, 985, 330, 62, "#E0AAEE", "#B97FCB");
  S.o("bunting", "wall", Ln("M170,292 Q395,340 620,292", K, 5) + [0, 1, 2, 3, 4, 5].map((i) => {
    const x = 190 + i * 74, y = 292 + Math.sin((i + 0.5) / 6 * Math.PI) * 42;
    return P(`M${n(x)},${n(y - 4)} h48 l-24,46z`, ["#E8231A", "#F2A900", "#3FAE6A", "#FF007D", "#2F6FDE", "#FF6320"][i], 5);
  }).join(""));
  S.o("frame_mountains", "wall", frame(240, 400, 170, 130, "mountains"));
  S.o("frame_heart", "wall", frame(440, 410, 120, 110, "heart", "#2F6FDE", "#FFF3D6"));
  S.o("window", "wall", lit(NIGHT ? null : "window", windowObj({ x: 760, y: 300, w: 400, h: 280, curtains: "#FF6320", view: "hills" })));
  S.o("mirror", "wall", E(1780, 470, 78, 104, "#C99A5B") + E(1780, 470, 60, 86, "#BFE6F7", 5) + Ln("M1752,420 l30,-30 M1752,452 l46,-46", "#FFFFFF", 6));
  // furniture
  S.o("nightstand", "furniture", R(20, 700, 124, 150, "#C99A5B", 8) + Ln("M26,770 H138", K, 6) + C(82, 738, 8, K, 0) + C(82, 806, 8, K, 0));
  S.o("table_lamp", "furniture", lit(NIGHT ? "lamp" : null, tableLamp(82, 700, NIGHT, "#F2A900")));
  S.o("bed", "furniture", R(152, 560, 62, 290, "#8E5A2B", 12) + R(568, 650, 52, 200, "#8E5A2B", 12) + R(206, 772, 370, 42, "#8E5A2B", 6) + R(206, 690, 370, 90, "#FFF7E3", 16) +
    R(222, 640, 150, 62, "#F6F2E6", 28) + Ln("M246,668 q50,-14 100,0", "#D8D0BC", 4) +
    P("M300,676 H582 V780 Q440,792 300,780 Z", "#2F6FDE") + Ln("M340,690 V778 M400,690 V782 M460,690 V784 M520,690 V782", "#2556B3", 6) + Ln("M300,676 H582", K, 6));
  S.o("wardrobe", "furniture", R(1320, 300, 300, 550, "#C99A5B", 10) + Ln("M1470,306 V820", K, 6) + R(1440, 520, 12, 70, "#6C431D", 5, 5) + R(1488, 520, 12, 70, "#6C431D", 5, 5) + R(1326, 800, 288, 40, "#A57A40", 0, 6) + Ln("M1380,340 h50 M1510,340 h50", "#A57A40", 5) + R(1346, 262, 120, 38, "#E8231A", 6, 6));
  S.o("dresser", "furniture", R(1650, 640, 260, 210, "#E0AAEE", 8) + Ln("M1656,710 H1904 M1656,780 H1904", K, 6) + C(1780, 676, 8, K, 0) + C(1780, 746, 8, K, 0) + C(1780, 814, 8, K, 0));
  S.o("cactus", "furniture", cactus(1700, 640));
  S.o("jewelry_box", "furniture", R(1810, 600, 80, 40, "#FF007D", 8, 6) + R(1806, 588, 88, 18, "#C2005F", 6, 6));
  // foreground
  S.o("teddy_bear", "foreground", C(110, 960, 72, "#C8843B") + C(70, 880, 22, "#C8843B") + C(150, 880, 22, "#C8843B") + C(110, 900, 50, "#C8843B") + E(110, 914, 20, 14, "#F1CF91", 5) + C(92, 892, 6, K, 0) + C(128, 892, 6, K, 0) + E(60, 1030, 30, 22, "#C8843B") + E(160, 1030, 30, 22, "#C8843B"));
  S.o("laundry_basket", "foreground", R(1620, 900, 230, 190, "#F1CF91", 16) + Ln("M1620,950 H1850 M1620,1000 H1850 M1620,1050 H1850", "#C9A15F", 5) + P("M1650,906 Q1700,856 1760,890 Q1800,860 1830,906Z", "#FF007D", 6));
  S.o("slippers", "foreground", E(870, 1040, 44, 20, "#FF6320", 6) + E(970, 1046, 44, 20, "#FF6320", 6) + E(860, 1036, 18, 9, "#FFFFFF", 0) + E(960, 1042, 18, 9, "#FFFFFF", 0));
  return { wall, wb, floorY: 0.88, light: NIGHT ? "lamp" : "window", cams: { medium: cam(0, 396, 1216), close: cam(600, 220, 720) } };
}

function office(S, o) {
  const wall = o.wall ?? "#F2B05E", wb = 850;
  wallFill(S, wall);
  skirting(S, wb, 30, "#4A4A55");
  carpet(S, wb, "#6F8FB5", "#56739A");
  S.o("noticeboard", "wall", R(110, 290, 330, 170, "#C99A5B", 6) + R(126, 306, 298, 138, "#E0B985", 2, 5) +
    R(146, 322, 70, 64, "#FEEE95", 2, 5) + R(236, 318, 80, 56, "#E0AAEE", 2, 5) + R(338, 330, 66, 76, "#CBFD93", 2, 5) + R(170, 396, 100, 40, "#FFF7E3", 2, 5) + Ln("M182,410 h70 M182,422 h46", "#B2B2B2", 4) + Ln("M352,392 l12,-20 l14,10 l16,-30", "#2F6FDE", 5) +
    C(181, 322, 7, "#E8231A", 4) + C(276, 318, 7, "#2F6FDE", 4) + C(371, 330, 7, "#3FAE6A", 4) + C(220, 396, 7, "#E8231A", 4));
  S.o("wall_clock", "wall", clock(540, 360, 56, "#3B3B48"));
  S.o("window", "wall", lit(NIGHT ? null : "window", windowObj({ x: 740, y: 290, w: 440, h: 320, view: "city", blinds: true, frame: "#E9E9E9" })));
  S.o("chart_poster", "wall", R(1640, 280, 250, 130, "#FFF7E3", 4) + R(1670, 350, 30, 44, "#E8231A", 0, 5) + R(1720, 330, 30, 64, "#F2A900", 0, 5) + R(1770, 310, 30, 84, "#3FAE6A", 0, 5) + R(1820, 300, 30, 94, "#2F6FDE", 0, 5) + Ln("M1660,396 H1872", K, 5));
  S.o("fire_extinguisher", "wall", R(1838, 600, 48, 120, "#E8231A", 18) + R(1848, 580, 28, 24, K, 4, 0) + Ln("M1876,592 q24,10 10,60", K, 6) + R(1844, 640, 36, 30, "#FFF7E3", 2, 4));
  // furniture
  S.o("filing_cabinet", "furniture", R(20, 560, 126, 290, "#9FB0C8", 6) + Ln("M26,656 H140 M26,752 H140", K, 6) + R(64, 596, 40, 12, K, 4, 0) + R(64, 692, 40, 12, K, 4, 0) + R(64, 788, 40, 12, K, 4, 0));
  S.o("file_plant", "furniture", pottedPlant(84, 560, 0.62, "#2F6FDE"));
  S.o("desk", "furniture", R(160, 650, 470, 30, "#9E7100", 6) + R(176, 680, 26, 170, "#7A5800", 4) + R(588, 680, 26, 170, "#7A5800", 4) + R(470, 680, 118, 110, "#7A5800", 4) + Ln("M480,734 h96", K, 6) + R(270, 634, 200, 18, "#E9E9E9", 4, 6));
  S.o("monitor", "furniture", R(280, 450, 210, 140, "#3B3B48", 10) + R(296, 466, 178, 108, NIGHT ? "!#7FD3FF" : "#9ED7F5", 4, 0) + R(316, 486, 70, 40, "#FFFFFF", 4, 0) + R(400, 486, 56, 70, "#2F6FDE", 4, 0) + R(368, 590, 34, 44, "#3B3B48", 4, 6) + R(330, 628, 110, 12, "#3B3B48", 4, 6));
  S.o("mug", "furniture", mug(190, 650, "#E8231A", 0.9));
  S.o("desk_lamp", "furniture", lit(NIGHT ? "lamp" : null, glow(circlePath(560, 560, 120), 0.3) + E(560, 642, 40, 10, "#2F6FDE", 6) + Ln("M560,640 L600,560 L560,500", K, 8) + P("M520,500 L600,486 L594,530 L534,540Z", NIGHT ? "!#FFE58A" : "#2F6FDE", 7)));
  S.o("office_chair", "furniture", R(392, 604, 34, 130, "#3B3B48", 14) + R(380, 712, 160, 36, "#3B3B48", 14) + Ln("M460,748 V806 M398,840 L460,806 L522,840", K, 10) + C(398, 842, 11, K, 0) + C(522, 842, 11, K, 0));
  S.o("bookcase", "furniture", R(1320, 300, 290, 550, "#8E5A2B", 6) + [420, 550, 680].map((y) => R(1328, y, 274, 16, "#6C431D", 0, 5)).join("") +
    books(1340, 420, [[30, 90, "#E8231A"], [24, 100, "#F2A900"], [34, 84, "#2F6FDE"], [26, 96, "#3FAE6A"], [28, 70, "#E0AAEE", 18]]) + jar(1530, 420, 50, 60, "#FF6320") +
    books(1340, 550, [[28, 96, "#2F6FDE"], [34, 90, "#FF007D"], [24, 100, "#F2A900"]]) + R(1460, 494, 110, 56, "#FEEE95", 4, 6) +
    books(1350, 680, [[30, 100, "#3FAE6A"], [26, 92, "#E8231A"], [32, 104, "#013672"], [24, 88, "#F2A900"], [30, 96, "#E0AAEE"], [28, 90, "#FF6320"]]) +
    R(1340, 712, 250, 120, "#A57A40", 4, 6) + Ln("M1465,712 v120", K, 6) + C(1450, 772, 7, K, 0) + C(1480, 772, 7, K, 0));
  S.o("water_cooler", "furniture", R(1662, 560, 136, 290, "#E9E9E9", 10) + R(1690, 600, 80, 30, "#3B3B48", 4, 5) + C(1710, 615, 6, "#E8231A", 0) + C(1750, 615, 6, "#2F6FDE", 0) + P("M1680,560 V470 Q1680,440 1710,440 H1750 Q1780,440 1780,470 V560Z", "#9ED7F5") + R(1712, 424, 36, 20, "#2F6FDE", 4, 6) + Ln("M1692,500 h76", "#7FC1E6", 5));
  // foreground
  S.o("big_plant", "foreground", pottedPlant(1790, 1080, 2.0, "#E9E9E9", "#3FAE6A"));
  S.o("waste_bin", "foreground", P("M50,920 H230 L212,1090 H68Z", "#3B3B48") + Ln("M100,940 L108,1080 M180,940 L172,1080", "#555562", 5) + P("M120,920 q20,-36 50,-6 q10,-24 34,-2", "#FFF7E3", 5));
  S.o("cardboard_box", "foreground", R(380, 960, 220, 130, "#C99A5B", 6) + P("M380,960 l40,-40 h220 l-40,40z", "#DEB57A", 6) + Ln("M490,960 v130", "#A57A40", 6));
  return { wall, wb, floorY: 0.89, light: NIGHT ? "lamp" : "window", cams: { medium: cam(704, 396, 1216), close: cam(40, 380, 704) } };
}

function livingRoom(S, o) {
  const wall = o.wall ?? "#EAA626", wb = 830;
  wallFill(S, wall);
  wallpaper(S, 0, 0, W, wb - 27, shade(wall, 0.9), "stripes");
  skirting(S, wb, 27, "#8E430A");
  floorboards(S, wb, "#EE9815", "#D67F01");
  rug(S, 960, 975, 360, 70, "#2FB39A", "#1E8C78");
  S.o("frame_big", "wall", frame(240, 330, 200, 150, "sun"));
  S.o("frame_small", "wall", frame(470, 350, 120, 110, "flower", "#2F6FDE", "#FFF3D6"));
  S.o("window", "wall", lit(NIGHT ? null : "window", windowObj({ x: 760, y: 300, w: 400, h: 270, curtains: "#2F6FDE", view: "hills" })));
  S.o("hanging_plant", "wall", Ln("M1240,262 V300 M1240,262 L1214,330 M1240,262 L1266,330", K, 4) + P("M1206,330 H1274 L1262,372 H1218Z", "#E8231A", 6) + P("M1218,372 q-20,60 -6,110 q10,-40 20,-110z", "#3FAE6A", 5) + P("M1262,372 q24,50 10,96 q-14,-40 -20,-96z", "#3FAE6A", 5) + P("M1240,374 q4,40 -4,70 q-10,-30 -6,-70z", "#4E8B3A", 5));
  S.o("clock", "wall", clock(1515, 355, 58, "#FF6320"));
  // furniture
  S.o("floor_lamp", "furniture", lit(NIGHT ? "lamp" : null, floorLamp(80, wb, 320, NIGHT, "#FFF3D6")));
  S.o("sofa", "furniture", R(170, 540, 420, 200, "#2F6FDE", 40) + R(150, 640, 460, 160, "#2F6FDE", 30) + R(140, 600, 70, 210, "#2556B3", 30) + R(550, 600, 70, 210, "#2556B3", 30) +
    R(214, 660, 165, 70, "#2B66CC", 18, 6) + R(381, 660, 165, 70, "#2B66CC", 18, 6) + R(220, 590, 90, 70, "#F2A900", 22, 6) + R(450, 596, 90, 64, "#FF007D", 22, 6) + Ln("M170,810 v20 M590,810 v20", K, 14));
  S.o("tv_stand", "furniture", R(1330, 720, 370, 110, "#8E5A2B", 8) + Ln("M1453,726 V824 M1576,726 V824", K, 6) + C(1430, 775, 7, K, 0) + C(1476, 775, 7, K, 0) + R(1600, 744, 70, 40, "#3B3B48", 6, 5));
  S.o("tv", "furniture", R(1360, 470, 310, 200, "#3B3B48", 12) + R(1378, 488, 274, 164, NIGHT ? "!#7FD3FF" : "#2E3E5C", 4, 0) + Ln("M1400,510 l40,-0", "#5A6F96", 6) + R(1490, 670, 50, 50, "#3B3B48", 4, 6));
  S.o("bookshelf", "furniture", R(1730, 400, 170, 430, "#C99A5B", 6) + [520, 640, 750].map((y) => R(1736, y, 158, 14, "#A57A40", 0, 5)).join("") +
    books(1744, 520, [[24, 80, "#E8231A"], [30, 90, "#3FAE6A"], [22, 70, "#2F6FDE", 16]]) + pottedPlant(1856, 520, 0.42, "#FF6320") +
    books(1746, 640, [[28, 96, "#F2A900"], [24, 86, "#E0AAEE"], [30, 100, "#013672"], [26, 90, "#FF6320"]]) + R(1746, 690, 140, 60, "#FEEE95", 4, 6) + C(1816, 790, 26, "#3FAE6A", 6));
  // foreground
  S.o("coffee_table", "foreground", R(150, 960, 470, 28, "#8E5A2B", 6) + Ln("M180,988 V1090 M590,988 V1090", K, 18) + Ln("M180,988 V1090 M590,988 V1090", "#8E5A2B", 8) + mug(230, 960, "#FFF7E3", 0.9) + R(330, 944, 120, 18, "#3B3B48", 6, 6) + books(480, 960, [[90, 22, "#E8231A"]]));
  S.o("armchair_back", "foreground", R(1540, 860, 400, 240, "#FF007D", 60) + R(1500, 940, 90, 160, "#C2005F", 30) + Ln("M1600,930 q140,-30 280,0", "#C2005F", 6));
  S.o("cat", "foreground", E(1010, 1024, 70, 34, "#3B3B48") + C(950, 1000, 30, "#3B3B48") + P("M928,984 l4,-28 l16,18z M960,976 l12,-24 l8,26z", "#3B3B48", 5) + Ln("M1076,1040 q40,10 30,-30", K, 12) + Ln("M940,1000 q6,4 12,0 M958,1000 q6,4 12,0", "#F2A900", 4));
  return { wall, wb, floorY: 0.88, light: NIGHT ? "lamp" : "window", cams: { medium: cam(0, 396, 1216), close: cam(1180, 360, 720) } };
}

// =====================================================================================
// Registry and API
// =====================================================================================
const DN = ["day", "night"], D = ["day"];
const ROOM_DEFS = {
  kitchen: { label: "Kitchen", variants: DN, draw: kitchen },
  bedroom: { label: "Bedroom", variants: DN, draw: bedroom },
  office: { label: "Office", variants: DN, draw: office },
  living_room: { label: "Living room", variants: DN, draw: livingRoom },
  bathroom: { label: "Bathroom", variants: D, draw: bathroom },
  cafe: { label: "Cafe", variants: DN, draw: cafe },
  street: { label: "Street", variants: DN, draw: street },
  park: { label: "Park", variants: DN, draw: park },
  shop: { label: "Shop", variants: D, draw: shop },
  classroom: { label: "Classroom", variants: D, draw: classroom },
  lab: { label: "Lab", variants: D, draw: lab },
  gym: { label: "Gym", variants: D, draw: gym },
  doctor: { label: "Doctor's office", variants: D, draw: doctor },
  bar: { label: "Bar", variants: D, draw: bar },
  bus: { label: "Bus", variants: DN, draw: bus },
  inside_body: { label: "Inside the body", variants: D, draw: insideBody, abstract: true },
  pattern_dots: { label: "Dot pattern", variants: D, draw: patternDots, abstract: true },
  pattern_rays: { label: "Sunburst", variants: D, draw: patternRays, abstract: true },
  studio: { label: "Plain stage", variants: D, draw: studio, abstract: true },
};

export const ROOMS = Object.fromEntries(Object.entries(ROOM_DEFS).map(([k, v]) => [k, { variants: [...v.variants], label: v.label, ...(v.abstract ? { abstract: true } : {}) }]));

function build(room, variant, wallOverride) {
  const def = ROOM_DEFS[room];
  if (!def) throw new Error(`Unknown room "${room}". Valid: ${Object.keys(ROOM_DEFS).join(", ")}`);
  if (!def.variants.includes(variant)) throw new Error(`Room "${room}" has no variant "${variant}". Valid: ${def.variants.join(", ")}`);
  const S = new Scene();
  NIGHT = variant === "night";
  GLOWS = [];
  let cfg;
  try { cfg = def.draw(S, { wall: wallOverride }); } finally { NIGHT = false; }
  const meta = {
    room, variant, layer: "bg", abstract: !!def.abstract, label: def.label,
    floorY: cfg.floorY,
    floorTop: n(cfg.wb / H * 1000) / 1000,
    wall: cfg.wall,
    cams: { wide: { x: 0, y: 0, w: W, h: H }, medium: cfg.cams.medium, close: cfg.cams.close },
    objects: S.objects,
    light: cfg.light,
    textures: S.textures,
    hasForeground: true,
  };
  return { S, meta };
}

// Accepts the v2 call ({ room, variant }) and the v1 one ({ name: "kitchen__night" | "living_room@#EAA626" }).
function parseArgs({ room, variant, name, wall }) {
  if (!room && name) {
    let [base, over] = String(name).split("@");
    const [r, v] = base.split("__");
    room = r; variant = variant ?? v; wall = wall ?? over;
  }
  return { room, variant: variant || "day", wall };
}

export function roomSvg(args) {
  const { room, variant, wall } = parseArgs(args);
  const layer = args.layer === "fg" ? "fg" : "bg";
  const { S, meta } = build(room, variant, wall);
  const body = layer === "fg" ? S.fg.join("") : S.bg.join("");
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`,
    meta: { ...meta, layer },
  };
}

export function roomMeta(room, variant = "day") {
  return build(room, variant).meta;
}

// v1 helper, kept for older callers
export function floorTopOf(room) {
  return roomMeta(room).floorTop;
}

// ---------- more rooms (function declarations are hoisted into ROOM_DEFS above) ----------

function bathroom(S, o) {
  const wall = o.wall ?? "#7DD3D8", wb = 860;
  wallFill(S, wall);
  wallTiles(S, -10, 560, W + 20, wb - 560, "#E8F6F6", "#A9CFD2", 60);
  skirting(S, wb, 20, "#5FA9B0");
  floorTiles(S, wb, "#CFE3E8", "#B5D2DA", "#8DB1BB", 16);
  S.o("shower_head", "wall", `<g transform="translate(240 0)">` + Ln("M120,600 V330 H200", "#B2B2B2", 12) + Ln("M120,600 V330 H200", K, 3) + P("M180,318 h60 l14,40 h-88z", "#C9C9C9", 6) + Ln("M196,374 l-6,24 M212,374 v26 M228,374 l6,24", "#7FC1E6", 5) + "</g>");
  S.o("window", "wall", lit(NIGHT ? null : "window", C(960, 390, 104, "#F6EEDC") + C(960, 390, 82, NIGHT ? "!" + NIGHT_SKY : "#9ED7F5", 6) + (NIGHT ? `<circle cx="990" cy="366" r="22" fill="#FFF3B0"/><circle cx="1000" cy="360" r="19" fill="${NIGHT_SKY}"/>` + star(920, 360, 9) + star(940, 420, 7) : cloud(940, 400, 0.9)) + Ln("M878,390 H1042 M960,308 V472", K, 16) + Ln("M878,390 H1042 M960,308 V472", "#F6EEDC", 7)));
  S.o("towel_rail", "wall", Ln("M640,420 H800", K, 12) + Ln("M640,420 H800", "#B2B2B2", 5) + P("M660,414 H780 V560 Q720,580 660,560Z", "#FF6320", 7) + Ln("M660,520 H780 M660,534 H780", "#FFF3D6", 6));
  S.o("mirror", "wall", R(1370, 340, 200, 230, "#F2A900", 30) + R(1390, 360, 160, 190, "#BFE6F7", 20, 5) + Ln("M1420,400 l40,-30 M1420,440 l70,-56", "#FFFFFF", 7));
  S.o("toilet_shelf", "wall", shelfPlank(1660, 440, 220, "#FFF7E3") + bottle(1680, 440, 90, "#FF007D") + bottle(1730, 440, 70, "#2F6FDE", 40) + R(1790, 400, 60, 40, "#CBFD93", 8, 6) + R(1800, 386, 40, 16, "#3FAE6A", 4, 5));
  S.o("toothbrush_cup", "wall", Ln("M1480,640 l-10,-56 M1500,640 l10,-60", K, 7) + R(1462, 628, 56, 50, "#E0AAEE", 8, 6));
  // furniture
  S.o("bathtub", "furniture", R(30, 660, 600, 40, "#FFFFFF", 16) + P("M50,700 H610 V780 Q610,830 540,830 H120 Q50,830 50,780Z", "#F4F7F8") + Ln("M120,850 V830 M540,850 V830", K, 14) + Ln("M70,720 H590", "#D6E4E8", 5));
  S.o("shower_curtain", "furniture", Ln("M30,300 H624", K, 10) + P("M40,300 H230 Q200,500 236,680 H40Z", "#2FB39A", 7) + Ln("M80,310 Q70,500 84,670 M130,310 Q120,500 134,670 M180,310 Q170,500 190,670", "#1E8C78", 5));
  S.o("rubber_duck", "furniture", E(510, 640, 36, 24, "#F2A900", 6) + C(530, 608, 20, "#F2A900", 6) + P("M548,606 l20,4 l-20,8z", "#FF6320", 4) + C(534, 602, 4, K, 0));
  S.o("bubbles", "furniture", [[300, 640, 20], [340, 620, 14], [372, 646, 18], [410, 628, 12], [260, 650, 14]].map(([x, y, r]) => C(x, y, r, "#FFFFFF", 5)).join(""));
  S.o("vanity", "furniture", R(1350, 660, 240, 190, "#2F6FDE", 8) + Ln("M1470,690 V844", K, 6) + C(1450, 760, 8, K, 0) + C(1490, 760, 8, K, 0) + R(1336, 640, 268, 26, "#FFFFFF", 8) + P("M1430,640 V610 Q1430,596 1446,596 H1470", "none", 10) + R(1418, 600, 24, 12, "#B2B2B2", 4, 5));
  S.o("toilet", "furniture", R(1680, 560, 180, 120, "#FFFFFF", 14) + R(1700, 546, 140, 22, "#F4F7F8", 8, 6) + P("M1660,700 H1880 Q1880,770 1810,790 L1800,850 H1740 L1730,790 Q1660,770 1660,700Z", "#FFFFFF") + R(1650, 684, 240, 26, "#F4F7F8", 12, 7) + R(1720, 576, 36, 12, "#B2B2B2", 4, 5));
  S.o("toilet_paper", "furniture", Ln("M1624,620 h22", K, 8) + C(1636, 640, 26, "#FFFFFF", 6) + C(1636, 640, 8, "#D6E4E8", 4) + P("M1610,640 V700 H1636 V666", "#FFFFFF", 5));
  // foreground
  S.o("towel_stool", "foreground", R(40, 980, 240, 26, "#C99A5B", 6) + Ln("M70,1006 V1090 M250,1006 V1090", K, 16) + Ln("M70,1006 V1090 M250,1006 V1090", "#C99A5B", 7) + R(70, 940, 180, 42, "#FF6320", 10, 6) + R(84, 904, 152, 38, "#2FB39A", 10, 6));
  S.o("bath_mat", "foreground", R(760, 1020, 400, 70, "#E0AAEE", 24, 6) + Ln("M800,1020 V1090 M860,1020 V1090 M920,1020 V1090 M980,1020 V1090 M1040,1020 V1090 M1100,1020 V1090", "#B97FCB", 5));
  S.o("scale", "foreground", R(1580, 990, 210, 80, "#E9E9E9", 18) + R(1640, 1006, 90, 34, "#3B3B48", 6, 5) + Ln("M1685,1034 l14,-20", "#E8231A", 4));
  return { wall, wb, floorY: 0.89, light: "window", cams: { medium: cam(704, 396, 1216), close: cam(0, 430, 704) } };
}

function cafe(S, o) {
  const wall = o.wall ?? "#E59A52", wb = 860;
  wallFill(S, wall);
  bricks(S, 0, 260, 640, 380, "#C9824A", "#A3622F");
  woodPanel(S, 640, 640, W - 640, wb - 640, "#8E5A2B", "#6C431D");
  skirting(S, wb, 22, "#3A2412");
  floorTiles(S, wb, "#F1D7A8", "#C9824A", "#9E6A3A", 16);
  S.o("menu_board", "wall", R(80, 286, 500, 170, "#2E3A33", 8) + R(80, 286, 500, 170, "none", 8, 0) + Ln("M96,302 h468 v138 h-468z", "#8E5A2B", 6) +
    mug(120, 400, "!#F3F3EA", 0.8) + Ln("M180,372 h120 M180,392 h90", "!#F3F3EA", 5) + C(330, 382, 8, "!#F2A900", 0) +
    P("M380,400 l50,-50 l50,50z", "!#FF9EC4", 5) + Ln("M496,372 h60 M496,392 h40", "!#F3F3EA", 5) + C(560, 330, 8, "!#F2A900", 0));
  S.o("window", "wall", lit(NIGHT ? null : "window", windowObj({ x: 720, y: 290, w: 480, h: 330, view: "street", frame: "#2F6FDE", panes: "vert", sill: true })));
  S.o("neon_sign", "wall", lit(NIGHT ? "neon" : null, glow(circlePath(1415, 360, 90), 0.25) + R(1330, 290, 170, 140, "#3A2412", 16) + Ln("M1370,330 h70 v50 q0,24 -35,24 q-35,0 -35,-24z M1440,346 q26,0 26,18 q0,18 -26,18", NIGHT ? "!#FF5FA8" : "#FF007D", 9) + Ln("M1396,320 q-8,-14 0,-22 M1416,320 q-8,-14 0,-22", NIGHT ? "!#FF5FA8" : "#FF007D", 6)));
  S.o("frame_bean", "wall", frame(1560, 300, 160, 190, "bean", "#3A2412", "#F1D7A8"));
  S.o("clock", "wall", clock(1830, 360, 56, "#3A2412"));
  // furniture
  S.o("counter", "furniture", R(20, 640, 600, 210, "#6C431D", 6) + Ln("M100,650 V846 M180,650 V846 M260,650 V846 M340,650 V846 M420,650 V846 M500,650 V846 M580,650 V846", "#4F3015", 6) + R(10, 618, 620, 30, "#F1D7A8", 6));
  S.o("cake_dome", "furniture", E(150, 612, 100, 12, "#B2B2B2", 6) + R(90, 556, 120, 50, "#FF9EC4", 10, 6) + Ln("M90,574 h120", "#FFF7E3", 8) + C(150, 548, 9, "#E8231A", 5) + P("M60,606 V540 Q60,470 150,470 Q240,470 240,540 V606", "!#DFF3FA", 6) + `<path d="M60,606 V540 Q60,470 150,470 Q240,470 240,540 V606" fill="#FFFFFF" fill-opacity="0.35"/>` + C(150, 462, 12, "#B2B2B2", 6));
  S.o("espresso_machine", "furniture", R(300, 470, 220, 150, "#C9C9C9", 14) + R(300, 470, 220, 40, "#E8231A", 14) + R(334, 540, 30, 30, "#3B3B48", 4, 5) + R(450, 540, 30, 30, "#3B3B48", 4, 5) + mug(330, 612, "#FFF7E3", 0.7) + C(410, 534, 16, "#FFF7E3", 5) + Ln("M410,534 l8,-8", K, 4));
  S.o("cup_stack", "furniture", [0, 1, 2].map((i) => P(`M${548 + i * 2},${618 - i * 30} h56 l-6,-30 h-44z`, "#FFF7E3", 6)).join(""));
  S.o("chair_left", "furniture", R(1312, 640, 14, 210, "#3B3B48", 6) + R(1312, 740, 90, 14, "#3B3B48", 4, 6) + Ln("M1392,754 V850", K, 10));
  S.o("bistro_table", "furniture", E(1500, 712, 120, 18, "#E9E9E9") + Ln("M1500,730 V840", K, 12) + E(1500, 846, 60, 10, "#3B3B48", 6) + mug(1440, 698, "#E8231A", 0.7) + P("M1520,696 q30,-30 60,0z", "#F2A900", 6));
  S.o("chair_right", "furniture", R(1676, 640, 14, 210, "#3B3B48", 6) + R(1600, 740, 90, 14, "#3B3B48", 4, 6) + Ln("M1610,754 V850", K, 10));
  S.o("plant_stand", "furniture", R(1790, 740, 100, 110, "#3A2412", 6) + pottedPlant(1840, 740, 1, "#FFF7E3", "#3FAE6A"));
  // foreground
  S.o("chair_back", "foreground", R(60, 840, 30, 250, "#3B3B48", 10) + R(290, 840, 30, 250, "#3B3B48", 10) + R(50, 830, 280, 40, "#3B3B48", 14) + Ln("M120,870 V1080 M190,870 V1080 M260,870 V1080", "#3B3B48", 12));
  S.o("table_corner", "foreground", P("M1420,1090 L1460,966 H1930 V1090Z", "#E9E9E9") + Ln("M1440,1010 H1930", "#BDBDBD", 5) + mug(1560, 966, "#FFF7E3", 1.1) + P("M1700,962 q60,-60 120,0 z", "#F2A900", 6) + Ln("M1730,940 l10,20 M1760,932 v24 M1790,940 l-10,20", "#C98100", 4));
  return { wall, wb, floorY: 0.9, light: NIGHT ? "neon" : "window", cams: { medium: cam(0, 396, 1216), close: cam(1120, 400, 800) } };
}

function street(S, o) {
  const wb = 880;
  const sky = NIGHT ? "!" + NIGHT_SKY : "#9ED7F5";
  wallFill(S, sky);
  if (NIGHT) S.add(star(700, 60, 8) + star(860, 120, 6) + star(1120, 70, 7) + star(1240, 180, 6) + star(780, 200, 5) + `<circle cx="1210" cy="250" r="26" fill="#FFF3B0"/><circle cx="1222" cy="243" r="22" fill="${NIGHT_SKY}"/>`);
  else S.add(cloud(760, 140, 1.1) + cloud(1180, 90, 0.8));
  // facades (the "wall")
  S.add(R(-10, -10, 652, wb + 10, "#D9C6E8", 0, 8) + R(1288, -10, 642, wb + 10, "#E9D8C0", 0, 8) + R(642, 280, 646, wb - 280, "#C8643B", 0, 8) + R(632, 266, 666, 26, "#A3522A", 4, 8));
  bricks(S, 646, 296, 638, wb - 300, null, "#A3522A", 90, 38);
  S.tex("pavement", floorBand(wb, "#EAEAEA") + topLine(wb, 10) + Ln(`M-10,${wb + 70} H${W + 10} M200,${wb} v70 M620,${wb} v70 M1040,${wb} v70 M1460,${wb} v70 M1880,${wb} v70 M400,${wb + 70} v80 M820,${wb + 70} v80 M1240,${wb + 70} v80 M1660,${wb + 70} v80`, "#C9C9C9", 5) + R(-10, 1040, W + 20, 60, "#5A5A66", 0, 8));
  const win = (x, y) => R(x, y, 150, 170, "#F6EEDC") + R(x + 14, y + 14, 122, 142, NIGHT ? "!#FFD86B" : "#9ED7F5", 2, 5) + Ln(`M${x + 75},${y + 14} v142`, K, 12) + Ln(`M${x + 75},${y + 14} v142`, "#F6EEDC", 5) + R(x - 12, y + 166, 174, 18, "#F6EEDC", 4, 6);
  S.o("apartment_windows", "wall", lit(NIGHT ? null : "window", win(70, 300) + win(260, 300) + win(70, 540) + win(260, 540)));
  S.o("door", "wall", R(450, 590, 160, 290, "#2F6FDE", 8) + R(470, 610, 120, 110, "#9ED7F5", 4, 5) + C(570, 760, 9, "#F2A900", 5) + R(436, 858, 188, 22, "#B2B2B2", 2, 6) + R(470, 560, 120, 30, "#F6EEDC", 4, 6));
  S.o("poster", "wall", R(700, 380, 160, 220, "#FEEE95", 4) + C(780, 450, 40, "#E8231A", 5) + P("M720,580 l60,-80 l60,80z", "#2F6FDE", 5) + C(712, 392, 6, "#B2B2B2", 0) + C(848, 392, 6, "#B2B2B2", 0));
  S.o("flower_window", "wall", R(980, 330, 220, 200, "#F6EEDC") + R(996, 346, 188, 168, NIGHT ? "!#FFD86B" : "#9ED7F5", 2, 5) + Ln("M1090,346 v168", K, 12) + Ln("M1090,346 v168", "#F6EEDC", 5) + R(966, 528, 248, 44, "#8E5A2B", 4) +
    [990, 1030, 1070, 1110, 1150, 1190].map((x, i) => C(x, 518, 16, ["#E8231A", "#FF007D", "#F2A900", "#E8231A", "#FF007D", "#F2A900"][i], 5)).join(""));
  S.o("awning", "wall", R(1300, 330, 600, 50, "#E8231A", 4) + P("M1300,380 " + Array.from({ length: 10 }, (_, i) => `q30,46 60,0`).join(" ") + "Z", "#FFFFFF", 7) + Ln("M1360,334 V380 M1420,334 V380 M1480,334 V380 M1540,334 V380 M1600,334 V380 M1660,334 V380 M1720,334 V380 M1780,334 V380 M1840,334 V380", "#B8160F", 6));
  S.o("shop_window", "wall", R(1420, 450, 240, 410, "#3B3B48", 6) + R(1436, 466, 208, 378, NIGHT ? "!#FFE7A0" : "#BFE6F7", 2, 5) + R(1436, 700, 208, 20, "#8E5A2B", 0, 5) +
    E(1490, 680, 40, 20, "#E0A458", 6) + E(1580, 676, 46, 24, "#C8843B", 6) + Ln("M1470,676 l10,-8 M1560,670 l12,-10 M1590,670 l12,-10", "#8E5A2B", 4) + P("M1460,820 q40,-60 80,0z", "#F2A900", 6) + C(1600, 800, 24, "#E8231A", 6));
  S.o("shop_door", "wall", R(1690, 440, 180, 440, "#3FAE6A", 8) + R(1710, 460, 140, 200, NIGHT ? "!#FFE7A0" : "#BFE6F7", 4, 5) + C(1840, 690, 9, "#F2A900", 5));
  S.o("shop_sign", "wall", Ln("M1300,430 h100", K, 10) + Ln("M1320,430 v20 M1380,430 v20", K, 5) + R(1300, 450, 100, 90, "#FEEE95", 10) + E(1350, 500, 30, 16, "#C8843B", 5) + Ln("M1338,496 l8,-8 M1356,496 l8,-8", "#8E5A2B", 4));
  // street furniture
  S.o("street_lamp", "furniture", lit("street_lamp", glow(circlePath(560, 330, 130), 0.32) + glow(`M520,360 L600,360 L780,${wb + 60} L340,${wb + 60}Z`, 0.18) + R(546, 360, 28, wb - 350, "#3B3B48", 4) + R(530, wb - 40, 60, 40, "#3B3B48", 6) + P("M520,360 L600,360 L586,316 L534,316Z", "#3B3B48") + E(560, 362, 30, 10, NIGHT ? "!#FFE58A" : "#FFF3D6", 6) + R(548, 296, 24, 22, "#3B3B48", 6, 6)));
  S.o("bench", "furniture", R(60, 780, 330, 24, "#8E5A2B", 6) + R(60, 740, 330, 22, "#8E5A2B", 6) + R(60, 816, 330, 22, "#8E5A2B", 6) + Ln("M90,838 V890 M360,838 V890 M90,740 V838 M360,740 V838", K, 12));
  S.o("trash_can", "furniture", P("M412,780 H500 L492,890 H420Z", "#3FAE6A") + R(404, 766, 104, 20, "#2E8A52", 6, 6) + Ln("M436,800 L440,876 M476,800 L472,876", "#2E8A52", 5));
  S.o("mailbox", "furniture", R(1310, 690, 90, 180, "#E8231A", 18) + R(1302, 676, 106, 30, "#B8160F", 12, 6) + R(1328, 726, 54, 10, K, 4, 0) + R(1296, 864, 118, 18, "#B8160F", 4, 6));
  S.o("bicycle", "furniture", C(1480, 820, 50, "none", 9) + C(1620, 820, 50, "none", 9) + Ln("M1480,820 L1530,750 H1600 L1620,820 M1530,750 L1550,820 L1600,750 M1550,820 H1480 M1520,736 h30 M1600,750 l-6,-22 h24", "#2F6FDE", 9) + C(1550, 820, 8, K, 0));
  // foreground
  S.o("traffic_cone", "foreground", P("M120,1060 L160,920 H200 L240,1060Z", "#FF6320") + Ln("M146,970 H214 M134,1014 H226", "#FFFFFF", 12) + R(96, 1050, 168, 26, "#FF6320", 4, 7));
  S.o("planter", "foreground", R(300, 990, 220, 90, "#8E5A2B", 6) + [320, 360, 400, 440, 480].map((x, i) => C(x + 10, 970 - (i % 2) * 20, 22, ["#FF007D", "#F2A900", "#E8231A", "#FF007D", "#F2A900"][i], 5)).join("") + Ln("M330,990 v-20 M410,990 v-20 M490,990 v-20", "#3FAE6A", 6));
  S.o("hydrant", "foreground", R(1700, 940, 90, 130, "#E8231A", 16) + R(1690, 920, 110, 26, "#B8160F", 10, 6) + C(1745, 906, 22, "#E8231A", 6) + R(1674, 980, 26, 30, "#B8160F", 4, 6) + R(1790, 980, 26, 30, "#B8160F", 4, 6) + R(1684, 1060, 122, 20, "#B8160F", 4, 6));
  return { wall: "#C8643B", wb, floorY: 0.93, light: "street_lamp", cams: { medium: cam(704, 396, 1216), close: cam(100, 500, 704) } };
}

function park(S, o) {
  const wb = 780;
  const sky = NIGHT ? "!" + NIGHT_SKY : "#9ED7F5";
  wallFill(S, sky);
  if (NIGHT) S.add([[90, 80], [420, 60], [700, 130], [1000, 50], [1180, 140], [1460, 70], [1700, 120], [1860, 260], [560, 280], [1300, 300]].map(([x, y], i) => star(x, y, 6 + (i % 3) * 2)).join(""));
  S.add(P(`M-10,${wb} V600 Q300,500 640,580 Q980,640 1300,560 Q1620,490 1930,580 V${wb}Z`, "#8CCB5E", 8));
  S.o("sun", "wall", NIGHT ? `<circle cx="1210" cy="350" r="54" fill="#FFF3B0" stroke="${K}" stroke-width="6"/><circle cx="1234" cy="336" r="46" fill="${NIGHT_SKY}"/>` : lit("sun", C(1210, 356, 58, "#F2A900") + Ln([0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180; return `M${n(1210 + Math.cos(r) * 74)},${n(356 + Math.sin(r) * 74)} L${n(1210 + Math.cos(r) * 96)},${n(356 + Math.sin(r) * 96)}`; }).join(""), "#F2A900", 9)));
  S.o("cloud_a", "wall", NIGHT ? `<g opacity="0.35">${cloud(680, 300, 1.2)}</g>` : cloud(680, 300, 1.2));
  S.o("cloud_b", "wall", NIGHT ? `<g opacity="0.35">${cloud(1420, 330, 0.9)}</g>` : cloud(1420, 330, 0.9));
  S.o("birds", "wall", Ln("M880,300 q14,-14 28,0 q14,-14 28,0 M980,330 q10,-10 20,0 q10,-10 20,0 M930,360 q8,-8 16,0 q8,-8 16,0", K, 5));
  S.o("tree_line", "wall", [[700, 590, 34], [770, 600, 26], [1120, 590, 32], [1190, 580, 40], [1560, 545, 30], [1620, 540, 38], [1690, 550, 28]].map(([x, y, r]) => Ln(`M${x},${y + r - 6} v${30}`, "#6C431D", 7) + C(x, y, r, "#4E8B3A", 6)).join(""));
  // ground
  let g = floorBand(wb, "#6A9919") + topLine(wb, 8);
  rowYs(wb, 24, 1.25).forEach((y, i) => { let d = ""; for (let x = (i % 2) * 60 + 30; x < W; x += 120) d += `M${x},${y} l6,-14 l6,14`; g += Ln(d, "#4F7A10", 4); });
  S.tex("grass", g);
  S.tex("path", P(`M760,${wb} Q700,900 560,1090 H1360 Q1220,900 1160,${wb}Z`, "#E6CF9C", 6) + Ln("M800,840 h24 M1100,880 h30 M900,960 h28 M1180,1000 h26 M700,1040 h30 M1000,1050 h24", "#C9AE72", 5));
  // furniture
  S.o("big_tree", "furniture", P("M280,800 L300,520 L340,520 L360,800Z", "#8E5A2B") + Ln("M320,600 L250,540 M330,640 L400,580", "#8E5A2B", 14) + C(200, 470, 110, "#3FAE6A") + C(450, 460, 120, "#3FAE6A") + C(320, 392, 130, "#4E8B3A") + C(240, 560, 70, "#3FAE6A", 6) + C(420, 560, 74, "#3FAE6A", 6) + C(380, 420, 14, "#E8231A", 5) + C(240, 450, 14, "#E8231A", 5) + C(470, 500, 14, "#E8231A", 5));
  S.o("bush", "furniture", C(500, 760, 60, "#4E8B3A") + C(580, 770, 50, "#3FAE6A") + C(450, 780, 40, "#3FAE6A") + C(530, 730, 12, "#FF007D", 4) + C(590, 750, 12, "#FF007D", 4));
  S.o("bench", "furniture", R(1330, 690, 300, 24, "#C8643B", 6) + R(1330, 650, 300, 24, "#C8643B", 6) + R(1320, 730, 320, 26, "#C8643B", 6) + Ln("M1350,756 V820 M1610,756 V820 M1350,650 V730 M1610,650 V730", K, 12));
  S.o("lamp_post", "furniture", lit(NIGHT ? "lamp" : null, glow(circlePath(1740, 360, 130), 0.32) + glow(`M1700,400 L1780,400 L1950,840 L1530,840Z`, 0.18) + R(1728, 400, 24, 420, "#24385B", 4) + R(1712, 800, 56, 30, "#24385B", 6) + R(1706, 330, 68, 70, NIGHT ? "!#FFE58A" : "#FFF3D6", 8) + P("M1694,334 L1786,334 L1740,296Z", "#24385B") + Ln("M1740,334 v66", K, 5)));
  S.o("bin", "furniture", R(1820, 720, 80, 110, "#3FAE6A", 10) + R(1812, 708, 96, 18, "#2E8A52", 6, 6));
  S.o("flower_bed", "furniture", R(20, 790, 240, 40, "#8E5A2B", 10) + [50, 95, 140, 185, 230, 250].slice(0, 5).map((x, i) => Ln(`M${x},790 v-26`, "#3FAE6A", 5) + C(x, 760, 14, ["#E8231A", "#F2A900", "#FF007D", "#E8231A", "#F2A900", "#FF007D"][i], 5)).join(""));
  // foreground
  S.o("flower_clump", "foreground", P("M0,1090 V990 Q60,900 120,990 Q180,890 240,990 Q300,920 340,1090Z", "#3FAE6A") + [[50, 950, "#FF007D"], [130, 920, "#F2A900"], [220, 940, "#E8231A"], [300, 990, "#FF007D"]].map(([x, y, c]) => Ln(`M${x},${y + 20} v70`, "#2E8A52", 6) + C(x, y, 20, c, 6) + C(x, y, 7, "#FEEE95", 0)).join(""));
  S.o("picket_fence", "foreground", Ln("M1560,950 H1930 M1560,1020 H1930", K, 24) + Ln("M1560,950 H1930 M1560,1020 H1930", "#FFF7E3", 12) + [1580, 1650, 1720, 1790, 1860].map((x) => P(`M${x},1090 V900 l25,-30 l25,30 V1090Z`, "#FFF7E3", 7)).join(""));
  S.o("ball", "foreground", C(1240, 1030, 40, "#E8231A") + Ln("M1202,1020 q38,20 76,0 M1240,990 q-14,40 0,80", "#FFF3D6", 6));
  return { wall: "#9ED7F5", wb, floorY: 0.9, light: NIGHT ? "lamp" : "sun", cams: { medium: cam(0, 396, 1216), close: cam(1216, 440, 704) } };
}

function shop(S, o) {
  const wall = o.wall ?? "#F5A97F", wb = 860;
  wallFill(S, wall);
  wallpaper(S, 0, 0, W, wb - 28, shade(wall, 0.92), "stripes");
  skirting(S, wb, 28, "#3FAE6A");
  floorTiles(S, wb, "#E6E1D6", null, "#C2BBA8", 10);
  S.o("star_poster", "wall", P("M860,290 L885,345 L945,345 L897,380 L915,440 L860,405 L805,440 L823,380 L775,345 L835,345Z", "#E8231A") + C(860, 372, 22, "#FEEE95", 5));
  S.o("wall_clock", "wall", clock(1060, 360, 54, "#3FAE6A"));
  S.o("security_camera", "wall", R(1196, 290, 16, 40, "#B2B2B2", 4, 6) + P("M1180,330 L1270,330 L1262,370 L1188,370Z", "#E9E9E9", 7) + C(1196, 350, 9, NIGHT ? "!#FF5050" : "#E8231A", 4));
  // ceiling tube lights: lit tubes on short hangers with a soft pool of light under each
  // (the light pools are drawn untagged behind the tubes: a light patch is not part of the object's footprint)
  const pool = (x, w) => `<path d="M${x + 10},284 L${x + w - 10},284 L${x + w + 60},520 L${x - 60},520Z" fill="#FFFBE0" fill-opacity="0.32"/>`;
  S.add(pool(80, 480) + pool(720, 300) + pool(1100, 300));
  const tube = (x, w) => Ln(`M${x + 30},256 v8 M${x + w - 30},256 v8`, K, 5) +
    R(x, 262, w, 32, "#C9C9C9", 12, 6) + R(x + 12, 268, w - 24, 20, "!#FFFDE8", 10, 0) + Ln(`M${x + 26},274 h${w - 52}`, "!#FFFFFF", 5) + R(x - 8, 260, 22, 36, "#8C8C8C", 5, 5) + R(x + w - 14, 260, 22, 36, "#8C8C8C", 5, 5);
  S.o("ceiling_lights", "wall", lit("ceiling", tube(80, 480) + tube(720, 300) + tube(1100, 300)));
  S.o("exit_sign", "wall", (R(700, 460, 130, 64, NIGHT ? "!#5FE08A" : "#3FAE6A", 8) + C(742, 478, 7, "#FFFFFF", 0) + Ln("M742,486 l-6,18 l-12,10 M736,504 l12,10 M740,492 l14,6 M740,492 l-14,4", "#FFFFFF", 5) + Ln("M772,492 h36 M796,480 l12,12 l-12,12", "#FFFFFF", 6)));
  S.o("basket_sign", "wall", Ln("M1400,262 v28 M1600,262 v28", K, 5) + R(1360, 290, 280, 110, "#2F6FDE", 12) + P("M1430,330 h140 l-16,50 h-108z", "#FEEE95", 6) + Ln("M1450,330 l30,-26 M1550,330 l-30,-26", "#FEEE95", 7) + Ln("M1470,340 v32 M1500,340 v32 M1530,340 v32", "#2F6FDE", 5));
  // furniture
  const shelfRow = (y, items) => R(28, y, 590, 16, "#B2B2B2", 0, 5) + items;
  const cans = (x, y, col, k) => Array.from({ length: k }, (_, i) => R(x + i * 44, y - 56, 38, 56, col, 6, 5) + Ln(`M${x + i * 44 + 4},${y - 40} h30`, "#FFF7E3", 6)).join("");
  const boxes = (x, y, cols) => cols.map((c, i) => R(x + i * 62, y - 84, 54, 84, c, 4, 5) + C(x + i * 62 + 27, y - 52, 12, "#FFF7E3", 0)).join("");
  S.o("shelving", "furniture", R(20, 300, 606, 560, "#E9E9E9", 6) + R(20, 300, 606, 40, "#2F6FDE", 6) +
    shelfRow(450, cans(40, 450, "#E8231A", 5) + boxes(270, 450, ["#F2A900", "#F2A900", "#FF6320", "#FF6320", "#3FAE6A"])) +
    shelfRow(590, boxes(40, 590, ["#2F6FDE", "#2F6FDE", "#E0AAEE", "#E0AAEE"]) + [0, 1, 2, 3, 4].map((i) => bottle(300 + i * 60, 590, 110, ["#3FAE6A", "#2F6FDE", "#E8231A", "#3FAE6A", "#2F6FDE"][i], 40)).join("")) +
    shelfRow(730, cans(40, 730, "#F2A900", 6) + cans(320, 730, "#3FAE6A", 6)));
  S.o("fruit_crates", "furniture", R(30, 770, 190, 90, "#C99A5B", 4) + R(240, 770, 190, 90, "#C99A5B", 4) + Ln("M30,800 h190 M240,800 h190", "#A57A40", 5) +
    [50, 90, 130, 170].map((x) => C(x + 10, 764, 20, "#E8231A", 5)).join("") + [260, 300, 340, 380].map((x) => C(x + 10, 764, 20, "#FF6320", 5)).join("") + R(450, 770, 160, 90, "#C99A5B", 4) + P("M470,768 q40,-50 80,-20 q10,-6 20,0 q-50,40 -100,20z", "#F2A900", 6));
  S.o("checkout", "furniture", R(1330, 680, 380, 170, "#3FAE6A", 8) + R(1320, 660, 400, 28, "#3B3B48", 6) + Ln("M1360,674 h220", "#5A5A66", 6) + Ln("M1420,710 v120 M1520,710 v120 M1620,710 v120", "#2E8A52", 5));
  S.o("cash_register", "furniture", R(1600, 590, 100, 70, "#B2B2B2", 8) + R(1610, 540, 80, 50, "#3B3B48", 6) + R(1620, 550, 60, 30, NIGHT ? "!#7FFFB0" : "#9ED7F5", 2, 0) + Ln("M1614,610 h72 M1614,630 h72", K, 4));
  S.o("scale", "furniture", R(1400, 620, 110, 40, "#E9E9E9", 8) + R(1380, 604, 150, 18, "#C9C9C9", 6, 6) + C(1455, 640, 9, "#E8231A", 4));
  S.o("drinks_fridge", "furniture", lit(null, R(1740, 360, 170, 490, "#E8231A", 10) + R(1756, 400, 138, 430, NIGHT ? "!#DDF6FF" : "#CDEFFA", 6, 6) + [500, 620, 740].map((y) => Ln(`M1756,${y} h138`, K, 5) + [0, 1, 2, 3].map((i) => bottle(1764 + i * 32, y, 70, ["#3FAE6A", "#FF6320", "#2F6FDE", "#F2A900"][(i + y / 60) % 4], 24)).join("")).join("") + R(1766, 372, 60, 16, "#FFF7E3", 6, 0)));
  // foreground
  S.o("shopping_basket", "foreground", P("M700,980 H900 L880,1080 H720Z", "#E8231A") + Ln("M730,980 q70,-80 140,0", K, 10) + Ln("M760,990 l-6,80 M800,990 v80 M840,990 l6,80", "#B8160F", 5) + C(760, 970, 22, "#F2A900", 5) + R(800, 944, 40, 40, "#2F6FDE", 4, 5));
  S.o("shopping_cart", "foreground", Ln("M1560,800 h50 l50,170 h220 l30,-130 h-280", K, 10) + P("M1640,840 h270 l-30,130 h-200z", "none", 0) + Ln("M1700,840 l10,130 M1760,840 v130 M1820,840 l-6,130 M1650,880 h250 M1660,920 h228", "#8C8C8C", 5) + C(1690, 1040, 22, "#3B3B48") + C(1850, 1040, 22, "#3B3B48") + Ln("M1660,970 l20,50 h190", K, 9));
  S.o("banana_box", "foreground", R(20, 960, 240, 120, "#C99A5B", 6) + P("M50,960 q60,-70 120,-40 q10,-10 24,-4 q-70,70 -144,44z", "#F2A900", 6) + P("M90,960 q60,-60 130,-30 q8,-6 18,0 q-70,50 -148,30z", "#FEEE95", 6));
  return { wall, wb, floorY: 0.9, light: "ceiling", cams: { medium: cam(0, 396, 1216), close: cam(1216, 470, 704) } };
}

function classroom(S, o) {
  const wall = o.wall ?? "#F4B860", wb = 850;
  wallFill(S, wall);
  woodPanel(S, -10, 690, W + 20, wb - 690 - 28, "#E59A52", "#C77F3A");
  skirting(S, wb, 28, "#6C431D");
  floorboards(S, wb, "#C99A5B", "#A57A40");
  S.o("chalkboard", "wall", R(680, 290, 560, 270, "#8E5A2B", 8) + R(698, 308, 524, 234, "#2E5A43", 4, 5) + R(720, 548, 480, 18, "#8E5A2B", 4, 6) + R(780, 538, 40, 10, "#FFFFFF", 3, 0) +
    Ln("M750,360 m-40,0 a40,40 0 1,0 80,0 a40,40 0 1,0 -80,0 M830,460 l60,-90 l60,90z M990,420 h120 M1080,395 l30,25 l-30,25 M760,480 q30,-40 60,0 q30,40 60,0 M1010,480 h40 M1030,460 v40 M1100,480 h40", "!#F3F3EA", 6));
  S.o("planets_poster", "wall", R(90, 290, 300, 170, "#24385B", 6) + C(140, 375, 34, "#F2A900", 5) + C(200, 375, 12, "#B2B2B2", 4) + C(240, 375, 16, "#FF6320", 4) + C(290, 375, 20, "#2F6FDE", 4) + E(350, 375, 22, 22, "#DEC594", 4) + Ln("M322,380 q28,-14 56,-6", "#DEC594", 4) + `<circle cx="120" cy="315" r="3" fill="#FFF3B0"/><circle cx="260" cy="320" r="3" fill="#FFF3B0"/><circle cx="330" cy="430" r="3" fill="#FFF3B0"/>`);
  S.o("map", "wall", R(420, 300, 200, 150, "#9ED7F5", 4) + P("M440,340 q30,-20 60,0 q10,30 -20,50 q-40,10 -40,-50z", "#3FAE6A", 5) + P("M530,330 q50,-10 70,20 q-10,40 -50,30 q-30,-10 -20,-50z", "#3FAE6A", 5) + P("M510,400 q20,-6 30,14 q-10,24 -30,20z", "#3FAE6A", 5) + Ln("M420,300 v-14 M620,300 v-14", K, 5));
  S.o("clock", "wall", clock(1300, 340, 48, "#2F6FDE"));
  S.o("window", "wall", lit(NIGHT ? null : "window", windowObj({ x: 1400, y: 290, w: 300, h: 230, view: "hills", frame: "#FFF7E3" })));
  S.o("pennants", "wall", Ln("M1730,300 L1900,300", K, 5) + [0, 1, 2].map((i) => P(`M${1740 + i * 54},300 h44 l-22,52z`, ["#E8231A", "#2F6FDE", "#3FAE6A"][i], 5)).join(""));
  // furniture
  S.o("cabinet", "furniture", R(20, 690, 190, 160, "#2F6FDE", 6) + Ln("M115,696 V844", K, 6) + C(100, 770, 7, K, 0) + C(130, 770, 7, K, 0));
  S.o("globe", "furniture", Ln("M115,690 v-18", K, 10) + E(115, 690, 40, 10, "#8E5A2B", 6) + C(115, 600, 64, "#2F6FDE") + P("M80,570 q20,-14 40,0 q0,30 -30,40z M130,600 q20,-10 30,10 q-10,30 -30,20z", "#3FAE6A", 5) + P("M40,600 A76,76 0 0,0 190,610", "none", 7));
  const sdesk = (x) => R(x, 700, 180, 22, "#C99A5B", 6) + Ln(`M${x + 20},722 V850 M${x + 160},722 V850`, K, 14) + Ln(`M${x + 20},722 V850 M${x + 160},722 V850`, "#E9E9E9", 6) + R(x + 30, 690, 90, 12, "#FFF7E3", 2, 5) + R(x + 128, 692, 30, 8, "#F2A900", 2, 4);
  S.o("student_desk_a", "furniture", R(250, 620, 14, 230, "#E8231A", 6) + sdesk(240));
  S.o("student_desk_b", "furniture", R(450, 620, 14, 230, "#3FAE6A", 6) + sdesk(440));
  S.o("teacher_desk", "furniture", R(1330, 660, 320, 28, "#8E5A2B", 6) + R(1346, 688, 288, 162, "#A57A40", 6) + Ln("M1490,694 V844", K, 6) + C(1470, 760, 7, K, 0) + C(1510, 760, 7, K, 0));
  S.o("apple", "furniture", C(1380, 636, 22, "#E8231A", 6) + Ln("M1380,614 v-10", K, 5) + P("M1382,606 q14,-12 22,0 q-10,8 -22,0z", "#3FAE6A", 4));
  S.o("book_stack", "furniture", R(1540, 636, 90, 24, "#2F6FDE", 4, 6) + R(1550, 612, 76, 24, "#F2A900", 4, 6) + R(1544, 588, 84, 24, "#E8231A", 4, 6));
  S.o("bookshelf", "furniture", R(1700, 520, 200, 330, "#8E5A2B", 6) + R(1706, 680, 188, 14, "#6C431D", 0, 5) + books(1716, 680, [[26, 120, "#E8231A"], [30, 110, "#2F6FDE"], [24, 126, "#3FAE6A"], [28, 100, "#F2A900"], [26, 116, "#E0AAEE"], [24, 90, "#FF6320", 14]]) + books(1716, 840, [[30, 120, "#013672"], [26, 110, "#3FAE6A"], [32, 130, "#F2A900"], [24, 100, "#E8231A"], [28, 124, "#2F6FDE"]]));
  // foreground
  S.o("school_bag", "foreground", R(40, 900, 210, 190, "#2F6FDE", 40) + R(70, 960, 150, 80, "#2556B3", 16, 6) + P("M90,900 q55,-80 110,0", "none", 10) + R(120, 990, 50, 14, "#F2A900", 4, 5));
  S.o("desk_front", "foreground", R(1400, 990, 540, 32, "#C99A5B", 6) + Ln("M1440,1022 V1090 M1900,1022 V1090", K, 16) + Ln("M1440,1022 V1090 M1900,1022 V1090", "#E9E9E9", 7) + R(1560, 920, 70, 70, "#E8231A", 8, 6) + Ln("M1574,920 l-10,-50 M1596,920 v-56 M1616,920 l12,-46", "#F2A900", 9) + R(1680, 970, 160, 20, "#FFF7E3", 2, 5));
  S.o("paper_ball", "foreground", C(1110, 1050, 22, "#FFF7E3", 6) + Ln("M1098,1044 l12,10 l10,-12", "#B2B2B2", 4));
  return { wall, wb, floorY: 0.89, light: "window", cams: { medium: cam(0, 396, 1216), close: cam(576, 230, 768) } };
}

function lab(S, o) {
  const wall = o.wall ?? "#B9E3F0", wb = 860;
  wallFill(S, wall);
  wallTiles(S, -10, 600, W + 20, wb - 600, "#E3F4F8", "#A9CFD9", 64);
  skirting(S, wb, 22, "#3D5A73");
  floorTiles(S, wb, "#A9C2CF", "#9AB5C3", "#7F98A6", 12);
  S.o("element_poster", "wall", R(80, 280, 340, 150, "#FFF7E3", 4) + Array.from({ length: 18 }, (_, i) => { const c = i % 9, r = Math.floor(i / 9); return R(100 + c * 34, 300 + r * 40, 28, 32, ["#E8231A", "#F2A900", "#3FAE6A", "#2F6FDE", "#E0AAEE", "#FF6320"][(c + r * 2) % 6], 3, 4); }).join("") + R(100, 384, 300, 26, "#CBFD93", 3, 4));
  S.o("bottle_shelf", "wall", shelfPlank(60, 540, 560, "#E9E9E9") + bottle(80, 540, 80, "#8E5A2B", 38) + bottle(140, 540, 70, "#3FAE6A", 34) + jar(200, 540, 54, 70, "#E0AAEE", "#3B3B48") + bottle(280, 540, 90, "#2F6FDE", 40) + jar(350, 540, 60, 60, "#FEEE95", "#3B3B48") + bottle(440, 540, 76, "#E8231A", 36) + R(510, 490, 90, 50, "#FFF7E3", 4, 6));
  S.o("whiteboard", "wall", R(720, 290, 480, 240, "#F6F6F2", 8) + R(720, 290, 480, 240, "none", 8) + R(760, 520, 400, 14, "#B2B2B2", 4, 5) +
    Ln("M840,400 L900,360 L960,400 L1020,360 M900,360 v-50 M1020,360 l40,-30 M960,400 v50", "#2F6FDE", 6) + C(840, 400, 16, "#E8231A", 5) + C(900, 360, 16, "#3B3B48", 5) + C(960, 400, 16, "#E8231A", 5) + C(1020, 360, 16, "#3B3B48", 5) + C(900, 310, 12, "#B2B2B2", 5) + C(1060, 330, 12, "#B2B2B2", 5) + C(960, 450, 12, "#B2B2B2", 5) + Ln("M1100,340 h60 M1100,370 h40 M1100,400 h56", "#B2B2B2", 6));
  S.o("clock", "wall", clock(1800, 340, 50, "#3D5A73"));
  S.o("hazard_sign", "wall", P("M1700,470 L1760,370 L1820,470Z", "#F2A900") + P("M1760,452 q-24,-10 -10,-36 q4,14 10,6 q-4,-20 10,-30 q0,22 14,28 q10,24 -24,32z", K, 0));
  S.o("wall_lamp", "wall", lit("lamp", glow(circlePath(1250, 340, 110), 0.3) + R(1238, 380, 24, 40, "#B2B2B2", 4, 6) + P("M1214,384 L1286,384 L1272,326 L1228,326Z", "!#FFF2A6")));
  // furniture
  S.o("lab_bench", "furniture", R(20, 660, 600, 190, "#E9E9E9", 6) + R(10, 640, 620, 26, "#3B3B48", 4) + Ln("M220,672 V846 M420,672 V846 M26,740 H214 M426,740 H614", K, 6) + C(117, 706, 7, K, 0) + C(117, 790, 7, K, 0) + C(320, 760, 7, K, 0) + C(525, 706, 7, K, 0) + C(525, 790, 7, K, 0));
  S.o("microscope", "furniture", R(40, 620, 120, 22, "#3B3B48", 6) + P("M120,620 V560 Q120,520 90,500", "none", 14) + R(70, 470, 36, 90, "#E9E9E9", 6, 6).replace("<rect", `<rect transform="rotate(-25 88 515)"`) + R(64, 580, 80, 14, "#3B3B48", 4, 5) + C(130, 560, 12, "#B2B2B2", 5));
  S.o("flask_set", "furniture", P("M220,640 L250,580 V540 h30 V580 L310,640Z", "#DFF3FA") + P("M230,640 L246,606 h38 L300,640Z", "#3FAE6A", 0) + P("M220,640 L250,580 V540 h30 V580 L310,640Z", "none") + C(370, 606, 34, "#DFF3FA") + R(358, 540, 24, 40, "#DFF3FA", 4, 6) + P("M338,612 a34,34 0 0,0 64,0z", "#FF007D", 0) + C(370, 606, 34, "none") + C(266, 616, 5, "#FFFFFF", 0) + C(380, 590, 5, "#FFFFFF", 0));
  S.o("test_tube_rack", "furniture", R(450, 610, 170, 30, "#C99A5B", 4) + [470, 510, 550, 590].map((x, i) => R(x, 560, 18, 70, "#DFF3FA", 9, 5) + R(x + 3, 600, 12, 26, ["#E8231A", "#3FAE6A", "#F2A900", "#2F6FDE"][i], 6, 0)).join("") + R(450, 600, 170, 14, "#C99A5B", 4, 5));
  S.o("fume_hood", "furniture", R(1330, 300, 330, 550, "#E9E9E9", 8) + R(1350, 360, 290, 240, "#3B3B48", 4, 6) + R(1356, 366, 278, 228, NIGHT ? "!#4A6A8A" : "#BFE6F7", 2, 0) + bottle(1390, 594, 100, "#3FAE6A", 40) + C(1500, 560, 30, "#DFF3FA", 6) + P("M1478,568 a30,30 0 0,0 44,0z", "#FF6320", 0) + R(1350, 410, 290, 16, "#B2B2B2", 0, 5) + R(1340, 610, 310, 22, "#3B3B48", 4) + R(1350, 640, 290, 200, "#C9C9C9", 4, 6) + Ln("M1495,646 V836", K, 6) + R(1560, 316, 60, 30, "#3FAE6A", 4, 5));
  S.o("storage_cabinet", "furniture", R(1690, 500, 210, 350, "#E9E9E9", 6) + R(1706, 516, 84, 220, "#CDEFFA", 4, 5) + R(1800, 516, 84, 220, "#CDEFFA", 4, 5) + Ln("M1706,626 h84 M1800,626 h84", K, 5) + bottle(1716, 626, 60, "#8E5A2B", 26) + bottle(1750, 626, 50, "#2F6FDE", 26) + jar(1814, 626, 50, 50, "#3FAE6A", "#3B3B48") + bottle(1720, 736, 70, "#E8231A", 28) + jar(1810, 736, 60, 60, "#F2A900", "#3B3B48") + R(1706, 750, 178, 90, "#C9C9C9", 4, 5));
  // foreground
  S.o("lab_stool", "foreground", E(160, 860, 110, 26, "#2F6FDE") + Ln("M90,880 L60,1090 M230,880 L260,1090 M120,886 L110,1090 M200,886 L210,1090", K, 12) + Ln("M80,990 H240", K, 8));
  S.o("gas_cylinder", "foreground", R(1640, 800, 110, 290, "#3FAE6A", 40) + R(1670, 760, 50, 46, "#B2B2B2", 6, 6) + R(1660, 744, 70, 18, "#3B3B48", 4, 6) + R(1640, 880, 110, 22, "#FFF7E3", 0, 5));
  S.o("safety_goggles", "foreground", R(700, 1010, 200, 60, "#F2A900", 26) + R(718, 1022, 74, 36, "#BFE6F7", 16, 5) + R(808, 1022, 74, 36, "#BFE6F7", 16, 5));
  return { wall, wb, floorY: 0.9, light: "lamp", cams: { medium: cam(704, 396, 1216), close: cam(0, 400, 704) } };
}

function gym(S, o) {
  const wall = o.wall ?? "#E9573F", wb = 850;
  wallFill(S, wall);
  S.tex("stripe", `<rect x="-10" y="620" width="${W + 20}" height="44" fill="${tone("#F2A900")}"/>` + Ln(`M-10,620 H${W + 10} M-10,664 H${W + 10}`, K, 6));
  skirting(S, wb, 30, "#2F2F38");
  floorboards(S, wb, "#DDAA66", "#BB8A4A");
  S.add(Ln(`M-10,${wb + 110} H${W + 10}`, "#FFFFFF", 10));
  S.o("bolt_poster", "wall", R(90, 290, 200, 260, "#24385B", 6) + P("M210,310 L140,430 H190 L160,530 L250,390 H200 L230,310Z", "#F2A900", 6));
  S.o("clock", "wall", clock(420, 360, 56, "#2F2F38"));
  S.o("window", "wall", lit(NIGHT ? null : "window", windowObj({ x: 740, y: 290, w: 440, h: 230, view: "city", panes: "vert", frame: "#E9E9E9" })));
  S.o("speaker", "wall", R(1200, 290, 74, 110, "#2F2F38", 10) + C(1237, 325, 18, "#5A5A66", 5) + C(1237, 372, 12, "#5A5A66", 5));
  S.o("towel_hooks", "wall", Ln("M1340,320 H1620", "#8E5A2B", 14) + Ln("M1340,320 H1620", K, 3) + P("M1370,320 h70 v120 h-70z", "#2FB39A", 7) + P("M1470,320 h70 v100 h-70z", "#FEEE95", 7) + C(1590, 340, 14, "#B2B2B2", 6));
  // furniture
  S.o("medicine_ball", "furniture", C(70, 800, 50, "#3B3B48") + Ln("M24,790 q46,24 92,0 M70,752 v96", "#F2A900", 6));
  S.o("treadmill", "furniture", P("M140,850 L170,790 H600 L620,850Z", "#3B3B48") + R(160, 776, 450, 22, "#5A5A66", 10, 6) + Ln("M560,780 L520,560", K, 16) + Ln("M560,780 L520,560", "#B2B2B2", 6) + R(470, 520, 130, 60, "#3B3B48", 10) + R(490, 534, 70, 30, NIGHT ? "!#7FFFB0" : "#3FAE6A", 4, 0) + Ln("M480,560 L380,620", K, 12));
  S.o("weight_rack", "furniture", R(1330, 560, 18, 290, "#3B3B48", 4) + R(1582, 560, 18, 290, "#3B3B48", 4) + [620, 710, 800].map((y, r) => R(1330, y, 270, 14, "#5A5A66", 2, 6) + [0, 1, 2].map((i) => { const x = 1362 + i * 76, ph = 46 - r * 6; return R(x, y - ph / 2 - 6, 56, 12, "#B2B2B2", 4, 5) + R(x - 8, y - ph - 2, 18, ph, "#E8231A", 6, 5) + R(x + 46, y - ph - 2, 18, ph, "#E8231A", 6, 5); }).join("")).join(""));
  S.o("kettlebells", "furniture", [1640, 1710].map((x, i) => C(x, 818, 30, i ? "#2F6FDE" : "#3FAE6A") + P(`M${x - 18},${790} q0,-34 18,-34 q18,0 18,34`, "none", 9)).join(""));
  S.o("punching_bag", "furniture", Ln("M1760,262 H1860 M1810,262 V310", K, 10) + Ln("M1810,310 L1770,350 M1810,310 L1850,350", K, 5) + R(1760, 350, 100, 330, "#E8231A", 40) + R(1760, 400, 100, 20, "#B8160F", 0, 5) + R(1760, 600, 100, 20, "#B8160F", 0, 5));
  // foreground
  S.o("gym_bag", "foreground", R(30, 930, 290, 150, "#2F6FDE", 50) + P("M100,940 q75,-80 150,0", "none", 10) + Ln("M80,990 H270", "#2556B3", 6) + R(150, 960, 50, 20, "#F2A900", 4, 5));
  S.o("dumbbell", "foreground", R(830, 1032, 160, 16, "#B2B2B2", 6, 6) + R(800, 1004, 40, 72, "#3B3B48", 10) + R(980, 1004, 40, 72, "#3B3B48", 10));
  S.o("exercise_ball", "foreground", C(1760, 990, 150, "#2FB39A") + Ln("M1640,930 q120,40 240,0 M1630,1020 q130,40 260,0", "#1E8C78", 6));
  S.o("water_bottle", "foreground", R(1560, 970, 50, 110, "#E0AAEE", 14) + R(1568, 946, 34, 28, "#3B3B48", 6, 6));
  return { wall, wb, floorY: 0.89, light: "window", cams: { medium: cam(704, 396, 1216), close: cam(0, 460, 768) } };
}

function doctor(S, o) {
  const wall = o.wall ?? "#A6E3D0", wb = 860;
  wallFill(S, wall);
  S.tex("stripe", `<rect x="-10" y="600" width="${W + 20}" height="30" fill="${tone("#2F8F83")}"/>` + Ln(`M-10,600 H${W + 10} M-10,630 H${W + 10}`, K, 6));
  skirting(S, wb, 22, "#2F8F83");
  floorTiles(S, wb, "#E3EBE6", "#CFDCD5", "#A9BDB3", 14);
  S.o("eye_chart", "wall", R(80, 290, 180, 260, "#FFFFFF", 6) + [[0, 26], [1, 18], [2, 13], [3, 9], [4, 7]].map(([r, s]) => { const k = r + 1, y = 330 + r * 46; return Array.from({ length: k }, (_, i) => C(170 - ((k - 1) * s * 2.6) / 2 + i * s * 2.6, y, s, K, 0)).join(""); }).join(""));
  S.o("anatomy_poster", "wall", R(290, 290, 190, 260, "#FFF7E3", 6) + C(385, 340, 26, "#F2B98C", 5) + P("M345,372 h80 l10,110 h-30 v40 h-40 v-40 h-30z", "#F2B98C", 5) + P("M372,410 q-14,-14 0,-24 q14,10 0,24z M398,410 q14,-14 0,-24 q-14,10 0,24z", "#E8231A", 0) + P("M385,428 q-22,-16 -10,-28 q10,-4 10,6 q0,-10 10,-6 q12,12 -10,28z", "#E8231A", 4));
  S.o("bp_monitor", "wall", R(510, 320, 110, 130, "#E9E9E9", 10) + C(565, 375, 36, "#FFF7E3", 6) + Ln("M565,375 l20,-20", "#E8231A", 5) + Ln("M565,450 q0,60 -40,80", K, 6) + R(500, 520, 50, 40, "#2F6FDE", 8, 6));
  S.o("window", "wall", lit("window", windowObj({ x: 760, y: 290, w: 400, h: 260, view: "city", blinds: true, frame: "#FFFFFF" })));
  S.o("sanitizer", "wall", R(1206, 400, 60, 100, "#FFFFFF", 10) + R(1218, 380, 36, 24, "#2F6FDE", 6, 6) + R(1222, 440, 28, 36, "#9ED7F5", 4, 4));
  S.o("medicine_cabinet", "wall", R(1380, 300, 230, 170, "#FFFFFF", 8) + R(1396, 316, 92, 138, "#CDEFFA", 4, 5) + R(1502, 316, 92, 138, "#CDEFFA", 4, 5) + Ln("M1396,386 h92 M1502,386 h92", K, 5) + bottle(1404, 386, 56, "#FF6320", 26) + bottle(1440, 386, 48, "#2F6FDE", 26) + jar(1512, 386, 40, 44, "#3FAE6A", "#FFFFFF") + R(1410, 420, 60, 34, "#E9E9E9", 4, 5) + bottle(1530, 454, 52, "#E8231A", 30) + P("M1586,312 h-20 v-20 h20 z", "none", 0) + R(1470, 270, 50, 30, "#E8231A", 4, 0) + R(1488, 262, 14, 46, "#FFFFFF", 2, 0) + R(1472, 278, 46, 14, "#FFFFFF", 2, 0));
  // furniture
  S.o("exam_bed", "furniture", R(40, 660, 540, 60, "#2FB39A", 20) + R(60, 650, 140, 30, "#FFF7E3", 14, 6) + R(220, 644, 340, 20, "#FFFFFF", 4, 5) + R(60, 720, 500, 30, "#E9E9E9", 4, 6) + Ln("M80,750 V850 M540,750 V850", K, 16) + Ln("M80,750 V850 M540,750 V850", "#B2B2B2", 6) + E(580, 654, 18, 22, "#FFFFFF", 6));
  S.o("step_stool", "furniture", R(420, 790, 160, 26, "#2F6FDE", 6) + Ln("M440,816 V850 M560,816 V850", K, 12));
  S.o("desk", "furniture", R(1330, 660, 320, 26, "#C99A5B", 6) + R(1346, 686, 140, 164, "#A57A40", 6) + Ln("M1352,740 h128 M1352,794 h128", K, 5) + Ln("M1620,686 V850", K, 16) + Ln("M1620,686 V850", "#A57A40", 7));
  S.o("monitor", "furniture", R(1500, 520, 140, 100, "#3B3B48", 10) + R(1512, 532, 116, 76, NIGHT ? "!#7FD3FF" : "#9ED7F5", 4, 0) + Ln("M1520,570 h20 l10,-20 l14,40 l10,-20 h40", "#E8231A", 5) + R(1556, 620, 28, 40, "#3B3B48", 4, 6));
  S.o("lollipop_jar", "furniture", Ln("M1370,600 l-10,-40 M1390,600 v-44 M1410,600 l10,-40", K, 5) + C(1360, 556, 14, "#E8231A", 5) + C(1390, 548, 14, "#F2A900", 5) + C(1420, 556, 14, "#FF007D", 5) + R(1350, 596, 80, 64, "#DFF3FA", 14));
  S.o("stethoscope", "furniture", P("M1440,660 q0,-50 30,-50 q30,0 30,50", "none", 7) + C(1470, 654, 12, "#B2B2B2", 5));
  S.o("skeleton", "furniture", Ln("M1790,850 V800 M1740,850 h100", K, 10) + C(1790, 380, 40, "#FFF7E3") + C(1776, 376, 8, K, 0) + C(1804, 376, 8, K, 0) + Ln("M1778,402 h24", K, 4) + Ln("M1790,420 V640", "#FFF7E3", 14) + Ln("M1790,420 V640", K, 3) +
    [460, 490, 520, 550].map((y) => P(`M1750,${y} q40,-14 80,0`, "none", 10) + P(`M1750,${y} q40,-14 80,0`, "none", 0) + Ln(`M1750,${y} q40,-14 80,0`, "#FFF7E3", 5)).join("") +
    Ln("M1750,440 L1720,560 L1730,640 M1830,440 L1860,560 L1850,640 M1760,640 h60 M1770,650 L1760,800 M1810,650 L1820,800", K, 14) + Ln("M1750,440 L1720,560 L1730,640 M1830,440 L1860,560 L1850,640 M1760,640 h60 M1770,650 L1760,800 M1810,650 L1820,800", "#FFF7E3", 6));
  // foreground
  S.o("plant", "foreground", pottedPlant(140, 1080, 1.8, "#FFFFFF", "#3FAE6A"));
  S.o("rolling_stool", "foreground", E(1660, 900, 110, 30, "#2FB39A") + Ln("M1660,930 V1020 M1580,1060 L1660,1020 L1740,1060", K, 12) + C(1580, 1064, 14, K, 0) + C(1740, 1064, 14, K, 0));
  S.o("pedal_bin", "foreground", R(470, 960, 130, 130, "#E9E9E9", 16) + R(462, 946, 146, 24, "#B2B2B2", 10, 6) + R(500, 1060, 70, 16, "#3B3B48", 4, 5));
  return { wall, wb, floorY: 0.89, light: "window", cams: { medium: cam(0, 396, 1216), close: cam(1216, 300, 704) } };
}

function bar(S, o) {
  const wall = o.wall ?? "#7A3B52", wb = 860;
  wallFill(S, wall);
  wallpaper(S, 0, 0, W, 600, shade(wall, 0.85), "stars");
  woodPanel(S, -10, 600, W + 20, wb - 600 - 24, "#6C431D", "#4F3015");
  skirting(S, wb, 24, "#3A2412");
  floorboards(S, wb, "#8E5A2B", "#6C431D");
  S.o("bottle_shelves", "wall", R(40, 290, 570, 280, "#3A2412", 6) + R(50, 300, 550, 260, "#5A2E40", 2, 0) + shelfPlank(50, 420, 550, "#8E5A2B") + shelfPlank(50, 540, 550, "#8E5A2B") +
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => bottle(66 + i * 52, 420, 80 + (i % 3) * 14, ["#3FAE6A", "#F2A900", "#8E5A2B", "#E8231A", "#2F6FDE", "#E0AAEE"][i % 6], 34)).join("") +
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => bottle(72 + i * 58, 540, 70 + ((i + 1) % 3) * 12, ["#8E5A2B", "#3FAE6A", "#FF6320", "#2F6FDE", "#F2A900"][i % 5], 38)).join(""));
  S.o("string_lights", "wall", lit("string_lights", Ln("M660,270 Q810,320 960,276 Q1110,320 1260,270", K, 4) + [690, 750, 810, 870, 930, 990, 1050, 1110, 1170, 1230].map((x, i) => { const y = i < 5 ? 270 + Math.sin(((x - 660) / 300) * Math.PI) * 40 : 276 + Math.sin(((x - 960) / 300) * Math.PI) * 40; return C(x, y + 16, 11, i % 2 ? "!#FFE58A" : "!#FF9EC4", 4); }).join("")));
  S.o("neon_sign", "wall", lit("neon", `<path d="M960,330 m-100,0 a100,80 0 1,0 200,0 a100,80 0 1,0 -200,0" fill="#FF5FA8" fill-opacity="0.18"/>` + Ln("M900,310 H1020 L960,380 Z M960,380 V440 M925,446 H995", K, 16) + Ln("M900,310 H1020 L960,380 Z M960,380 V440 M925,446 H995", "!#FF5FA8", 7) + C(1000, 300, 12, "none", 0) + Ln("M995,316 m-12,0 a12,12 0 1,0 24,0 a12,12 0 1,0 -24,0", "!#7FFFB0", 6)));
  S.o("vinyl_frame", "wall", frame(1310, 300, 130, 130, "record", "#F2A900", "#24385B"));
  S.o("dartboard", "wall", C(1560, 380, 76, "#1F1F24") + C(1560, 380, 60, "#F1CF91", 5) + C(1560, 380, 44, "#E8231A", 5) + C(1560, 380, 28, "#F1CF91", 5) + C(1560, 380, 12, "#3FAE6A", 5) + Ln("M1560,320 V440 M1500,380 H1620 M1518,338 L1602,422 M1602,338 L1518,422", K, 3));
  S.o("mirror", "wall", C(1800, 360, 70, "#F2A900") + C(1800, 360, 54, "#9C6B86", 5) + Ln("M1776,330 l30,-20 M1772,356 l50,-34", "#C9A5B8", 6));
  // furniture
  S.o("bar_counter", "furniture", R(20, 640, 600, 210, "#8E5A2B", 6) + Ln("M120,650 V846 M220,650 V846 M320,650 V846 M420,650 V846 M520,650 V846", "#6C431D", 6) + R(10, 618, 620, 30, "#3A2412", 6) + Ln("M20,820 H620", "#F2A900", 8));
  S.o("beer_taps", "furniture", R(410, 600, 200, 22, "#B2B2B2", 6, 6) + [440, 500, 560].map((x, i) => R(x - 8, 540, 16, 62, "#B2B2B2", 4, 5) + R(x - 12, 506, 24, 40, ["#F2A900", "#E8231A", "#3FAE6A"][i], 8, 5)).join(""));
  S.o("glassware", "furniture", P("M80,560 h80 l-40,40z", "#DFF3FA", 6) + Ln("M120,600 v18 M100,618 h40", K, 6) + P("M90,566 h60 l-30,30z", "#FF6320", 0) + R(190, 560, 50, 58, "#F2A900", 6, 6) + R(190, 554, 50, 14, "#FFF7E3", 6, 6) + R(270, 540, 40, 78, "#B2B2B2", 10, 6) + R(274, 524, 32, 20, "#B2B2B2", 6, 6));
  const stool = (x) => E(x, 700, 50, 14, "#E8231A") + Ln(`M${x},714 V860 M${x - 30},860 h60 M${x - 24},800 h48`, K, 9);
  S.o("stool_a", "furniture", stool(150));
  S.o("stool_b", "furniture", stool(400));
  S.o("high_table", "furniture", E(1460, 660, 100, 16, "#3A2412") + Ln("M1460,676 V850 M1410,852 h100", K, 12) + P("M1430,646 h30 l-4,-50 h-22z", "#F2A900", 6) + P("M1484,646 q-4,-20 10,-34 h12 q14,14 10,34z", "#E8231A", 6));
  S.o("jukebox", "furniture", lit(null, P("M1660,850 V560 Q1660,440 1770,440 Q1880,440 1880,560 V850Z", "#E8231A") + P("M1690,560 Q1690,476 1770,476 Q1850,476 1850,560 V640 H1690Z", NIGHT ? "!#FFE58A" : "#F2A900", 6) + Ln("M1720,520 h100 M1710,560 h120 M1710,600 h120", "#C98100", 5) + R(1700, 660, 140, 90, "#3B3B48", 8, 6) + Ln("M1720,690 h100 M1720,720 h100", "#5A5A66", 6) + R(1700, 770, 140, 60, "#B8160F", 8, 6)));
  // foreground
  S.o("front_stool", "foreground", E(180, 860, 120, 30, "#E8231A") + Ln("M110,890 L80,1090 M250,890 L280,1090 M100,1000 H260", K, 14));
  S.o("drinks_table", "foreground", P("M1440,1090 L1480,972 H1930 V1090Z", "#3A2412") + Ln("M1460,1014 H1930", "#5A3A22", 5) + P("M1560,972 h50 l-6,-90 h-38z", "#F2A900", 6) + R(1556, 874, 58, 18, "#FFF7E3", 6, 6) + P("M1680,900 h80 l-40,40z", "#DFF3FA", 6) + P("M1690,906 h60 l-30,30z", "#3FAE6A", 0) + Ln("M1720,940 v30 M1696,972 h48", K, 6));
  return { wall, wb, floorY: 0.9, light: "neon", cams: { medium: cam(0, 396, 1216), close: cam(1216, 360, 704) } };
}

function bus(S, o) {
  const wall = o.wall ?? "#E8E1C8", wb = 860;
  wallFill(S, wall);
  S.tex("panels", Ln("M650,262 V600 M1290,262 V600 M-10,600 H1930", shade(wall, 0.8), 5) + `<rect x="-10" y="600" width="${W + 20}" height="${wb - 600}" fill="${tone("#2F6FDE")}"/>` + Ln(`M-10,600 H${W + 10}`, K, 6));
  S.tex("ribbed_floor", floorBand(wb, "#6E6E78") + topLine(wb) + Ln(rowYs(wb, 20, 1.2).map((y) => `M-10,${y} H${W + 10}`).join(""), "#5A5A64", 5) + `<rect x="-10" y="${wb + 4}" width="${W + 20}" height="16" fill="${tone("#F2A900")}"/>` + Ln(`M-10,${wb + 20} H${W + 10}`, K, 4));
  const busWin = (x, w) => R(x, 320, w, 250, "#3B3B48", 20) + R(x + 14, 334, w - 28, 222, NIGHT ? "!" + NIGHT_SKY : "#9ED7F5", 12, 0) +
    (NIGHT ? moonStars(x + 14, 334, w - 28, 140, NIGHT_SKY) : cloud(x + w * 0.3, 380, 0.9)) +
    [0.05, 0.25, 0.45, 0.62, 0.8].map((f, i) => { const bx = x + 14 + (w - 28) * f, bw = (w - 28) * 0.17, bh = 60 + (i % 3) * 40; return R(bx, 556 - bh, bw, bh, ["#B8C4D6", "#C9B8D6", "#A9BCCB"][i % 3], 0, 5) + Ln(`M${n(bx + 10)},${556 - bh + 18} h${n(bw - 20)} M${n(bx + 10)},${556 - bh + 42} h${n(bw - 20)}`, NIGHT ? "!#FFD86B" : "#6F86A8", 8); }).join("") +
    R(x + 14, 334, w - 28, 222, "none", 12, 6);
  S.o("window_left", "wall", lit(NIGHT ? null : "window", busWin(50, 500)));
  S.o("window_center", "wall", busWin(700, 520));
  S.o("window_right", "wall", busWin(1370, 500));
  S.o("ad_panel", "wall", R(570, 330, 110, 200, "#FEEE95", 8) + C(625, 390, 30, "#FF6320", 5) + R(590, 440, 70, 16, "#2F6FDE", 4, 0) + R(590, 470, 50, 16, "#2F6FDE", 4, 0));
  S.o("route_map", "wall", R(1230, 330, 100, 200, "#FFF7E3", 8) + Ln("M1280,350 V510", "#E8231A", 8) + [360, 400, 440, 480, 506].map((y) => C(1280, y, 9, "#FFFFFF", 5)).join("") + C(1280, 440, 13, "#E8231A", 5));
  S.o("grab_rail", "wall", Ln("M-10,276 H1930", K, 16) + Ln("M-10,276 H1930", "#F2A900", 7) + [740, 840, 940, 1040, 1140].map((x) => Ln(`M${x},284 v40`, K, 5) + C(x, 340, 16, "none", 7)).join(""));
  const dome = (x) => glow(`M${x - 50},318 L${x + 50},318 L${x + 200},600 L${x - 200},600Z`, 0.2) + glow(circlePath(x, 318, 70), 0.35) +
    P(`M${x - 60},310 Q${x - 60},346 ${x},346 Q${x + 60},346 ${x + 60},310Z`, NIGHT ? "!#FFF6C8" : "#FFFDF0", 6) + Ln(`M${x - 34},322 q34,14 68,0`, NIGHT ? "!#FFFFFF" : "#E9E9E9", 4);
  S.o("light_strip", "wall", lit(NIGHT ? "ceiling" : null, R(40, 296, 1840, 14, NIGHT ? "!#FFF2A6" : "#FFFFFF", 6, 5) + glow(`M40,310 H1880 L1880,330 H40Z`, 0.4) +
    dome(330) + dome(960) + dome(1600)));
  // furniture
  const seats = (x, w) => R(x, 600, w, 150, "#E8231A", 24) + Ln(Array.from({ length: Math.floor(w / 130) }, (_, i) => `M${x + 130 * (i + 1) - 4},606 V744`).join(""), "#B8160F", 6) + R(x - 10, 740, w + 20, 50, "#E8231A", 20) + R(x + 20, 790, w - 40, 60, "#3B3B48", 6);
  S.o("seats_left", "furniture", seats(30, 520));
  S.o("seats_right", "furniture", seats(1380, 510));
  const pole = (x) => Ln(`M${x},276 V860`, K, 22) + Ln(`M${x},276 V860`, "#F2A900", 12) + E(x, 860, 24, 8, "#B2B2B2", 6);
  S.o("pole_left", "furniture", pole(610));
  S.o("pole_right", "furniture", pole(1352) + R(1338, 520, 28, 40, "#E8231A", 8, 6) + C(1352, 540, 7, "#FFFFFF", 0));
  S.o("stop_button", "furniture", R(596, 520, 28, 40, "#E8231A", 8, 6) + C(610, 540, 7, "#FFFFFF", 0));
  // foreground
  S.o("seat_back", "foreground", R(-20, 800, 380, 300, "#E8231A", 40) + R(20, 840, 300, 40, "#B8160F", 14, 6) + Ln("M340,800 V1090", K, 0));
  S.o("pole_front", "foreground", Ln("M1720,-20 V1100", K, 30) + Ln("M1720,-20 V1100", "#F2A900", 18) + R(1700, 600, 40, 60, "#E8231A", 10, 6));
  S.o("shopping_bag", "foreground", P("M1020,960 H1160 L1170,1090 H1010Z", "#F1CF91") + P("M1050,960 q40,-60 80,0", "none", 7) + P("M1040,950 q20,-40 50,-20 q20,-30 40,10z", "#3FAE6A", 6));
  return { wall, wb, floorY: 0.9, light: NIGHT ? "ceiling" : "window", cams: { medium: cam(0, 396, 1216), close: cam(1216, 330, 704) } };
}

// ---------- abstract backgrounds (no object minimum; the centre stays readable) ----------
function insideBody(S, o) {
  const wall = o.wall ?? "#E8706A";
  wallFill(S, wall);
  S.tex("vessel", P("M-10,-10 H1930 V170 Q1440,250 960,190 Q480,130 -10,220Z", "#B8423F") + P("M-10,1090 H1930 V880 Q1440,820 960,890 Q480,950 -10,860Z", "#B8423F") +
    Ln("M-10,150 Q480,90 960,150 Q1440,210 1930,120 M-10,930 Q480,1000 960,940 Q1440,880 1930,950", "#9A3330", 6));
  S.tex("nerves", Ln("M-10,320 C200,280 260,420 420,380 S600,300 560,250 M1930,700 C1700,760 1660,640 1520,690 S1360,800 1400,860 M1930,340 C1760,300 1720,420 1600,380", "#F2C14E", 7) + [[420, 380], [1520, 690], [1600, 380]].map(([x, y]) => C(x, y, 12, "#F2C14E", 5)).join(""));
  const cell = (x, y, r, rot) => `<g transform="rotate(${rot} ${x} ${y})">${E(x, y, r, r * 0.62, "#D62828")}${E(x, y, r * 0.5, r * 0.26, "#B01E1E", 0)}</g>`;
  const white = (x, y, r) => C(x, y, r, "#FFF3D6") + C(x - r * 0.3, y - r * 0.25, r * 0.38, "#E0AAEE", 0) + C(x + r * 0.35, y + r * 0.3, r * 0.16, "#E0AAEE", 0);
  const platelet = (x, y, r) => E(x, y, r, r * 0.6, "#F2C14E", 5);
  // a neuron: soma with dendrites, an axon trailing off the right edge (mid-ground, below and right of the centre)
  S.tex("neuron", Ln("M1930,560 C1760,600 1560,560 1420,660 S1300,760 1250,740", "#F2C14E", 12) + Ln("M1930,560 C1760,600 1560,560 1420,660 S1300,760 1250,740", "#FFE08A", 4) +
    Ln("M1210,730 l-60,-50 l-20,-40 M1150,680 l-46,6 M1200,760 l-70,40 l-30,50 M1130,800 l-40,-8 M1240,700 l20,-70 l40,-30 M1260,630 l-30,-40", "#F2C14E", 9) +
    C(1220, 735, 38, "#F2C14E") + C(1214, 730, 16, "#D9952B", 0) + [[1480, 626], [1640, 578], [1800, 572]].map(([x, y]) => E(x, y, 20, 13, "#FFF3D6", 5)).join(""));
  S.tex("cells",
    // edges
    [[150, 520, 70, 10], [240, 290, 44, 30], [1650, 470, 74, -10], [1800, 300, 50, 25], [1820, 790, 46, 40], [1560, 830, 56, -25], [90, 760, 50, 20], [980, 240, 34, 10]].map(([x, y, r, a]) => cell(x, y, r, a)).join("") +
    // cluster, lower left (the close camera)
    [[430, 640, 58, 20], [570, 690, 64, -15], [470, 790, 52, 35], [650, 800, 46, -40], [340, 735, 46, 5], [610, 590, 40, 60], [760, 840, 38, 10]].map(([x, y, r, a]) => cell(x, y, r, a)).join("") +
    white(800, 720, 36) + platelet(520, 560, 14) + platelet(700, 680, 11) + platelet(380, 850, 12) +
    // cluster, upper right
    [[1360, 330, 50, -10], [1490, 300, 44, 25], [1460, 420, 56, 10], [1590, 380, 40, -30]].map(([x, y, r, a]) => cell(x, y, r, a)).join("") +
    white(1290, 430, 30) + platelet(1400, 480, 12) + platelet(1550, 470, 10) +
    white(640, 300, 28) + platelet(560, 330, 12));
  return { wall, wb: 1000, floorY: 0.88, light: "none", cams: { medium: cam(352, 216, 1216), close: cam(260, 500, 720) } };
}
function patternDots(S, o) {
  const wall = o.wall ?? "#FFD54F";
  wallFill(S, wall);
  let d = "";
  for (let r = 0, y = 60; y < H + 60; y += 120, r++) for (let x = (r % 2) * 60 + 30; x < W + 60; x += 120) d += `<circle cx="${x}" cy="${y}" r="30" fill="${tone(shade(wall, 1.0) === wall ? "#FFE27A" : "#FFE27A")}"/>`;
  S.tex("dots", d);
  return { wall, wb: H, floorY: 0.88, light: "none", cams: { medium: cam(352, 216, 1216), close: cam(576, 324, 768) } };
}
function patternRays(S, o) {
  const wall = o.wall ?? "#FFD54F";
  wallFill(S, wall);
  let d = "";
  const cx = 960, cy = 540, R0 = 1400, k = 24;
  for (let i = 0; i < k; i += 2) {
    const a0 = (i / k) * Math.PI * 2, a1 = ((i + 1) / k) * Math.PI * 2;
    d += `M${cx},${cy} L${n(cx + Math.cos(a0) * R0)},${n(cy + Math.sin(a0) * R0)} L${n(cx + Math.cos(a1) * R0)},${n(cy + Math.sin(a1) * R0)}Z`;
  }
  S.tex("rays", `<path d="${d}" fill="${tone("#FFC22E")}"/>`);
  return { wall, wb: H, floorY: 0.88, light: "none", cams: { medium: cam(352, 216, 1216), close: cam(576, 324, 768) } };
}
function studio(S, o) {
  const wall = o.wall ?? "#FFD54F", wb = Math.round(H * 0.875);
  wallFill(S, wall);
  S.tex("floor", floorBand(wb, "#EAEAEA") + topLine(wb));
  return { wall, wb, floorY: 0.92, light: "none", cams: { medium: cam(352, 396, 1216), close: cam(576, 270, 768) } };
}
