"""Tag regions with facts the cards refer to without naming places.

Usage:  python tools/region_tags.py [--debug]
Reads:  site/img/board.jpg, data/regions.json
Writes: data/regions.json and site/data/regions.json with
          coastal: true   region borders the large sea on the west of the board (rulebook p.10)
          east_edge: true region touches the eastern edge of the map
        --debug writes scratch/coastal_check.jpg

Coastal: the sea is the blue area connected to the board's west side (inland lakes such as the
Sea of Rhûn and Nurnen are separate blue areas, so they do not count). A region is coastal when a
thin band just outside its traced outline contains enough of that sea.
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import color

ROOT = pathlib.Path(__file__).resolve().parent.parent
BAND = 10          # px outside the outline that are checked for sea
MIN_SEA = 60       # sea pixels in that band needed to call the region coastal
MAP_RIGHT = 1660   # x of the map's eastern edge (the political track and decks lie beyond)


def main():
    data = json.loads((ROOT / "data" / "regions.json").read_text(encoding="utf-8"))
    rgb = np.asarray(Image.open(ROOT / "site" / "img" / "board.jpg").convert("RGB"), float) / 255
    H, W = rgb.shape[:2]
    hsv = color.rgb2hsv(rgb)
    hue = hsv[..., 0] * 360
    sea = (hue > 185) & (hue < 235) & (hsv[..., 1] > 0.22) & (hsv[..., 2] > 0.3)
    sea = ndi.binary_opening(sea, iterations=2)
    lab, _ = ndi.label(sea)
    # the main sea: the blue component(s) with most pixels in the open water west of the map (x 300-600, y 450-800)
    probe = lab[450:800, 300:600]
    ids, counts = np.unique(probe[probe > 0], return_counts=True)
    main = np.isin(lab, ids[counts > 2000])
    coastal = []
    for r in data["regions"]:
        poly = r.get("polygon_coarse") and r["polygon"] or r["polygon"]
        im = Image.new("L", (W, H), 0)
        ImageDraw.Draw(im).polygon([tuple(p) for p in r["polygon"]], fill=1)
        m = np.asarray(im, bool)
        ys, xs = np.nonzero(m)
        y0, y1, x0, x1 = max(0, ys.min() - BAND), min(H, ys.max() + BAND), max(0, xs.min() - BAND), min(W, xs.max() + BAND)
        sub = m[y0:y1, x0:x1]
        band = ndi.binary_dilation(sub, iterations=BAND) & ~sub
        n = int((band & main[y0:y1, x0:x1]).sum())
        r["coastal"] = n >= MIN_SEA
        r["east_edge"] = max(p[0] for p in r["polygon"]) >= MAP_RIGHT
        # Khand runs under the Shadow deck boxes to the board edge, so its visible outline stops short
        if r["name"] == "Khand":
            r["east_edge"] = True
        if r["coastal"]:
            coastal.append(r["name"])
    print("coastal:", sorted(coastal))
    print("east edge:", sorted(r["name"] for r in data["regions"] if r["east_edge"]))
    txt = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    for p in (ROOT / "data" / "regions.json", ROOT / "site" / "data" / "regions.json"):
        p.write_text(txt, encoding="utf-8")
    if "--debug" in sys.argv:
        out = Image.open(ROOT / "site" / "img" / "board.jpg").convert("RGB")
        d = ImageDraw.Draw(out)
        for r in data["regions"]:
            if r["coastal"] or r["east_edge"]:
                d.line([tuple(p) for p in r["polygon"]] + [tuple(r["polygon"][0])], fill=(255, 0, 255) if r["coastal"] else (0, 255, 0), width=4)
        (ROOT / "scratch").mkdir(exist_ok=True)
        out.save(ROOT / "scratch" / "coastal_check.jpg", quality=80)


if __name__ == "__main__":
    main()
