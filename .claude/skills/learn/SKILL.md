---
name: learn
description: Turn owner feedback or YouTube analytics the owner pastes (retention-graph drop points, click-through rate, views, comments) into dated, specific, evidence-backed rules appended to docs/lessons.md, after tracing each signal to the exact script line or visual choice at that moment. Use whenever the owner shares feedback, a retention graph, CTR or view numbers.
---

# Learn from feedback and analytics

## 0. Read first (every time)
1. `docs/lessons.md` (the entry format, and every existing rule: don't duplicate or silently contradict one).
2. The playbook file the signal concerns: retention dips → `docs/playbook/scripting.md` and `docs/playbook/editing-pacing.md`; CTR or impressions → `docs/playbook/titles-thumbnails.md`; topic performance → `docs/playbook/ideas.md`; anything about AI, reuse, metadata or monetisation → `docs/playbook/policy.md`.

## 1. Pin down the evidence
- Identify the video(s) (`data/published.json` gives slug ↔ title ↔ URL) and what exactly was given: drop points with times and percentages, average view duration, CTR with impressions and traffic source, views over what period, quotes of owner feedback.
- Ask for what is missing when it changes the conclusion (e.g. a CTR without impressions or traffic source; YouTube's CTR FAQ warns CTR falls as impressions grow). Don't invent numbers.

## 2. Trace each signal to a choice
- Retention drop at a time t: `npm run -s video -- at videos/<id>/video.json <t> [<t2> ...]` prints the chapter, shot, the narration being spoken (words ±3 s), and the visual state (set, camera, pose, face, framing, props, build, captions) at that moment. Compare with the stretch before the drop: a long hold? a definition dump? a weak transition? a repeated layout? the end of a loop?
- Several drops: look for what they share (the same kind of shot, chapter position, sentence length, a missing build).
- CTR/impressions: the title, thumbnail (`out/<id>-thumb.png`) and package.md; compare with other videos' numbers only with the same traffic source and period.
- Separate what the data shows from your interpretation, and say how confident you are (one video is an anecdote; the same pattern in three is a rule).

## 3. Write the lessons
Append newest-first entries to `docs/lessons.md` under a dated heading, in the file's format:
```markdown
## <YYYY-MM-DD>: <analytics | owner feedback>: <short name>
- Source: <owner feedback quote / YouTube Studio analytics for <video>, <metric>, <period>>
- Lesson: <a specific, checkable rule: "in chapters, no shot holds one set longer than 12 s without a camera change" — not "keep it engaging">
- Evidence: <video, time, metric, numbers; what was on screen and being said>
- Applies to: <stage/skill or rubric item it changes>
```
- One lesson per distinct finding. Mark it **[Tentative]** when it rests on one video or a small sample, and say what would confirm it.
- If a rule is mechanical, also make it enforceable: add it to `pipeline/qa/checks.ts` (with the date and the lesson's heading in a comment) or to the matching rubric in `docs/rubrics/` (note the change in the lesson). Don't edit the playbook to match one result (CLAUDE.md).
- Show the owner the new entries and any check or rubric you changed.
