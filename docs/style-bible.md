# Style Bible: reference video "Every Drug & Its Effects"

Measured from `reference/examplevideo.mp4` and `reference/examplethumbnail.png` on 2026-12-07.
Goal: someone who never saw the reference can rebuild its look and pacing.

**How to read this**
- Every number was measured from pixels unless it is tagged **[est]** (judged by eye or inferred) or **[Opinion]** (our recommendation).
- The reference file is only **640×360, 30 fps, 3288 s (54:48)**. Pixel values below are in that 360‑p space. Multiply by **3** for 1080p; the 1080p column does this for you.
- At 640×360 one pixel is 0.28 % of frame height, so treat sizes as ±1 px and colours as ±3 per channel (compression).
- Evidence lives in `docs/style-bible-assets/`:
  - `annotated/`: verification frames with overlays computed from pixels
  - `data/`: per-frame JSONL from four measuring agents, cut list CSV, title segments
  - `fonts/`: font comparison sheets and scores
  - `tools/`: the scripts used, so every number can be regenerated
- Policy note **[Opinion]**: copy the *genre conventions* documented here (flat yellow stage, persistent header, menu transitions, staircase captions). Don't copy the channel's *identity*: its character, its exact badge art, its thumbnail layout one-for-one. `docs/playbook/policy.md` §1–2 says the template is fine but the content and look must be distinguishable as ours. The reference also seems to use AI-rendered painted art in the cold open and in cut-ins **[est]**, which matters for the AI-disclosure rules in `policy.md`.

---

## 0. The big structural finding: three visual "eras"

The video is three 12-item videos joined together. Each era has its own 2×6 chapter menu, background, layout offsets and character build. The thumbnail lists all 36 items in order.

| | Cold open | **Era A** (primary spec) | Era B | Era C |
|---|---|---|---|---|
| Time | 0–24 s | 27–1037 s | 1043–2299 s | 2300–3288 s |
| Items | — | Caffeine → Benzodiazepines (12) | Kratom → 5‑MeO‑DMT (12) | Scopolamine → Nutmeg (12) |
| Background | painted rooms | **#FED042** | **#FFCB00** | **#F4BD46** |
| Chapter title + badge | none | yes | yes, shifted up/right | **none** |
| Character fill | white #F8F8F8 | cream #FCF1CE–#FEF4CD | greyer cream #E7E5C4–#EAE6C6 | a different character (bean body, brown hair) |
| Floors | painted | flat colour bands | room sets with skirting boards | grey perspective stone tiles |
| On-screen text | none | key-phrase labels, mixed case | mostly UPPERCASE labels | big Sentence-case kinetic phrases, fade in/out |

How this was measured: dominant colour of each sampled frame, tracked over time. The background flips between t=1020 and t=1040 and again at t≈2299.5.

**Recommendation [Opinion]:** model new videos on **Era A**, the most consistent and best documented. The rest of this document describes Era A, with B and C deltas noted where they matter.

---

## 1. Canvas

### 1.1 Background colours
| Use | Hex | Notes |
|---|---|---|
| Era A stage | **#FED042** (254,208,66) | Flat with std dev 0 in empty areas: no texture, gradient or vignette. Identical in every Era A chapter and on the disclaimer card. |
| Era B stage | **#FFCB00** | same use |
| Era C stage | **#F4BD46** | same use |
| Chapter-menu / transition cards | **#FFFFFF** | |
| Cold-open painted walls | #D5A135 (bathroom), #E8A424 (bedroom), #EAA626 (studio wall) | kitchen and nightclub are fully painted |

**Does the background vary by chapter?** No. It changes only between eras. What varies per chapter is the badge fill (§2.2).

### 1.2 Floor / desk bands (Era A)
Construction: a **2–4 px (@360) near-black horizontal line** sits on the top edge of every band, then a flat fill down to the bottom of the frame. Many shots (diagrams, text, busts, objects) have **no floor**: they float on the plain yellow.

