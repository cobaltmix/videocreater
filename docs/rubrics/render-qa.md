# Rubric: render QA (render-qa-reviewer)

Input: the final render `out/<id>.mp4`, one full-size frame per scene in `out/<id>-qa/shots/` with `out/<id>-qa/shots.json` (time range, narration and captions of each scene), the change frames in `out/<id>-qa/frames/`, `out/<id>-qa/measure.json` and `out/<id>-qa/checks.json`. Basis: `docs/lessons.md` (rules 1–8), `docs/style-bible.md` §10, `docs/playbook/editing-pacing.md` §2 (safe areas, text) and §4 (loudness), `docs/rubrics/assets.md` item 2 (Nib on-model).

## Picture checks (open every scene frame; zoom into a region with ffmpeg crop when unsure)

| ID | Defect | Fail when |
|---|---|---|
| P1 | Text overflow | any text is clipped by the frame edge, by its card or bubble, runs outside the 5 % graphics-safe margin, or wraps into an ugly orphan |
| P2 | Overlaps | a caption, label or build overlaps Nib's face, a key prop, another text or the header; a prop covers the face |
| P3 | Missing assets | a blank or checkerboard area, a broken-image box, a missing face layer, an empty build slot, a missing badge icon |
| P4 | Off-model character | Nib's hair, eyes, cheek dots, tee or proportions differ from the reference sheet; extra or missing limbs; face misplaced on the head |
| P5 | Caption ↔ narration mismatch | a caption says something the scene's narration does not (shots.json), contradicts it, names the wrong number, or appears before its idea is spoken |
| P6 | Readability | text under 4 % of frame height, low contrast on busy art, unreadable at 1/4 size |

## Audio checks (from measure.json; listen to any flagged spot with ffmpeg if needed)

| ID | Defect | Fail when |
|---|---|---|
| A1 | Clipping | sample peak > −0.1 dBFS, or true peak > −1 dBTP |
| A2 | Silence gaps | any gap > 0.6 s with neither voice nor music (`silences`), or a pause > 0.45 s inside a narration line (checks.json) |
| A3 | Loudness | integrated loudness outside −14 ± 1 LUFS |

## Output
The standard report. In `fixes`, one entry per defect: `where` = scene id + frame file (+ time), `problem`, `fix` = a concrete change in video.json (e.g. "ch3-2: caption x 0.62 → 0.30" or "ch1-4: face 'shock' → 'worried', the line is anxious, not surprised"). Also list **`affected`**: the shot ids that need re-rendering, so render-and-qa re-renders only those chapters.

**PASS** when no picture or audio check fails. Score = scenes without defects / scenes, plus "audio ok" or the failing audio IDs.
