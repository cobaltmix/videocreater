---
name: voice-and-mix
description: Narrate videos/<id>/video.json with local Kokoro (house voice am_liam 1.0) via scripts/voice.py (cache, pronunciations, Whisper check, durations, word timings), then build the final ducked soundtrack with scripts/mix.py and the caption files. Use after assets are approved, whenever narration text changes, or as stage 5 of make-video.
---

# Voice and mix

## 0. Read first (every time)
1. `docs/lessons.md` (rule 7: voice, silences, loudness; the am_liam 1.0 decision).
2. `docs/playbook/editing-pacing.md` §3 (music and SFX, licensing) and §4 (loudness).
3. `assets/audio/LICENSES.md`: only audio listed there may be used. Adding any new music or SFX source needs its license recorded first, and the owner's OK if the license can't be verified.

## Procedure
1. One-time setup if needed: `uv sync`, then `uv run scripts/voice.py setup` (checks or downloads the Kokoro models, runs a test line).
2. `npm run video -- tts videos/<id>/video.json`. Unchanged lines come from the cache.
   - Exit with flagged lines: read `videos/<id>/voice-report.json`. For each flag, decide: a mispronounced term → add `ipa` or `say` to `data/pronunciations.json`; Whisper hearing a valid variant → add it to that term's `heard`; a wording problem Kokoro can't say → rephrase **without changing the facts** (note it for the report). Run tts again. Flags that survive go to the state file: `npm run -s state -- flag <slug> "voice: <shot>: <issue>" stage=voice`.
3. `npm run video -- mix videos/<id>/video.json`: equal-loudness narration, music `audio.bedBelowVoice` dB under the voice (default 20), sparse SFX, −14 LUFS / true peak ≤ −1.5 dBTP. It fails if the music is less than 18 dB under the voice or the loudness is off.
4. `npm run video -- captions videos/<id>/video.json` → `out/<id>.srt` / `.vtt` (the closed-caption upload).
5. `npm run video -- validate videos/<id>/video.json` and `npm run video -- qa videos/<id>/video.json`: everything must pass now, with real timings (pacing can change once durations are real; fix the storyboard beats if qa fails, then tts/mix again, which only regenerates what changed).
6. Done: `npm run -s state -- done <slug> voice seconds=<total> lines=<n> flagged=<n> lufs=<mix LUFS> bed_under_voice=<dB> captions=out/<id>.srt`.
