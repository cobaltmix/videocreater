"""Render 3 original mascot options (SVG -> PNG). Thick outline, flat fill, minimal features.
Each option: 3 expressions (neutral, happy-talking, worried) + 1 pointing pose, plus a silhouette.
"""
import cairosvg

S = "/tmp/claude-1000/s/785055948985/scratchpad"
OUT = f"{S}/mascots"
K = "#141414"          # outline
SW = 7                 # outline width at 700 px figure canvas (~1% of height, like the bust version of the genre)


def tube(x1, y1, x2, y2, fill, w=20):
    """outlined limb: black wide line, then fill line on top"""
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{K}" stroke-width="{w + 2 * SW}" stroke-linecap="round"/>'
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{fill}" stroke-width="{w}" stroke-linecap="round"/>')


def path(d, fill, extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{K}" stroke-width="{SW}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'


def line(d, w=SW):
    return f'<path d="{d}" fill="none" stroke="{K}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'


# ---------- shared body: rounded torso + tube limbs ----------
def body(cx, top, shirt, skin, pants, pose="neutral"):
    t = top
    s = ""
    # legs
    s += tube(cx - 26, t + 150, cx - 30, t + 255, pants, 26) + tube(cx + 26, t + 150, cx + 30, t + 255, pants, 26)
    # shoes
    s += path(f"M{cx-62},{t+262} q0,-22 30,-22 h12 q12,0 12,22 z", K)
    s += path(f"M{cx+62},{t+262} q0,-22 -30,-22 h-12 q-12,0 -12,22 z", K)
    # arms
    if pose == "point":
        s += tube(cx - 52, t + 30, cx - 82, t + 125, skin, 18)
        s += tube(cx + 52, t + 30, cx + 140, t - 10, skin, 18)
        s += f'<circle cx="{cx+146}" cy="{t-14}" r="15" fill="{skin}" stroke="{K}" stroke-width="{SW}"/>'
        s += f'<circle cx="{cx-84}" cy="{t+132}" r="15" fill="{skin}" stroke="{K}" stroke-width="{SW}"/>'
    elif pose == "worried":
        s += tube(cx - 52, t + 30, cx - 70, t + 95, skin, 18) + tube(cx + 52, t + 30, cx + 70, t + 95, skin, 18)
    else:
        s += tube(cx - 52, t + 30, cx - 78, t + 125, skin, 18) + tube(cx + 52, t + 30, cx + 78, t + 125, skin, 18)
        s += f'<circle cx="{cx-80}" cy="{t+132}" r="15" fill="{skin}" stroke="{K}" stroke-width="{SW}"/>'
        s += f'<circle cx="{cx+80}" cy="{t+132}" r="15" fill="{skin}" stroke="{K}" stroke-width="{SW}"/>'
    # torso (shirt)
    s += path(f"M{cx-58},{t+160} L{cx-62},{t+40} Q{cx-60},{t} {cx-20},{t} L{cx+20},{t} Q{cx+60},{t} {cx+62},{t+40} L{cx+58},{t+160} Z", shirt)
    if pose == "worried":  # forearms across the chest, hands clasped (drawn in front of torso)
        s += tube(cx - 70, t + 95, cx - 18, t + 75, skin, 18) + tube(cx + 70, t + 95, cx + 18, t + 75, skin, 18)
        s += f'<circle cx="{cx-12}" cy="{t+73}" r="15" fill="{skin}" stroke="{K}" stroke-width="{SW}"/>'
        s += f'<circle cx="{cx+12}" cy="{t+73}" r="15" fill="{skin}" stroke="{K}" stroke-width="{SW}"/>'
    return s


def mouth(cx, y, kind, w=34):
    if kind == "neutral":
        return line(f"M{cx-w/2},{y} q{w/2},8 {w},0")
    if kind == "happy":
        return path(f"M{cx-w*0.7},{y-6} q{w*0.7},{w*1.1} {w*1.4},0 z", "#7A2230")
    if kind == "worried":
        return line(f"M{cx-w/2},{y+8} q{w/4},-12 {w/2},-4 t{w/2},-2")
    return ""


# ---------- Option A: "Nib" — squircle head, straight-cut fringe slab, capsule eyes, cheek dots ----------
def opt_a(cx, expr, pose):
    skin, hair, shirt, pants, cheek = "#F2B98C", "#24385B", "#2FB39A", "#3B3B48", "#F0786A"
    hy = 150  # head top
    s = body(cx, hy + 205, shirt, skin, pants, pose if pose != "neutral" else ("worried" if expr == "worried" else "neutral"))
    # neck
    s += tube(cx, hy + 190, cx, hy + 210, skin, 22)
    # ears
    s += f'<ellipse cx="{cx-98}" cy="{hy+118}" rx="16" ry="22" fill="{skin}" stroke="{K}" stroke-width="{SW}"/>'
    s += f'<ellipse cx="{cx+98}" cy="{hy+118}" rx="16" ry="22" fill="{skin}" stroke="{K}" stroke-width="{SW}"/>'
    # squircle head 190 x 200
    s += f'<rect x="{cx-95}" y="{hy}" width="190" height="200" rx="62" ry="62" fill="{skin}" stroke="{K}" stroke-width="{SW}"/>'
    # hair slab: flat top + dead-straight fringe at 38% of head height, short sides
    s += path(f"M{cx-101},{hy+82} L{cx-101},{hy+48} Q{cx-101},{hy-12} {cx-40},{hy-12} L{cx+40},{hy-12} Q{cx+101},{hy-12} {cx+101},{hy+48} L{cx+101},{hy+82} L{cx+80},{hy+82} L{cx+80},{hy+70} L{cx-80},{hy+70} L{cx-80},{hy+82} Z", hair)
    # eyes: solid vertical capsules (no sclera)
    ey = hy + 112
    if expr == "happy":
        s += line(f"M{cx-52},{ey+4} q14,-18 28,0", 8) + line(f"M{cx+24},{ey+4} q14,-18 28,0", 8)
    else:
        s += f'<rect x="{cx-45}" y="{ey-17}" width="15" height="32" rx="7.5" fill="{K}"/>'
        s += f'<rect x="{cx+30}" y="{ey-17}" width="15" height="32" rx="7.5" fill="{K}"/>'
    if expr == "worried":
        s += line(f"M{cx-56},{ey-30} l26,-8", 6) + line(f"M{cx+56},{ey-30} l-26,-8", 6)
    # signature: cheek dots
    s += f'<circle cx="{cx-62}" cy="{ey+34}" r="13" fill="{cheek}"/><circle cx="{cx+62}" cy="{ey+34}" r="13" fill="{cheek}"/>'
    s += mouth(cx, ey + 50, expr)
    return s


# ---------- Option B: "Ozzy" — wide horizontal bean head, three-spike crest, heavy-lidded eyes, headphones ----------
def opt_b(cx, expr, pose):
    skin, hair, shirt, pants, phones = "#C98A5E", "#E2621B", "#5B4FC4", "#2E3A3F", "#1FA4D8"
    hy = 165
    s = body(cx, hy + 190, shirt, skin, pants, pose if pose != "neutral" else ("worried" if expr == "worried" else "neutral"))
    s += tube(cx, hy + 165, cx, hy + 195, skin, 22)
    # signature: headphones resting around the neck
    s += line(f"M{cx-70},{hy+188} Q{cx},{hy+250} {cx+70},{hy+188}", 14)
    s += f'<path d="M{cx-70},{hy+188} Q{cx},{hy+250} {cx+70},{hy+188}" fill="none" stroke="{phones}" stroke-width="6"/>'
    s += f'<rect x="{cx-98}" y="{hy+170}" width="38" height="46" rx="14" fill="{phones}" stroke="{K}" stroke-width="{SW}"/>'
    s += f'<rect x="{cx+60}" y="{hy+170}" width="38" height="46" rx="14" fill="{phones}" stroke="{K}" stroke-width="{SW}"/>'
    # crest: three tall spikes (drawn behind head)
    s += path(f"M{cx-70},{hy+40} L{cx-62},{hy-55} L{cx-25},{hy+5} L{cx+5},{hy-75} L{cx+30},{hy+5} L{cx+72},{hy-48} L{cx+78},{hy+40} Z", hair)
    # wide bean head 250 x 175
    s += f'<ellipse cx="{cx}" cy="{hy+85}" rx="125" ry="88" fill="{skin}" stroke="{K}" stroke-width="{SW}"/>'
    # eyes: white circles, dot pupils, flat heavy lids (top third filled with skin + lid line)
    ey = hy + 82
    for ex in (cx - 48, cx + 48):
        if expr == "happy":
            s += line(f"M{ex-20},{ey+6} q20,-24 40,0", 8)
            continue
        s += f'<circle cx="{ex}" cy="{ey}" r="25" fill="#FFFFFF" stroke="{K}" stroke-width="{SW-1}"/>'
        s += f'<circle cx="{ex+3}" cy="{ey+7}" r="9" fill="{K}"/>'
        lid = -4 if expr == "neutral" else -14
        s += f'<path d="M{ex-27},{ey+lid} A27,27 0 0 1 {ex+27},{ey+lid} Z" fill="{skin}" stroke="{K}" stroke-width="{SW-1}"/>'
        if expr == "worried":
            s += line(f"M{ex-24},{ey-30} l44,-12", 6) if ex < cx else line(f"M{ex+24},{ey-30} l-44,-12", 6)
    s += mouth(cx, ey + 52, expr, 40)
    return s


# ---------- Option C: "Pebble" — gumdrop head (narrow top, wide jaw), beanie with pompom, dot eyes + brows, striped scarf ----------
def opt_c(cx, expr, pose):
    skin, beanie, cuff, shirt, pants = "#FBE3C8", "#E5484D", "#B8323A", "#F2EFE6", "#4A6FA5"
    s1, s2 = "#F4B400", "#2C7DA0"
    hy = 140
    s = body(cx, hy + 220, shirt, skin, pants, pose if pose != "neutral" else ("worried" if expr == "worried" else "neutral"))
    # gumdrop head: narrow crown, wide rounded jaw (210 wide at jaw, 130 at crown)
    s += path(f"M{cx-65},{hy+40} Q{cx-110},{hy+120} {cx-104},{hy+175} Q{cx-96},{hy+225} {cx},{hy+228} Q{cx+96},{hy+225} {cx+104},{hy+175} Q{cx+110},{hy+120} {cx+65},{hy+40} Z", skin)
    # beanie (hair is fully covered): dome + cuff + pompom
    s += f'<circle cx="{cx}" cy="{hy-52}" r="22" fill="{beanie}" stroke="{K}" stroke-width="{SW}"/>'
    s += path(f"M{cx-78},{hy+45} Q{cx-80},{hy-40} {cx},{hy-40} Q{cx+80},{hy-40} {cx+78},{hy+45} Z", beanie)
    s += line(f"M{cx-30},{hy-20} l0,55 M{cx},{hy-30} l0,65 M{cx+30},{hy-20} l0,55", 4)
    s += f'<rect x="{cx-86}" y="{hy+30}" width="172" height="34" rx="12" fill="{cuff}" stroke="{K}" stroke-width="{SW}"/>'
    # eyes: small solid dots + thick brows
    ey = hy + 125
    if expr == "happy":
        s += line(f"M{cx-48},{ey+4} q12,-16 24,0", 8) + line(f"M{cx+24},{ey+4} q12,-16 24,0", 8)
    else:
        s += f'<circle cx="{cx-36}" cy="{ey}" r="9" fill="{K}"/><circle cx="{cx+36}" cy="{ey}" r="9" fill="{K}"/>'
    if expr == "worried":
        s += line(f"M{cx-54},{ey-22} l30,-10", 8) + line(f"M{cx+54},{ey-22} l-30,-10", 8)
    else:
        s += line(f"M{cx-52},{ey-26} l28,0", 8) + line(f"M{cx+52},{ey-26} l-28,0", 8)
    s += mouth(cx, ey + 46, expr, 30)
    # signature: striped scarf, wraps neck + one tail hanging
    sc = path(f"M{cx-80},{hy+218} Q{cx},{hy+250} {cx+80},{hy+218} L{cx+84},{hy+248} Q{cx},{hy+282} {cx-84},{hy+248} Z", s1)
    tail = path(f"M{cx+30},{hy+258} L{cx+70},{hy+258} L{cx+66},{hy+350} L{cx+34},{hy+350} Z", s1)
    stripes = (f'<path d="M{cx-40},{hy+232} l-2,34 M{cx},{hy+238} l0,34 M{cx+40},{hy+232} l2,34" stroke="{s2}" stroke-width="12"/>'
               f'<path d="M{cx+33},{hy+290} h35 M{cx+34},{hy+322} h33" stroke="{s2}" stroke-width="12"/>')
    s += tail + sc + stripes
    return s


OPTIONS = [("A", "Nib", opt_a), ("B", "Ozzy", opt_b), ("C", "Pebble", opt_c)]


def render_option(letter, name, fn):
    W, H = 1600, 760
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
             f'<rect width="{W}" height="{H}" fill="#F3F1EA"/>']
    labels = [("neutral", "neutral"), ("happy", "talking / happy"), ("worried", "worried"), ("neutral|point", "pointing")]
    for i, (key, lab) in enumerate(labels):
        cx = 200 + i * 340
        expr, pose = (key.split("|") + ["neutral"])[:2]
        parts.append(f"<g>{fn(cx, expr, pose)}</g>")
        parts.append(f'<text x="{cx}" y="{H-20}" font-family="Nunito, sans-serif" font-size="26" text-anchor="middle" fill="#333">{lab}</text>')
    parts.append(f'<text x="30" y="50" font-family="Nunito, sans-serif" font-size="38" font-weight="700" fill="#111">Option {letter}: "{name}"</text>')
    parts.append("</svg>")
    svg = "".join(parts)
    open(f"{OUT}/option_{letter}.svg", "w").write(svg)
    cairosvg.svg2png(bytestring=svg.encode(), write_to=f"{OUT}/option_{letter}.png")
    # silhouette
    sil = svg.replace('fill="#', 'fill="#').replace("<rect width", "<rect data-bg='1' width")
    return svg


if __name__ == "__main__":
    import os
    os.makedirs(OUT, exist_ok=True)
    for o in OPTIONS:
        render_option(*o)
    print("ok")
