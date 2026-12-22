"""Assemble the publishable site in dist/.

Usage:  python tools/build_site.py
Reads:  site/index.html, site/styles.css, site/app.js, site/data/*.json, site/img/*
Writes: dist/index.html (styles and script inlined), dist/data/, dist/img/

The artifact host only serves scripts from a few CDNs, so the page's own CSS and JS are inlined;
data and images stay beside the page and are fetched by relative URL.
"""
import json
import pathlib
import shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE, DIST = ROOT / "site", ROOT / "dist"


def main():
    html = (SITE / "index.html").read_text(encoding="utf-8")
    css = (SITE / "styles.css").read_text(encoding="utf-8")
    js = (SITE / "app.js").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="styles.css">', f"<style>\n{css}</style>")
    html = html.replace('<script src="app.js"></script>', f"<script>\n{js}</script>")
    assert "styles.css" not in html and 'src="app.js"' not in html, "inlining failed"
    # clear contents rather than the folder itself (a local preview server may hold dist/ open on Windows)
    DIST.mkdir(exist_ok=True)
    for p in DIST.iterdir():
        shutil.rmtree(p) if p.is_dir() else p.unlink()
    (DIST / "data").mkdir()
    shutil.copytree(SITE / "img", DIST / "img")
    for f in (SITE / "data").glob("*.json"):
        data = json.loads(f.read_text(encoding="utf-8"))
        if f.name == "regions.json":  # the page only needs the traced outline
            for r in data["regions"]:
                r.pop("polygon_coarse", None)
        (DIST / "data" / f.name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (DIST / "index.html").write_text(html, encoding="utf-8")
    for p in sorted(DIST.rglob("*")):
        if p.is_file():
            print(f"{p.relative_to(DIST)}  {p.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
