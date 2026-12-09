---
name: make-video
description: Run the whole pipeline for one "Every X" video (find-ideas → owner picks topic → write-script, storyboard, make-assets, voice-and-mix, render-and-qa, package), saving state in out/<slug>/state.json so a failed run resumes, and finish with a short report. Use when the owner asks for a new video or to resume one (/make-video, /make-video <slug>, /make-video test).
---

# Make a video

Owner decisions: `docs/DESIGN.md` §10. Only gate: **the owner picks the topic**; everything after it runs without asking. 8–20 min, varied title pattern, upload is manual.

## Token rules (owner's "low effort per video" metric)
- Read only what a stage skill lists, and only the needed sections (grep/offset); never re-read a file you already have in context this run.
- One subagent per video at most: the fact-checker. Images: only contact sheets.
- Prefer `npm run -s` (quiet) commands; pipe long output through `tail -20`.
- Messages to the owner: the topic choice, then the final report. No progress narration in between beyond one line per stage.

## Arguments
- none or `test` → stage 1 (`test` = 5 chapters, 40–70 words each, status "test" in data/published.json).
- `<slug>` → resume at `npm run -s state -- next <slug>`.
- `<slug> topic="..."` or the owner's pick after stage 1 → create the state and continue at stage 2.

## Stage 1: ideas
Run `.claude/skills/find-ideas/SKILL.md`. It presents the top 3 and **stops: the owner picks**. When the owner answers:
```
npm run -s state -- init <slug> topic="<topic>" chapters=<n> idea=<rank in ideas.md>
npm run -s state -- done <slug> ideas file=ideas.md chosen="<topic>"
```
Slug = lowercase-kebab working title; it is also the video id. For 8–20 min at ~223 wpm, choose 12–25 chapters of 60–120 words.

## Stages 2–7
Loop: `stage=$(npm run -s state -- next <slug>)`; `npm run -s state -- start <slug> <stage>`; follow the stage skill (script → `write-script`, storyboard → `storyboard`, assets → `make-assets`, voice → `voice-and-mix`, render → `render-and-qa`, package → `package`); it ends with `state -- done`.
On an error you can't fix within the stage: `npm run -s state -- fail <slug> <stage> "<reason>"`, write the report and stop; `/make-video <slug>` resumes there and reuses saved work.

## Report
`npm run -s state -- report <slug>` → `out/<slug>/report.md`. Tell the owner, briefly: output paths (`out/<id>.mp4`, `out/<id>-thumb.png`, `out/<slug>/package.md`, `out/<id>.srt`), anything flagged, and the upload steps.
