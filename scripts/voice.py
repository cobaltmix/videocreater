"""Narration for a video.json with local Kokoro-82M TTS, checked by a local Whisper model.

  uv run scripts/voice.py narrate videos/<id>/video.json [--only id,id] [--force] [--prune]
  uv run scripts/voice.py audition [--speeds 1.0,1.1] [--voices af_heart,am_michael] [--out out/voices/all]
  uv run scripts/voice.py setup        (check or download the models, then do one tiny test run)

narrate, for every shot with narration (cold open + chapter scenes):
  1. Applies data/pronunciations.json (names and technical terms) to build the text sent to Kokoro.
  2. Cache: the clip is assets/audio/<id>/<hash>.wav, where hash = what Kokoro receives + voice + speed + version.
     A line whose Kokoro input is unchanged is never generated again. Editing a pronunciation entry regenerates
     only the lines that contain that term.
  3. Trims leading/trailing silence and shortens inner pauses to <= 0.32 s (owner rule 7: none over 0.45 s).
  4. Transcribes the clip with faster-whisper. The model gets only a glossary of the dictionary terms, never the
     script, so it cannot simply copy the script. Then it compares the transcript with the script word by word.
     Any mismatch means a new attempt (Kokoro is deterministic, so each retry nudges the speed by 3 %).
     After 3 failed attempts the best attempt is kept and the line is FLAGGED in videos/<id>/voice-report.json.
     `qa` fails while any flag stands.
  5. Writes back to video.json: shot.audio, shot.duration (speech + scene pause) and shot.words
     ([script word, start, end] for every word of the script, timed from the transcript), for beat cues and captions.
Pauses come from video.json audio.pauses: `scene` is the air after each shot (<= 0.2 s, owner rule 7). `chapter` is the
whole silence between the last line of one chapter and the first line of the next; the timeline stretches the
chapter menu card to fit it (src/timeline.ts).
Exit code 3 = finished, but some lines are flagged.
"""
import argparse
import difflib
import hashlib
import html
import json
import os
import re
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
VERSION = "voice-1"  # bump when audio processing changes: every line regenerates
WHISPER = os.environ.get("VOICE_WHISPER", "small.en")
MAX_ATTEMPTS = 3
SPEED_NUDGE = [1.0, 0.97, 1.03]
MODEL_URLS = {
    "kokoro-v1.0.onnx": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx",
    "voices-v1.0.bin": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin",
}
ENGLISH = ("af_", "am_", "bf_", "bm_")


def log(*a):
    print(*a, file=sys.stderr, flush=True)


# ------------------------------------------------------------------ models
def models_dir():
    for d in [os.environ.get("KOKORO_MODELS"), ROOT / "models", Path.home() / "math-shorts/models"]:
        if d and all((Path(d) / f).exists() for f in MODEL_URLS):
            return Path(d)
    raise SystemExit("Kokoro model files not found. Run: uv run scripts/voice.py setup")


_kokoro = _asr = None


def kokoro():
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro
        d = models_dir()
        _kokoro = Kokoro(str(d / "kokoro-v1.0.onnx"), str(d / "voices-v1.0.bin"))
    return _kokoro


def asr():
    global _asr
    if _asr is None:
        from faster_whisper import WhisperModel
        _asr = WhisperModel(WHISPER, device="cpu", compute_type="int8")
    return _asr


def lang_for(voice):
    return "en-gb" if voice.startswith("b") else "en-us"


# ------------------------------------------------------------------ pronunciation dictionary
def load_dict():
    """data/pronunciations.json: {"terms": {"Nib": {"ipa": "nˈɪb"}, "SQL": {"say": "sequel", "heard": ["sequel"]}}}"""
    p = ROOT / "data/pronunciations.json"
    terms = json.loads(p.read_text())["terms"] if p.exists() else {}
    out = []
    for term, e in terms.items():
        if term.startswith("_"):
            continue
        if not (e.get("ipa") or e.get("say")):
            raise SystemExit(f"data/pronunciations.json: '{term}' needs 'ipa' or 'say'")
        flags = 0 if e.get("case") else re.IGNORECASE
        out.append({"term": term, "ipa": e.get("ipa"), "say": e.get("say"), "heard": e.get("heard", []),
                    "re": re.compile(r"(?<![\w'’])" + re.escape(term) + r"(?![\w'’])", flags)})
    out.sort(key=lambda e: -len(e["term"]))
    return out


