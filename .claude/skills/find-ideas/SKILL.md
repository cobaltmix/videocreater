---
name: find-ideas
description: Research current demand in the channel's niche and produce 15 candidate "every X explained" topics with evidence links, scored with the ideas playbook, checked against data/published.json, written to ideas.md, then ranked and policy-cut by the idea-reviewer agent. Presents the top 3 to the owner and stops; topic choice is the owner's. Use when picking the next video topic or as stage 1 of make-video.
---

# Find ideas

## 0. Read first (every time)
1. `docs/lessons.md` (wins over the playbook).
2. `docs/playbook/ideas.md` (demand signals, outliers, competition, binge test, advertiser safety, §6 vetting checklist) and `docs/playbook/niche-analysis.md`.
3. `docs/playbook/policy.md` (§1–§4).
4. `reference/niche.md`. **If it is missing**, use the working definition at the top of `niche-analysis.md`, write "reference/niche.md missing: used the working definition in niche-analysis.md" at the top of ideas.md, and flag it in the final message (and in the state file when run by make-video).
5. `data/published.json` and the folders in `videos/`: topics already made, in production or published.

## 1. Gather demand (the evidence must be links, not memory)
Start with the research tool (public YouTube pages, no key; JSON with source URLs and the access date):
- `uv run scripts/yt_research.py outliers "<query>" --n 8`: search sorted by views + each channel's median of its newest ~30 uploads → multiple, outliers ≥ 3× flagged. Batch many queries in a background loop, ~1–2 s apart; save the JSON in `out/ideas-<date>/research/`.
- `uv run scripts/yt_research.py suggest "<stem>"`: YouTube autocomplete. `channel @handle`: one channel's median.
- Multiples on tiny channels (median < ~5K) or off-topic hits (music videos, kids' songs) are noise; cite only on-topic videos.
Then fill gaps with web searches (WebSearch "standard" first; "extended" for thin results) and the `web-fetch` agent or `curl -sL` for pages; Wikipedia's API gives list sizes (`https://en.wikipedia.org/w/api.php?action=parse&page=<List_of_X>&prop=links&format=json`).
- **Outliers**: recent "every X explained" / "all X explained" videos far above their channel's median (ideas.md §2: median of the last 30–50 uploads, flag ≥ 3×). Start from the channels in niche-analysis.md, then search for new ones.
- **Autocomplete / searches**: suggestions for stems like "every type of …", "all … explained" (ideas.md §1).
- **Competition**: for each candidate, the top results for its exact title phrase: age, views, channel size, item count (ideas.md §3).
- **Item supply**: a Wikipedia "List of …" page or category with enough items (ideas.md §4).
Note the date of every figure (views change daily).

## 2. Write 15 candidates to `ideas.md`
Before writing, copy any existing `ideas.md` to `data/ideas-archive/<YYYY-MM-DD>-<n>.md`. Then write:

```markdown
# Ideas — <date>
Niche source: reference/niche.md | working definition (niche-analysis.md)
Target: <length, chapters> (for a make-video test: "test, N chapters")

| # | Topic (working title) | S1 | S2 | S3 | S4 | S5 | S6 | S7 | Total | Policy note |
|---|---|---|---|---|---|---|---|---|---|---|

## 1. <Topic>
- Pitch: one sentence: what the viewer gets and why now.
- Items: count and source (list page), 5 sample items in a familiar → obscure order.
- Demand: autocomplete / Trends / search evidence, with links.
- Outliers: video, views, channel median, multiple, date — with links.
- Competition: top results (age, views, items) and the gap we fill — with links.
- Visuals: how Nib, our rooms, props and builds show it (no stock footage, no real people's likenesses).
- Policy: advertiser-safety category it touches, if any (ideas.md §5, policy.md); "explain, never advise" for health/finance/legal.
- Not a repeat: checked against data/published.json and videos/.
```
Score each candidate yourself with `docs/rubrics/ideas.md` (S1–S7, 100 points) so the reviewer can see your reasoning; the reviewer's score is the one that counts.

## 3. Idea review
Spawn the **idea-reviewer** agent (it did not write the ideas). Tell it the report path: `out/ideas-<YYYY-MM-DD>/reviews/idea-reviewer-r1.json`. It cuts anything failing policy.md or repeating published work, and ranks the rest.
- If fewer than 3 topics pass, research replacements for the cut ones and review again (round 2, at most 3 rounds). Record why topics were cut in ideas.md ("Cut by reviewer: H1 …").
- Add the reviewer's ranking and scores to the top of ideas.md.

## 4. Present the top 3 and stop
Show the owner the top 3 passing topics: title, reviewer score, one-line pitch, the strongest evidence link, and any policy note. **Then stop and wait. The owner picks the topic.** Never pick it yourself, and never start a script before the owner has answered.

When run by make-video, the state file does not exist yet (there is no slug before the choice); make-video creates it once the owner picks, and records this stage's review there.
