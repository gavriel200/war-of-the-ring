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
    # one page, two builds: index.html is the finished kit, study.html the before/after design study
    mode = '<meta name="wotr-mode" content="final">'
    assert mode in html, "mode meta missing from site/index.html"
    final, study = html, html.replace(mode, '<meta name="wotr-mode" content="study">')
    study = study.replace("<title>War of the Ring Clarity Kit</title>", "<title>War of the Ring Clarity Kit: Design Study</title>")
    study_doc = full_document(study)
    assert re.match(r"<!doctype html>", study_doc) and study_doc.count("<body>") == 1
    # dist/: index.html stays a fragment for the artifact host; extra pages there must be full documents
    fill(ROOT / "dist", final)
    (ROOT / "dist" / "study.html").write_text(study_doc, encoding="utf-8")
    # pages/: GitHub Pages serves files as-is, so both are full documents
    fill(ROOT / "pages", full_document(final))
    (ROOT / "pages" / "study.html").write_text(study_doc, encoding="utf-8")
    (ROOT / "pages" / ".nojekyll").write_text("", encoding="utf-8")
    print(f"index.html {len(final) // 1024} KB (finished kit) · study.html {len(study_doc) // 1024} KB (design study)")


if __name__ == "__main__":
    main()
