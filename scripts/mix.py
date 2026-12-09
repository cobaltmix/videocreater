"""Final soundtrack for a video: narration + ducked music bed + sparse SFX, normalised to the house loudness target.

Run through `npm run video -- mix videos/<id>/video.json`, which builds the plan from the timeline (pipeline/audio-plan.ts)
and pipes it here as JSON on stdin. Writes assets/audio/<id>/mix.wav (48 kHz stereo) and mix.json (measurements).

  - Narration: every clip is matched to the same loudness (levels.voiceLufs), so no line is louder than the next.
  - Music: while anyone speaks, the bed sits `bedBelowVoice` dB under the voice (house 18-20 dB; W3C G56 asks for
    >= 20 dB; docs/playbook/editing-pacing.md §3). It rises only to `bedGapBelowVoice` dB under in pauses of
    >= 0.6 s (menu cards), with a 0.12 s lookahead, so it never pumps between words.
  - SFX: each one is set `sfxBelowVoice` dB under the voice, scaled by its event volume.
  - Master: linear gain to -14 LUFS integrated, a 4x-oversampled lookahead limiter for true peak <= -1.5 dBTP,
    then a BS.1770 re-measure (ffmpeg ebur128). The report gives the bed-under-voice difference measured on the speech regions.
"""
import json
import math
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy.signal import resample_poly

SR = 48000
CTRL = 100  # gain envelope control rate, Hz
METER = pyln.Meter(SR)


