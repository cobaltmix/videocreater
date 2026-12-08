"""Frame-difference analysis for first N seconds at 10 fps, 160x90 gray+color.
Outputs per-sample diff and detected events:
  hard cut: mean abs diff (RGB, 0-255) > HARD and changed-pixel fraction > 35%
  visual change: changed fraction > 1.5% (catches caption/prop additions), merged within 0.4 s
"""
import subprocess, sys, json
import numpy as np

src, dur, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
W, H, FPS = 160, 90, 10
cmd = ["ffmpeg", "-v", "error", "-t", str(dur), "-i", src, "-vf", f"fps={FPS},scale={W}:{H}:flags=area",
       "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
raw = subprocess.run(cmd, capture_output=True, check=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.int16)
d = np.abs(np.diff(fr, axis=0))
mad = d.mean(axis=(1, 2, 3))
chg = (d.max(axis=3) > 40).mean(axis=(1, 2))
rows = []
for i in range(len(mad)):
    t = (i + 1) / FPS
    rows.append(dict(t=round(t, 2), mad=round(float(mad[i]), 2), chg=round(float(chg[i]), 4)))
hard, vis = [], []
for r in rows:
    if r["chg"] > 0.35 and r["mad"] > 25:
        if not hard or r["t"] - hard[-1] > 0.4:
            hard.append(r["t"])
    if r["chg"] > 0.015:
        if not vis or r["t"] - vis[-1] > 0.4:
            vis.append(r["t"])
json.dump(dict(rows=rows, hard=hard, visual=vis), open(out, "w"))
print("hard cuts", len(hard), "visual changes", len(vis))
