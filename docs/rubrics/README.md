# Reviewer rubrics

> **2026-12-08 (DESIGN.md §10 #16):** the reviewer agents named below are retired except the fact-checker. Each stage skill now applies its rubric as a self-check, plus the automatic `qa`/`measure` checks. The rubrics themselves still apply.

Each reviewer agent in `.claude/agents/` judges one stage against one rubric here. A reviewer never judges work it made. The skill that runs the stage spawns the reviewer and acts on the verdict.

| Rubric | Agent | Stage (skill) | Pass rule |
|---|---|---|---|
| `ideas.md` | idea-reviewer | find-ideas | a topic passes when it has no hard fail and scores ≥ 60/100; the review passes when ≥ 3 topics pass |
| `fact-check.md` | fact-checker | write-script | every factual sentence verified against a saved source; no deletions or corrections needed this round |
| `retention.md` | retention-editor | write-script | no hard fail, hook ≥ 8/10, every chapter ≥ 7/10 |
| `storyboard.md` | storyboard-reviewer | storyboard (part A), render-and-qa (part B) | every automatic rule passes and no judgement item fails |
| `assets.md` | asset-reviewer | make-assets | per asset: approve or reject |
| `render-qa.md` | render-qa-reviewer | render-and-qa | no defect in any scene frame and the audio checks pass |
| `package.md` | package-reviewer | package | no hard fail and score ≥ 75/100 |

## The report every reviewer writes

Path: `out/<slug>/reviews/<agent>-r<round>.json` (the skill gives the round number). Format:

```json
{
  "agent": "fact-checker",
  "round": 1,
  "verdict": "PASS | FAIL",
  "score": "92/100 (or 7.5/10, or 41/44 items)",
  "items": [{ "id": "R3", "pass": false, "evidence": "chapter 2, sentence 4: ..." }],
  "fixes": [{ "where": "chapter 2 / shot ch2-3 / frame 012_41.2s", "problem": "...", "fix": "a concrete change" }],
  "edits": [{ "old": "exact text in the file", "new": "replacement, or empty to delete", "why": "..." }]
}
```

- `fixes` must be specific: the place, what is wrong, and a change someone can make without asking a question.
- `edits` is used only by the reviewers allowed to change text (fact-checker: deletions and corrections; retention-editor: rewrites). The skill applies them; reviewers never edit the work file.
- The final message repeats the verdict, the score and the fix list in short form.

## Rules for every rubric

- `docs/lessons.md` wins over the playbook when they conflict (owner feedback and analytics).
- Playbook claims carry sources. A rubric item marked **[Opinion]** is house judgement and may be overruled by the owner in `docs/lessons.md`.
- When a rubric is changed because of a result, record the reason in `docs/lessons.md` with the date and the evidence.
