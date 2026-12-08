# Rubric: retention edit (retention-editor)

Input: `out/<slug>/script.md`. Basis: `docs/playbook/scripting.md` (§1 hook, §2 ordering, §3 per-item structure, §4 open loops, §5 sentence style, §6 Kokoro text, §8 checklist) and `docs/lessons.md`. Labels follow the playbook: most of this is **[Opinion]** house style backed by the sources there.

## Hard fails (any one fails the script)

| ID | Fail when | Basis |
|---|---|---|
| H1 | The first sentence does not prove the title (a greeting, channel name, "in this video", or a subscribe ask in the first 60 s) | scripting.md §1, §8 |
| H2 | Any sentence over 20 words, or a parenthetical | §5 |
| H3 | Digits or symbols remain (`% & + @ $ / ° ²`, "e.g.", "etc.", "vs.", "Dr."), except four-digit years read as years | §6.2, §8 |
| H4 | An open loop is not logged in the header, or is never paid off | §4 |
| H5 | The title promise (every / all / N) does not match the chapters | titles-thumbnails.md §1.3 |

## Hook score (0–10), the first ~30 s

| Points | Element | Basis |
|---|---|---|
| 3 | 0–5 s: a striking line or question from a real chapter that proves the title, no warm-up | §1 template step 1 |
| 2 | 5–15 s: scope and stakes, what the viewer gets ("every X, from … to …") | §1 step 2 |
| 2 | 15–30 s: one specific, true tease of a later chapter (logged loop) | §1 step 3, §4 |
| 2 | Concrete and visual: things Nib can act out, not abstractions | lessons.md 2026-12-08 rule 4 (rich visuals) **[Opinion]** |
| 1 | Under ~30 s of audio (about 75 words at am_liam 1.0, 223 wpm in the audition) | §1 |

## Chapter score (0–10 each)

| Points | Element | Basis |
|---|---|---|
| 2 | Name line, then a one-sentence hook with a surprising claim | §3 beats 1–2 |
| 2 | Explanation of 2–5 short sentences, one idea each, active voice, "you" | §3 beat 3, §5 |
| 2 | A concrete example or twist (a number, a case, a consequence) | §3 beat 4 |
| 1 | A transition or tease into the next chapter | §3 beat 5 |
| 1 | Length in range (60–120 words; tier peak 150–250) and different from its neighbours | §3 target length |
| 1 | Spoken-word hygiene: contractions, no homographs left ambiguous, rare names in `data/pronunciations.json` | §5, §6 |
| 1 | Visualisable: at least two lines that suggest a build (mechanism, quantity, comparison, timeline) or a gag | lessons.md rule 4 **[Opinion]** |

## Order (checked once, reported in `items`)
- Chapter 1 is a strong, familiar item; the strongest item sits in the last third; no two weak chapters in a row (§2 house recipe). A failure here is a fix, not a hard fail.

## Edits
For the hook if it scores < 8, and for every chapter scoring < 7: write the replacement text in `edits` (`old` = the exact current text block, `new` = your rewrite). Keep every fact from the original: you may cut, reorder and rephrase, but **never add a new factual claim** (the fact-checker verifies only what the sources support). If a chapter needs a new fact to work, say so in `fixes` instead.

## Verdict
**PASS** when there is no hard fail, the hook is ≥ 8 and every chapter is ≥ 7. Score = "hook X/10, chapters a/b/c/d/e (mean m)".
