"""Build site/data/regions.json: every region with nation, settlement, setup, adjacency,
polygon and a map grid reference, all in the pixel space of site/img/board.jpg.

Usage:  python tools/build_regions.py [--debug]
Reads:  third_party/johnchampaign/map.json             (MIT; rulebook-checked nations/settlements/setup/adjacency)
        third_party/johnchampaign/region-geometry.json (polygons in a 1920x1324 reference image)
Writes: site/data/regions.json, data/regions.json
        --debug also writes scratch/overlay_check.jpg to eyeball polygon alignment

The vendored polygons live in another image's pixel space, so we fit a per-axis linear
transform (scale + offset) from polygon centroids to label positions read by hand off
our board.jpg (ANCHORS below). Hand anchors are also used as the label/pin point, since
they sit exactly on the printed region name.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
TP = ROOT / "third_party" / "johnchampaign"

BOARD_W, BOARD_H = 1778, 1229
# Map grid: columns A-N, rows 1-10 over the full board image. Printed along the board edge
# in the redesign, so "Erech (G7)" is findable in seconds.
GRID_COLS, GRID_ROWS = 14, 10

# Label positions (centre of the printed name) on board.jpg, read from zoomed tiles.
ANCHORS = {
    "North Ered Luin": (448, 135), "Ered Luin": (427, 225), "Forlindon": (315, 227), "Grey Havens": (414, 335),
    "Tower Hills": (485, 318), "The Shire": (555, 300), "Harlindon": (318, 380), "South Ered Luin": (528, 393),
    "Evendim": (538, 155), "Arnor": (584, 90), "Angmar": (660, 65), "Mount Gram": (779, 60),
    "Mount Gundabad": (865, 100), "Ettenmoors": (750, 135), "North Downs": (643, 168), "Bree": (685, 222),
    "Weather Hills": (768, 213), "Buckland": (630, 257), "Trollshaws": (823, 245), "Rivendell": (909, 215),
    "Eagles' Eyrie": (990, 155), "Goblin's Gate": (989, 241), "High Pass": (908, 260), "Old Ford": (1035, 275),
    "Fords of Bruinen": (870, 292), "Carrock": (1078, 200), "Western Mirkwood": (1140, 210),
    "Woodland Realm": (1216, 255), "Rhosgobel": (1100, 290), "Old Forest Road": (1210, 293), "Old Forest": (650, 347),
    "South Downs": (764, 331), "Gladden Fields": (1036, 322), "Moria": (937, 382), "Dimrill Dale": (1028, 381),
    "North Anduin Vale": (1110, 372), "Narrows of the Forest": (1180, 335), "Hollin": (843, 396), "Cardolan": (665, 420),
    "Northern Mirkwood": (1135, 125), "Withered Heath": (1225, 125), "Erebor": (1320, 155), "Iron Hills": (1424, 143),
    "Dale": (1300, 270), "Vale of the Carnen": (1404, 290), "North Rhun": (1510, 355), "East Rhun": (1620, 320),
    "Northern Rhovanion": (1302, 353), "Vale of the Celduin": (1404, 362), "Eastern Mirkwood": (1238, 362),
    "Northern Dorwinion": (1438, 428), "Minhiriath": (558, 516), "North Dunland": (821, 497), "Tharbad": (705, 533),
    "South Dunland": (814, 575), "Lorien": (993, 470), "Dol Guldur": (1158, 482), "South Anduin Vale": (1085, 447),
    "Parth Celebrant": (1025, 527), "Western Brown Lands": (1168, 548), "Fangorn": (958, 573), "Enedwaith": (643, 652),
    "Gap of Rohan": (743, 669), "Orthanc": (827, 677), "Eastemnet": (1075, 623), "Western Emyn Muil": (1175, 642),
    "Fords of Isen": (920, 703), "Westemnet": (1005, 703), "Folde": (1085, 743), "Druwaith Iaur": (667, 763),
    "Helm's Deep": (895, 783), "Edoras": (1032, 783), "Druadan Forest": (1150, 750), "Erech": (918, 845),
    "Southern Mirkwood": (1241, 450), "Southern Rhovanion": (1340, 448), "Eastern Brown Lands": (1267, 540),
    "Noman-lands": (1360, 555), "Southern Dorwinion": (1440, 533), "South Rhun": (1580, 595),
    "Eastern Emyn Muil": (1290, 615), "Dagorlad": (1390, 657), "Ash Mountains": (1482, 650),
    "Dead Marshes": (1230, 714), "North Ithilien": (1292, 768), "Morannon": (1388, 783), "Barad-dur": (1525, 778),
    "Andrast": (612, 895), "Anfalas": (778, 883), "Lamedon": (1040, 890), "Minas Tirith": (1175, 875),
    "Lossarnach": (1130, 925), "Dol Amroth": (966, 972), "Pelargir": (1100, 1013), "West Harondor": (1165, 1080),
    "Umbar": (1022, 1205), "Near Harad": (1236, 1205), "Osgiliath": (1245, 858), "Minas Morgul": (1370, 882),
    "South Ithilien": (1290, 930), "Gorgoroth": (1455, 915), "Nurn": (1450, 985), "East Harondor": (1282, 1055),
    "Khand": (1446, 1050), "Far Harad": (1440, 1130),
}


def norm(s: str) -> str:
    import unicodedata
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return "".join(ch for ch in s if ch.isalnum())


def centroid(poly):
    a = cx = cy = 0.0
    for i in range(len(poly)):
        x0, y0 = poly[i]
        x1, y1 = poly[(i + 1) % len(poly)]
        f = x0 * y1 - x1 * y0
        a += f
        cx += (x0 + x1) * f
        cy += (y0 + y1) * f
    if abs(a) < 1e-9:
        return sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly)
    return cx / (3 * a), cy / (3 * a)


def fit(xs, ys):
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    k = sxy / sxx
    return k, my - k * mx


def grid_ref(x, y):
    col = min(GRID_COLS - 1, int(x / (BOARD_W / GRID_COLS)))
    row = min(GRID_ROWS - 1, int(y / (BOARD_H / GRID_ROWS)))
    return f"{chr(65 + col)}{row + 1}"


def main():
    m = json.loads((TP / "map.json").read_text(encoding="utf-8"))
    g = json.loads((TP / "region-geometry.json").read_text(encoding="utf-8"))["territories"]
    anchors = {norm(k): v for k, v in ANCHORS.items()}

    pairs = []
    for rid, r in m["regions"].items():
        a = anchors.get(norm(r["name"]))
        if a and rid in g:
            pairs.append((centroid(g[rid]["polygon"]), a))
    kx, bx = fit([p[0][0] for p in pairs], [p[1][0] for p in pairs])
    ky, by = fit([p[0][1] for p in pairs], [p[1][1] for p in pairs])
    resid = sorted(((abs(kx * c[0] + bx - a[0]) + abs(ky * c[1] + by - a[1])), n) for (c, a), n in zip(pairs, range(len(pairs))))
    print(f"fit on {len(pairs)} anchors: x' = {kx:.4f}x + {bx:.1f}, y' = {ky:.4f}y + {by:.1f}; median |resid| {resid[len(resid)//2][0]:.1f}px")

    out = []
    missing = []
    for rid, r in m["regions"].items():
        poly = [[round(kx * x + bx, 1), round(ky * y + by, 1)] for x, y in g.get(rid, {}).get("polygon", [])]
        a = anchors.get(norm(r["name"]))
        if not a:
            missing.append(r["name"])
            c = centroid(poly) if poly else (0, 0)
            a = (round(c[0]), round(c[1]))
        out.append({
            "id": rid, "name": r["name"], "nation": r.get("nation"), "settlement": r.get("settlement"),
            "vp": r.get("vp", 0), "setup": r.get("setup"), "adjacency": r.get("adjacency", []),
            "x": a[0], "y": a[1], "grid": grid_ref(*a), "polygon": poly,
        })
    out.sort(key=lambda r: r["name"])
    payload = {"board": {"width": BOARD_W, "height": BOARD_H, "cols": GRID_COLS, "rows": GRID_ROWS},
               "nations": m["nations"], "regions": out}
    txt = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    for p in (ROOT / "site" / "data" / "regions.json", ROOT / "data" / "regions.json"):
        p.write_text(txt, encoding="utf-8")
    print(len(out), "regions; label from polygon centroid (no hand anchor):", missing)

    if "--debug" in sys.argv:
        from PIL import Image, ImageDraw
        im = Image.open(ROOT / "site" / "img" / "board.jpg").convert("RGB")
        d = ImageDraw.Draw(im)
        for r in out:
            if r["polygon"]:
                d.polygon([tuple(p) for p in r["polygon"]], outline=(255, 0, 255))
            d.ellipse((r["x"] - 4, r["y"] - 4, r["x"] + 4, r["y"] + 4), fill=(255, 0, 0))
        (ROOT / "scratch").mkdir(exist_ok=True)
        im.save(ROOT / "scratch" / "overlay_check.jpg", quality=80)


if __name__ == "__main__":
    main()
