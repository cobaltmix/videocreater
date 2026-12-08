// The one JSON file per video (schema v2, 2026-12-08): video -> chapters -> shots -> beats.
// A shot is one hard cut: a set (room, plain stage or abstract background), an optional Nib, props, an optional build
// (diagram that assembles piece by piece), and timed beats that change something visible every ~2 s.
// Validated by `npm run video -- validate|qa <file>` and again inside Remotion (calculateMetadata); both fail loudly.
import { z } from "zod";
import { POSES, FACES } from "../pipeline/art/providers/procedural/nib.mjs";
import { ROOMS } from "../pipeline/art/providers/procedural/rooms.mjs";

const id = z.string().regex(/^[a-z0-9][a-z0-9_-]*$/, "ids use lowercase letters, digits, - and _");
const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "must be a #RRGGBB colour");
const frac = z.number().min(-0.5).max(1.5);
const roomNames = Object.keys(ROOMS);

export const Floor = z.enum(["none", "grey", "desk", "counter", "orange_room", "pavement"]);
export const Cam = z.enum(["wide", "medium", "close"]);
export const Framing = z.enum(["full", "waist", "face"]);
export const Enter = z.enum(["pop", "slide_left", "slide_right", "slide_up", "drop"]);
export const FxType = z.enum(["sweat", "motion", "sparkle", "steam", "shake", "zzz", "hearts", "question", "exclaim", "anger", "dizzy"]);

const Room = z.string().refine(
  (r) => roomNames.includes(r.split("@")[0]) && (!r.includes("@") || (ROOMS as any)[r.split("@")[0]].variants?.includes(r.split("@")[1])),
  { message: `room must be one of ${roomNames.join(", ")}, optionally "@<variant>" (e.g. "kitchen@night") where that variant exists` },
);

export const Set = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("room"), room: Room, cam: Cam.default("wide") }),
  z.strictObject({ kind: z.literal("stage"), floor: Floor.default("none"), color: hex.optional() }),
]);

const PropRef = z.union([z.string().min(1), z.strictObject({ name: z.string().min(1), variant: z.enum(["a", "b"]).default("a"), size: z.number().min(0.05).max(1).optional() })]);

export const Nib = z.strictObject({
  pose: z.enum(POSES as [string, ...string[]]).optional(),
  face: z.enum(FACES as [string, ...string[]]).optional(),
  framing: Framing.optional(),
  x: frac.optional().describe("horizontal centre in the set, fraction of 1920"),
  y: frac.optional().describe("ground line in the set, fraction of 1080 (default: the room floor, or 0.93 on a plain stage)"),
  height: z.number().min(0.1).max(2).optional().describe("standing height as a fraction of the frame height in the wide shot (default 0.64)"),
  flip: z.boolean().optional().describe("mirror (face the other way)"),
  hold: z.strictObject({ l: PropRef.optional(), r: PropRef.optional(), both: PropRef.optional() }).optional().describe("props in the hand on the viewer's left/right, or both hands"),
  move: z.number().min(0.1).max(3).optional().describe("seconds to glide to the new x instead of snapping"),
  talk: z.boolean().optional().describe("mouth flaps with the narration (default true)"),
  hidden: z.boolean().optional(),
});

export const Prop = z.strictObject({
  id: z.string().optional().describe("for removal / fx targets; default: name"),
  name: z.string().min(1),
  variant: z.enum(["a", "b"]).default("a"),
  x: frac,
  y: frac,
  size: z.number().min(0.03).max(1.2).default(0.2).describe("fraction of the set height"),
  rot: z.number().min(-180).max(180).default(0),
  enter: Enter.default("pop"),
  focus: z.boolean().default(false).describe("the shot's main subject (QA: overlap and repeat checks)"),
  front: z.boolean().default(false).describe("draw in front of Nib"),
});

export const Caption = z.strictObject({
  text: z.string().min(1).max(48),
  style: z.enum(["note", "statement", "label"]).default("note"),
  red: z.array(z.string()).default([]),
  x: z.number().min(0).max(1).optional().describe("screen fraction; left edge for notes, centre for statements/labels"),
  y: z.number().min(0).max(1).optional(),
  arrow: z.tuple([z.number(), z.number()]).optional().describe("hand-drawn arrow to this screen point (fractions)"),
});

export const Fx = z.strictObject({
  type: FxType,
  target: z.string().default("nib").describe('"nib", a prop id, or "x,y" screen fractions'),
  dur: z.number().min(0.2).max(10).optional().describe("seconds (default: to the end of the shot)"),
});

