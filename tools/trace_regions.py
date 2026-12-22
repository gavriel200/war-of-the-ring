"""Trace pixel-accurate region outlines from the board art.

Usage:  python tools/trace_regions.py [--debug]
Reads:  site/img/board.jpg, data/regions.json (anchors + coarse polygons from build_regions.py)
Writes: data/regions.json and site/data/regions.json with each region's "polygon" replaced by the traced
        outline (the coarse one is kept as "polygon_coarse"); --debug writes scratch/trace_*.jpg

Method (seeded watershed):
  1. Border-likeness map: printed region borders are thin light-grey lines with dark edges, nation borders are
     saturated coloured lines, impassable borders are black. We score thin bright/dark line structure
     (morphological top-hats), saturated colour and Sobel edges, then smooth lightly.
  2. Markers: a disk at each region's label anchor (read by hand off the board), plus a background marker
     for sea, side panels and anything far from every coarse polygon.
  3. Watershed floods from the markers; basins meet on the printed borders.
  4. Each basin is clipped to its coarse polygon dilated by a safety margin (stops leaks through gaps),
     cleaned, and vectorised to a simplified outline.
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage import color, filters, measure, morphology, segmentation

ROOT = pathlib.Path(__file__).resolve().parent.parent
MARGIN = 140       # px a traced region may extend beyond its coarse polygon (runaway-leak backstop)
FAR = 260          # px beyond every coarse polygon that is treated as off-map
SEED_R = 7         # px radius of the seed disk at each label anchor
CORE = 20          # px the coarse polygon is shrunk to form the interior seed
ICON_R = 24        # px radius of the extra seed over a settlement icon
# Board furniture printed over the map (x0, y0, x1, y1 in board.jpg px): never part of a region.
UI_PANELS = [
    (0, 0, 280, 240), (285, 20, 510, 95), (900, 20, 1505, 95), (1512, 20, 1778, 262),   # top row
    (0, 255, 205, 1015), (0, 1020, 255, 1229), (262, 1135, 755, 1229),                 # left column, hunt box, VP track
    (1668, 410, 1778, 815), (1500, 990, 1778, 1229), (1262, 1135, 1495, 1229),         # political track, decks, rings
    (1762, 0, 1778, 1229), (0, 1214, 1778, 1229),                                       # outer frame
]
SIMPLIFY = 1.2     # px tolerance when vectorising outlines


def raster(poly, shape):
    im = Image.new("L", (shape[1], shape[0]), 0)
    if len(poly) >= 3:
        ImageDraw.Draw(im).polygon([tuple(p) for p in poly], fill=1)
    return np.array(im, bool)


def main():
    debug = "--debug" in sys.argv
    data = json.loads((ROOT / "data" / "regions.json").read_text(encoding="utf-8"))
    regs = data["regions"]
    rgb = np.asarray(Image.open(ROOT / "site" / "img" / "board.jpg").convert("RGB"), float) / 255
    H, W = rgb.shape[:2]
    hsv = color.rgb2hsv(rgb)
    gray = color.rgb2gray(rgb)

    # --- 1. border-likeness ------------------------------------------------------------
    fp = morphology.disk(3)  # top-hat footprint ~ border line width
    bright_lines = morphology.white_tophat(gray, fp)          # thin light lines (normal borders, river banks)
    dark_lines = morphology.black_tophat(gray, fp)            # dark line edges, mountain borders
    sat_lines = np.clip((hsv[..., 1] - 0.45) * 2.2, 0, 1) * (hsv[..., 2] > 0.35)   # nation colours
    # terrain greens/olives are not border colour; suppress saturation inside hue 60-150 deg unless very saturated
    hue = hsv[..., 0] * 360
    sat_lines *= np.where((hue > 55) & (hue < 150) & (hsv[..., 1] < 0.75), 0.25, 1.0)
    edges = filters.sobel(gray)
    B = 2.2 * bright_lines / (bright_lines.max() + 1e-6) + 1.6 * dark_lines / (dark_lines.max() + 1e-6) \
        + 1.0 * sat_lines + 1.4 * edges / (edges.max() + 1e-6)
    B = filters.gaussian(B, sigma=1.0)

    # --- 2. markers ---------------------------------------------------------------------
    coarse = []
    union = np.zeros((H, W), bool)
    for r in regs:
        r["polygon"] = r.get("polygon_coarse", r["polygon"])
        m = raster(r["polygon"], (H, W))
        coarse.append(m)
        union |= m
    markers = np.zeros((H, W), np.int32)
    bg = 1
    far = ndi.distance_transform_edt(~union) > FAR
    sea = (hue > 185) & (hue < 230) & (hsv[..., 1] > 0.28) & (hsv[..., 2] > 0.35)
    sea = morphology.remove_small_objects(ndi.binary_opening(sea, iterations=4), 4000)
    ui = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in UI_PANELS:
        ui[y0:y1, x0:x1] = True
    markers[(far | sea) & ~ui] = bg   # UI panels are masked out of the flood below, not seeded
    # Core seeds: each coarse polygon shrunk inward by CORE px is reliably inside the real region, and is big
    # enough that a seed can't get trapped inside a printed name or settlement icon. Pixels claimed by two
    # cores are dropped.
    claims = np.zeros((H, W), np.int16)
    owner = np.zeros((H, W), np.int16)   # which region's core covers a pixel (0 none, -1 contested)
    cores = []
    for m in coarse:
        ys, xs = np.nonzero(m)
        if not len(ys):
            cores.append(None); continue
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        core = ndi.distance_transform_edt(np.pad(m[y0:y1, x0:x1], 1))[1:-1, 1:-1] > CORE
        cores.append((y0, x0, core))
        claims[y0:y1, x0:x1] += core
    for i, c in enumerate(cores, start=2):
        if c:
            y0, x0, core = c
            sub = markers[y0:y0 + core.shape[0], x0:x0 + core.shape[1]]
            mine = core & (claims[y0:y0 + core.shape[0], x0:x0 + core.shape[1]] == 1)
            sub[mine] = i
            owner[y0:y0 + core.shape[0], x0:x0 + core.shape[1]][mine] = i
    owner[claims > 1] = -1

    def disk_seed(i, cx, cy, rad):
        y0, y1 = max(0, cy - rad), min(H, cy + rad + 1)
        x0, x1 = max(0, cx - rad), min(W, cx + rad + 1)
        yy, xx = np.mgrid[y0:y1, x0:x1]
        d = ((xx - cx) ** 2 + (yy - cy) ** 2 <= rad ** 2) & np.isin(owner[y0:y1, x0:x1], (0, i)) & ~ui[y0:y1, x0:x1]
        markers[y0:y1, x0:x1][d] = i

    for i, r in enumerate(regs, start=2):
        disk_seed(i, r["x"], r["y"], SEED_R)
        if r.get("settlement"):   # settlement icons sit ~30px above the name; seed over the icon so its frame
            disk_seed(i, r["x"], r["y"] - 28, ICON_R)   # can't wall off a pocket

    # --- 3. watershed --------------------------------------------------------------------
    lab = segmentation.watershed(B, markers, mask=~ui)
    if "--debug" in sys.argv:
        np.save(ROOT / "scratch" / "trace_labels.npy", lab)
        np.save(ROOT / "scratch" / "trace_markers.npy", markers)

    # --- 4. clip, clean, vectorise -------------------------------------------------------
    report = []
    for i, r in enumerate(regs, start=2):
        ys, xs = np.nonzero(lab == i)
        if not len(ys):
            report.append((r["name"], 0, 0)); continue
        y0, y1 = max(0, ys.min() - 3), min(H, ys.max() + 4)
        x0, x1 = max(0, xs.min() - 3), min(W, xs.max() + 4)
        m = lab[y0:y1, x0:x1] == i
        cz = coarse[i - 2][y0:y1, x0:x1]
        if cz.any():  # guards: never inside another region's core; never far from our own coarse polygon
            m &= np.isin(owner[y0:y1, x0:x1], (0, i))
            m &= ndi.distance_transform_edt(~cz) <= MARGIN
        m &= ~ui[y0:y1, x0:x1]
        m = ndi.binary_opening(m, iterations=2)
        m = ndi.binary_fill_holes(m)
        cc = measure.label(m)
        if cc.max() == 0:
            report.append((r["name"], 0, 0)); continue
        ay, ax = int(r["y"]) - y0, int(r["x"]) - x0
        k = cc[ay, ax] if 0 <= ay < cc.shape[0] and 0 <= ax < cc.shape[1] and cc[ay, ax] else np.bincount(cc.ravel())[1:].argmax() + 1
        m = cc == k
        area = int(m.sum())
        cont = max(measure.find_contours(np.pad(m, 1).astype(float), 0.5), key=len) - 1
        cont = measure.approximate_polygon(cont, tolerance=SIMPLIFY)
        r["polygon_coarse"] = r["polygon"]
        r["polygon"] = [[round(float(c[1]) + x0, 1), round(float(c[0]) + y0, 1)] for c in cont]
        ca = int(coarse[i - 2].sum())
        report.append((r["name"], area, round(area / ca, 2) if ca else None))

    odd = [x for x in report if not x[2] or x[2] < 0.45 or x[2] > 1.9]
    print(f"traced {len(report)} regions; avg {np.mean([len(r['polygon']) for r in regs]):.0f} points each")
    print("area ratio traced/coarse outside 0.45-1.9 (check these):", odd)
    txt = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    for p in (ROOT / "data" / "regions.json", ROOT / "site" / "data" / "regions.json"):
        p.write_text(txt, encoding="utf-8")

    if debug:
        out = ROOT / "scratch"
        out.mkdir(exist_ok=True)
        Image.fromarray((np.clip(B / np.percentile(B, 99.5), 0, 1) * 255).astype(np.uint8)).save(out / "trace_borders.jpg")
        im = Image.open(ROOT / "site" / "img" / "board.jpg").convert("RGB")
        d = ImageDraw.Draw(im)
        for r in regs:
            d.line([tuple(p) for p in r["polygon"]] + [tuple(r["polygon"][0])], fill=(255, 0, 255), width=2)
        im.save(out / "trace_overlay.jpg", quality=85)


if __name__ == "__main__":
    main()
