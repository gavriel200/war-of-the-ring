"""Assemble the publishable site.

Usage:  python tools/build_site.py
Reads:  site/index.html, site/styles.css, site/app.js, site/data/*.json, site/img/*
Writes: dist/   the page as an HTML fragment (for the Claude artifact host, which adds <!doctype>, <head>, <body>)
        pages/  the same site as a complete HTML document, for GitHub Pages (deployed by tools/deploy_pages.sh)

CSS and JS are inlined; data and images stay beside the page and are fetched by relative URL.
"""
import json
import pathlib
import re
import shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"


def fill(out: pathlib.Path, html: str):
    # clear contents rather than the folder itself (a local preview server may hold it open on Windows)
    out.mkdir(exist_ok=True)
    for p in out.iterdir():
        shutil.rmtree(p) if p.is_dir() else p.unlink()
    (out / "data").mkdir()
    shutil.copytree(SITE / "img", out / "img")
    for f in (SITE / "data").glob("*.json"):
        data = json.loads(f.read_text(encoding="utf-8"))
        if f.name == "regions.json":  # the page only needs the traced outline
            for r in data["regions"]:
                r.pop("polygon_coarse", None)
        (out / "data" / f.name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (out / "index.html").write_text(html, encoding="utf-8")


def full_document(fragment: str) -> str:
    """Wrap the fragment the way the artifact host does: head gets the metadata, styles and fonts."""
    head_end = fragment.index("</style>") + len("</style>")
    head, body = fragment[:head_end], fragment[head_end:]
    return ("<!doctype html>\n<html lang=\"en\">\n<head>\n"
            "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n"
            "<meta name=\"description\" content=\"A fan usability redesign of War of the Ring 2E: all 110 cards, a map finder, step-by-step setup and the Political Track.\">\n"
            + head + "\n</head>\n<body>\n" + body.strip() + "\n</body>\n</html>\n")


def main():
    html = (SITE / "index.html").read_text(encoding="utf-8")
    css = (SITE / "styles.css").read_text(encoding="utf-8")
    js = (SITE / "app.js").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="styles.css">', f"<style>\n{css}</style>")
    html = html.replace('<script src="app.js"></script>', f"<script>\n{js}</script>")
    assert "styles.css" not in html and 'src="app.js"' not in html, "inlining failed"
    fill(ROOT / "dist", html)
    page = full_document(html)
    assert re.match(r"<!doctype html>", page) and page.count("<body>") == 1
    fill(ROOT / "pages", page)
    (ROOT / "pages" / ".nojekyll").write_text("", encoding="utf-8")
    print(f"dist/index.html {len(html) // 1024} KB · pages/index.html {len(page) // 1024} KB")


if __name__ == "__main__":
    main()