def load(path):
    x, sr = sf.read(path, dtype="float32", always_2d=True)
    if sr != SR:
        g = math.gcd(sr, SR)
        x = resample_poly(x, SR // g, sr // g, axis=0).astype("float32")
    return x


def lufs(x):
    """Integrated loudness; short sounds are padded with silence (gated out) to fill one 400 ms block."""
    if len(x) < int(0.5 * SR):
        x = np.pad(x, ((0, int(0.5 * SR) - len(x)), (0, 0)) if x.ndim == 2 else (0, int(0.5 * SR) - len(x)))
    v = METER.integrated_loudness(x)
    return v if np.isfinite(v) else -70.0


def db(v):
    return 10 ** (v / 20)


def mask_from(intervals, n_ctrl, merge=0.6, pre=0.12, post=0.25):
    iv = sorted(intervals)
    merged = []
    for a, b in iv:
        if merged and a - merged[-1][1] < merge:
            merged[-1][1] = max(merged[-1][1], b)
        else:
            merged.append([a, b])
    m = np.zeros(n_ctrl, dtype=bool)
    for a, b in merged:
        m[max(0, int((a - pre) * CTRL)): min(n_ctrl, int(math.ceil((b + post) * CTRL)))] = True
    return m, merged


def smooth(target_db, attack=0.05, release=0.4):
    out = np.empty_like(target_db)
    ka, kr = 1 - math.exp(-1 / (attack * CTRL)), 1 - math.exp(-1 / (release * CTRL))
    cur = target_db[0]
    for i, t in enumerate(target_db):
        cur += (t - cur) * (ka if t < cur else kr)
        out[i] = cur
    return out


def ebur128(path):
    err = subprocess.run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    s = err[err.rfind("Summary:"):]
    get = lambda pat: float(re.search(pat, s).group(1))
    return {"I": get(r"I:\s+(-?[\d.]+) LUFS"), "LRA": get(r"LRA:\s+(-?[\d.]+) LU"), "TP": get(r"Peak:\s+(-?[\d.]+) dBFS")}


def master(src, dst, t):
    """Linear gain to the target loudness, then a 4x-oversampled lookahead limiter (alimiter) holding the true peak
    under t['tp']: the voice keeps its dynamics, unlike loudnorm's dynamic fallback. Second pass corrects the gain
    the limiter took away."""
    gain = t["lufs"] - ebur128(src)["I"]
    lim = 10 ** ((t["tp"] - 0.3) / 20)
    for _ in range(3):
        af = (f"volume={gain:.2f}dB,aresample={SR * 4},alimiter=limit={lim:.4f}:attack=2:release=60:level=false:latency=true,"
              f"aresample={SR}")
        p = subprocess.run(["ffmpeg", "-y", "-nostats", "-loglevel", "error", "-i", str(src), "-af", af, "-ar", str(SR),
                            "-c:a", "pcm_s16le", str(dst)], capture_output=True, text=True)
        if p.returncode:
            raise SystemExit(p.stderr[-2000:])
        m = ebur128(dst)
        if abs(m["I"] - t["lufs"]) <= 0.2:
            break
        gain += t["lufs"] - m["I"]
    return f"linear gain {gain:+.1f} dB + oversampled limiter at {t['tp'] - 0.3:.1f} dBFS"


def main():
    plan = json.load(sys.stdin)
    L = plan["levels"]
    V = L["voiceLufs"]
    n = int(math.ceil(plan["seconds"] * SR))
    voice = np.zeros(n, dtype="float32")
    for c in plan["voice"]:
        x = load(c["file"]).mean(axis=1)
        x *= db(V - lufs(x))
        a = int(round(c["start"] * SR))
        b = min(n, a + len(x))
        voice[a:b] += x[: b - a]
    mix = np.repeat(voice[:, None], 2, axis=1)

    n_ctrl = int(math.ceil(plan["seconds"] * CTRL)) + 1
    speaking, merged = mask_from(plan["speech"], n_ctrl)
    bed_track = np.zeros((n, 2), dtype="float32")
    bed_info = None
    if plan["music"]:
        m = load(plan["music"])
        if m.shape[1] == 1:
            m = np.repeat(m, 2, axis=1)
        M = lufs(m)
        loops = int(math.ceil(n / len(m)))
        m = np.tile(m, (loops, 1))[:n]
        tgt = np.where(speaking, V - L["bedBelowVoice"] - M, V - L["bedGapBelowVoice"] - M)
        env_db = smooth(tgt)
        env = db(np.interp(np.arange(n) / SR, np.arange(n_ctrl) / CTRL, env_db)).astype("float32")
        fade = np.ones(n, dtype="float32")
        fi, fo = int(0.5 * SR), int(1.3 * SR)
        fade[:fi] = np.linspace(0, 1, fi)
        fade[-fo:] = np.minimum(fade[-fo:], np.linspace(1, 0, fo))
        bed_track = m * (env * fade)[:, None]
        mix += bed_track
        bed_info = {"file": plan["music"], "source_lufs": round(M, 1)}

    for e in plan["sfx"]:
        x = load(e["file"])
        if x.shape[1] == 1:
            x = np.repeat(x, 2, axis=1)
        x *= db(V - L["sfxBelowVoice"] - lufs(x)) * e["vol"]
        a = int(round(e["start"] * SR))
        b = min(n, a + len(x))
        if b > a:
            mix[a:b] += x[: b - a]

    # bed under voice, measured where the voice speaks (the merged speech regions, without lookahead/hangover)
    idx = np.concatenate([np.arange(int(a * SR), min(n, int(b * SR))) for a, b in merged]) if merged else np.array([], int)
    report = {"id": plan["id"], "seconds": plan["seconds"], "clips": len(plan["voice"]), "sfx": len(plan["sfx"]), "music": bed_info}
    if len(idx) > SR and plan["music"]:
        v_l, b_l = lufs(voice[idx]), lufs(bed_track[idx])
        report["voice_lufs_in_speech"] = round(v_l, 1)
        report["bed_lufs_in_speech"] = round(b_l, 1)
        report["bed_under_voice_db"] = round(v_l - b_l, 1)
        gap = np.ones(n, bool)
        gap[idx] = False
        if gap.sum() > SR // 2:
            report["bed_under_voice_in_pauses_db"] = round(v_l - lufs(bed_track[gap]), 1)

    out = Path(plan["out"])
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        pre = Path(td) / "pre.wav"
        peak = float(np.max(np.abs(mix))) or 1.0
        sf.write(pre, mix / max(1.0, peak / 0.95), SR, subtype="FLOAT")
        report["normalisation"] = master(pre, out, plan["target"])
    report["final"] = ebur128(out)
    t = plan["target"]
    fails = []
    if abs(report["final"]["I"] - t["lufs"]) > 1:
        fails.append(f"integrated {report['final']['I']} LUFS, target {t['lufs']} +/- 1")
    if report["final"]["TP"] > -1:
        fails.append(f"true peak {report['final']['TP']} dBTP > -1")
    if "bed_under_voice_db" in report and report["bed_under_voice_db"] < 18:
        fails.append(f"music only {report['bed_under_voice_db']} dB under the voice (house minimum 18)")
    report["pass"] = not fails
    report["failures"] = fails
    out.with_suffix(".json").write_text(json.dumps(report, indent=2) + "\n")
    json.dump(report, sys.stdout)


if __name__ == "__main__":
    main()
