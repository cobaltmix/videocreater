"""Pixel measurement helpers for reference frames (640x360).
Usage:
  measure.py summary <png>...          dominant colors, corner/edge samples, title bbox, badge bbox, bottom band
  measure.py px <png> x y [x y ...]    hex at pixel coords (x,y in px)
  measure.py pct <png> xp yp [...]     hex at percent coords
  measure.py bbox <png> x0 y0 x1 y1 [dark_thresh]  bbox (px and % of frame) of dark pixels (luma<thresh) in region
  measure.py rowprofile <png> x        hex of every 10th row down column x (find floor bands)
  measure.py crop <png> x0 y0 x1 y1 out.png [scale]
"""
import sys
from collections import Counter
from PIL import Image
import numpy as np


def load(p):
    return np.asarray(Image.open(p).convert("RGB")).astype(int)


def hx(c):
    return "#%02X%02X%02X" % tuple(int(v) for v in c)


def luma(a):
    return 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]


def dominant(a, n=5, q=8):
    qa = (a // q) * q + q // 2
    cnt = Counter(map(tuple, qa.reshape(-1, 3)))
    tot = a.shape[0] * a.shape[1]
    return [(hx(c), round(100 * k / tot, 1)) for c, k in cnt.most_common(n)]


def median_patch(a, x, y, r=2):
    p = a[max(0, y - r):y + r + 1, max(0, x - r):x + r + 1].reshape(-1, 3)
    return hx(np.median(p, axis=0))


def bbox(a, x0, y0, x1, y1, th=80):
    sub = luma(a[y0:y1, x0:x1]) < th
    ys, xs = np.nonzero(sub)
    if len(xs) == 0:
        return None
    H, W = a.shape[:2]
    bx0, bx1, by0, by1 = xs.min() + x0, xs.max() + x0, ys.min() + y0, ys.max() + y0
    return dict(px=(int(bx0), int(by0), int(bx1), int(by1)),
                pct=dict(left=round(100 * bx0 / W, 1), top=round(100 * by0 / H, 1),
                         w=round(100 * (bx1 - bx0 + 1) / W, 1), h=round(100 * (by1 - by0 + 1) / H, 1),
                         cx=round(100 * (bx0 + bx1) / 2 / W, 1)))


def summary(p):
    a = load(p)
    H, W = a.shape[:2]
    out = {"file": p.split("/")[-1], "size": (W, H), "dominant": dominant(a)}
    out["bg_samples"] = {k: median_patch(a, int(W * x), int(H * y)) for k, (x, y) in {
        "top_left_15_25": (0.15, 0.25), "top_mid_50_22": (0.5, 0.22), "mid_left_10_50": (0.10, 0.5),
        "mid_right_90_50": (0.9, 0.5), "low_left_5_85": (0.05, 0.85), "low_right_95_85": (0.95, 0.85),
        "bottom_50_97": (0.5, 0.97)}.items()}
    out["title_bbox(dark,top band)"] = bbox(a, int(W * .2), 0, int(W * .8), int(H * .14))
    out["badge_bbox(dark,top-right)"] = bbox(a, int(W * .85), 0, W, int(H * .16))
    # column profile at x=3% for floor bands
    col = a[:, int(W * 0.03)]
    bands, prev, start = [], None, 0
    for y in range(H):
        c = tuple((col[y] // 12) * 12)
        if prev is None:
            prev, start = c, y
        elif max(abs(c[i] - prev[i]) for i in range(3)) > 24:
            if y - start >= 4:
                bands.append((start, y - 1, hx(np.median(a[start:y, int(W * .03)], axis=0))))
            prev, start = c, y
    bands.append((start, H - 1, hx(np.median(a[start:H, int(W * .03)], axis=0))))
    out["left_column_bands(y0,y1,hex)"] = bands
    return out


def main():
    cmd, args = sys.argv[1], sys.argv[2:]
    if cmd == "summary":
        for p in args:
            print(summary(p))
    elif cmd in ("px", "pct"):
        a = load(args[0]); H, W = a.shape[:2]
        v = list(map(float, args[1:]))
        for x, y in zip(v[::2], v[1::2]):
            if cmd == "pct":
                x, y = W * x / 100, H * y / 100
            print(f"({x:.0f},{y:.0f}) {hx(a[int(y), int(x)])} median5x5 {median_patch(a, int(x), int(y))}")
    elif cmd == "bbox":
        a = load(args[0]); c = list(map(int, args[1:5])); th = int(args[5]) if len(args) > 5 else 80
        print(bbox(a, *c, th=th))
    elif cmd == "rowprofile":
        a = load(args[0]); x = int(args[1])
        for y in range(0, a.shape[0], 10):
            print(y, hx(a[y, x]))
    elif cmd == "crop":
        im = Image.open(args[0]).convert("RGB"); c = list(map(int, args[1:5]))
        s = int(args[6]) if len(args) > 6 else 3
        im = im.crop(c); im = im.resize((im.width * s, im.height * s), Image.NEAREST); im.save(args[5])


if __name__ == "__main__":
    main()
