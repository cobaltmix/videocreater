# Audio licenses

Every music and sound-effect file used in videos, where it came from, and its license (owner rule 2026-12-08: only audio whose license we can verify). Keep this table current.

| File | Source | License | Description credit |
|---|---|---|---|
| `assets/music/bed-1.wav` | Synthesised in this repo by `pipeline/music.py` (Karplus-Strong plucks, sine bass, noise shaker; no samples) | Ours (original work, made 2026-12-08) | none needed |
| `assets/sfx/{pop,pop2,pop3,whoosh,swish,tick,boing,thud,chime,ring}.wav` | Synthesised in this repo by `pipeline/sfx.mjs` (no samples) | Ours (original work) | none needed |
| `assets/audio/<video>/<hash>.wav` narration | Kokoro-82M (model files `kokoro-v1.0.onnx`, `voices-v1.0.bin` from https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) via kokoro-onnx, run locally by `scripts/voice.py` | Apache 2.0 (model weights: https://huggingface.co/hexgrad/Kokoro-82M) | none needed; disclose the synthetic voice per `docs/playbook/policy.md` §3 |
| `assets/audio/<video>/mix.wav` final soundtrack | Made by `scripts/mix.py` from the narration, music and SFX files in this table only | same as its inputs (all ours / Apache 2.0) | none needed |
| `out/voices/*.wav`, `out/voices/all/*.wav` voice auditions | Kokoro-82M, every English voice | Apache 2.0 (model) | not published |

Nothing downloaded is used yet. Before adding any third-party track, record its URL, license text and attribution line here first.
