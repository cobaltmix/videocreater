"""Synthesised music bed (zero cost, our own work: license recorded in assets/audio/LICENSES.md).
A light, loopable ukulele-style groove: plucked chords (Karplus-Strong), round bass, soft shaker and kick.
I-V-vi-IV in C at 104 BPM, 8 bars, seamless loop. Ducked under the voice by scripts/mix.py (video.json audio.bedBelowVoice).
Run: uv run pipeline/music.py  ->  assets/music/bed-1.wav (48 kHz stereo)
"""
import os
import numpy as np
import soundfile as sf

SR = 48000
BPM = 104
BEAT = 60 / BPM
BARS = 8
N = int(round(SR * BEAT * 4 * BARS))
rng = np.random.default_rng(3)

def ks(freq, dur, bright=0.5, decay=0.996):
    """Karplus-Strong plucked string."""
    n = int(SR * dur)
    p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p) * bright + (1 - bright) * np.sin(np.linspace(0, 2 * np.pi, p))
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = decay * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out * np.minimum(1, np.arange(n) / 40)

def note(m):  # midi -> Hz
    return 440 * 2 ** ((m - 69) / 12)

CHORDS = [[60, 64, 67, 72], [55, 62, 67, 71], [57, 64, 69, 72], [53, 60, 65, 69]]  # C G Am F
BASS = [36, 43, 45, 41]

L = np.zeros(N + SR * 2)
R = np.zeros(N + SR * 2)

def add(sig, t, gain, pan=0.0):
    i = int(t * SR)
    l, r = gain * (1 - pan) / 2 * 2 ** 0.5 * 0.7, gain * (1 + pan) / 2 * 2 ** 0.5 * 0.7
    L[i:i + len(sig)] += sig * l
    R[i:i + len(sig)] += sig * r

# strum pattern per bar (in eighths): down on 0, 3, 4, 6 with up-strums lighter
pattern = [(0, 1.0), (3, 0.6), (4, 0.85), (6, 0.6), (7, 0.45)]
for bar in range(BARS):
    ch = CHORDS[bar % 4]
    t0 = bar * 4 * BEAT
    for eighth, vel in pattern:
        t = t0 + eighth * BEAT / 2
        for k, m in enumerate(ch if vel > 0.7 else ch[::-1]):
            add(ks(note(m), 1.2, 0.45, 0.9965), t + k * 0.012, 0.16 * vel, pan=-0.25 + 0.15 * k)
    # bass: root on 1 and 3, fifth on the and of 2
    for beat, m, v in [(0, BASS[bar % 4], 1.0), (1.5, BASS[bar % 4] + 7, 0.6), (2, BASS[bar % 4], 0.85), (3.5, BASS[bar % 4] + 12, 0.5)]:
        n = int(SR * BEAT * 0.9)
        tt = np.arange(n) / SR
        b = (np.sin(2 * np.pi * note(m) * tt) + 0.25 * np.sin(4 * np.pi * note(m) * tt)) * np.exp(-tt * 3.5) * np.minimum(1, tt * 300)
        add(b, t0 + beat * BEAT, 0.32 * v)
    # kick on 1 and 3, shaker on every eighth
    for beat in (0, 2):
        n = int(SR * 0.25); tt = np.arange(n) / SR
        k = np.sin(2 * np.pi * (50 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 14)
        add(k, t0 + beat * BEAT, 0.35)
    for e in range(8):
        n = int(SR * 0.06); tt = np.arange(n) / SR
        hp = np.diff(rng.uniform(-1, 1, n + 1))
        add(hp * np.exp(-tt * 70), t0 + e * BEAT / 2, 0.05 * (1.0 if e % 2 else 0.6), pan=0.4)

# seamless loop: fold the tail that rings past the end back onto the start
tail = slice(N, N + SR * 2)
L[:SR * 2] += L[tail]; R[:SR * 2] += R[tail]
mix = np.stack([L[:N], R[:N]], axis=1)
# gentle low-pass for warmth (one-pole) and normalise to -1 dBFS peak
a = 0.35
for c in range(2):
    y = np.zeros(N); acc = 0.0
    x = mix[:, c]
    for i in range(N):
        acc += a * (x[i] - acc); y[i] = acc
    mix[:, c] = y
mix *= 0.89 / np.max(np.abs(mix))
os.makedirs("assets/music", exist_ok=True)
sf.write("assets/music/bed-1.wav", mix.astype(np.float32), SR, subtype="PCM_16")
print(f"wrote assets/music/bed-1.wav ({N / SR:.1f} s loop, {BPM} BPM)")