| Band | Top edge (% of H) | Line rows @360 | Fill | Seen in |
|---|---|---|---|---|
| Grey floor (most common) | **87.5 %** | y315–316 | **#EAEAEA** + soft grey contact shadow under feet | standing figures, corner shop |
| Office desk | 82.2 % | y296–298 | **#9E7100** | typing scenes |
| Wood counter (wide) | 83.9 % | y302–303 | #F1CF91 with grain dashes; front edge #DFAF5F | objects on counter |
| Wood counter (close) | 73.1 % | y263–265 | #F1CF91 | |
| Orange table | 78.3 % | y279–281 (brown line #976310) | **#FEA101** | alcohol intro |
| Orange room floor | 76.9 % | black line, then brown strip #8E430A–#8F4108 (8 px), black line | **#EE9815** with #D67F01 plank strokes from 81.7 % | living rooms, Cocaine, Ketamine |
| Pavement | 92.2 % | y332–336 | #EAEAEA | coffee shop |
| Couch room | 84.2 % | y303–304 | #FFEFD1 | |
| Line-art landscape | 80.3 % | thin **orange #FC9E29** line, ground stays yellow | — | "morning sun" card |

Era B instead uses room sets: yellow wall, skirting board **#9B9B9B** 12–14 px tall (3.5–4 %), black line, then floor. Floors are wood **#D3A873**, maroon carpet **#703E38→#78433B**, grey **#D6D4D2**, blue-grey **#86AEB1**, grass **#6A9919** or tile **#D6D1CE**. The floor top sits between 74 % and 88 % depending on zoom.

Era C uses grey stone tiles **#9D9C96** (cracks #6E6C68) in perspective. The horizon is at 53 % for full shots and 64–74 % for closer shots, and there is no skirting board.

Evidence: `annotated/A1_eraA_t70_desk_caption.png` (desk, 82.2 %), `annotated/A3_eraA_t172_floor_callout.png` (grey floor, 87.5 %), `annotated/B2_eraB_t1120_room.png`.

---

## 2. Persistent layout (Era A)

| Element | @360 px | % of frame | @1080 px |
|---|---|---|---|
| **Chapter title** box (CAFFEINE) | (240,38)–(399,64) | left 37.5, **top 10.6**, w 25.0, **cap height 7.5–8.0** | top ≈ 114, cap ≈ 81–87 |
| Title horizontal centre | — | **49.9 %** (always centred, every chapter) | 958 |
| Title stroke | 5–6 px | ≈1.6 % H | 15–18 |
| Title colour | **#050000** (near-black) | | |
| **Badge** circle | (538,14)–(600,75) | diameter **17.2 % H = 9.7 % W**; top gap 3.9 % H; right gap 6.2 % W; centre (88.9 % W, 12.5 % H) | diameter ≈ 186, top 42, right 120 |
| Badge ring | ~2 px near-black (#150200–#301D08, anti-aliased) | ≈0.6 % H | ≈6 |
| Title and badge on screen | every frame of every chapter; they **do not move** with camera pans or zooms, and they stay on time-skip cards | | |

Era B offsets: title top **6.1 %** (y22), same size. Badge box **(558,5)–(619,65)**: top gap 1.4 %, right gap 3.1 %, same diameter. Era C has neither.

### 2.1 Badge construction
- A circle filled with a flat **per-chapter colour**, a ~2 px near-black ring, and a centred full-colour, semi-realistic emoji-style icon filling **60–70 % of the diameter**.
- A **black fill has no visible ring** (Nicotine), so it reads as a solid disc.
- The badge art is the same circle used in the chapter menu and in the thumbnail grid.

### 2.2 Badge fills seen (measured at the badge or menu circle)
| Era A | | Era B | |
|---|---|---|---|
| Caffeine | #FEEE95 pale yellow | Kratom | #353432 charcoal |
| Nicotine | #010101 black | Nitrous oxide | #FF641D orange |
| Alcohol | #E0AAEE lilac | DXM | #FF007D magenta |
| Cannabis | #B2B2B2 grey | 2C‑B | #04F7FF cyan |
| Cocaine | #6C431D brown | GHB | #013573 navy |
| MDMA | #013672 navy | PCP | #B5A2FE lavender |
| LSD | #353433 charcoal | Phenibut | #6C431D brown |
| Ketamine | #FF007D magenta | Salvia | #B3B3B0 grey |
| Opioids | #FF6320 orange | Mephedrone | #E2ABEF lilac |
| Meth | #DEC594 tan | 25I‑NBOMe | #393939 charcoal |
| Psilocybin | #04F7FF cyan | Ibogaine | #FEEF94 pale yellow |
| Benzodiazepines | #CBFD93 light green | 5‑MeO‑DMT | #570000 maroon |

Fills come from a palette of about 13 colours that is **reused** across eras.

### 2.3 Safe margins (measured, compared with the 5 % graphics-safe rule in `editing-pacing.md` §2)
- Era A header is inside the 5 % graphics-safe area: badge top 3.9 % (slightly inside the 3.5 % action-safe line), right 6.2 %, title top 10.6 %.
- Era B badge breaks it (top 1.4 %, right 3.1 %).
- Captions sometimes start **3 % from the left edge** (t=62, `annotated/A2…`). They do **not** respect 5 %.
- Text appears as low as **89 %** from the top (Cannabis intro label). The bottom ~15 % is mostly floor band.
- **[Opinion]** For our videos, keep everything inside 5 % and keep text out of the bottom 15 %, as the playbook says. The reference is not stricter than that.

---

## 3. Typography

### 3.1 Title lettering
- Bold, **monoline, rounded hand-lettered capitals**. Stroke weight is even (≈20 % of cap height), terminals are round, and letters have a slight hand wobble and uneven widths.
- Letterforms are geometric: round O/C/G, narrow E/F. There is no outline, shadow or box.
- Near-black on yellow, tracking normal to slightly tight.

### 3.2 Caption lettering
- The **same hand-lettered family in mixed case**, slightly lighter.
- Single-storey **a** and **g**, open round bowls, short ascenders, rounded stroke ends, near-black #050000–#0E0000.
- Set straight on the background with **no box, outline or shadow**.
- Emphasis words are **red** #EC0700 (Era A), #F50600 / #E70D00 (B) or #CD2800 (C), and are shown slightly bigger.

### 3.3 Closest open-license fonts (scored, then checked by eye)
Method:
1. Binarize the reference word, then render the same word in 39 candidate Google Fonts (OFL / Apache), trying several weights and widths each.
2. Scale each rendering to the same ink height.
3. Score by shape **IoU** (overlap with the reference glyph shapes) and **width ratio** (1.00 = same width).

`tools/fontmatch.py` produces the scores; `fonts/fontmatch.json` has all of them.

**Comparison sheets (the reference crop on top, then the same words in each candidate):**
- Video lettering: `docs/style-bible-assets/fonts/FONTS_video.png`
- Thumbnail lettering: `docs/style-bible-assets/fonts/FONTS_thumbnail.png`

| Role | #1 | #2 | #3 |
|---|---|---|---|
| **Chapter title** | **Playpen Sans ExtraBold (800)**: the most hand-drawn feel, IoU 0.53/0.60, width ×0.96–1.07 | Fredoka Bold (700): IoU 0.58/0.52, rounder and heavier | Poppins ExtraBold: best raw IoU 0.61/0.62 but geometric, no hand wobble, 5–15 % too wide |
| **Caption** | **Playpen Sans Bold (700)**: IoU 0.66, width ×1.01 | Fredoka Bold: IoU 0.64, a bit wide and heavy | Comic Neue Bold: IoU 0.46, right width, lighter |
| **Thumbnail headline** | **Archivo Black Expanded** (Archivo variable, wght 900, wdth 125): IoU 0.85, width ×0.94 | Dela Gothic One: IoU 0.81, ×0.87 | Unbounded Black (900): IoU 0.85, ×0.83 (EFFECTS: Lexend Giga 900) |
| **Thumbnail tile label** | Kalam Bold: IoU 0.44 | Itim: IoU 0.48 | Fredoka Bold: IoU 0.49 |

- The tile-label source is only ~8 px tall, so its scores are weak. **[Opinion]** Use the caption font there too, since the reference does.
- Recommended pairing **[Opinion]**: Playpen Sans for every in-video text (800 for titles, 700 for captions) and Archivo Expanded Black for thumbnail headlines. All of these are SIL OFL.
- These are look-alikes, **not** the reference's real fonts, which are unknown.

### 3.4 Sizes (Era A, % of frame height)
| Text | Height | @1080 |
|---|---|---|
| Chapter title cap height | 7.5–8.0 % | 81–87 px |
| Big statement caption (one line, centred) | ~7.5 % line box | ~81 px |
| Normal caption line box (with ascenders and descenders) | 4.7–5.6 % | 51–60 px |
| Small labels | 2.5–4 % | 27–43 px |
| Era C kinetic text | 9–10 % per line | ~100 px |

---

## 4. Captions / on-screen text

**These are not subtitles.** There is no bottom bar and no full transcript. Text is a design element placed next to the thing it describes. It appeared in 31 of 75 frames at 2 s sampling (Era A, t=150–298) and in 20 of 75 frames in the 20 s samples of t=300–1780.

| Property | Era A (spec) |
|---|---|
| Where | Free placement in empty space next to the subject, often with a hand-drawn curved arrow or leader line. Opening and statement lines are **centred at 26–31 % from the top**; annotations sit **27–52 %** from the top; labels sit under objects at 75–89 %. Never in a fixed subtitle position. |
| Lines per block | 1–2, rarely 3 |
| Blocks on screen | usually 1–3; max seen 4 (a diagram) |
| **Accumulation** | New blocks **add on and earlier ones stay put**, in a **staircase going down and right**: each step is ~44 px @360 (≈12 % H) lower and indented. Example at t=58→60→62: "Your neurons start firing faster" → + "your heart beats stronger" → + "you feel sharper, more alive". Items placed in rows or grids appear in **pre-reserved slots**: earlier items don't reflow. Rare exception: one slide-left to make room (t=204→206). |
| Clearing | **Everything clears when the composition changes**. A block typically lives **2–4 s**. |
| Capitalisation | **Sentence case** for chapter-opening definitions and statements ("Caffeine is a stimulant"). **All lowercase** for running annotations ("caffeine enters / your bloodstream"). **Capitalised or UPPER** for diagram labels ("Adenosine", "THC", "VAPE / SMOKE / EATEN"). No final period. Era B is mostly UPPER; Era C is Sentence case with periods. |
| vs narration | **Short key-phrase excerpts of the narration, not a transcript.** Usually a fragment of the spoken sentence ("powering billions of people every morning", "your brain adjust" [sic]). **[est]**: no transcription tool was installed, so this is judged from wording, not checked against the audio. Run Whisper on a 2‑min window to confirm before relying on it. Era C's kinetic text looks more verbatim (mid-sentence fragments such as "is severe vasoconstriction"). |
| Other text cards | Time-skip cards ("hours later..", "The next morning") are plain yellow with centred text, with the header still on screen. |

Evidence: `annotated/A2_eraA_t62_caption_staircase.png`, `annotated/A4_caption_accumulation_t58-62.png`.

**Reminder [Opinion]:** our house rule is burned-in captions on every video (`editing-pacing.md` §2). The reference has none. If we keep the house rule, our captions are a *second* text layer and need their own spot (bottom-centre, inside the safe area) so they don't clash with the staircase labels.

---

## 5. Character (reference, documented so we **don't** copy it; see `docs/character-brief.md`)

| Property | Measured |
|---|---|
| Outline | near-black #0A0000–#0F0300. **≈4 % of head height**. Full-body figure: 2–3 px @360 = **0.6–0.8 % of frame height** (6–9 px @1080). Big bust (head 115–150 px): 4–5 px = **1.1–1.4 % H**. Line weight scales with camera zoom (10–12 px in tight zooms). |
| Fill | one flat colour for skin and body together. Era A cream **#FCF1CE–#FEF4CD**; Era B **#E7E5C4–#EAE6C6**; cold open white **#F8F8F8**. No shading, except soft grey contact shadows. Nude by default, with clothing only for roles (vest and tie, scrubs, lab coat). |
| Proportions | head **0.34–0.37 of total height** (measured 63/195, 65/190, 66/181, 72/200, 76/213, 88/241) → **2.7–3.1 heads tall**. Torso ≈1 head, legs ≈1 head. Era A head round (w/h ≈1.0); Era B head egg-shaped, taller than wide (75×88). |
| Construction | big head, little or no neck, small bean/capsule torso, **single-line stick arms and legs**, mitten hands with 4 outlined fingers, oval feet, C-shaped ears, small hook nose. **Bald with 3–5 thin wavy hair strands.** |
| Eyes | white sclera circles with black outline and black pupil (eye ≈19–25 % of head width, pupil ⅓–½ of the eye, off-centre for gaze). Variants: heavy half-lids (tired, high, smug), closed down-arcs (blissful), bloodshot pink-red, dark under-eye bags. |
| Mouths | smirk line, flat line, small "o", open D-laugh with tongue, wavy frown, open frown, gritted teeth, scream |
| Distinct poses / expressions (counted over 299 frames) | bored or half-lidded (most common), "high" half-lidded smile, sad or worried, happy grin, laughing, ecstatic fists up, panic clutching head, rage with bloodshot eyes, tipsy pink-eyed, eyes-closed serene, sleepy with a mug, typing at a desk, lying in bed seen from above, lying or slumped on a couch, sitting in an armchair, standing arms down, hands on hips, arms crossed, thumbs up, finger to temple (smug), holding a prop (bottle, pill, leaf, mug), drinking or chugging, crawling or kneeling, shrug, back view, peeking over a desk, exposed-brain head, gears-in-head, x-ray torso, ghost or afterimage duplicate, grey "drained" tint |
| Cast | the same body with long black or brown hair (women) or blond hair. Crowds have grey back rows. Mascots: a pink brain with limbs, a battery with X eyes. |

---

## 6. Scene types

Shares are of **sampled frames** in each era. Era A includes the dense 2 s samples from 0–300 s, so a short scene type there can be over-counted.

| Scene type | Cold open (12) | Era A (175) | Era B (63) | Era C (49) | Description |
|---|---|---|---|---|---|
| Cold-open painted room | 12 | – | – | – | detailed painted rooms (kitchen, club, bathroom, bedroom, studio); white character; no text |
| Character on plain background | – | 73 (42 %) | 5 (8 %) | 21 (43 %) | character on yellow, maybe with a floor band and one or two props |
| Character in a room set | – | 39 (22 %) | 41 (65 %) | 0 | flat illustrated set: office, corner shop, bedroom from above, living room, rave |
| Diagram | – | 31 (18 %) | 10 (16 %) | 8 (16 %) | molecule, brain, receptor, synapse, organ with labels and arrows. Organs are semi-realistically shaded, unlike the flat style. |
| Object close-up | – | 18 (10 %) | 2 | 6 | drinks, pills or packets on yellow, often added one by one |
| Text-only card | – | 6 (3 %) | 2 | 5 | definition or statement, time-skip card |
| Chapter title card | – | **0** | 0 | 0 | none exists: the title is a persistent header (§2) |
| Chapter menu / transition card | – | 3 | 1 | – | white menu: §7.3 |
| Disclaimer card | – | 1 | – | – | t=24 s, yellow, warning triangle, black Sentence case + red #F50500 key words, 3 paragraphs, block x60–579 y57–335 @360 |
| Other | – | 4 | 2 | 9 | crowd scenes, trippy negative filter, full-bleed detailed comic or AI-style cut-ins (Era C: 6) |

Frames with a character: ~80 % in Eras A and B.

---

## 7. Pacing

### 7.1 Visual-change frequency (first 10 min, measured)
Method: 10 fps frame differencing at 160×90. A **visual change** is any burst with ≥0.4 % of pixels changing; bursts within 0.5 s are merged. A **big change** is a burst with >20 % of pixels changing (hard cuts, set changes, big zooms). The full list of event timestamps is in `data/cuts_first10min.csv`, marked where ffmpeg's scene detector (score >0.25) agrees. Chart: `annotated/P1_pacing_first10min.png`.

| | Any visual change: median gap (IQR) [range] | Big change / cut: median gap (IQR) [range] |
|---|---|---|
| **Cold open** (0–24 s) | **1.5 s** (0.9–2.1) [0.6–6.8] | hard cuts at **2.8, 4.6, 9.1, 16.3, 23.8 s** → shots of 2.8 / 1.8 / 4.5 / 7.2 / 7.5 s |
| **Inside chapters** (27–600 s) | **1.7 s** (1.1–2.6) [0.6–18.2] | **6.1 s** (4.0–11.5) [0.7–47.4] |

- Event counts for 0–600 s: 250 visual changes, of which 16 are hard cuts and 50 are other big changes. ffmpeg `scene>0.25` alone finds 57 events; `scdet` at threshold 6 finds 156.
- One **composition** (same backdrop) lasts **~4 s median** (2–16 s) in Era A by 2 s sampling. Some sets are held much longer while poses swap: the corner shop for **44 s** (t=214–256), the office for 12 s. In Era B, sets last 40–80 s.
- Inside a composition, new information arrives about every 2 s: a pose or expression swap (cut-out replacement, not tweened animation), a prop popping in, a caption block, a small pan or zoom moving the subject ~25 % of the width, or an element sliding aside to make room.

### 7.2 Chapter length
| Era | Median | Range | Total |
|---|---|---|---|
| A (12 chapters) | **82.5 s** | 68–94 s | 1002 s |
| B (12 chapters) | **103.5 s** | 87–113 s | 1234 s |
| C (12 items) | ~82 s average **[est]** (988 s / 12; no title to detect) | | |

These come from tracking the title band at 1 fps (`data/title_segments_1fps.json`).

### 7.3 How a chapter opens
1. **Hard cut** from the last shot of the previous chapter. There is no fade, no outro and no "next up".
2. **White chapter menu**: all 12 badges of the era in a **2×6 grid** on #FFFFFF. Circles are ~87 px @360 with a 2 px ring and Title-case labels underneath; pitch ~101 px; row centres y≈108 and y≈238.
3. **Ease-out zoom** toward the next chapter's circle: **11 frames (0.37 s)**. The circle grows from ~87 to ~145 px and its neighbours stay partly visible. It then **holds for 14 frames (0.47 s)**. The whole insert is **25 frames = 0.83 s**, the same at every chapter cut measured. Era B shows the same idea as a sideways carousel of ~240 px badges.
4. **Hard cut into the chapter.** Its very first frame already shows the header (title + badge) and a **centred Sentence-case definition** ("Caffeine is a stimulant", "Alcohol is a depressant") at ~30 % from the top, over a hero object (bean sacks, bottles, a leaf).
5. A fixed beat order follows: **definition → chemistry or brain diagram → objects → character vignettes** (effects, then downsides, then dependence or withdrawal).

Evidence: `annotated/A5_chapter_transition_t192-197.png` (frames at 0.25 s steps), `annotated/A6_chapter_menu_t287.png`.

### 7.4 How a chapter closes
On a character vignette, usually a negative beat (withdrawal, hangover, panic), held until the cut. There is no summary card. The era break at 2299.5 s is the only exception: a white 8×5 grid of all ~40 badges scrolls up for ~4 s, followed by the Era C 2×6 menu (`annotated/C2_eraC_start_badgegrid_t2299.png`).

### 7.5 Video bookends
- **Open:** 0–24 s cold open, a montage of the character using things in painted rooms (coffee → club → bathroom pills → bedroom → table of pills), with no text. Then the **disclaimer card at 24–26 s**, a 1 s zoom through the white menu, and chapter 1 at **27 s**.
- **End:** none. No outro, end screen or subscribe card. The last frame is still a story beat.
- **[Opinion]:** we should still reserve the last 5–20 s for an end screen, per `editing-pacing.md` §2.

---

## 8. Thumbnail

Measured on `reference/examplethumbnail.png`. It is a 694×393 **screenshot**, so it includes YouTube's "54:48" duration badge and rounded corners. Evidence: `annotated/T1_thumbnail_grid.png`.

| Property | Measured |
|---|---|
| Background | #FFFFFF |
| Headline | one line across the full width: **"EVERY DRUG & ITS EFFECTS"**, rows 0–34 px = top **8.7 %** of the height. An extended heavy grotesque in all caps, with no stroke and no box. |
| Headline colours | **black #000000** for "EVERY", "&", "ITS"; **red #F90E0C** for the topic noun **"DRUG"** and the payoff noun **"EFFECTS"** |
| Grid | **9 columns × 4 rows = 36 tiles**, every item in the video, in video order |
| Tile circle | diameter ~66 px = **9.5 % W / 16.9 % H**; column pitch ~76.7 px (11.0 % W); row pitch ~86.7 px (22.1 % H); grid starts at y≈45 (11.5 %) |
| Badge build | the **same badge art as in the video**: flat per-drug fill, a **~2 px near-black ring** (~0.3 % W), and a semi-realistic full-colour icon at ~60–70 % of the diameter. Black fill = no visible ring. |
| Labels | the drug name in **Title case**, black, in the rounded hand-lettered caption font, x-height ~8 px (~2 % H), centred ~5 px below each circle. Long names are shrunk to fit ("Bromo-Dragonfly"). |

**[Opinion] Conflicts with our playbook** (`titles-thumbnails.md` §2.2):
- The reference uses red, white and black heavily, which the playbook advises against.
- Its headline repeats the title.
- 36 tiles are noise at phone size.

Use the *construction* (badge tiles, two-colour headline) but **not** the 36-tile density. Lessons.md has no analytics on this yet. Test variants with Test & Compare.

---

## 9. Rebuild checklist (Era A look at 1920×1080) [Opinion, derived from the measurements above]
- [ ] Stage #FED042-family flat yellow (pick our own hue), no texture
- [ ] Header: title centred, cap height ~84 px, top ~114 px, near-black; badge Ø ~186 px, ring ~6 px, top 42 px / right 120 px, per-chapter fill
- [ ] Floors: a 6–12 px black top line, then a flat band starting at 78–88 % of the height
- [ ] Captions: staircase key phrases (Sentence case statements, lowercase annotations), line box ~51–60 px, cleared on each composition change
- [ ] Visual change about every 1.7 s, big change about every 6 s, composition ~4 s (sets may hold 12–45 s while poses swap)
- [ ] Chapter = hard cut → 0.83 s white menu zoom (0.37 s ease-out + 0.47 s hold) → hard cut into the definition shot
- [ ] Chapters ~80–105 s; beat order: definition → diagram → objects → vignettes
- [ ] Our own mascot (`docs/character-brief.md`), outline ≈4 % of head height

---

## 10. House rules v2 (owner review, 2026-12-08) [owner decision; overrides §9 where they differ]

Source: `docs/lessons.md` 2026-12-08 entries. Enforced by `npm run video -- qa` (automatic, exit 1 on any failure), `npm run video -- measure` (from the rendered pixels) and the storyboard reviewer (`.claude/agents/storyboard-reviewer.md`). Asset contract: `docs/asset-spec.md`.

| # | Rule | Number | Checked by |
|---|---|---|---|
| 1 | Visual change frequency | average gap ≤ **2.0 s**, longest ≤ **3.5 s**; cold open (first 10 s) average ≤ **1.5 s** and below the chapters' | qa (planned), measure (pixels, idle animation off) |
| 1 | What counts as a change | cut, pose, prop entering, camera/framing zoom, caption, build step, accent fx, glide. A face change counts only at waist-up or closer. Idle animation never counts | timeline.ts `countsAsChange` |
| 2 | Character library | ≥ 30 poses × ≥ 12 faces, combinable; framings full / waist / face | asset reviewer |
| 2 | Full-body size | standing height ≥ **60 %** of frame height, not cropped | qa |
| 2 | Life | squash-and-stretch pop (9 frames) on pose change, breathing bob (2.6 s, ±1.1 %), blink every 3.1–4.5 s (3 frames), 2-frame mouth flap (3-frame period) on spoken words, accent fx; props pop/slide/drop in; **no tweened limbs** | template (`src/video/world.tsx`) |
| 3 | Backgrounds | ≥ 20 (we have 24); rooms ≥ 12 objects in 3 depth layers, textured wall/floor split, window or light; 3 cameras each | autocheck + asset reviewer |
| 4 | Focal subject | ≥ **1/3** of frame height in every frame; plain stages need ≥ 3 elements | qa |
| 4 | Builds | mechanism / quantity / comparison / timeline → a build that assembles piece by piece (clock, calendar, timeline, meter, battery, thermometer, compare split/scale, bars, steps row/cycle, crowd, cutaway callouts/particles) | storyboard reviewer |
| 4 | Text size | ≥ **4 %** of frame height (≥ 44 px). House: labels 50, notes 60, statements 76 px | qa |
| 5 | No repeats in a video | background in one sequence only; pose + background + framing once; layout (`kind:variant`) once; a prop is the main subject ≤ 2× | qa (automatic fail), usage log `videos/<id>/usage.json` |
| 5 | Across videos | prefer least-recently-used: `data/asset-usage.json`, `npm run video -- suggest` | storyboard skill |
| 4 | Readability over rooms | diagrams over a detailed room sit on a cream card with an ink outline; captions and the chapter title carry a white sticker halo; accent fx are capped at 130 px and kept below the header band | template (`builds.tsx`, `text.tsx`, `parts.tsx`, `world.tsx`) |
| 6 | Header stays clear | Nib (body box incl. raised arms) never covers the chapter title or badge; waist framing leaves a 22 % top margin above his highest point | qa (automatic fail) |
| 6 | Text | no subtitle bar; captions ≤ **6 words**, never the narration sentence, never overlapping Nib / key props / builds / header; typo + ellipsis check | qa |
| 7 | Voice | male; `am_liam` at speed 1.0 (owner pick 2026-12-08); ≤ 0.2 s air after each shot, no pause > 0.45 s | qa |
| 7 | Loudness | **−14 LUFS** integrated (±1), true peak ≤ **−1 dBTP** | `video -- finish` |
| 7 | Music / SFX | bed ~20 dB under the voice; light SFX on pops, cuts, chapter changes; licenses in `assets/audio/LICENSES.md` | storyboard reviewer |

These replace §4's "burned-in subtitles" reminder: the subtitle bar is gone (owner, 2026-12-08). Upload a timed caption file instead (`editing-pacing.md` §2).