def tts_input(text, entries, lang):
    """Returns (input, is_phonemes, terms_used). 'say' entries are respelled in the text; with any 'ipa' entry the
    whole line goes to Kokoro as phonemes: plain stretches through Kokoro's own phonemizer, the terms as given."""
    text = text.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"').strip()
    spans = []
    for e in entries:
        for m in e["re"].finditer(text):
            if not any(m.start() < b and a < m.end() for a, b, _ in spans):
                spans.append((m.start(), m.end(), e))
    spans.sort(key=lambda s: s[0])
    used = sorted({e["term"] for _, _, e in spans})
    if not spans:
        return text, False, used
    if not any(e["ipa"] for _, _, e in spans):
        out, pos = "", 0
        for a, b, e in spans:
            out += text[pos:a] + e["say"]
            pos = b
        return out + text[pos:], False, used
    tok = kokoro().tokenizer
    parts, pos = [], 0

    def plain(chunk):
        if chunk.strip():
            parts.append(tok.phonemize(chunk, lang).strip())

    for a, b, e in spans:
        plain(text[pos:a])
        parts.append(e["ipa"] if e["ipa"] else tok.phonemize(e["say"], lang).strip())
        pos = b
    plain(text[pos:])
    ph = " ".join(p for p in parts if p)
    ph = re.sub(r"\s+([,.!?;:])", r"\1", ph)
    return ph, True, used


# ------------------------------------------------------------------ text normalisation for the comparison
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
ORD = {"one": "first", "two": "second", "three": "third", "five": "fifth", "eight": "eighth", "nine": "ninth", "twelve": "twelfth"}


