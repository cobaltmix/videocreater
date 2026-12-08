---
name: storyboard
description: Turn the approved script (out/<slug>/script.md) into a video.json storyboard (shots, beats, builds, captions) following the owner's v2 rules (change every ~2 s, faster in the cold open, a caption per narration beat, specific pose/face/props per shot, no identical composition twice in a row, no repeated visuals), then get it passed by the storyboard-reviewer (Part A). Use whenever writing or revising videos/<id>/video.json, or as stage 3 of make-video.
---

# Storyboard a video (schema v2)

## 0. Read first (every time)
1. `docs/lessons.md` (2026-12-08 entries win over everything).
2. `docs/playbook/editing-pacing.md` (visual pace, text, safe areas), then `docs/style-bible.md` §7 and §10, `docs/asset-spec.md`.
3. `docs/rubrics/storyboard.md`: what the reviewer checks (automatic fails 1–11, Part A items 12–20).
4. The approved script `out/<slug>/script.md` (narration source) and the schema `src/schema.ts` (JSON Schema: `videos/video.schema.json`).

## From script to video.json
- `id` = slug; `title` = the script's title; leave `voice`/`speed` out (house default am_liam 1.0, lessons.md).
- Hook lines → `coldOpen` shots; each `## CHAPTER` → a chapter (`title` ≤ 28 chars from the header line, `icon` = a Twemoji prop name, `color` = a badge colour not used by its neighbours).
- `narration` = the script lines with the `[S#]` source markers removed. Don't change wording: the fact-checker approved it.
- `thumbnail.headline`: 1–4 words that add to the title (titles-thumbnails.md §2.2); package may revise it.

## Building blocks
- **Shot** = one hard cut: `set` (a room with `cam` wide/medium/close, or a plain `stage` with a floor), optional `nib`, `props`, optional `build`, initial `captions`, and `beats`.
- **Beat** = a timed change, fired on a spoken word (`cue`) or at a time (`at`). It can change `nib` (pose, face, framing, x with an optional `move` glide, hold), `cam`, `add`/`remove` props (with `enter`: pop, slide_left, slide_right, slide_up, drop), add a `caption`, start `fx` (sweat, motion, sparkle, steam, shake, zzz, hearts, question, exclaim, anger, dizzy), or advance the build (`step`).
- **Build** = a diagram that assembles piece by piece: clock/calendar, timeline, meter (bar, battery, thermometer), compare (split, scale), bars, steps (row, cycle), crowd, cutaway (callouts, particles). Step 1 shows at the cut; beats reveal the rest.
- Asset names: poses and faces in `pipeline/art/providers/procedural/nib.mjs` (POSES, FACES), rooms in `rooms.mjs` (ROOMS), props in `props.mjs` (CATALOG, variants a/b).

## Procedure
1. Split the script into shots of one idea each, usually 1–2 sentences.
2. For every shot, **before choosing each visual**:
   - run `npm run -s video -- usage videos/<id>/video.json` and read `videos/<id>/usage.json`: what this video already used (backgrounds, pose + background + framing, layouts, main-subject props);
   - run `npm run -s video -- suggest videos/<id>/video.json kind=bg` (and `kind=pose|face|prop|layout`): what is unused here, least recently used across videos (`data/asset-usage.json`) first. Prefer the top of that list unless the line clearly needs something else.
3. Choose the visual:
   - mechanism, quantity, comparison or timeline → a **build** (a layout not used yet in this video);
   - "most people", "one in three" → crowd; time → clock/timeline; more/less → meter/bars; A vs B → compare;
   - a line with room for exaggeration → a **gag or visual metaphor** (an empty battery for tiredness, a scale for "as bad as"), not a floating literal icon;
   - an emotional beat → **waist or face framing**;
   - Nib holds or uses props (`hold`) instead of standing next to floating ones.
   - give every shot a specific **pose, face (emotion) and props** chosen for its line; never a default pose with a default face unless the line is neutral.
4. Add beats so something visible changes **every ~1.5–2 s** (never more than 3.5 s), and every ~1 s in the cold open. Cue them to the words they illustrate.
5. **A caption per narration beat**: every sentence-level idea gets one caption (≤ 6 words, a summary, never the sentence; a new caption clears the last with `clear: true`). Visual-only beats added for pacing need none. Leave x/y out so captions are placed clear of Nib and props automatically.
6. **No identical composition twice in a row**: consecutive shots differ in set or camera, and in Nib's framing or pose.
7. Check: `npm run video -- validate <file>` then `npm run video -- qa <file>`. Fix every FAIL (the output names the shot and time). Before TTS, cue times are estimates; voice-and-mix runs tts later and qa runs again with real timings. (Expected before later stages: missing or unapproved assets in `validate` until make-assets, and the three audio checks in `qa` — narration audio, Whisper check, final mix — until voice-and-mix. Everything else must pass.)
8. Review: spawn the **storyboard-reviewer** (it must not be you) for **Part A**, report path `out/<slug>/reviews/storyboard-reviewer-A-rN.json`. Record it: `npm run -s state -- review <slug> storyboard storyboard-reviewer N "<score>" <PASS|FAIL> report=<path>`. Apply its fixes, re-run qa and review again; at most 3 rounds, then flag what still fails (`npm run -s state -- flag <slug> "..." stage=storyboard`).
9. Done: `npm run -s state -- done <slug> storyboard video=videos/<id>/video.json shots=<n> changes_avg=<s>`.

## Lessons from the first review (2026-12-08)
- Plain stages read as "flat yellow" and repeat on screen even when their floor differs: use at most one or two per chapter; otherwise put the diagram on a card in a detailed room.
- Keep Nib on screen and reacting in every shot where it makes sense; a chapter where he disappears feels dead.
- Builds must visibly change state at each step; a small accent fx at a distance may not count as a visible change in the measured pacing (`measure` fails then).
- Don't flash a pose for less than 0.4 s (cue the next beat later instead).

## Rules that are automatic fails
No background in more than one scene sequence; no pose + background + framing twice; no layout twice; no prop as the main subject more than twice; captions ≤ 6 words and never over Nib, key props or builds; text ≥ 4 % of frame height; full-body Nib ≥ 60 % of frame height; a focal subject ≥ 1/3 of the frame in every frame.
