"""Final font comparison sheets: reference crop vs 3 candidates, same words, same cap height, sampled colors."""
import json, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-1000/s/785055948985/scratchpad/tools")
from fontmatch import render, trim, mask_from, S  # noqa
import numpy as np

F = f"{S}/fonts/"
LAB = ImageFont.truetype(F + "Nunito[wght].ttf", 22)
res = json.load(open(f"{S}/typo/fontmatch.json"))


def find(spec_id, font):
    for r in res[spec_id]:
        if r["font"] == font:
            return r
    return None


def styled(fontpath, wght, text, H, fg, bg):
    m = render(fontpath, text, wght, size=300)
    w = int(m.shape[1] * H / m.shape[0])
    alpha = Image.fromarray((m * 255).astype(np.uint8)).resize((w, H), Image.LANCZOS)
    im = Image.new("RGB", (w + 40, H + 30), bg)
    im.paste(Image.new("RGB", (w, H), fg), (20, 15), alpha)
    return im


def build(out, title, groups):
    rows = []
    for g in groups:
        img = Image.open(g["image"]).convert("RGB").crop(tuple(g["box"]))
        H = g.get("H", 90)
        big = img.resize((img.width * 4, img.height * 4), Image.LANCZOS)
        m = mask_from(big, g.get("mode", "red" if g["fg"][0] > 200 and g["fg"][1] < 60 else "dark"))
        tm = trim(m)
        # locate trimmed ink box inside m
        ys, xs = np.nonzero(m); 
        rows_ = np.nonzero(m.any(axis=1))[0]; cols_ = np.nonzero(m.any(axis=0))[0]
        # use trim() result size to pick the box: search the window matching tm
        y0 = next(y for y in rows_ if m[y:y + tm.shape[0]].sum() >= tm.sum())
        x0 = next(x for x in cols_ if m[:, x:x + tm.shape[1]].sum() >= tm.sum())
        ink = big.crop((x0, y0, x0 + tm.shape[1], y0 + tm.shape[0]))
        w = int(ink.width * H / ink.height)
        up = Image.new("RGB", (w + 40, H + 30), big.getpixel((2, 2)))
        up.paste(ink.resize((w, H), Image.LANCZOS), (20, 15))
        rows.append((f"REFERENCE — {g['label']}", up, (190, 0, 0)))
        for name, fp, w in g["cands"]:
            r = find(g["id"], name)
            sc = f"   [IoU {r['iou']}, width x{r['width_ratio']}]" if r else ""
            rows.append((f"{name}{sc}", styled(fp, w, g["text"], H, g["fg"], g["bg"]), (30, 30, 30)))
        rows.append(None)
    Wd = max(r[1].width for r in rows if r) + 40
    Ht = 70 + sum((r[1].height + 34) if r else 24 for r in rows)
    c = Image.new("RGB", (Wd, Ht), (245, 245, 245))
    d = ImageDraw.Draw(c)
    d.text((20, 18), title, fill=(0, 0, 0), font=ImageFont.truetype(F + "Nunito[wght].ttf", 30))
    y = 70
    for r in rows:
        if r is None:
            d.line((20, y + 10, Wd - 20, y + 10), fill=(180, 180, 180), width=2); y += 24; continue
        t, im, col = r
        d.text((20, y), t, fill=col, font=LAB)
        c.paste(im, (20, y + 28)); y += im.height + 34
    c.save(out)
    print(out, c.size)


T = str(__import__("pathlib").Path(__file__).resolve().parents[3] / "reference/examplethumbnail.png")
Y = (254, 208, 66)
PP, FR, PO, CN = F + "PlaypenSans[wght].ttf", F + "Fredoka[wdth,wght].ttf", F + "Poppins-ExtraBold.ttf", F + "ComicNeue-Bold.ttf"
build(f"{S}/typo/FONTS_video.png", "Video lettering: chapter title (top) and caption (bottom), 3 closest open-license fonts", [
    dict(id="title_benzo", label="chapter title, 1000 s", image=f"{S}/typo/f_1000.png", box=[160, 33, 482, 63],
         text="BENZODIAZEPINES", fg=(10, 10, 10), bg=Y, H=80,
         cands=[("PlaypenSans w800", PP, 800), ("Fredoka w700 wdth100", FR, "700/100"), ("Poppins-ExtraBold", PO, None)]),
    dict(id="title_caffeine", label="chapter title, 70 s", image=f"{S}/typo/f_70.png", box=[235, 33, 405, 68],
         text="CAFFEINE", fg=(10, 10, 10), bg=Y, H=80,
         cands=[("PlaypenSans w800", PP, 800), ("Fredoka w700 wdth100", FR, "700/100"), ("Poppins-ExtraBold", PO, None)]),
    dict(id="caption_energized", label="caption, 70 s", image=f"{S}/typo/f_70.png", box=[106, 185, 236, 215],
         text="Energized", fg=(10, 10, 10), bg=Y, H=80,
         cands=[("PlaypenSans w700", PP, 700), ("Fredoka w700 wdth100", FR, "700/100"), ("ComicNeue-Bold", CN, None)]),
    dict(id="caption_motivated", label="caption, 70 s", image=f"{S}/typo/f_70.png", box=[106, 215, 244, 246],
         text="Motivated", fg=(10, 10, 10), bg=Y, H=80,
         cands=[("PlaypenSans w600", PP, 600), ("Fredoka w700 wdth100", FR, "700/100"), ("ComicNeue-Bold", CN, None)]),
])
AR, DG, UB, KA, IT = F + "Archivo[wdth,wght].ttf", F + "DelaGothicOne-Regular.ttf", F + "Unbounded[wght].ttf", F + "Kalam-Bold.ttf", F + "Itim-Regular.ttf"
build(f"{S}/typo/FONTS_thumbnail.png", "Thumbnail lettering: headline (top) and tile label (bottom), 3 closest open-license fonts", [
    dict(id="thumb_every", label="headline, black word", image=T, box=[8, 8, 177, 36], text="EVERY", fg=(0, 0, 0), bg=(255, 255, 255), H=80,
         cands=[("Archivo w900 wdth125", AR, "900/125"), ("DelaGothicOne-Regular", DG, None), ("Unbounded w900", UB, 900)]),
    dict(id="thumb_effects", label="headline, red word", image=T, box=[465, 0, 690, 38], text="EFFECTS", fg=(249, 14, 12), bg=(255, 255, 255), H=80,
         cands=[("Archivo w800 wdth125", AR, "800/125"), ("DelaGothicOne-Regular", DG, None), ("LexendGiga w900", F + "LexendGiga[wght].ttf", 900)]),
    dict(id="thumb_label_benzo", label="tile label", image=T, box=[148, 198, 230, 211], text="Benzodiazepines", fg=(0, 0, 0), bg=(255, 255, 255), H=60,
         cands=[("Kalam-Bold", KA, None), ("Itim-Regular", IT, None), ("Fredoka w700 wdth100", FR, "700/100")]),
])
