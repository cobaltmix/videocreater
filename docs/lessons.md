# Lessons

Feedback from the channel owner and findings from real analytics are recorded here.

**This file overrides docs/playbook/ whenever the two conflict.** Read it before the matching playbook file.

Entry format: date, source (owner feedback / analytics / experiment), the lesson, and the evidence (video, metric, numbers).

<!-- Add entries below, newest first. -->

## 2026-12-08: Owner decisions from the goal-setting session
- Source: owner answers (full table: `docs/DESIGN.md` §10).
- Lesson: 8–20 min videos, 1 per week; four niches; titles vary per topic; owner gates only the topic; manual upload.
- **Rule 5 changed**: a background may not appear in two back-to-back sequences, but may return later in the video (replaces "no background in more than one sequence"). The other Rule 5 limits stay.
- **Rule 8 changed**: the reviewer agents are retired except the fact-checker; stages self-check their rubric, plus the automatic `qa`/`measure` checks and one contact sheet.

## 2026-12-08: Owner decision: house voice is am_liam at speed 1.0
- Source: owner feedback ("I like liam@1.00").
- Lesson: narration uses Kokoro voice **am_liam** at speed **1.0** (schema default in `src/schema.ts`). This replaces the interim default am_michael at 1.1 in Rule 7 below. Male, as Rule 7 asks.
- Evidence: the audition of all 28 English Kokoro voices at speeds 1.0 and 1.1 (`out/voices/all/index.html`, `out/voices/all/report.json`): am_liam at 1.0 read the 161-word passage in 43.3 s (223 wpm) with 0 Whisper mismatches.

## 2026-12-08: Owner review of the 59 s sample ("too slow, too sparse, too repetitive")
- Source: owner feedback on `out/sample.mp4` (the "Every Hot Drink Explained" sample, 2026-12-07). It works, but it is too slow, too sparse and too repetitive. Each rule below is enforced by `npm run video -- qa` (automatic) and/or the storyboard reviewer (`.claude/agents/storyboard-reviewer.md`); the spec is `docs/style-bible.md` §10.
- Evidence for all entries: the old sample averaged ~3.5 s between visual changes, with holds up to 6.7 s; it had 9 poses, 6 sparse rooms (3 objects on a flat wall), single small props on empty yellow, the same "object → arrow → brain" diagram twice, a dark subtitle bar that duplicated the captions and covered art, the typo "Hours later..", a female voice, and measured −19.5 LUFS.

### 2026-12-08: Rule 1, pacing
- Something visible changes **at least every 2 s on average** and **never more than 3.5 s** without a change.
- A change is any of: a cut, a new pose, a new prop entering, a zoom to a close-up (camera or framing change), a caption appearing, a build step, an accent effect starting, or Nib gliding to a new spot. A face change alone counts only when Nib is framed waist-up or closer (too small to notice in a full shot). Idle animation (breathing, blinking, mouth) never counts.
- Long narration lines are split into several visual beats (`beats[]` cued to spoken words).
- The cold open (first 10 s) is faster and denser than the chapters: average gap ≤ 1.5 s and below the chapter average.
- Enforced: `qa` checks the planned change list; `measure` re-measures it from pixels on a QA render with idle animation switched off.

### 2026-12-08: Rule 2, character with more poses and some life
- At least 30 body poses and 12 facial expressions, freely combinable (body + face layer). The list is in `docs/asset-spec.md` §1.
- Three framings for every pose: full body, waist-up and face close-up. Use close-ups for emotional beats. In full-body shots Nib's standing height fills **≥ 60 % of the frame height** and nothing is cut off.
- Life, keeping the cut-out look: a squash-and-stretch pop when the pose changes, a slow breathing bob while idle, blinks every 3–4.5 s, a 2-frame mouth flap while the narration speaks, and accent effects (sweat, motion lines, sparkles, steam, shake, zzz, ?, !, anger, dizzy, hearts). Props enter with a pop, slide or drop. **No smooth tweened limbs**: it must still read as cut-out stills.

