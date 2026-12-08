# Rubric: topic ideas (idea-reviewer)

Sources: `docs/playbook/ideas.md` (§1 demand, §2 outliers, §3 competition, §4 binge test, §5 advertiser safety, §6 vetting checklist), `docs/playbook/niche-analysis.md`, `docs/playbook/policy.md`, `docs/lessons.md`. Input: `ideas.md` (15 candidates with evidence links) and `data/published.json`.

## Hard fails (any one cuts the topic, whatever its score)

| ID | Fail when | Basis |
|---|---|---|
| H1 | The topic fails `policy.md`: it exploits a sensitive event or tragedy, centres on graphic violence, death or gore, gives drug or weapon how-tos, enables dishonest behaviour, or exists to shock | policy.md §1–§4; ideas.md §5 |
| H2 | It needs the narrator to act as a human expert giving health, legal, financial or political **advice** (explaining is fine; advising is not) | policy.md §1.5 (AI personas) |
| H3 | It repeats a topic or target keyword in `data/published.json` (status `made` or `published`) or in `videos/` | ideas.md §3 "don't target the same keyword twice"; §6 step 9 |
| H4 | No demand evidence: no autocomplete suggestion, Trends line or comparable video is linked | ideas.md §6 steps 2–3, step 10 |
| H5 | No outlier or competition evidence: no linked video on the topic beating its channel's median, and no description of the current top results | ideas.md §6 steps 5–6, step 10 |
| H6 | "Every" is not defensible: the set is open-ended or far larger than the planned chapters, and no honest scoping ("every major…", "N…") is proposed | titles-thumbnails.md §1.3; policy.md §4 (malicious clickbait) |
| H7 | An evidence link is dead, unrelated, or does not show what the note claims (check at least one link per topic) | CLAUDE.md: claims carry a source |

## Score (100 points)

| ID | Criterion | Points | What earns full marks |
|---|---|---|---|
| S1 | Demand | 20 | 3+ autocomplete suggestions, or a rising or stable Trends line, or several comparable videos with strong views |
| S2 | Outlier proof | 20 | ≥ 2 videos on the topic at ≥ 3× their channel median in the last ~12 months (ideas.md §2). One outlier = 10 |
| S3 | Competition gap | 15 | top results are old, thin (fewer items), or wrong; a named gap we can fill |
| S4 | Binge test | 15 | enough distinct items for the target length (≥ 25 per 20 min; for a test video, ≥ its chapter count with spares), a natural order, a familiar-to-surprising mix, one hook per item (ideas.md §4) |
| S5 | Fits our visuals | 15 | each item can be shown with Nib, our rooms, props and builds (clock, meter, compare, crowd, cutaway…) without stock footage or real people's likenesses |
| S6 | Evergreen | 5 | the facts will hold for years |
| S7 | Ad safety margin | 10 | nowhere near an advertiser-unfriendly category (10); educational framing needed and noted (5); limited ads likely (0) |

A topic passes with no hard fail and **≥ 60**. Rank the passing topics by score; break ties by S2, then S1.

## Output
The standard report (`docs/rubrics/README.md`), with one `items` entry per topic (`id` = its number in ideas.md, `pass`, `evidence` = score breakdown S1–S7 and any hard fail with the reason) and the ranking in `fixes` (`where` = topic, `fix` = what would raise it, or "cut"). The review **passes when ≥ 3 topics pass**.