// Builds: diagrams that assemble piece by piece. Every build has a layout key (kind:variant), used once per video.
const BuildBase = { x: z.number().default(0.5), y: z.number().default(0.55), scale: z.number().min(0.3).max(2).default(1) };
const Side = z.strictObject({ label: z.string().max(24), prop: z.string().optional(), variant: z.enum(["a", "b"]).default("a"), nib: z.strictObject({ pose: z.enum(POSES as [string, ...string[]]), face: z.enum(FACES as [string, ...string[]]) }).optional(), value: z.number().optional() });
export const Build = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("clock"), variant: z.enum(["clock", "calendar"]).default("clock"), ...BuildBase, from: z.number().default(0), to: z.number(), label: z.string().max(24).optional(), unit: z.enum(["min", "h", "day"]).default("min") }),
  z.strictObject({ kind: z.literal("timeline"), variant: z.enum(["line"]).default("line"), ...BuildBase, min: z.number(), max: z.number(), marks: z.array(z.strictObject({ at: z.number(), label: z.string().max(14) })).max(6), zone: z.strictObject({ from: z.number(), to: z.number(), label: z.string().max(16), bad: z.boolean().default(false) }).optional(), zone2: z.strictObject({ from: z.number(), to: z.number(), label: z.string().max(16), bad: z.boolean().default(true) }).optional() }),
  z.strictObject({ kind: z.literal("meter"), variant: z.enum(["bar", "battery", "thermometer"]).default("bar"), ...BuildBase, levels: z.array(z.number().min(0).max(1)).min(1).max(5), label: z.string().max(20).optional(), low: z.string().max(12).optional(), high: z.string().max(12).optional() }),
  z.strictObject({ kind: z.literal("compare"), variant: z.enum(["split", "scale"]).default("split"), ...BuildBase, left: Side, right: Side, verdict: z.string().max(20).optional() }),
  z.strictObject({ kind: z.literal("bars"), variant: z.enum(["vertical"]).default("vertical"), ...BuildBase, bars: z.array(z.strictObject({ label: z.string().max(14), value: z.number(), text: z.string().max(10).optional(), color: hex.optional() })).min(2).max(5) }),
  z.strictObject({ kind: z.literal("steps"), variant: z.enum(["row", "cycle"]).default("row"), ...BuildBase, items: z.array(z.strictObject({ prop: z.string(), variant: z.enum(["a", "b"]).default("a"), label: z.string().max(14) })).min(2).max(5) }),
  z.strictObject({ kind: z.literal("crowd"), variant: z.enum(["grid"]).default("grid"), ...BuildBase, rows: z.number().int().min(1).max(4).default(3), cols: z.number().int().min(2).max(10).default(6), highlight: z.number().int().min(0), pose: z.enum(POSES as [string, ...string[]]).default("stand"), face: z.enum(FACES as [string, ...string[]]).default("neutral"), label: z.string().max(24).optional() }),
  z.strictObject({ kind: z.literal("cutaway"), variant: z.enum(["callouts", "particles"]).default("callouts"), ...BuildBase, prop: z.string(), propVariant: z.enum(["a", "b"]).default("a"), size: z.number().default(0.5), callouts: z.array(z.strictObject({ at: z.tuple([z.number(), z.number()]), label: z.string().max(18), side: z.enum(["left", "right"]).default("right") })).max(4).default([]), particles: z.number().int().min(0).max(60).default(0), particleColor: hex.default("#7E57C2") }),
]);

export const Beat = z.strictObject({
  cue: z.string().optional().describe("word or phrase in this shot's narration; the beat fires when it is spoken"),
  at: z.number().min(0).optional().describe("seconds from shot start (instead of cue)"),
  offset: z.number().min(-1).max(2).default(0),
  nib: Nib.optional(),
  cam: Cam.optional(),
  add: z.array(Prop).default([]),
  remove: z.array(z.string()).default([]),
  caption: Caption.optional(),
  clear: z.boolean().default(false).describe("clear captions before adding this one"),
  fx: z.array(Fx).default([]),
  step: z.number().int().min(0).max(8).optional().describe("advance the build to this step"),
  sfx: z.enum(["none", "pop", "whoosh", "tick", "boing", "thud", "chime", "ring", "swish"]).optional(),
});

export const Shot = z.strictObject({
  id,
  narration: z.string().default(""),
  set: Set,
  nib: Nib.optional().describe("initial Nib state; omit for no character"),
  props: z.array(Prop).default([]),
  build: Build.optional(),
  captions: z.array(Caption).default([]).describe("captions visible from the cut"),
  beats: z.array(Beat).default([]),
  // filled by `npm run video -- tts`
  audio: z.string().optional(),
  duration: z.number().positive().optional(),
  words: z.array(z.tuple([z.string(), z.number(), z.number()])).optional().describe("word timings [word, start, end] from forced alignment"),
});

export const Chapter = z.strictObject({
  id,
  title: z.string().min(1).max(28).describe("shown in caps in the persistent header"),
  label: z.string().max(24).optional(),
  icon: z.string().min(1).describe("Twemoji prop/icon name; used in header badge, menus and thumbnail"),
  color: hex.describe("badge fill"),
  scenes: z.array(Shot).min(1),
});

