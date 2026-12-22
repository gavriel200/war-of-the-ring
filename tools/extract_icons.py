"""Extract the game's real artwork from the rulebook for use in the site.

Usage:  python tools/extract_icons.py
Reads:  WOTR001-Rulebook-EN-v24_1-web.pdf
Writes: site/data/dice_icons.json   Action-die icons (p.19) as SVG path data, converted from the PDF's vector art
        site/img/fig/*.png          photos of every miniature type (p.7), transparent background
        site/img/counter/*.png      Nation Political counters, front (active) and back (passive) (p.35)
        site/img/tile/*.png         Hunt tiles (p.6)
"""
import io
import json
import pathlib

import pymupdf
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
PDF = ROOT / "WOTR001-Rulebook-EN-v24_1-web.pdf"
OUT = ROOT / "site"

# p.19 "Action dice icons": column centres (PDF points) and the label under each icon
DICE_COLS = [("character", 93), ("army", 174), ("muster", 256), ("event", 339), ("musterarmy", 422), ("special", 503)]
DICE_ROWS = [("fp", 172, 224), ("sh", 266, 317)]

# p.7 plastic figures (zero-based page 6): xref -> file name
FIGS = {
    415: "saruman", 418: "witchking", 445: "mouth", 1105: "nazgul",
    484: "isengard-regular", 1101: "isengard-elite", 487: "sauron-regular", 490: "sauron-elite",
    493: "southrons-regular", 496: "southrons-elite",
    1096: "ringbearers", 421: "gollum", 424: "boromir", 1095: "gandalf", 427: "gimli", 430: "legolas",
    433: "meriadoc", 436: "peregrin", 439: "strider",
    442: "dwarves-regular", 448: "dwarves-elite", 451: "dwarves-leader",
    454: "elves-regular", 457: "elves-elite", 460: "elves-leader",
    463: "gondor-regular", 466: "gondor-elite", 469: "gondor-leader",
    1099: "north-regular", 472: "north-elite", 475: "north-leader",
    478: "rohan-regular", 481: "rohan-elite", 1092: "rohan-leader",
}
# p.35 political counters (zero-based page 34)
COUNTERS = {1156: "dwarves-active", 1153: "dwarves-passive", 886: "gondor-active", 1202: "gondor-passive",
            889: "north-active", 1185: "north-passive", 892: "rohan-active", 1184: "rohan-passive",
            1187: "elves-active", 1198: "isengard-active", 1189: "sauron-active", 1137: "southrons-active"}
# p.6 counter summary (zero-based page 5)
TILES = {279: "standard", 282: "fellowship-special", 291: "shadow-special", 300: "back"}


def pil(doc, xref):
    pix = pymupdf.Pixmap(doc, xref)
    if pix.n - pix.alpha > 3:
        pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
    im = Image.open(io.BytesIO(pix.tobytes("png")))
    # images with a soft mask keep their transparency
    smask = doc.xref_get_key(xref, "SMask")
    if smask[0] == "xref":
        m = pymupdf.Pixmap(doc, int(smask[1].split()[0]))
        mask = Image.open(io.BytesIO(m.tobytes("png"))).convert("L").resize(im.size)
        im = im.convert("RGB")
        im.putalpha(mask)
    return im


def path_d(drawing):
    d = []
    for it in drawing["items"]:
        op = it[0]
        if op == "l":
            d.append(f"M{it[1].x:.2f} {it[1].y:.2f}L{it[2].x:.2f} {it[2].y:.2f}")
        elif op == "c":
            d.append(f"M{it[1].x:.2f} {it[1].y:.2f}C{it[2].x:.2f} {it[2].y:.2f} {it[3].x:.2f} {it[3].y:.2f} {it[4].x:.2f} {it[4].y:.2f}")
        elif op == "re":
            r = it[1]
            d.append(f"M{r.x0:.2f} {r.y0:.2f}H{r.x1:.2f}V{r.y1:.2f}H{r.x0:.2f}Z")
        elif op == "qu":
            q = it[1]
            d.append(f"M{q.ul.x:.2f} {q.ul.y:.2f}L{q.ur.x:.2f} {q.ur.y:.2f}L{q.lr.x:.2f} {q.lr.y:.2f}L{q.ll.x:.2f} {q.ll.y:.2f}Z")
    # join consecutive segments into continuous subpaths (drop redundant M when it repeats the pen position)
    out, pen = [], None
    for seg in d:
        start = seg[1:seg.index("L" if "L" in seg[:20] else ("C" if "C" in seg[:20] else "H"))] if seg[0] == "M" else None
        if start and pen == start:
            seg = seg[len("M" + start):]
        out.append(seg)
        tail = seg.replace("Z", "").split()
        pen = None if seg.endswith("Z") else (tail[-2].lstrip("LCHV") + " " + tail[-1]) if len(tail) >= 2 else None
    return "".join(out)


def dice_icons(doc):
    page = doc[18]
    draws = page.get_drawings()
    icons = {}
    for side, y0, y1 in DICE_ROWS:
        for name, cx in DICE_COLS:
            box = pymupdf.Rect(cx - 30, y0, cx + 30, y1)
            parts = [dr for dr in draws if box.contains(dr["rect"]) and dr["rect"].width < 58]
            if not parts:
                continue
            u = pymupdf.Rect(parts[0]["rect"])
            for dr in parts[1:]:
                u |= dr["rect"]
            paths = []
            for dr in parts:
                if dr.get("fill") is None:
                    continue
                paths.append({"d": path_d(dr), "evenodd": bool(dr.get("even_odd")),
                              "fill": "#%02x%02x%02x" % tuple(int(c * 255) for c in dr["fill"])})
            pad = 0.6
            icons[f"{side}-{name}"] = {"viewBox": f"{u.x0 - pad:.2f} {u.y0 - pad:.2f} {u.width + 2 * pad:.2f} {u.height + 2 * pad:.2f}", "paths": paths}
    return icons


def main():
    doc = pymupdf.open(PDF)
    icons = dice_icons(doc)
    (OUT / "data" / "dice_icons.json").write_text(json.dumps(icons), encoding="utf-8")
    print("dice icons:", sorted(icons))
    for folder, table, maxh in (("fig", FIGS, 260), ("counter", COUNTERS, 160), ("tile", TILES, 160)):
        (OUT / "img" / folder).mkdir(parents=True, exist_ok=True)
        for xref, name in table.items():
            im = pil(doc, xref)
            if im.height > maxh:
                im = im.resize((round(im.width * maxh / im.height), maxh), Image.LANCZOS)
            im.save(OUT / "img" / folder / f"{name}.png", optimize=True)
        print(folder, len(table), "images")


if __name__ == "__main__":
    main()