### 2026-12-08: Rule 3, more backgrounds with more detail
- At least 20 distinct backgrounds (15 rooms, night variants, abstract ones). Each room has **≥ 12 objects in three depth layers** (wall items, furniture, foreground items drawn in front of Nib), a textured wall/floor split (skirting, floorboards, tiles, rug) and a window or a light source, in the flat thick-outline style.
- Each room offers 3 cameras (wide, medium, close on one area), so one room gives several different-looking shots.

### 2026-12-08: Rule 4, richer visuals
- No frame is a single small prop on an empty background. Every frame has a **focal subject ≥ 1/3 of the frame height** plus supporting elements (a plain stage needs ≥ 3 elements).
- When the narration explains a mechanism, quantity, comparison or timeline, use a **build** that assembles piece by piece: cutaway with callouts or particles, step sequence, side-by-side or balance comparison, filling meter or battery, clock or calendar, timeline, bars, crowd for "most people".
- Prefer visual metaphors and small gags over literal icons, and a prop Nib holds or uses over a floating prop.
- At least 40 props with 2 variants each.
- **All on-screen text ≥ 4 % of frame height** (font size ≥ 44 px at 1080p; house sizes: labels 50, notes 60, statements 76).

### 2026-12-08: Rule 5, no repeated visuals
- Within one video: no background in more than one scene sequence (consecutive shots in the same set count as one sequence; a background is the room ignoring day/night, or the stage with its floor type), no identical pose + background + framing twice, no diagram layout (`kind:variant`) reused, and no prop as the main subject more than twice. These are automatic fails in `qa` and in the storyboard reviewer's rubric.
- A usage log per video: `npm run video -- usage <file>` writes `videos/<id>/usage.json`. The storyboard skill runs it before choosing each visual.
- Across videos: `data/asset-usage.json` (updated with `usage --commit` after the final render). Prefer least-recently-used assets: `npm run video -- suggest <file> kind=bg|pose|face|prop|layout`.
- Open question for the owner: in a 30–60 min video, "no background in more than one sequence" needs far more than 24 backgrounds (or a per-chapter version of the rule). It is enforced strictly for now.

### 2026-12-08: Rule 6, text on screen
- **The dark subtitle bar is removed.** It duplicated the handwritten captions and covered artwork. This overrides the earlier "burned-in captions on every video" house rule (`editing-pacing.md` §2) for this channel; upload a timed caption file for accessibility instead.
- Only the handwritten captions remain: short summaries of at most 6 words, never the full narration sentence.
- Captions never overlap Nib, key props, builds or the header. They are placed automatically around them, and `qa` checks the overlap.
- Ellipses are three dots ("..." or "…"). `qa` runs aspell and spacing/ellipsis rules over all on-screen text (allowed extra words: `data/wordlist.txt`).

### 2026-12-08: Rule 6b, readability found in the first QA frames (own QA, not owner feedback)
- Evidence: the first draft render of `sleep-sample` (out/sleep-sample-qa/frames, 2026-12-08). A scale diagram vanished into the bar background; dark captions were unreadable on a blackboard and brick; accent effects sized from the head became huge at face framing (a sweat drop covered the frame); Nib's hair and raised arms covered the chapter title.
- Fixes, now in the template and in `qa`: diagrams over a detailed room get a cream card; captions and the chapter title get a white halo; fx glyphs are capped and kept below the header; the new automatic check "Nib never covers the chapter title or badge" fails a storyboard (fix by moving him to the left third, lowering the framing, or a pose without raised arms).

### 2026-12-08: QA gaps found by the storyboard reviewer (own QA, not owner feedback)
- Evidence: storyboard-reviewer round 1 on `sleep-sample` (2026-12-08) failed a render that passed every automatic check: six flat yellow stages, Nib off screen for most of chapter 2, floating literal icons, a scale build that never tipped, poses shown for 0.13 s, a focal prop left outside a close camera, and a measured 4.4 s gap hidden behind planned changes too small to see.
- Now automatic: a pose must stay on screen ≥ 0.4 s; the focal-subject check counts only what is inside the frame; `video -- measure` fails when the **measured** pacing (pixels) breaks the 2.0 / 3.5 / 1.5 s rules, not just the plan.
- Storyboard guidance (storyboard skill and reviewer judgement checks 12–15, 19): prefer a detailed room with the diagram on a card over a plain stage; keep Nib on screen and reacting in every chapter (not only in the cold open); a comparison build must visibly change state (tip, fill, swap); a held prop beats a floating icon.

