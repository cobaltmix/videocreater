// Production state for one video, so a failed make-video run resumes instead of restarting.
//   npm run -s state -- init <slug> topic="..." [chapters=5] [idea=<ideas.md rank>]
//   npm run -s state -- show <slug>                 the JSON
//   npm run -s state -- next <slug>                 first stage that is not done (or "complete")
//   npm run -s state -- start <slug> <stage>
//   npm run -s state -- done <slug> <stage> [key=value ...]     outputs (paths, numbers) worth reporting
//   npm run -s state -- fail <slug> <stage> "<reason>"
//   npm run -s state -- review <slug> <stage> <agent> <round> <score> <PASS|FAIL> [report=<path>] [note="..."]
//   npm run -s state -- flag <slug> "<message>" [stage=<stage>]       something the owner must decide or know
//   npm run -s state -- report <slug>               writes out/<slug>/report.md from the state and prints it
// Stages, in order: ideas, script, storyboard, assets, voice, render, package (the make-video skill runs them).
import fs from "node:fs";
import path from "node:path";

export const STAGES = ["ideas", "script", "storyboard", "assets", "voice", "render", "package"] as const;
type Stage = (typeof STAGES)[number];
type Review = { agent: string; round: number; score: string; verdict: string; report?: string; note?: string; at: string };
type StageState = { status: "pending" | "running" | "done" | "failed"; started?: string; finished?: string; error?: string; outputs: Record<string, string>; reviews: Review[] };
type State = { slug: string; topic: string; chapters: number; idea?: string; created: string; updated: string; stages: Record<Stage, StageState>; flags: { at: string; stage?: string; message: string }[] };

const [cmd, slug, ...rest] = process.argv.slice(2);
const isKv = (a: string) => /^[A-Za-z_][\w-]*=/.test(a);
const kv = Object.fromEntries(rest.filter(isKv).map((a) => a.split(/=(.*)/s).slice(0, 2)));
const pos = rest.filter((a) => !isKv(a));
const now = () => new Date().toISOString().slice(0, 19);
const file = (s: string) => path.join("out", s, "state.json");

function load(s: string): State {
  if (!s) throw new Error("slug missing");
  if (!fs.existsSync(file(s))) throw new Error(`${file(s)} not found (run: npm run -s state -- init ${s} topic="...")`);
  return JSON.parse(fs.readFileSync(file(s), "utf8"));
}
function save(st: State) {
  st.updated = now();
  fs.mkdirSync(path.dirname(file(st.slug)), { recursive: true });
  const tmp = file(st.slug) + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(st, null, 2) + "\n");
  fs.renameSync(tmp, file(st.slug)); // atomic: a crash never leaves half a state file
}
function stage(st: State, name: string): StageState {
  if (!(STAGES as readonly string[]).includes(name)) throw new Error(`unknown stage "${name}" (stages: ${STAGES.join(", ")})`);
  return st.stages[name as Stage];
}

function report(st: State) {
  const L: string[] = [];
  L.push(`# make-video report: ${st.slug}`, "", `Topic: ${st.topic} · chapters: ${st.chapters} · started ${st.created} · updated ${st.updated}`, "");
  L.push("## Stages", "", "| Stage | Status | Finished | Outputs |", "|---|---|---|---|");
  for (const n of STAGES) {
    const s = st.stages[n];
    const out = Object.entries(s.outputs).map(([k, v]) => `${k}: ${v}`).join("<br>") || (s.error ? `error: ${s.error}` : "");
    L.push(`| ${n} | ${s.status} | ${s.finished ?? ""} | ${out} |`);
  }
  L.push("", "## Reviewer scores (every round)", "", "| Stage | Agent | Round | Score | Verdict | Note | Report |", "|---|---|---|---|---|---|---|");
  for (const n of STAGES) for (const r of st.stages[n].reviews) L.push(`| ${n} | ${r.agent} | ${r.round} | ${r.score} | ${r.verdict} | ${r.note ?? ""} | ${r.report ?? ""} |`);
  L.push("", "## Flagged for the owner", "");
  if (!st.flags.length) L.push("Nothing flagged.");
  for (const f of st.flags) L.push(`- ${f.stage ? `[${f.stage}] ` : ""}${f.message} (${f.at})`);
  const text = L.join("\n") + "\n";
  fs.writeFileSync(path.join("out", st.slug, "report.md"), text);
  return text;
}

try {
  if (cmd === "init") {
    if (fs.existsSync(file(slug))) throw new Error(`${file(slug)} exists; resume it (npm run -s state -- next ${slug}) or delete it first`);
    if (!kv.topic) throw new Error('topic="..." is required');
    const empty = (): StageState => ({ status: "pending", outputs: {}, reviews: [] });
    const st = { slug, topic: kv.topic, chapters: +(kv.chapters ?? 0), idea: kv.idea, created: now(), updated: now(), stages: Object.fromEntries(STAGES.map((n) => [n, empty()])), flags: [] } as unknown as State;
    save(st);
    console.log(`created ${file(slug)}`);
  } else if (cmd === "show") console.log(JSON.stringify(load(slug), null, 2));
  else if (cmd === "next") { const st = load(slug); console.log(STAGES.find((n) => st.stages[n].status !== "done") ?? "complete"); }
  else if (cmd === "start") { const st = load(slug); const s = stage(st, pos[0]); s.status = "running"; s.started = now(); delete s.error; save(st); console.log(`${pos[0]}: running`); }
  else if (cmd === "done") { const st = load(slug); const s = stage(st, pos[0]); s.status = "done"; s.finished = now(); Object.assign(s.outputs, kv); save(st); console.log(`${pos[0]}: done`); }
  else if (cmd === "fail") { const st = load(slug); const s = stage(st, pos[0]); s.status = "failed"; s.error = pos[1] ?? "unspecified"; save(st); console.log(`${pos[0]}: failed (${s.error})`); }
  else if (cmd === "review") {
    const st = load(slug);
    const [stg, agent, round, score, verdict] = pos;
    if (!["PASS", "FAIL"].includes(verdict)) throw new Error("usage: review <slug> <stage> <agent> <round> <score> <PASS|FAIL> [report=...] [note=...]");
    stage(st, stg).reviews.push({ agent, round: +round, score, verdict, report: kv.report, note: kv.note, at: now() });
    save(st);
    console.log(`${stg}: ${agent} round ${round} ${verdict} (${score})`);
  } else if (cmd === "flag") { const st = load(slug); st.flags.push({ at: now(), stage: kv.stage, message: pos[0] }); save(st); console.log("flagged"); }
  else if (cmd === "report") console.log(report(load(slug)));
  else { console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(0, 11).join("\n")); process.exit(cmd ? 1 : 0); }
} catch (e: any) {
  console.error(`ERROR: ${e.message}`);
  process.exit(1);
}
