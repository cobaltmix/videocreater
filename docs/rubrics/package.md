# Rubric: packaging (package-reviewer)

Input: `out/<slug>/package.md` (10 title options with self-scores, the chosen title, thumbnail text, description, tags, AI-disclosure note) and the thumbnail `out/<id>-thumb.png`. Basis: `docs/playbook/titles-thumbnails.md` (§1 titles, §2 thumbnails, §5 policy, §7 checklist), `docs/playbook/editing-pacing.md` §5 (chapters), `docs/playbook/policy.md` §3 (AI disclosure) and §4 (misleading metadata), `docs/lessons.md`.

## Hard fails

| ID | Fail when | Basis |
|---|---|---|
| H1 | The chosen title is over 100 characters, or its first ~45 characters are not a complete promise containing the topic keyword | titles §1.1–1.2 |
| H2 | "Every / All / N" or "in N minutes" is not literally true for this video | titles §1.3, §5; policy §4 |
| H3 | Description chapters break YouTube's rules: first not 00:00, fewer than 3, not ascending, or any chapter under 10 s | editing-pacing §5 |
| H4 | A required credit is missing: the Twemoji CC BY 4.0 line from `assets/LICENSES.md`, any attribution an audio license in `assets/audio/LICENSES.md` requires | CLAUDE.md step 9 |
| H5 | The AI-disclosure note does not state Yes or No with the reason under policy.md §3 (realistic content? real person's likeness or voice? AI music as the focus?) | policy §3 |
| H6 | The thumbnail is under 1280×720 or not 16:9, or shows something the video does not deliver | titles §2.1, §5 |

## Score (100 points)

| ID | Criterion | Points |
|---|---|---|
| T1 | Title options: 10 distinct options covering searchable and intriguing patterns; each scored honestly against titles §7 | 15 |
| T2 | Chosen title: keyword in the first ~40 characters, ≤ 1 ALL-CAPS word, no emoji unless meaningful, fits the pattern table in titles §1.3 | 20 |
| T3 | Thumbnail at phone size: shrink it to 168×94 (`ffmpeg -i <thumb> -vf scale=168:94 out.png`) and look — one focal point, text of 0–4 words still readable, high contrast, not dominated by red/white/black, nothing key at the edges | 25 |
| T4 | Title and thumbnail work as one unit: the thumbnail text adds to the title, never repeats it | 10 |
| T5 | Description: first two lines sell the video in plain words; chapters; sources (the URLs in `out/<slug>/sources.md`); credits; no keyword stuffing | 15 |
| T6 | Tags: relevant, no misleading or unrelated terms | 5 |
| T7 | 2–3 variants named for Test & Compare (title and/or thumbnail) | 10 |

**PASS** with no hard fail and **≥ 75**. Every lost point goes in `fixes` with a concrete replacement (a better title, a shorter thumbnail word, a missing line).
