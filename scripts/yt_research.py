"""Public YouTube data for topic research (find-ideas skill; docs/playbook/ideas.md §1-§3). No API key, no login.

  uv run scripts/yt_research.py search "every phobia explained" [--sort views|relevance] [--n 20]
  uv run scripts/yt_research.py channel @EverythingProfessor          median views of the newest ~30 uploads
  uv run scripts/yt_research.py outliers "every phobia explained" [--n 10] [--min 3]
        search results + each channel's median -> multiple (views / channel median), flags >= --min
  uv run scripts/yt_research.py suggest "every type of"             YouTube search autocomplete suggestions

Output is JSON on stdout, with the URL of every page read and the access date, so evidence links can be cited.
Figures are snapshots (views change daily) and labels like "2mo ago" are YouTube's approximations.
"""
import argparse
import json
import re
import statistics
import sys
import time
import urllib.parse
import urllib.request

UA = {"User-Agent": "Mozilla/5.0", "Accept-Language": "en-US,en;q=0.9"}
TODAY = time.strftime("%Y-%m-%d")


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf8", "replace")


def initial_data(html):
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", html, re.S)
    return json.loads(m.group(1)) if m else {}


def views_num(txt):
    m = re.search(r"([\d,.]+)\s*([KMB])?", txt or "")
    if not m:
        return None
    n = float(m.group(1).replace(",", ""))
    return int(n * {"K": 1e3, "M": 1e6, "B": 1e9}.get(m.group(2) or "", 1))


def videos(data):
    out = []

    def walk(o):
        if isinstance(o, dict):
            v = o.get("videoRenderer")
            if v:
                runs = v.get("ownerText", {}).get("runs", [])
                handle = ""
                if runs:
                    handle = runs[0].get("navigationEndpoint", {}).get("browseEndpoint", {}).get("canonicalBaseUrl", "")
                vt = v.get("viewCountText", {})
                vtxt = vt.get("simpleText") or "".join(r["text"] for r in vt.get("runs", []))
                out.append({
                    "title": "".join(r["text"] for r in v["title"]["runs"]),
                    "views": views_num(vtxt), "views_text": vtxt,
                    "channel": "".join(r["text"] for r in runs), "channel_url": handle,
                    "age": v.get("publishedTimeText", {}).get("simpleText", ""),
                    "length": v.get("lengthText", {}).get("simpleText", ""),
                    "url": f"https://www.youtube.com/watch?v={v['videoId']}",
                })
            for x in o.values():
                walk(x)
        elif isinstance(o, list):
            for x in o:
                walk(x)

    walk(data)
    seen, uniq = set(), []
    for v in out:
        if v["url"] not in seen:
            seen.add(v["url"])
            uniq.append(v)
    return uniq


def search(q, sort="views", n=20):
    sp = "&sp=CAM%253D" if sort == "views" else ""
    url = f"https://www.youtube.com/results?search_query={urllib.parse.quote_plus(q)}{sp}"
    return {"query": q, "sort": sort, "source": url, "accessed": TODAY, "results": videos(initial_data(get(url)))[:n]}


def channel(handle):
    handle = handle if handle.startswith("/") or handle.startswith("@") else "@" + handle
    url = f"https://www.youtube.com/{handle.lstrip('/')}/videos"
    html = get(url)
    vs = []

    def walk(o):
        if isinstance(o, dict):
            v = o.get("videoRenderer")
            if v:
                vt = v.get("viewCountText", {})
                vtxt = vt.get("simpleText") or "".join(r["text"] for r in vt.get("runs", []))
                vs.append({"title": "".join(r["text"] for r in v["title"]["runs"]), "views": views_num(vtxt),
                           "age": v.get("publishedTimeText", {}).get("simpleText", "")})
            for x in o.values():
                walk(x)
        elif isinstance(o, list):
            for x in o:
                walk(x)

    def walk_lockups(o):  # 2026 channel pages: lockupViewModel instead of videoRenderer
        if isinstance(o, dict):
            l = o.get("lockupViewModel")
            if l:
                md = l.get("metadata", {}).get("lockupMetadataViewModel", {})
                parts = [p for row in md.get("metadata", {}).get("contentMetadataViewModel", {}).get("metadataRows", [])
                         for p in row.get("metadataParts", [])]
                label = next((p.get("accessibilityLabel", "") for p in parts if "views" in p.get("accessibilityLabel", "")), "")
                m = re.match(r"([\d.,]+)\s*(thousand|million|billion)?", label)
                n = int(float(m.group(1).replace(",", "")) * {"thousand": 1e3, "million": 1e6, "billion": 1e9}.get(m.group(2) or "", 1)) if m else None
                age = next((p["text"]["content"] for p in parts if "ago" in p.get("text", {}).get("content", "")), "")
                vs.append({"title": md.get("title", {}).get("content", ""), "views": n, "age": age})
                return
            for x in o.values():
                walk_lockups(x)
        elif isinstance(o, list):
            for x in o:
                walk_lockups(x)

    data = initial_data(html)
    walk(data)
    if not vs:
        walk_lockups(data)
    subs = re.search(r'"([\d.,]+[KMB]?) subscribers"', html)
    nums = [v["views"] for v in vs if v["views"] is not None]
    return {"channel": handle, "source": url, "accessed": TODAY, "subscribers": subs.group(1) if subs else None,
            "recent_uploads": len(nums), "median_views": int(statistics.median(nums)) if nums else None,
            "newest": vs[:3]}


def outliers(q, n=10, minimum=3.0):
    s = search(q, "views", n)
    cache = {}
    for v in s["results"]:
        h = v["channel_url"]
        if not h:
            continue
        if h not in cache:
            try:
                cache[h] = channel(h)
            except Exception as e:  # a channel page can fail; keep going
                cache[h] = {"error": str(e)}
            time.sleep(0.5)
        med = cache[h].get("median_views")
        v["channel_median"] = med
        v["channel_source"] = cache[h].get("source")
        v["multiple"] = round(v["views"] / med, 1) if med and v["views"] else None
        v["outlier"] = bool(v["multiple"] and v["multiple"] >= minimum)
    s["method"] = f"multiple = views / median views of the channel's newest ~30 uploads; outlier >= {minimum}x (ideas.md §2)"
    return s


def suggest(q):
    url = f"https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q={urllib.parse.quote_plus(q)}"
    data = json.loads(get(url))
    return {"query": q, "source": url, "accessed": TODAY, "suggestions": data[1]}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("search"); a.add_argument("q"); a.add_argument("--sort", default="views"); a.add_argument("--n", type=int, default=20)
    b = sub.add_parser("channel"); b.add_argument("handle")
    c = sub.add_parser("outliers"); c.add_argument("q"); c.add_argument("--n", type=int, default=10); c.add_argument("--min", type=float, default=3.0)
    d = sub.add_parser("suggest"); d.add_argument("q")
    x = ap.parse_args()
    r = {"search": lambda: search(x.q, x.sort, x.n), "channel": lambda: channel(x.handle),
         "outliers": lambda: outliers(x.q, x.n, x.min), "suggest": lambda: suggest(x.q)}[x.cmd]()
    json.dump(r, sys.stdout, indent=1, ensure_ascii=False)
    print()


if __name__ == "__main__":
    main()