def num_words(n):
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n < 1000:
        return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + num_words(n % 100))
    for size, name in ((10 ** 9, "billion"), (10 ** 6, "million"), (1000, "thousand")):
        if n >= size:
            return num_words(n // size) + " " + name + ("" if n % size == 0 else " " + num_words(n % size))
    return str(n)


def spoken_number(tok):
    m = re.fullmatch(r"(\d+)(st|nd|rd|th)?", tok)
    if m:
        n = int(m.group(1))
        if 1100 <= n <= 1999 and n % 100:  # years are read in pairs: nineteen sixty nine
            w = num_words(n // 100) + " " + (num_words(n % 100) if n % 100 >= 10 else "oh " + num_words(n % 100))
        else:
            w = num_words(n)
        if m.group(2):
            last = w.split()[-1]
            o = ORD.get(last) or (last[:-1] + "ieth" if last.endswith("y") else last + "th")
            w = " ".join(w.split()[:-1] + [o])
        return w
    m = re.fullmatch(r"(\d+)\.(\d+)", tok)
    if m:
        return num_words(int(m.group(1))) + " point " + " ".join(ONES[int(d)] for d in m.group(2))
    return tok


def norm_word(w):
    """One written word -> list of normalised spoken tokens."""
    w = w.lower().replace("’", "'").replace("‘", "'")
    w = re.sub(r"(?<=\d),(?=\d{3})", "", w)
    w = w.replace("%", " percent").replace("&", " and ").replace("+", " plus ")
    w = re.sub(r"[-–—/]", " ", w)
    w = re.sub(r"\.(?!\d)|(?<!\d)\.", " ", w)  # a.m. -> a m; keep 3.5
    w = re.sub(r"(\d)(?!(?:st|nd|rd|th)\b)([a-z])", r"\1 \2", w)  # 7am -> 7 am (not 21st)
    out = []
    for t in w.split():
        t = re.sub(r"[^a-z0-9.']", "", t).strip(".'")
        if not t:
            continue
        out += [x.strip("'") for x in spoken_number(t).split() if x.strip("'")]
    return out


def norm_seq(words):
    """words: list of (word, payload) -> list of (token, payload)."""
    return [(t, p) for w, p in words for t in norm_word(w)]


def merge_heard(hyp, entries):
    """Replace accepted transcriptions of dictionary terms ('heard' + the term itself) by the term's tokens."""
    canon = [(norm_word(e["term"]), [norm_word(h) for h in e["heard"]]) for e in entries]
    for ctoks, variants in canon:
        for v in sorted(variants, key=len, reverse=True):
            if not v or v == ctoks:
                continue
            i = 0
            while i <= len(hyp) - len(v):
                if [t for t, _ in hyp[i:i + len(v)]] == v:
                    a, b = hyp[i][1], hyp[i + len(v) - 1][1]
                    span = (a[0], b[1])
                    hyp[i:i + len(v)] = [(c, span) for c in ctoks]
                    i += len(ctoks)
                else:
                    i += 1
    return hyp


def compare(script, whisper_words, entries):
    """Returns (issues, words): issues = list of mismatch strings; words = [[script word, start, end], ...]."""
    disp = script.split()
    ref = norm_seq([(w, k) for k, w in enumerate(disp)])
    hyp = merge_heard(norm_seq([(w, (s, e)) for w, s, e in whisper_words]), entries)
    rt, ht = [t for t, _ in ref], [t for t, _ in hyp]
    sm = difflib.SequenceMatcher(None, rt, ht, autojunk=False)
    issues = []
    times = [None] * len(ref)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                times[i1 + k] = hyp[j1 + k][1]
            continue
        if "".join(rt[i1:i2]) != "".join(ht[j1:j2]):  # "power nap" vs "powernap" is fine
            issues.append(f"script \"{' '.join(rt[i1:i2]) or '-'}\" / heard \"{' '.join(ht[j1:j2]) or '-'}\"")
        if i2 > i1 and j2 > j1:  # spread the heard span over the script tokens
            a, b = hyp[j1][1][0], hyp[j2 - 1][1][1]
            n = i2 - i1
            for k in range(n):
                times[i1 + k] = (a + (b - a) * k / n, a + (b - a) * (k + 1) / n)
    # per display word, interpolating any word Whisper did not hear
    span = [None] * len(disp)
    for (_, k), t in zip(ref, times):
        if t:
            span[k] = (min(span[k][0], t[0]), max(span[k][1], t[1])) if span[k] else t
    end_all = max([e for _, _, e in whisper_words] or [0.0])
    k = 0
    while k < len(disp):
        if span[k]:
            k += 1
            continue
        j = k
        while j < len(disp) and not span[j]:
            j += 1
        a = span[k - 1][1] if k else 0.0
        b = span[j][0] if j < len(disp) else end_all
        n = j - k
        for x in range(n):
            span[k + x] = (a + (b - a) * x / n, a + (b - a) * (x + 1) / n)
        k = j
    words, last = [], 0.0
    for w, (s, e) in zip(disp, span):
        s = max(s, last)
        e = max(e, s)
        words.append([w, round(s, 3), round(e, 3)])
        last = s
    return issues, words


# ------------------------------------------------------------------ audio processing
def trim(audio, sr, keep=0.04):
    thresh = max(0.004, 0.02 * float(np.max(np.abs(audio)) or 1))
    idx = np.where(np.abs(audio) > thresh)[0]
    if len(idx) == 0:
        return audio
    return audio[max(0, idx[0] - int(keep * sr)): min(len(audio), idx[-1] + int(keep * sr))]


def squeeze_pauses(audio, sr, max_pause=0.32, thresh=0.008, win=0.02):
    n = int(win * sr)
    frames = len(audio) // n
    quiet = [np.max(np.abs(audio[i * n:(i + 1) * n])) < thresh for i in range(frames)]
    out, i = [], 0
    while i < frames:
        if quiet[i]:
            j = i
            while j < frames and quiet[j]:
                j += 1
            out.append(audio[i * n:(i + min(j - i, int(max_pause / win))) * n])
            i = j
        else:
            out.append(audio[i * n:(i + 1) * n])
            i += 1
    out.append(audio[frames * n:])
    return np.concatenate(out)


def synth(inp, is_ph, voice, speed):
    audio, sr = kokoro().create(inp, voice=voice, speed=speed, lang=lang_for(voice), is_phonemes=is_ph)
    return squeeze_pauses(trim(audio, sr), sr).astype("float32"), sr


def transcribe(audio, sr, glossary):
    from scipy.signal import resample_poly
    a16 = resample_poly(audio, 16000, sr).astype("float32")
    prompt = ("Glossary: " + ", ".join(glossary) + ".") if glossary else None
    segs, _ = asr().transcribe(a16, language="en", word_timestamps=True, beam_size=5, initial_prompt=prompt,
                               condition_on_previous_text=False, vad_filter=False)
    return [[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in segs for w in (s.words or []) if w.word.strip()]


def loudness_match(audio, sr, target=-16.0):
    import pyloudnorm as pyln
    x = audio if len(audio) >= int(0.5 * sr) else np.pad(audio, (0, int(0.5 * sr) - len(audio)))
    lufs = pyln.Meter(sr).integrated_loudness(x)
    if not np.isfinite(lufs):
        return audio
    y = audio * 10 ** ((target - lufs) / 20)
    peak = float(np.max(np.abs(y)))
    return (y / peak * 0.89 if peak > 0.89 else y).astype("float32")


# ------------------------------------------------------------------ one line, with cache and the check
def model_tag():
    d = models_dir()
    return "|".join(f"{f}:{(d / f).stat().st_size}" for f in sorted(MODEL_URLS))


def line(text, voice, speed, entries, cache_dir, force=False):
    inp, is_ph, used = tts_input(text, entries, lang_for(voice))
    key = hashlib.sha256(json.dumps([VERSION, model_tag(), voice, speed, is_ph, inp]).encode()).hexdigest()[:16]
    wav, meta_p = cache_dir / f"{key}.wav", cache_dir / f"{key}.json"
    if wav.exists() and meta_p.exists() and not force:
        meta = json.loads(meta_p.read_text())
        issues, words = compare(text, meta["whisper"], entries)  # re-checked from the stored transcript: free
        return {"key": key, "file": wav, "seconds": meta["seconds"], "words": words, "issues": issues,
                "attempts": len(meta["attempts"]), "cached": True}
    glossary = [e["term"] for e in entries if e["term"] in used]
    tries = []
    for n in range(MAX_ATTEMPTS):
        sp = round(speed * SPEED_NUDGE[n], 3)
        audio, sr = synth(inp, is_ph, voice, sp)
        heard = transcribe(audio, sr, glossary)
        issues, words = compare(text, heard, entries)
        tries.append({"speed": sp, "audio": audio, "sr": sr, "whisper": heard, "issues": issues, "words": words})
        log(f"    attempt {n + 1}: {'ok' if not issues else '; '.join(issues)}")
        if not issues:
            break
    best = min(tries, key=lambda t: len(t["issues"]))
    cache_dir.mkdir(parents=True, exist_ok=True)
    sf.write(wav, best["audio"], best["sr"])
    seconds = round(len(best["audio"]) / best["sr"], 3)
    meta_p.write_text(json.dumps({
        "version": VERSION, "text": text, "tts_input": inp, "is_phonemes": is_ph, "voice": voice, "speed": best["speed"],
        "seconds": seconds, "whisper": best["whisper"], "made": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "attempts": [{"speed": t["speed"], "heard": " ".join(w for w, _, _ in t["whisper"]), "issues": t["issues"]} for t in tries],
    }, indent=1, ensure_ascii=False))
    return {"key": key, "file": wav, "seconds": seconds, "words": best["words"], "issues": best["issues"],
            "attempts": len(tries), "cached": False}


# ------------------------------------------------------------------ commands
def narrate(args):
    vf = Path(args.video)
    raw = json.loads(vf.read_text())
    vid, voice, speed = raw["id"], raw.get("voice", "am_liam"), raw.get("speed", 1.0)
    pauses = {"scene": 0.14, "chapter": 1.0, **raw.get("audio", {}).get("pauses", {})}
    if pauses["scene"] > 0.2:
        raise SystemExit(f"audio.pauses.scene = {pauses['scene']} s: owner rule 7 (docs/lessons.md) allows at most 0.2 s after a shot")
    if raw.get("chapterIntro", "menu") == "none":
        log(f"note: chapterIntro is 'none', so chapter breaks get only the scene pause ({pauses['scene']} s), not {pauses['chapter']} s")
    entries = load_dict()
    only = set(args.only.split(",")) if args.only else None
    cache_dir = ROOT / "assets/audio" / vid
    shots = list(raw.get("coldOpen", [])) + [s for c in raw["chapters"] for s in c["scenes"]]
    report_p = vf.parent / "voice-report.json"
    old = {r["id"]: r for r in json.loads(report_p.read_text())["shots"]} if report_p.exists() else {}
    rows = []
    for i, s in enumerate(shots):
        text = (s.get("narration") or "").strip()
        if not text:
            continue
        if only and s["id"] not in only:
            if s["id"] in old:
                rows.append(old[s["id"]])
            continue
        log(f"[{i + 1}/{len(shots)}] {s['id']}")
        r = line(text, voice, speed, entries, cache_dir, force=args.force)
        s["audio"] = str(r["file"].relative_to(ROOT / "assets"))
        s["duration"] = round(r["seconds"] + pauses["scene"], 3)
        s["words"] = r["words"]
        status = "flagged" if r["issues"] else "ok"
        log(f"    {r['seconds']} s, {'cached' if r['cached'] else f'{r['attempts']} attempt(s)'}, {status}")
        rows.append({"id": s["id"], "audio": s["audio"], "seconds": r["seconds"], "cached": r["cached"],
                     "attempts": r["attempts"], "status": status, "issues": r["issues"]})
    vf.write_text(json.dumps(raw, indent=2, ensure_ascii=False) + "\n")
    flagged = [r for r in rows if r["status"] == "flagged"]
    report_p.write_text(json.dumps({"at": time.strftime("%Y-%m-%dT%H:%M:%S"), "voice": voice, "speed": speed,
                                    "whisper": WHISPER, "pauses": pauses, "flagged": len(flagged), "shots": rows}, indent=2) + "\n")
    if args.prune:
        keep = {Path(s["audio"]).stem for s in shots if s.get("audio")}
        gone = [p for p in cache_dir.glob("*") if re.fullmatch(r"[0-9a-f]{16}\.(wav|json)", p.name) and p.stem not in keep]
        for p in gone:
            p.unlink()
        log(f"pruned {len(gone)} unused cache files")
    new = sum(not r["cached"] for r in rows)
    print(f"{vid}: {len(rows)} lines ({new} generated, {len(rows) - new} cached), voice {voice} @ {speed}; "
          f"durations and word timings written to {vf}; report {report_p}")
    if flagged:
        print(f"FLAGGED {len(flagged)} line(s) after {MAX_ATTEMPTS} attempts (fix the script wording or add a "
              f"pronunciation / 'heard' entry in data/pronunciations.json, then run again):")
        for r in flagged:
            print(f"  - {r['id']}: " + "; ".join(r["issues"]))
        sys.exit(3)


AUDITION = (
    "Every night, your brain runs a cleaning crew. While you sleep, fluid washes through the gaps between your "
    "brain cells and carries away the waste that piled up during the day. One of those leftovers is adenosine, the "
    "chemical that makes you feel heavier with every hour you stay awake. Coffee doesn't remove it. It just blocks "
    "the sensors, like taping over a warning light on your dashboard. That's why the crash hits so hard when the "
    "caffeine wears off: all that adenosine was waiting the whole time. So how much sleep do you actually need? "
    "For most adults it's somewhere between seven and nine hours, but the number isn't the whole story. When you "
    "sleep matters too, and so does how often you wake up. Teenagers really do run on a later clock, which is why "
    "a seven a.m. alarm feels like being dragged out of the middle of the night. Let's start with the strangest "
    "one: the twenty-minute nap."
)


def audition(args):
    from collections import OrderedDict
    out = ROOT / args.out
    out.mkdir(parents=True, exist_ok=True)
    allv = sorted(np.load(models_dir() / "voices-v1.0.bin").files)
    voices = args.voices.split(",") if args.voices else [v for v in allv if v.startswith(ENGLISH)]
    speeds = [float(x) for x in args.speeds.split(",")]
    entries = load_dict()
    rep = []
    for v in voices:
        for sp in speeds:
            inp, is_ph, used = tts_input(AUDITION, entries, lang_for(v))
            audio, sr = synth(inp, is_ph, v, sp)
            heard = transcribe(audio, sr, [e["term"] for e in entries if e["term"] in used]) if not args.no_check else []
            issues, _ = compare(AUDITION, heard, entries) if heard else ([], None)
            f = out / f"{v}@{sp:.2f}.wav"
            sf.write(f, loudness_match(audio, sr), sr)
            secs = len(audio) / sr
            r = {"voice": v, "speed": sp, "file": f.name, "accent": "British" if v[0] == "b" else "American",
                 "gender": "male" if v[1] == "m" else "female", "seconds": round(secs, 2),
                 "words_per_min": round(len(AUDITION.split()) / secs * 60), "whisper_mismatches": len(issues), "issues": issues}
            rep.append(r)
            log(f"{v} @ {sp}: {r['seconds']} s, {r['words_per_min']} wpm, {len(issues)} mismatches")
    (out / "report.json").write_text(json.dumps({"passage": AUDITION, "speeds": speeds, "whisper": WHISPER,
                                                 "loudness": "each file matched to -16 LUFS", "voices": rep}, indent=2) + "\n")
    groups = OrderedDict()
    for r in rep:
        groups.setdefault(f"{r['accent']} {r['gender']}", OrderedDict()).setdefault(r["voice"], []).append(r)
    rows = []
    for g, vs in groups.items():
        rows.append(f"<h2>{g}</h2><table><tr><th>voice</th>" + "".join(f"<th>speed {s}</th>" for s in speeds) + "</tr>")
        for v, rs in vs.items():
            cells = "".join(
                f"<td><audio controls preload=none src=\"{html.escape(r['file'])}\"></audio><br><small>{r['seconds']} s · "
                f"{r['words_per_min']} wpm · {r['whisper_mismatches']} mismatch</small></td>" for r in rs)
            star = " (house voice)" if v == "am_liam" else ""
            rows.append(f"<tr><td><b>{v}</b>{star}</td>{cells}</tr>")
        rows.append("</table>")
    (out / "index.html").write_text(
        "<!DOCTYPE html><html><head><meta charset=utf-8><title>Kokoro voice audition</title><style>body{font:15px system-ui;"
        "margin:2em;max-width:1100px}td,th{padding:6px 10px;text-align:left;border-bottom:1px solid #ddd}audio{width:300px}"
        "p.passage{background:#f6f6f6;padding:1em}</style></head><body><h1>Kokoro voice audition</h1>"
        f"<p>Every English Kokoro voice reads the same passage at speeds {', '.join(map(str, speeds))}. Each file is matched "
        "to -16 LUFS so loudness doesn't bias the choice. 'mismatch' = words Whisper heard differently from the script.</p>"
        f"<p class=passage>{html.escape(AUDITION)}</p>" + "".join(rows) + "</body></html>")
    print(f"{len(rep)} files in {out}; open {out / 'index.html'}")


def setup(args):
    d = ROOT / "models"
    d.mkdir(exist_ok=True)
    try:
        src = models_dir()
        log(f"Kokoro models found in {src}")
    except SystemExit:
        for f, url in MODEL_URLS.items():
            log(f"downloading {url}")
            urllib.request.urlretrieve(url, d / f)
    audio, sr = synth("Testing one two three.", False, "am_liam", 1.0)
    heard = transcribe(audio, sr, [])
    print(f"ok: Kokoro {len(audio) / sr:.2f} s at {sr} Hz; Whisper {WHISPER} heard: {' '.join(w for w, _, _ in heard)}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    n = sub.add_parser("narrate")
    n.add_argument("video")
    n.add_argument("--only", help="comma-separated shot ids")
    n.add_argument("--force", action="store_true", help="ignore the cache")
    n.add_argument("--prune", action="store_true", help="delete cached clips no shot uses any more")
    a = sub.add_parser("audition")
    a.add_argument("--speeds", default="1.0,1.1")
    a.add_argument("--voices", help="comma-separated; default every English voice")
    a.add_argument("--out", default="out/voices/all")
    a.add_argument("--no-check", action="store_true", help="skip the Whisper check")
    sub.add_parser("setup")
    args = ap.parse_args()
    {"narrate": narrate, "audition": audition, "setup": setup}[args.cmd](args)


if __name__ == "__main__":
    main()
