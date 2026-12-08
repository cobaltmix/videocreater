---
name: package
description: Package a finished video for upload: 10 title options scored against the titles-thumbnails playbook, the thumbnail, a description with chapter timestamps, sources and credits, tags, and a note on whether YouTube's AI-content disclosure applies under policy.md; reviewed by the package-reviewer agent. Use after render-and-qa passes, or as stage 7 of make-video.
---

# Package

## 0. Read first (every time)
1. `docs/lessons.md`.
2. `docs/playbook/titles-thumbnails.md` (all, especially §1.3 patterns and honesty rules, §2 thumbnails, §7 checklist).
3. `docs/playbook/policy.md` §3 (AI disclosure) and §4 (misleading metadata); `docs/playbook/editing-pacing.md` §5 (chapters).
4. `docs/rubrics/package.md`.

## Procedure
1. Facts first: runtime (`ffprobe -v error -show_entries format=duration -of csv=p=0 out/<id>.mp4`), chapter list (`npm run -s video -- chapters videos/<id>/video.json`; it must pass YouTube's rules), the item count, `out/<slug>/sources.md`.
2. **Titles**: write 10 distinct options across the §1.3 patterns (searchable and intriguing). Score each 0–10 against the §7 title checklist and package rubric T2 (keyword in the first ~40 characters, a complete promise in ~45, honest every/all/N/minutes, ≤ 1 ALL-CAPS word). Choose one; name 2 alternates for Test & Compare.
3. **Thumbnail**: set `thumbnail.headline` (1–4 words that add to the title, never repeat it) and `thumbnail.red` in video.json, then `npx remotion still Thumbnail out/<id>-thumb.png --props=videos/<id>/video.json`. Check it at 168×94 (`ffmpeg -y -loglevel error -i out/<id>-thumb.png -vf scale=168:94 out/<id>-thumb-small.png`, then Read it).
4. **Description**: two plain lines that sell the video; the chapter list exactly as the `chapters` command prints it; "Sources" with every URL from sources.md; the Twemoji credit from `assets/LICENSES.md`; any attribution `assets/audio/LICENSES.md` requires; the voice note ("Narration: synthetic voice (Kokoro TTS)").
5. **Tags**: 8–15 relevant tags, no unrelated terms.
6. **AI disclosure**: answer policy.md §3.1 for this video: realistic-looking AI content? a real person's likeness or voice? AI music as the main focus? State "AI use: Yes/No" with the reason; note the generic-TTS ambiguity in policy.md "Ambiguities" item 2 and that disclosing costs nothing (S2).
7. Write everything to `out/<slug>/package.md` (sections: Facts, Titles (table with scores), Chosen + Test & Compare variants, Thumbnail, Description (ready to paste), Tags, AI disclosure).
8. Round N (max 3): spawn **package-reviewer** (it did not write the package), report path `out/<slug>/reviews/package-reviewer-rN.json`; record with `npm run -s state -- review <slug> package package-reviewer N "<score>" <PASS|FAIL> report=<path>`; apply its fixes.
9. Bookkeeping: add the video to `data/published.json` (`{"slug", "title", "topic", "keyword", "status": "made"` or `"test"`, `"made": <date>}`). For a non-test video also run `npm run video -- usage videos/<id>/video.json --commit` (cross-video asset log).
10. Done: `npm run -s state -- done <slug> package package=out/<slug>/package.md thumbnail=out/<id>-thumb.png title="<chosen>" ai_use=<Yes|No>`.
