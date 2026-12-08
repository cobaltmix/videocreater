---
name: make-video
description: Run the whole production pipeline for one video — find-ideas, write-script, storyboard, make-assets, voice-and-mix, render-and-qa, package — in order, saving state after each stage in out/<slug>/state.json so a failed run resumes instead of restarting, and finish with a report of what was made, every reviewer score and everything flagged for the owner. Use when the owner asks for a new video or to resume one (/make-video, /make-video <slug>, /make-video test).
---

# Make a video

## 0. Read first (every time)
1. `CLAUDE.md` and `docs/lessons.md` (owner rules win).
2. `docs/playbook/policy.md`: it applies to every video before upload.
Each stage skill then reads its own playbook.

## Arguments
- none or `test` → start at stage 1 (`test` = a short test video: 5 chapters unless the owner gives a number, 40–70 words per chapter, status "test" in data/published.json).
- `<slug>` → resume that video from `npm run -s state -- next <slug>`.
- `<slug> topic="..."` → the owner has picked a topic from ideas.md: create the state and continue at stage 2.

## Stage 1: ideas (no slug yet)
Run `.claude/skills/find-ideas/SKILL.md`. It ends by presenting the top 3 and **stopping: the owner picks the topic**. Do not continue in the same turn.
When the owner answers, create the state and record stage 1:
```
npm run -s state -- init <slug> topic="<topic>" chapters=<n> idea=<rank in ideas.md>
npm run -s state -- review <slug> ideas idea-reviewer <N> "<score of the chosen topic>" PASS report=out/ideas-<date>/reviews/idea-reviewer-r<N>.json
npm run -s state -- done <slug> ideas file=ideas.md chosen="<topic>"
```
(plus `state -- flag` for anything find-ideas flagged, e.g. reference/niche.md missing). The slug is lowercase-kebab from the working title, e.g. `every-sleep-hack-test`; it is also the video id.

## Stages 2–7
Loop: `stage=$(npm run -s state -- next <slug>)`; for that stage
1. `npm run -s state -- start <slug> <stage>`
2. read and follow the stage skill: script → `write-script`, storyboard → `storyboard`, assets → `make-assets`, voice → `voice-and-mix`, render → `render-and-qa`, package → `package` (all in `.claude/skills/<name>/SKILL.md`). Each skill records its reviewer rounds and ends with `state -- done`.
3. On an error you cannot fix within the stage: `npm run -s state -- fail <slug> <stage> "<reason>"`, flag it, write the report and stop. A later `/make-video <slug>` resumes at that stage; work already saved (script, sources, video.json, cached audio clips, rendered chunks) is reused, not redone.
Never skip a stage or mark one done without its outputs and reviewer verdicts.

## Report
`npm run -s state -- report <slug>` writes `out/<slug>/report.md` (stages, outputs, every reviewer round and score, flags). Show it to the owner with:
- what was made, with paths: `out/<id>.mp4`, `out/<id>-thumb.png`, `out/<slug>/package.md`, `out/<id>.srt`, `out/<slug>/script.md`, `out/<slug>/sources.md`;
- every reviewer score per round (from the report table);
- everything flagged, and any rule the run could not meet, plainly;
- what the owner must do next (e.g. pick a title variant, upload, set "AI use").
