# Ideas — 2026-12-08

## Idea-reviewer verdict (round 1): PASS, 4 of 15 pass
Report: `out/ideas-2026-12-08/reviews/idea-reviewer-r1.json`. The reviewer re-dated several "~1y" outliers from their watch pages (BoNa body glitch 18.5 mo, brain glitch 20 mo, sleep glitch 16 mo, Paint Professor 21 mo), so S2 dropped for topics 1, 2, 5, 7, 10, 12.

| Rank | Topic | Reviewer score | Note |
|---|---|---|---|
| 1 | #3 Every "Useless" Body Part Evolution Left Behind | 82 | 2 recent outliers (80×, 31×; same channel); ~20–25 items; title needs "Useless" in quotes; skip non-ad-safe items |
| 2 | #1 Every Weird Thing Your Body Does, Explained | 82 | best demand and visual fit; cited outliers older than the window; overlaps #3, make only one now |
| 3 | #2 Every Memory Glitch Explained | 72 | one recent outlier (134×, 14.5 mo); autocomplete "every memory glitch explained" confirmed; BoNa owns the exact phrase |
| 4 | #5 Every Sleep Glitch Explained | 67 | crowded; one-bedroom topic conflicts with the no-repeat background rule |

Cut: #4, #6–#14 (H6: "every" not defensible for a large or open set without a scoped title; several also policy-adjacent or below 60); #15 (H5, H6).

**reference/niche.md missing: used the working definition in `docs/playbook/niche-analysis.md`** (long "every X explained" compilations, narrated over simple graphics).

Target: **make-video test, 5 chapters** (40–70 words each, ~2 min). Every candidate must also scale to a full 20–60 min video later.

Method: YouTube search sorted by views, each result's channel median over its newest ~30 uploads, multiple = views / median (ideas.md §2), via `uv run scripts/yt_research.py outliers "<query>"`; YouTube autocomplete via `scripts/yt_research.py suggest`; item supply from Wikipedia list pages. Raw data: `out/ideas-2026-12-08/research/` (summary.txt, summary2.txt, autocomplete.txt, wikipedia.txt). All figures accessed 2026-12-08; views change daily and ages are YouTube's approximate labels. "SR(q)" = `https://www.youtube.com/results?search_query=<q>&sp=CAM%253D`.

Already made or in production (`data/published.json` is empty; `videos/`): sample (every hot drink), sleep-sample (sleep hacks: power nap, all-nighter), fit-12/24/40 (thumbnail fit tests).

## Self-scores (rubric `docs/rubrics/ideas.md`; the idea-reviewer's scores are the ones that count)

| # | Topic (working title) | S1 Demand /20 | S2 Outliers /20 | S3 Gap /15 | S4 Binge /15 | S5 Visuals /15 | S6 Evergreen /5 | S7 Ad safety /10 | Total | Policy note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Every Weird Thing Your Body Does, Explained | 18 | 20 | 10 | 15 | 15 | 5 | 10 | **93** | explain, never advise |
| 2 | Every Memory Glitch Explained | 14 | 20 | 9 | 13 | 13 | 5 | 10 | **84** | — |
| 3 | Every Useless Body Part Evolution Left Behind | 16 | 20 | 8 | 13 | 14 | 5 | 10 | **86** | — |
| 4 | Every Brain Chemical Explained | 14 | 10 | 10 | 12 | 14 | 5 | 5 | **70** | drugs/health adjacent: explain only |
| 5 | Every Sleep Glitch Explained | 14 | 20 | 7 | 13 | 14 | 5 | 10 | **83** | overlaps our sleep-sample theme (H3 risk) |
| 6 | Every Phobia Explained | 18 | 10 | 8 | 15 | 12 | 5 | 5 | **73** | mental-health topic: limited-ads risk |
| 7 | Every Logical Fallacy Explained | 12 | 10 | 6 | 15 | 12 | 5 | 10 | **70** | — |
| 8 | Every Cognitive Bias Explained | 14 | 10 | 6 | 15 | 12 | 5 | 10 | **72** | — |
| 9 | Every Optical Illusion Explained | 12 | 0 | 8 | 12 | 8 | 5 | 10 | **55** | — |
| 10 | Every Type of Tornado and Wild Weather Explained | 12 | 20 | 6 | 12 | 6 | 5 | 5 | **66** | natural disasters: no real tragedies |
| 11 | Every Animal Superpower Explained | 10 | 10 | 8 | 15 | 7 | 5 | 10 | **65** | — |
| 12 | Every Weird Unit of Measurement Explained | 10 | 10 | 8 | 12 | 13 | 5 | 10 | **68** | — |
| 13 | Every Superstition Explained | 8 | 10 | 9 | 15 | 11 | 5 | 10 | **68** | religion-adjacent: neutral tone |
| 14 | Every Cooking Myth Debunked | 8 | 10 | 10 | 13 | 13 | 5 | 5 | **64** | food-health claims need primary sources |
| 15 | Every Feeling You Can't Name Explained | 14 | 0 | 6 | 13 | 13 | 5 | 10 | **61** | — |