export const Video = z
  .strictObject({
    $schema: z.string().optional(),
    id,
    title: z.string().min(1).max(100),
    voice: z.string().default("am_liam").describe("Kokoro voice (owner pick 2026-12-08: am_liam at speed 1.0, from the audition in out/voices/all)"),
    speed: z.number().min(0.7).max(1.5).default(1.0),
    audio: z
      .strictObject({
        music: z.string().nullable().default("music/bed-1.wav"),
        musicVolume: z.number().min(0).max(1).default(0.08).describe("preview only (Studio, before `mix`); the final mix uses bedBelowVoice"),
        sfxVolume: z.number().min(0).max(1).default(0.22).describe("preview only (Studio, before `mix`); the final mix uses sfxBelowVoice"),
        pauses: z
          .strictObject({
            scene: z.number().min(0).max(0.2).default(0.14).describe("s of air after each shot's narration (owner rule 7: <= 0.2 s)"),
            chapter: z.number().min(0).max(3).default(1.0).describe("s of silence between the last line of a chapter and the first line of the next (the chapter menu card stretches to fit)"),
          })
          .prefault({}),
        bedBelowVoice: z.number().min(18).max(40).default(20).describe("dB the music bed sits under the voice while it speaks (W3C G56: >= 20; editing-pacing.md §3)"),
        bedGapBelowVoice: z.number().min(6).max(40).default(12).describe("dB under the voice level when nobody speaks (menu cards, gaps >= 0.6 s)"),
        sfxBelowVoice: z.number().min(3).max(30).default(9).describe("dB a full-volume sound effect sits under the voice"),
        sfxMinGap: z.number().min(0.3).max(5).default(2.0).describe("s; sparse SFX: never two closer than this (chapter chimes excepted)"),
        mix: z.string().nullable().default(null).describe("filled by `npm run video -- mix`: the final ducked, loudness-normalised soundtrack"),
        mixHash: z.string().nullable().default(null).describe("filled by `mix`; `validate` and `qa` fail when the mix is stale"),
      })
      .prefault({}),
    coldOpen: z.array(Shot).default([]),
    disclaimer: z.strictObject({ lines: z.array(z.string().min(1)).min(1).max(5), seconds: z.number().min(1.5).max(10).default(4) }).nullable().default(null),
    openingCard: z.strictObject({ enabled: z.boolean().default(true), seconds: z.number().min(1).max(8).default(2.6) }).default({ enabled: true, seconds: 2.6 }),
    chapterIntro: z.enum(["menu", "none"]).default("menu"),
    thumbnail: z.strictObject({ headline: z.string().min(1).max(40), red: z.array(z.string()).max(3).default([]) }),
    chapters: z.array(Chapter).min(1).max(40),
    draft: z.boolean().default(false).describe("only with qa: true — render even though some assets are not approved yet, with a DRAFT watermark; finish refuses it"),
    qa: z.boolean().default(false).describe("render mode for measurement: idle animation (breathing, blinking, mouth, looping fx) off"),
  })
  .superRefine((v, ctx) => {
    const seen = new Map<string, string>();
    const all = [...v.coldOpen.map((s) => ({ s, where: "coldOpen" })), ...v.chapters.flatMap((c) => c.scenes.map((s) => ({ s, where: `chapter ${c.id}` })))];
    for (const { s, where } of all) {
      if (seen.has(s.id)) ctx.addIssue({ code: "custom", message: `duplicate shot id "${s.id}" (${where} and ${seen.get(s.id)})` });
      seen.set(s.id, where);
      s.beats.forEach((b, i) => {
        if (b.cue == null && b.at == null) ctx.addIssue({ code: "custom", message: `shot ${s.id} beat ${i}: needs "cue" or "at"` });
        if (b.step != null && !s.build) ctx.addIssue({ code: "custom", message: `shot ${s.id} beat ${i}: "step" but the shot has no build` });
      });
      if (s.nib && (!s.nib.pose || !s.nib.face)) ctx.addIssue({ code: "custom", message: `shot ${s.id}: initial nib needs pose and face` });
    }
    const cids = v.chapters.map((c) => c.id);
    if (new globalThis.Set(cids).size !== cids.length) ctx.addIssue({ code: "custom", message: "duplicate chapter ids" });
    for (const w of v.thumbnail.red) if (!v.thumbnail.headline.toLowerCase().split(/\s+/).includes(w.toLowerCase())) ctx.addIssue({ code: "custom", message: `thumbnail.red word "${w}" is not in the headline` });
  });

export type VideoT = z.output<typeof Video>;
export type ShotT = z.output<typeof Shot>;
export type BeatT = z.output<typeof Beat>;
export type NibT = z.output<typeof Nib>;
export type PropT = z.output<typeof Prop>;
export type CaptionT = z.output<typeof Caption>;
export type BuildT = z.output<typeof Build>;
export type ChapterT = z.output<typeof Chapter>;
export type SceneT = ShotT;

export function formatIssues(err: z.ZodError): string {
  return err.issues.map((i) => `  - ${i.path.length ? i.path.join(".") : "(root)"}: ${i.message}`).join("\n");
}

export function parseVideo(input: unknown): VideoT {
  const r = Video.safeParse(input);
  if (!r.success) throw new Error(`video.json is invalid:\n${formatIssues(r.error)}`);
  return r.data;
}
