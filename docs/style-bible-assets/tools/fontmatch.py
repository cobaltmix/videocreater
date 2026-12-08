"""Score candidate fonts against reference text crops.
For each spec: crop region from a reference image, binarize (text = dark or = given color), trim.
Render the same string with each candidate (several weights for variable fonts), trim, scale to ref height.
Metrics: width_ratio (candidate width / ref width at equal height), shape IoU after resizing to ref box,
stroke ratio (ink fraction ratio). score = IoU - 0.8*|1-width_ratio|.
Outputs JSON results + a comparison sheet per spec (ref crop on top, then top-N candidates).
"""
import json, sys, glob, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

S = "/tmp/claude-1000/s/785055948985/scratchpad"
FONTS = sorted(glob.glob(f"{S}/fonts/*.ttf"))


def mask_from(img, mode):
    a = np.asarray(img.convert("RGB")).astype(int)
    if mode == "dark":
        return (0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]) < 110
    if mode == "red":
        return (a[..., 0] > 170) & (a[..., 1] < 90) & (a[..., 2] < 90)
    raise ValueError(mode)


def trim(m):
    # drop horizontal/vertical bands of ink separated by empty rows/cols holding <3% of all ink (stray specks)
    for axis in (1, 0):
        prof = m.sum(axis=axis)
        tot = prof.sum()
        bands, start = [], None
        for i, v in enumerate(prof):
            if v and start is None:
                start = i
            if not v and start is not None:
                bands.append((start, i)); start = None
        if start is not None:
            bands.append((start, len(prof)))
        for a, b in bands:
            if prof[a:b].sum() < 0.03 * tot:
                if axis == 1:
                    m = m.copy(); m[a:b, :] = False
                else:
                    m = m.copy(); m[:, a:b] = False
    ys, xs = np.nonzero(m)
    return m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def resize_mask(m, w, h):
    im = Image.fromarray((m * 255).astype(np.uint8)).resize((max(1, w), max(1, h)), Image.BILINEAR)
    return np.asarray(im) > 127


def render(fontpath, text, wght=None, size=200):
    f = ImageFont.truetype(fontpath, size)
    wdth = None
    if isinstance(wght, str):
        wght, wdth = map(int, wght.split("/"))
    if wght is not None:
        try:
            axes = f.get_variation_axes()
            vals = []
            for ax in axes:
                nm = ax.get("name", b"")
                nm = nm.decode() if isinstance(nm, bytes) else str(nm)
                if nm.lower().startswith("weight") or nm.lower() == "wght":
                    vals.append(max(ax["minimum"], min(ax["maximum"], wght)))
                elif wdth is not None and (nm.lower().startswith("width") or nm.lower() == "wdth"):
                    vals.append(max(ax["minimum"], min(ax["maximum"], wdth)))
                else:
                    vals.append(ax["default"])
            f.set_variation_by_axes(vals)
        except Exception:
            return None
    W = int(size * len(text) * 1.2) + 40
    im = Image.new("L", (W, int(size * 1.6)), 255)
    ImageDraw.Draw(im).text((20, 10), text, font=f, fill=0)
    m = np.asarray(im) < 128
    if not m.any():
        return None
    return trim(m)


def variants():
    for fp in FONTS:
        name = os.path.basename(fp).replace(".ttf", "")
        if "wdth" in name:
            for w in (600, 700, 800, 900):
                for wd in (100, 112, 125):
                    yield f"{name.split('[')[0]} w{w} wdth{wd}", fp, f"{w}/{wd}"
        elif "[" in name:
            for w in (500, 600, 700, 800, 900):
                yield f"{name.split('[')[0]} w{w}", fp, w
        else:
            yield name, fp, None


def score(ref, cand):
    h, w = ref.shape
    cw = int(round(cand.shape[1] * h / cand.shape[0]))
    wr = cw / w
    c = resize_mask(cand, w, h)
    inter = (c & ref).sum(); uni = (c | ref).sum()
    iou = inter / uni
    ink = c.mean() / max(ref.mean(), 1e-6)
    return dict(width_ratio=round(wr, 3), iou=round(float(iou), 3), ink_ratio=round(float(ink), 3),
                score=round(float(iou - 0.8 * abs(1 - wr)), 3))


def sheet(spec, ref_img, ref, results, top, out):
    H = 90
    rows = []
    ri = ref_img.resize((int(ref_img.width * H / ref_img.height), H), Image.LANCZOS)
    rows.append(("REFERENCE (crop, upscaled)", ri))
    rm = Image.fromarray(((~ref) * 255).astype(np.uint8)).resize((int(ref.shape[1] * H / ref.shape[0]), H))
    rows.append(("reference, binarized", rm.convert("RGB")))
    for r in results[:top]:
        m = render(r["fontpath"], spec["text"], r["wght"])
        im = Image.fromarray(((~m) * 255).astype(np.uint8))
        im = im.resize((int(m.shape[1] * H / m.shape[0]), H), Image.LANCZOS).convert("RGB")
        rows.append((f"{r['font']}  score {r['score']}  IoU {r['iou']}  width x{r['width_ratio']}  ink x{r['ink_ratio']}", im))
    Wd = max(im.width for _, im in rows) + 40
    canvas = Image.new("RGB", (Wd, len(rows) * (H + 40) + 20), "white")
    d = ImageDraw.Draw(canvas)
    lab = ImageFont.truetype(f"{S}/fonts/Nunito[wght].ttf", 18)
    y = 10
    for t, im in rows:
        d.text((20, y), t, fill=(200, 0, 0) if t.startswith("REF") else (40, 40, 40), font=lab)
        canvas.paste(im, (20, y + 24)); y += H + 40
    canvas.save(out)


def main():
    specs = json.load(open(sys.argv[1]))
    allres = {}
    for spec in specs:
        img = Image.open(spec["image"]).convert("RGB").crop(tuple(spec["box"]))
        up = img.resize((img.width * 4, img.height * 4), Image.LANCZOS)
        ref = trim(mask_from(up, spec["mode"]))
        img.resize((img.width * 4, img.height * 4), Image.LANCZOS).save(f"{S}/typo/ref_{spec['id']}.png")
        res = []
        for name, fp, w in variants():
            m = render(fp, spec["text"], w)
            if m is None:
                continue
            s = score(ref, m); s.update(font=name, fontpath=fp, wght=w); res.append(s)
        res.sort(key=lambda r: -r["score"])
        # keep best variant per family for the ranking
        seen, best = set(), []
        for r in res:
            fam = r["font"].split(" w")[0].split("-")[0]
            if fam not in seen:
                seen.add(fam); best.append(r)
        allres[spec["id"]] = best
        sheet(spec, up, ref, best, 6, f"{S}/typo/compare_{spec['id']}.png")
        print(spec["id"], [(r["font"], r["score"], r["iou"], r["width_ratio"]) for r in best[:6]])
    json.dump(allres, open(f"{S}/typo/fontmatch.json", "w"), indent=1)


if __name__ == "__main__":
    main()
