"""Annotated verification frames. Every box/value drawn is computed from pixels here (not typed in),
except caption boxes, which come from the measured bbox of dark pixels inside a given search region."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

S = "/tmp/claude-1000/s/785055948985/scratchpad"
FONT = ImageFont.truetype(f"{S}/fonts/Nunito[wght].ttf", 22)
SM = ImageFont.truetype(f"{S}/fonts/Nunito[wght].ttf", 18)
SC = 3


def hx(c):
    return "#%02X%02X%02X" % tuple(int(v) for v in c)


def luma(a):
    return 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]


def dark_bbox(a, x0, y0, x1, y1, th=90):
    m = luma(a[y0:y1, x0:x1]) < th
    ys, xs = np.nonzero(m)
    if not len(xs):
        return None
    return (x0 + xs.min(), y0 + ys.min(), x0 + xs.max(), y0 + ys.max())


def bg_color(a):
    from collections import Counter
    return Counter(map(tuple, a[::3, ::3].reshape(-1, 3))).most_common(1)[0][0]


def badge_bbox(a, bg):
    # non-background pixels in top-right 22% x 25%
    H, W = a.shape[:2]
    x0, y1 = int(W * 0.78), int(H * 0.22)
    sub = a[0:y1, x0:W]
    m = np.abs(sub - np.array(bg)).sum(axis=2) > 60
    ys, xs = np.nonzero(m)
    return (x0 + xs.min(), ys.min(), x0 + xs.max(), ys.max())


def floor(a, x=8):
    col = a[:, x]
    H = a.shape[0]
    for y in range(int(H * 0.55), H):
        if luma(col[y]) < 60:
            # end of the dark line
            y2 = y
            while y2 < H and luma(col[y2]) < 60:
                y2 += 1
            return y, y2, hx(np.median(a[min(H - 1, y2 + 3):H, x:x + 20].reshape(-1, 3), axis=0))
    return None


def annotate(src, out, caption_regions=(), extra_notes=(), title_band=(0.05, 0.2), has_title=True):
    im = Image.open(src).convert("RGB")
    a = np.asarray(im).astype(int)
    H, W = a.shape[:2]
    big = im.resize((W * SC, H * SC), Image.LANCZOS)
    pad = 360
    canvas = Image.new("RGB", (W * SC + pad, H * SC), (250, 250, 250))
    canvas.paste(big, (0, 0))
    d = ImageDraw.Draw(canvas)
    notes = []
    bg = bg_color(a)
    notes.append(("bg (mode)", hx(bg)))

    def box(b, col, label):
        x0, y0, x1, y1 = [v * SC for v in b]
        d.rectangle((x0 - 2, y0 - 2, x1 + 2, y1 + 2), outline=col, width=4)
        d.text((x0, max(0, y0 - 26)), label, fill=col, font=SM, stroke_width=3, stroke_fill="white")

    tb = dark_bbox(a, int(W * .15), int(H * title_band[0]), int(W * .82), int(H * title_band[1])) if has_title else None
    if tb:
        box(tb, (220, 0, 120), "title")
        notes.append(("title box %", f"L{100*tb[0]/W:.1f} T{100*tb[1]/H:.1f} W{100*(tb[2]-tb[0]+1)/W:.1f} H{100*(tb[3]-tb[1]+1)/H:.1f}"))
        notes.append(("title cap h", f"{tb[3]-tb[1]+1}px = {100*(tb[3]-tb[1]+1)/H:.1f}% H"))
        notes.append(("title centre x", f"{100*(tb[0]+tb[2])/2/W:.1f}%"))
    try:
        if not has_title:
            raise ValueError
        bb = badge_bbox(a, bg)
        if bb[2] - bb[0] > 30:
            box(bb, (0, 90, 220), "badge")
            cx, cy = (bb[0] + bb[2]) // 2, (bb[1] + bb[3]) // 2
            notes.append(("badge box px", f"{bb[0]},{bb[1]}-{bb[2]},{bb[3]}"))
            notes.append(("badge diam", f"{bb[2]-bb[0]+1}px = {100*(bb[3]-bb[1]+1)/H:.1f}% H"))
            notes.append(("badge right gap", f"{W-1-bb[2]}px = {100*(W-1-bb[2])/W:.1f}% W"))
            notes.append(("badge fill", hx(np.median(a[bb[1] + 6:bb[1] + 10, cx - 3:cx + 3].reshape(-1, 3), axis=0))))
            # ring thickness: dark run on horizontal line through centre from left edge
            row = luma(a[cy, bb[0]:bb[0] + 12])
            notes.append(("badge ring", f"{int((row < 90).sum())}px dark"))
    except ValueError:
        pass
    fl = floor(a)
    if fl:
        y0, y1, col = fl
        d.line((0, y0 * SC, W * SC, y0 * SC), fill=(0, 170, 0), width=3)
        d.text((8, y0 * SC - 26), f"floor line y{y0} ({100*y0/H:.1f}%)", fill=(0, 140, 0), font=SM, stroke_width=3, stroke_fill="white")
        notes.append(("floor top", f"y{y0}-{y1-1} line, {100*y0/H:.1f}%"))
        notes.append(("floor fill", col))
    for (rx0, ry0, rx1, ry1, lab) in caption_regions:
        cb = dark_bbox(a, rx0, ry0, rx1, ry1)
        if cb:
            box(cb, (255, 110, 0), lab)
            notes.append((lab + " box", f"T{100*cb[1]/H:.1f}% H{100*(cb[3]-cb[1]+1)/H:.1f}% cx{100*(cb[0]+cb[2])/2/W:.1f}%"))
    # safe-margin guide (5% graphics safe)
    d.rectangle((W * SC * .05, H * SC * .05, W * SC * .95, H * SC * .95), outline=(120, 120, 120), width=1)
    y = 14
    d.text((W * SC + 14, y), src.split("/")[-1], fill=(0, 0, 0), font=FONT); y += 36
    for k, v in list(notes) + list(extra_notes):
        d.text((W * SC + 14, y), k, fill=(90, 90, 90), font=SM); y += 20
        d.text((W * SC + 24, y), str(v), fill=(0, 0, 0), font=SM); y += 28
    canvas.save(out)
    return notes


if __name__ == "__main__":
    import json
    specs = json.load(open(sys.argv[1]))
    for s in specs:
        n = annotate(s["src"], s["out"], [tuple(c) for c in s.get("captions", [])], [tuple(e) for e in s.get("notes", [])],
                     tuple(s.get("title_band", (0.05, 0.2))), s.get("has_title", True))
        print(s["out"].split("/")[-1], n)