---

## 1. Every Weird Thing Your Body Does, Explained
- Pitch: hiccups, contagious yawns, goosebumps, the sunlight sneeze, brain freeze, the falling jolt as you drift off: the strange things *your* body does, and why.
- Items: 40+ (Wikipedia [List of reflexes](https://en.wikipedia.org/wiki/List_of_reflexes), [Primitive reflexes](https://en.wikipedia.org/wiki/Primitive_reflexes), plus everyday phenomena). Familiar → obscure: hiccups, yawning, goosebumps, photic sneeze, hypnic jerk.
- Demand: autocomplete "every weird thing your body does explained", "strangest things your body does to keep you alive", "weird things your body does while you sleep" (`out/ideas-2026-12-08/research/autocomplete.txt`; source https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=weird+things+your+body+does).
- Outliers: [Every Body Glitch Explained](https://www.youtube.com/watch?v=6XIh4jZhTto) (BoNa) 5,325,269 views, channel median 12,500 → **426×**, ~1y; [Every 'Useless' Body Part Explained From Head to Toe](https://www.youtube.com/watch?v=VlbYUIMjSOk) (WIRED) 6,660,400, 9.3×, 3y. Source: SR(every body reflex explained), SR(every useless body part explained).
- Competition: the top result is a 10-min BoNa video; most others are 4–11 min listicles or medical lectures. Gap: a longer, sourced, animated version with more items and a mascot acting each one out.
- Visuals: excellent: Nib acts every reflex out (shiver, yawn, sneeze, jolt), plus the `inside_body` room, the doctor's room, and cutaway builds (signal path, particles); props brain, eye, lungs, bone, ice, sun.
- Policy: explanatory body science; no advice, no medical persona (policy.md §1.5).
- Not a repeat: checked against data/published.json (empty) and videos/.

## 2. Every Memory Glitch Explained
- Pitch: déjà vu, tip-of-the-tongue, walking into a room and forgetting why: the glitches in how you remember.
- Items: 30+ (déjà vu, tip of the tongue, doorway effect, Mandela effect, false memories, earworms, the Google effect, reminiscence bump…). [List of memory biases](https://en.wikipedia.org/wiki/List_of_memory_biases) supplies more.
- Demand: SR(every memory glitch explained) is dominated by "glitch" compilations (Brainosophy "Every Reality Glitch You Can't Explain" 8,180,244).
- Outliers: [Every Memory Glitch Explained](https://www.youtube.com/watch?v=uvgs6wVlRok) (BoNa) 1,669,800, **134×**, ~1y; [Every Brain Glitch Explained](https://www.youtube.com/watch?v=1HUmF9z74WE) (BoNa) 1,973,327, **158×**, ~1y; [Every Real-Life Glitch Explained in 11 Minutes](https://www.youtube.com/watch?v=TApCjAthDf4) (Paint Professor) 6,246,237, 154×, ~1y. Source: SR(every memory glitch explained).
- Competition: one 16-min BoNa video owns the exact phrase. Gap: deeper explanations with the research behind each one.
- Visuals: very good: the doorway effect in a real doorway, a calendar build, Nib with a question fx; rooms: living room, office, classroom.
- Policy: none.

## 3. Every Useless Body Part Evolution Left Behind
- Pitch: wisdom teeth, the tailbone, goosebumps, ear muscles: leftovers from ancestors who needed them.
- Items: 25+ ([Human vestigiality](https://en.wikipedia.org/wiki/Human_vestigiality)).
- Demand: autocomplete "every useless reflex explained", "every useless reflex in your body", "every useless human reflex".
- Outliers: [Every USELESS Human Organ Evolution Left Behind](https://www.youtube.com/watch?v=xTuT15qpyPo) (Professor Stickman) 736,046, **80×**, ~1y; [Every USELESS Human Reflex Evolution Left Behind](https://www.youtube.com/watch?v=GFi31SMyN6g) 288,057, **31×**, ~1y; WIRED (above) 6.66M, 9.3×. Source: SR(every useless body part explained).
- Competition: WIRED's 11-min expert video (3y) and short listicles. Gap: one complete, animated list with reflexes and organs together.
- Visuals: good: doctor's room, inside_body, props tooth, bone, eye; a timeline build for evolution.
- Policy: none. Note: overlaps topic 1 (goosebumps, reflexes); pick one of the two.

## 4. Every Brain Chemical Explained
- Pitch: dopamine, serotonin, cortisol, adrenaline, melatonin, oxytocin, adenosine: what each one does to how you feel.
- Items: 20+ ([Neurotransmitter](https://en.wikipedia.org/wiki/Neurotransmitter)).
- Demand: autocomplete "every brain chemical explained".
- Outliers: [Every Brain Chemical & Their Effects Explained](https://www.youtube.com/watch?v=jmNmsT2mQZo) (EverythingProfessor) 574,804, 9.3×, ~11mo. Source: SR(every type of memory explained).
- Competition: one 16-min video. Gap: clearer mechanisms with builds.
- Visuals: good: inside_body, meters (a dopamine "battery"), cutaway particles.
- Policy: borders "drugs" in advertiser guidelines (ideas.md §5) and health advice: explain what each chemical does, no supplements or treatment talk.

## 5. Every Sleep Glitch Explained
- Pitch: the falling jolt, sleep paralysis, sleep talking, exploding head syndrome: what goes wrong at night.
- Items: 20+ ([Parasomnia](https://en.wikipedia.org/wiki/Parasomnia)).
- Demand: autocomplete "weird things your body does while you sleep".
- Outliers: [Every Sleep Glitch Explained](https://www.youtube.com/watch?v=zXG0uDkJtPY) (BoNa) 2,818,346, **225×**, ~1y; [Sleep Glitches YOU Might Experience](https://www.youtube.com/watch?v=-7vROAniks8) (EverythingProfessor) 2,671,803, **43×**, ~6mo. Source: SR(every memory glitch explained).
- Competition: two recent strong videos: a crowded exact topic.
- Visuals: excellent (bedroom, night variants, zzz).
- Policy: none. **Risk H3**: our `videos/sleep-sample` covers sleep hacks (power nap, all-nighter). Different items, same theme.

## 6. Every Phobia Explained
- Pitch: from spiders to holes to long words: every named fear and why brains build it.
- Items: 100+ ([List of phobias](https://en.wikipedia.org/wiki/List_of_phobias)).
- Demand: autocomplete "every phobia explained", "every phobia ranked", "all phobias explained", "all phobias and their meanings".
- Outliers: [Top 100 Phobias That You Have at Least 3 of Them](https://www.youtube.com/watch?v=VXf7Wy1mYlU) (Mythos Lab) 10,691,804, 2741×, **6y** (outside the 12-month window); [ranking every phobia](https://www.youtube.com/watch?v=kSW_Sozp3Ec) (hxsain) 2,276,730, 4.0×, ~1y; [Phobias We All Have](https://www.youtube.com/watch?v=-m7igSO_hF4) (Tyler Vitelli) 5,754,101, 2.6×, 3w. Source: SR(every phobia explained), SR(every phobia ranked).
- Competition: many, mostly old or comedic. Gap: a sourced explainer.
- Visuals: good (Nib scared poses, props spider-less: we have no spider prop; bee, dog, cat, wave…).
- Policy: anxiety disorders are mental health: educational main topic may get limited ads (ideas.md §5 "controversial issues" covers self-harm/abuse, not phobias; keep it light).

## 7. Every Logical Fallacy Explained
- Pitch: the arguments that sound right but aren't, each acted out.
- Items: 60+ ([List of fallacies](https://en.wikipedia.org/wiki/List_of_fallacies)).
- Demand: autocomplete "every logical fallacy explained in 11 minutes", "speedrunning every logical fallacy".
- Outliers: [Every Logical Fallacy Taught in an Easy Way](https://www.youtube.com/watch?v=pCg-SNOteQQ) (The Paint Explainer) 4,204,022, 8.9×, 2y; [How to Spot Logical Fallacies](https://www.youtube.com/watch?v=P3w6LTkRCZQ) (Mr. Beat) 3,544,230, 12×, 5y. Source: SR(every logical fallacy explained). No outlier within 12 months.
- Competition: a strong Paint Explainer video owns it. Gap: small.
- Visuals: fair: abstract; needs gags (two Nibs arguing is not available; one Nib + props).
- Policy: none (avoid political examples).

## 8. Every Cognitive Bias Explained
- Pitch: the shortcuts your brain takes that make you wrong.
- Items: 150+ ([List of cognitive biases](https://en.wikipedia.org/wiki/List_of_cognitive_biases)).
- Demand: autocomplete "every cognitive bias explained", "all cognitive biases", "list of cognitive biases".
- Outliers: [Introduction to Cognitive Bias](https://www.youtube.com/watch?v=d2r7Bk1NlgU) (CrashCourse) 1,265,851, 13×, ~10mo; [Every Bias Explained in 8 Minutes](https://www.youtube.com/watch?v=8SbV1jN12RY) (The Paint Explainer) 1,817,620, 3.9×, 2y. Source: SR(every cognitive bias explained).
- Competition: several good videos. Gap: depth (Paint Explainer is 8 min).
- Visuals: fair to good: crowd builds, scales.
- Policy: none.

## 9. Every Optical Illusion Explained
- Pitch: why your eyes lie, illusion by illusion.
- Items: 50+ ([List of optical illusions](https://en.wikipedia.org/wiki/List_of_optical_illusions)).
- Demand: autocomplete "every optical illusion in 8 minutes", "every illusion explained".
- Outliers: only old listicles: [11 Optical Illusions That Will Trick Your Eyes](https://www.youtube.com/watch?v=llLVk2fqylA) (Bright Side) 34,470,434, 8y. None in 12 months.
- Competition: big old listicles. Gap: explanations of *why*.
- Visuals: poor for our style: real illusions need precise geometric art our provider doesn't draw.
- Policy: none.

## 10. Every Type of Tornado and Wild Weather Explained
- Pitch: tornadoes, fire whirls, ball lightning, sun dogs.
- Items: 30+ ([List of cloud types](https://en.wikipedia.org/wiki/List_of_cloud_types), tornado types).
- Demand: autocomplete "every type of tornado".
- Outliers: [Every Tornado Type Explained](https://www.youtube.com/watch?v=eJf9VSZ2Ch4) (Disasters Explained) 3,667,828, **111×**, ~1mo; [Every Tornado Type - A Complete List of Whirlwinds](https://www.youtube.com/watch?v=VAWENRYopY4) (Swegle Studios) 3,277,509, 11×, 4y. Source: SR(every type of cloud explained).
- Competition: a brand-new strong video. Gap: small for tornadoes; wider weather list has room.
- Visuals: poor: only 2 outdoor rooms (street, park); weather props cloud, rain, lightning exist but no sky scenes.
- Policy: describe phenomena; no real disaster footage or casualty focus (ideas.md §5).

## 11. Every Animal Superpower Explained
- Items: 50+. Demand: SR(every animal superpower explained). Outliers: [Every Animal Superpower Explained in 9 Minutes (Part 1)](https://www.youtube.com/watch?v=AyB6ugbrGsk) (Professor Clawson) 269,201, 7.6×, ~1y; [20 Animals With Incredible Superpowers](https://www.youtube.com/watch?v=Z7m39SU_1GM) 424,964, 66×, 5y.
- Visuals: weak: 7 animal props only; Nib can't become the animal.
- Policy: none.

## 12. Every Weird Unit of Measurement Explained
- Items: 40+. Demand: SR(every weird unit of measurement). Outliers: [Cursed Units](https://www.youtube.com/watch?v=kkfIXUjkYqE) (Joseph Newton) 3,677,202, 40×, 3y; [Cursed Units 2](https://www.youtube.com/watch?v=Zg7xe8MkJHs) 1,134,681, 12.5×, 2y; [Weird Units of Measurement](https://www.youtube.com/watch?v=cqRo_xNebkY) (BlueJay) 920,662, 0.4×, 7mo.
- Visuals: good: comparison and meter builds suit units.
- Policy: none.

## 13. Every Superstition Explained
- Items: 100+ ([List of superstitions](https://en.wikipedia.org/wiki/List_of_superstitions)). Demand: autocomplete "every superstition" (thin). Outliers: [Every Superstitious Belief Explained](https://www.youtube.com/watch?v=v-VngLm3h2Y) (ANIMATED LIFE LINES) 133,870, 8.4×, ~1y; [Where do superstitions come from?](https://www.youtube.com/watch?v=quOdF1CAPXs) (TED-Ed) 5,256,962, 8.7×, 9y.
- Visuals: good (mirror, black cat, ladder gags).
- Policy: treat religious beliefs neutrally.

## 14. Every Cooking Myth Debunked
- Items: 40+. Demand: thin autocomplete. Outliers: [42 Cooking Lies That Are Ruining Your Food](https://www.youtube.com/watch?v=ZQu4JlJjgGw) (Oddly Factual) 201,226, **82×**, ~5mo. Source: SR(every cooking myth explained).
- Visuals: good (kitchen, food props).
- Policy: food-safety and nutrition claims touch health; primary sources only.

## 15. Every Feeling You Can't Name Explained
- Items: 30+ (named emotions such as sonder, kenopsia: many come from *The Dictionary of Obscure Sorrows*, a coined-word project, so "every" is soft).
- Demand: autocomplete "every emotion you can't name explained", "every emotion explained".
- Outliers: [Every Feeling You Can't Name Explained](https://www.youtube.com/watch?v=0Aw_GVpwwZQ) (Brainosophy) 4,995,824 views but **1.0×** its channel median (4.9M): a big channel's normal upload, not an outlier.
- Visuals: good (Nib's faces).
- Policy: none.
