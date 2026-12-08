// Provider switch. The pipeline only ever calls generate(request, ctx); config/art.json picks the provider.
// A provider returns { svg } (vector, transparent unless it is a background plate) or { png: Buffer } (raster with alpha)
// plus a meta object. Paid providers are stubs that refuse to run (owner decision 2026-12-07: zero cost).
import fs from "node:fs";
import { nibBodySvg, nibFaceSvg } from "./procedural/nib.mjs";
import { propSvg, iconSvg } from "./procedural/props.mjs";
import { roomSvg } from "./procedural/rooms.mjs";

export function loadConfig() {
  return JSON.parse(fs.readFileSync("config/art.json", "utf8"));
}
export function loadStyle() {
  return JSON.parse(fs.readFileSync("assets/style/style.json", "utf8"));
}

const procedural = {
  name: "procedural",
  // Same request in, same picture out: a retry cannot respond to a rejection reason. The fix is in the generator code.
  deterministic: true,
  async generate(req, { style, cfg }) {
    switch (req.kind) {
      case "character":
        if (req.character && req.character !== "nib") throw new Error(`Unknown character "${req.character}" (only "nib" exists).`);
        if (req.part === "face") return nibFaceSvg({ face: req.face, view: req.view, eyes: req.eyes, mouth: req.mouth, style });
        return nibBodySvg({ pose: req.pose, style });
      case "prop":
        return propSvg({ name: req.name, variant: req.variant ?? "a", style, cfg });
      case "icon":
        return iconSvg({ name: req.name, cfg });
      case "bg": {
        const r = roomSvg({ room: req.room, variant: req.variant ?? "day", layer: req.layer ?? "bg", style });
        if (!r) throw new Error(`Room "${req.room}" has no ${req.layer} layer.`);
        return r;
      }
      default:
        throw new Error(`Unknown asset kind "${req.kind}"`);
    }
  },
};

function paidStub(name) {
  return {
    name,
    async generate() {
      throw new Error(
        `Provider "${name}" is a paid API and is disabled. The owner chose the zero-cost pipeline (docs/lessons.md, 2026-12-07). ` +
          `To use it: get owner approval, implement generate() here using assets/style/style-prompt.md + assets/style/nib-reference-sheet.png as references, and set "enabled": true in config/art.json.`,
      );
    },
  };
}

const PROVIDERS = { procedural, gemini: paidStub("gemini"), "flux-klein": paidStub("flux-klein") };

export function getProvider(cfg = loadConfig()) {
  const p = PROVIDERS[cfg.provider];
  if (!p) throw new Error(`config/art.json provider "${cfg.provider}" is unknown. Known: ${Object.keys(PROVIDERS).join(", ")}`);
  return { provider: p, providerCfg: cfg.providers[cfg.provider] ?? {} };
}
