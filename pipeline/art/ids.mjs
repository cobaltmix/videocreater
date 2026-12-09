// Pure helpers shared by the pipeline (Node) and the Remotion bundle (browser): no Node imports here.
// Asset ids (docs/asset-spec.md):
//   character/nib__body__<pose>
//   character/nib__face__<face>__<view>__<eyes>__<mouth>
//   bg/<room>[__<variant>][__fg]
//   prop/<name>[__b]
//   icon/<name>
import { ROOMS } from "./providers/procedural/rooms.mjs";
import { CYCLES } from "./providers/procedural/nib.mjs";
const slug = (s) => String(s).replace(/#/g, "").replace(/@/g, "_at_").replace(/[^A-Za-z0-9_\-]/g, "_");

export function idFor(req) {
  switch (req.kind) {
    case "character":
      if (req.part === "face") return `character/nib__face__${req.face}__${req.view ?? "front"}__${req.eyes ?? "open"}__${req.mouth ?? "rest"}`;
      return `character/nib__body__${req.pose}`;
    case "prop": return `prop/${slug(req.name)}${req.variant === "b" ? "__b" : ""}`;
    case "icon": return `icon/${slug(req.name)}`;
    case "bg": return `bg/${slug(req.room)}${req.variant && req.variant !== "day" ? `__${slug(req.variant)}` : ""}${req.layer === "fg" ? "__fg" : ""}`;
    default: throw new Error(`Unknown kind ${req.kind}`);
  }
}

export function tagsFor(req) {
  if (req.kind === "character") return req.part === "face" ? { character: "nib", part: "face", face: req.face, view: req.view, props: [] } : { character: "nib", part: "body", pose: req.pose, props: [] };
  if (req.kind === "bg") return { setting: req.room, variant: req.variant ?? "day", layer: req.layer ?? "bg", props: [] };
  return { props: [req.name], variant: req.variant ?? "a" };
}

// "kitchen@night" -> { room: "kitchen", variant: "night" }
export function parseRoom(s) {
  const [room, variant] = String(s).split("@");
  return { room, variant: variant || "day" };
}

// Every face asset a face name needs (both views, blink and talk frames).
export function faceRequests(face) {
  const out = [];
  for (const view of ["front", "side"]) for (const eyes of ["open", "closed"]) for (const mouth of ["rest", "open"]) out.push({ kind: "character", part: "face", face, view, eyes, mouth });
  return out;
}

// Walk the authored video (validated) and call fn for every visual state it uses.
export function forEachUse(video, fn) {
  const shots = [...video.coldOpen.map((s) => ({ s, chapter: null })), ...video.chapters.flatMap((c, i) => c.scenes.map((s) => ({ s, chapter: i })))];
  for (const { s, chapter } of shots) fn(s, chapter);
}

// Every library asset a validated video needs.
export function assetRequests(video) {
  const cycles = CYCLES ?? {};
  const reqs = new Map();
  const add = (r) => reqs.set(idFor(r), r);
  const nib = (n) => {
    if (!n) return;
    if (n.pose) {
      add({ kind: "character", part: "body", pose: n.pose });
      if (cycles[n.pose]) add({ kind: "character", part: "body", pose: cycles[n.pose] });
    }
    if (n.face) faceRequests(n.face).forEach(add);
    for (const h of ["l", "r", "both"]) if (n.hold?.[h]) add({ kind: "prop", name: n.hold[h].name ?? n.hold[h], variant: n.hold[h].variant ?? "a" });
  };
  const prop = (p) => add({ kind: "prop", name: p.name, variant: p.variant ?? "a" });
  const build = (b) => {
    if (!b) return;
    const ps = [];
    if (b.prop) ps.push({ name: b.prop, variant: b.propVariant ?? "a" });
    for (const it of b.items ?? []) if (it.prop) ps.push({ name: it.prop, variant: it.variant ?? "a" });
    for (const side of [b.left, b.right]) if (side) { if (side.prop) ps.push({ name: side.prop, variant: side.variant ?? "a" }); nib(side.nib && { ...side.nib }); }
    if (b.kind === "crowd") { add({ kind: "character", part: "body", pose: b.pose ?? "stand" }); faceRequests(b.face ?? "neutral").forEach(add); }
    ps.forEach(prop);
  };
  forEachUse(video, (s) => {
    if (s.set.kind === "room") {
      const { room, variant } = parseRoom(s.set.room);
      add({ kind: "bg", room, variant, layer: "bg" });
      if (!ROOMS[room]?.abstract) add({ kind: "bg", room, variant, layer: "fg" });
    }
    nib(s.nib);
    (s.props ?? []).forEach(prop);
    build(s.build);
    for (const b of s.beats ?? []) {
      nib(b.nib);
      (b.add ?? []).forEach(prop);
    }
  });
  for (const c of video.chapters) add({ kind: "icon", name: c.icon });
  if (video.disclaimer) add({ kind: "icon", name: "warning" });
  return [...reqs.values()];
}
