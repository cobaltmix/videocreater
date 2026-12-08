---
name: write-script
description: Research every chapter of the owner's chosen topic (sources saved to out/<slug>/sources.md), write the narration script per the scripting playbook (cold-open hook, chapter order, per-chapter structure, Kokoro-ready text), then run the fact-checker and retention-editor agents in parallel and loop until both pass (max 3 rounds). Use after the owner picks a topic, or as stage 2 of make-video.
---

# Write the script

## 0. Read first (every time)
1. `docs/lessons.md` (wins over the playbook).
2. `docs/playbook/scripting.md` (all of it: hook, ordering, per-item structure, open loops, sentence style, Kokoro text, template, checklist).
3. `docs/playbook/policy.md` §1.5 (no AI persona giving advice) and §4 (no misleading claims).
4. `docs/rubrics/fact-check.md` and `docs/rubrics/retention.md`: what the reviewers will check.
5. The chosen topic's entry in `ideas.md` and `out/<slug>/state.json` (chapter count; a test video is short).

## 1. Pick and order the chapters (items)
- Choose the items from the topic's list page. Count = the state file's `chapters` (a full video: enough for the target length; ideas.md §4).
- Order with scripting.md §2: chapter 1 = second-strongest familiar item; escalate; the strongest item in the last third; close on a satisfying item.

## 2. Research every chapter, sources first
For each chapter, find 2+ sources (primary research, official bodies, reputable outlets; avoid content farms and AI summaries). Save them to `out/<slug>/sources.md` **before** writing:

```markdown
# Sources: <title>
## Chapter 1: <item>
- [S1] <Title> — <publisher>, <date> — <URL>
  > "<exact quote that supports the claim>"
  Supports: <the claim in your own words>
```
Every factual sentence in the script will cite one or more `[S#]`. Re-use IDs across chapters when one source supports several claims.

## 3. Write `out/<slug>/script.md`
Use the scripting.md §7 template, adapted:

```markdown
# TITLE: Every ___ Explained
# SLUG: <slug> | CHAPTERS: <n> | TARGET LENGTH: <min> (am_liam 1.0 ≈ 223 words/min)
# PRONUNCIATIONS: term -> added to data/pronunciations.json (ipa or say)
# OPEN LOOPS: L1 "<tease text>" -> paid off in chapter <n>

## HOOK
<one sentence per line, each factual one ending in [S#]>

## CHAPTER 1: <Item name> | <short title, ≤ 28 chars, for the header>
<name line>
<one-line hook>
<explanation, 2–5 sentences>
<example or twist>
<transition or tease>
```
- One sentence per line, ≤ 20 words (aim ~12), one idea each, contractions, "you".
- Kokoro text: spell out numbers ("twenty minutes"), no symbols or abbreviations, rephrase homographs; add rare names to `data/pronunciations.json` (`ipa` or `say`, plus `heard` spellings) — the voice step reads it.
- Chapter lengths: full video 60–120 words (peaks 150–250); a **test video** 40–70 words per chapter, so each chapter lasts ≥ 10 s (YouTube chapter minimum) and the whole video stays short.
- Run the scripting.md §8 checklist yourself: `grep -nE '[0-9%&+@$/°²]' out/<slug>/script.md` (ignoring `[S#]` and `# ` header lines) and a words-per-sentence count.

## 4. Review loop (max 3 rounds)
For round N = 1, 2, 3:
1. Spawn **fact-checker** and **retention-editor** in parallel (one message, two Agent calls). Give each the slug, the round, and its report path: `out/<slug>/reviews/fact-checker-rN.json`, `out/<slug>/reviews/retention-editor-rN.json`. Neither wrote the script.
2. Record both: `npm run -s state -- review <slug> script fact-checker N "<score>" <PASS|FAIL> report=<path>` (same for retention-editor).
3. If both PASS: stop the loop.
4. Otherwise apply the edits **in this order**: the fact-checker's deletions and corrections first (binding), then the retention-editor's rewrites, skipping any rewrite that re-introduces deleted or corrected text. Add better sources the fact-checker found to sources.md. Fix retention `fixes` items yourself where they need writing (new facts must get a source in sources.md first). Save the old script as `out/<slug>/script.rN.md`.
After round 3 without a double PASS: keep the best version, flag it (`npm run -s state -- flag <slug> "script: <what still fails>" stage=script`) and continue only if the remaining failures are retention scores, never unverified facts (unverified sentences are deleted, so facts always end verified).

## 5. Done
`npm run -s state -- done <slug> script script=out/<slug>/script.md sources=out/<slug>/sources.md words=<n> rounds=<n>`