### 2026-12-08: Rule 7, voice and audio
- Male voice. The audition files for every male English Kokoro voice are in `out/voices/` (scores in `out/voices/report.json`). Default: **am_michael** at speed 1.1 until the owner picks.
- Narration is slightly brisk and natural. There are no long silences: ≤ 0.2 s of air after a shot's narration, and no pause over 0.45 s inside it (`tts` shortens internal pauses).
- The final mix is normalised to **−14 LUFS integrated, true peak ≤ −1 dBTP** (`npm run video -- finish`, two-pass loudnorm, then a re-measure).
- A low music bed sits well under the voice, with light SFX on pops, cuts and chapter changes. Only audio with a verifiable license is used, recorded in `assets/audio/LICENSES.md`. Both are currently synthesised in this repo (ours).


### 2026-12-08: Rule 8, nothing reaches the owner without full QA
- Every render the owner sees has passed: `video -- qa` (all automatic rules), a QA render with idle animation off, `video -- measure` (a frame at every visual change, contact sheets, measured pacing and loudness), and the **storyboard-reviewer** agent (which did not write the storyboard) on those frames. Fix, re-render and repeat until it passes. Art is reviewed by the **asset-reviewer** agent, never by the agent that made it.
- A `draft: true` + `qa: true` render can use not-yet-approved assets for an early engine check; it is watermarked "DRAFT" and `finish` refuses it. Never show a draft to the owner.

### 2026-12-08: How the rules were interpreted (owner may overrule)
- "Background" = the room ignoring day/night and camera (kitchen and kitchen@night count as the same background), or the plain stage with its floor type. Abstract rooms (inside the body, patterns) count as backgrounds.
- A face change alone counts as a visual change only at waist or face framing.
- "Labels ≥ 4 % of frame height" is applied to the font size (≥ 44 px at 1080p).
- The disclaimer card is left out of the sample: the brief listed cold open, opening badge card and 2 chapters.
- The memory rule "captions on every video" belongs to the separate math-shorts project; this channel follows the owner's 2026-12-08 instruction to remove the subtitle bar.

## 2026-12-07 — Owner decision: zero-cost art pipeline
- Source: owner feedback.
- Lesson: the art source is the **zero-cost option**: the Nib character, props, rooms and diagrams are drawn in code (SVG). Badge and prop icons come from Twemoji (CC BY 4.0, credit in every video description). No paid image API. Placeholder and draft narration uses local Kokoro TTS (free). The provider stays swappable in `config/art.json`, so a paid provider can be added later without touching the template.
- Evidence: owner reply "I want the free option, zero cost option" after reviewing the options and prices (see the 2026-12-07 conversation; hardware has no CUDA GPU, so local diffusion is impractical).

## 2026-12-07 — Owner decision: mascot is "Nib"
- Source: owner feedback.
- Lesson: the channel mascot is Option A "Nib" from `docs/character-brief.md`: rounded-square head, navy slab hair with a straight fringe, solid capsule eyes, coral cheek dots (signature), teal tee, tube limbs.
- Evidence: owner reviewed the 3 sketches (`docs/style-bible-assets/mascots/option_A.png`, B, C) and picked A.

## 2026-12-07 — Owner decision: fonts approved
- Source: owner feedback.
- Lesson: in-video text uses **Playpen Sans** (800 for chapter titles, 700 for captions). Thumbnail headlines use **Archivo Expanded Black** (Archivo variable, wght 900, wdth 125). Both are SIL OFL.
- Evidence: owner reviewed `docs/style-bible-assets/fonts/FONTS_video.png` and `FONTS_thumbnail.png` ("The fonts look good").
