"""Render the print layouts to PDF with a headless Chromium browser (Edge or Chrome).

Usage:  python tools/build_site.py && python tools/make_pdfs.py
Reads:  pages/print-cards.html, pages/print-setup.html (served locally so the page can fetch its data)
Writes: pages/pdf/ and dist/pdf/
          war-of-the-ring-cards-a4.pdf   all 110 cards, 6 per A4 page at 67 x 120 mm, with crop marks
          war-of-the-ring-setup-a4.pdf   army setup sheet, one A4 landscape page per player, in the kit's order
"""
import functools
import http.server
import os
import pathlib
import shutil
import subprocess
import threading
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = ROOT / "pages"
JOBS = [("print-cards.html", "war-of-the-ring-cards-a4.pdf"), ("print-setup.html", "war-of-the-ring-setup-a4.pdf"),
        ("print-setup-plain.html", "war-of-the-ring-setup-plain-a4.pdf"), ("print-setup-rulebook.html", "war-of-the-ring-setup-rulebook-a4.pdf"),
        ("print-setup-spread.html", "war-of-the-ring-setup-2-pages-a4.pdf")]
BROWSERS = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
]


def main():
    browser = next((b for b in BROWSERS if os.path.exists(b)), None)
    if not browser:
        raise SystemExit("No Edge or Chrome found; set BROWSERS in tools/make_pdfs.py")
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=str(PAGES))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    port = server.server_address[1]
    out = PAGES / "pdf"
    out.mkdir(exist_ok=True)
    profile = ROOT / "scratch" / "pdfprofile"
    try:
        for page, pdf in JOBS:
            target = out / pdf
            target.unlink(missing_ok=True)
            subprocess.run([browser, "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={profile}",
                            "--no-pdf-header-footer", "--virtual-time-budget=30000", "--run-all-compositor-stages-before-draw",
                            f"--print-to-pdf={target}", f"http://127.0.0.1:{port}/{page}"], check=True, timeout=180)
            # on Windows the launcher can return before the headless browser has written the file
            last = -1
            for _ in range(240):
                size = target.stat().st_size if target.exists() else -1
                if size > 0 and size == last:
                    break
                last = size
                time.sleep(0.5)
            else:
                raise SystemExit(f"{pdf} was not written")
            print(f"{pdf}  {target.stat().st_size // 1024} KB")
    finally:
        server.shutdown()
    shutil.copytree(out, ROOT / "dist" / "pdf", dirs_exist_ok=True)


if __name__ == "__main__":
    main()
