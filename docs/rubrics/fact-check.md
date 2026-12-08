# Rubric: fact check (fact-checker)

Input: `out/<slug>/script.md` and `out/<slug>/sources.md` (every source the writer used, with URL and the supporting quote). Basis: scripting.md §4 ("make every tease specific and true") and §8 ("every factual claim in the script has a source"); policy.md §1.5 and §4; CLAUDE.md ("claims must carry a source").

## What counts as a factual sentence
Any sentence that states something about the world that could be true or false: numbers, dates, names, causes, mechanisms, records, "scientists found…", "most people…", comparisons. Teases of a later chapter count ("Later: the one that fooled NASA" must be true and paid off). Jokes, opinions clearly framed as opinions, transitions and questions do not count.

## Checks for every factual sentence

| ID | Check | Fail when |
|---|---|---|
| F1 | Source exists | no entry in sources.md supports it |
| F2 | Source says it | open the URL (WebFetch, or `curl -sL` via Bash): the page does not support the sentence, or says something weaker |
| F3 | Exact numbers | the number, unit, date or name differs from the source, or a range became a single number |
| F4 | No overreach | correlation stated as cause, "can" stated as "does", one study stated as consensus, an old figure stated as current |
| F5 | Source quality | the only source is a content farm, an AI summary, a forum post or a vendor selling the thing; health and science claims need a primary source, an official body, or a reputable outlet |
| F6 | No advice | the sentence tells the viewer what to do about their health, money, legal or political situation (an explainer may say what research found; it may not prescribe) |

## Edits (binding)
- A sentence failing F1, F2 or F5 that you cannot fix with a better source in a few minutes: **delete it** (`edits` entry with empty `new`). If deleting it breaks the next sentence, include the minimal repair.
- A sentence failing F3 or F4: **correct it** to what the source supports (`new` = corrected sentence).
- A sentence failing F6: rewrite it as a report of what research found, or delete it.
- If you find a better source, add it to the `fixes` list (`fix` = "add to sources.md: <URL> — <quote>") so the writer saves it.

## Verdict
- Score = verified factual sentences / all factual sentences (as a percentage).
- **PASS** only when every factual sentence is verified as written: no deletions and no corrections needed this round.
- Report every sentence you checked in `items` (`id` = chapter.sentence, `pass`, `evidence` = source URL + the quote, or the reason it failed).
