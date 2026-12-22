"""Pull the clean board art and the 'before' reference crops out of the rulebook PDF.

Usage:  python tools/extract_board.py
Reads:  WOTR001-Rulebook-EN-v24_1-web.pdf
Writes: site/img/board.jpg            stitched game board (no setup numbers; those are vector overlays in the PDF)
        site/img/before_setup.jpg     rulebook pages 16-17 as printed (the Army Setup spread)
        site/img/before_political.jpg the Political Track as printed on the board
        site/img/before_events.jpg    rulebook p.23 event card anatomy
"""
import io
import pathlib

import pymupdf
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
RULEBOOK = ROOT / "WOTR001-Rulebook-EN-v24_1-web.pdf"
OUT = ROOT / "site" / "img"
BOARD_LEFT_XREF, BOARD_RIGHT_XREF = 1175, 1177  # the two halves of the board image (pages 12-13 and 16-17)


def pix_to_pil(pix: pymupdf.Pixmap) -> Image.Image:
    if pix.n - pix.alpha > 3:
        pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
    return Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open(RULEBOOK)
    left = pix_to_pil(pymupdf.Pixmap(doc, BOARD_LEFT_XREF))
    right = pix_to_pil(pymupdf.Pixmap(doc, BOARD_RIGHT_XREF))
    board = Image.new("RGB", (left.width + right.width, left.height))
    board.paste(left, (0, 0))
    board.paste(right, (left.width, 0))
    board.save(OUT / "board.jpg", quality=86, optimize=True)
    print("board", board.size)

    # Army Setup spread, as printed (pages 16 + 17, zero-based 15 + 16)
    a = pix_to_pil(doc[15].get_pixmap(dpi=120))
    b = pix_to_pil(doc[16].get_pixmap(dpi=120))
    spread = Image.new("RGB", (a.width + b.width, a.height), "white")
    spread.paste(a, (0, 0))
    spread.paste(b, (a.width, 0))
    w, h = spread.size
    spread = spread.crop((int(w * 0.03), int(h * 0.15), int(w * 0.97), int(h * 0.93)))
    spread.save(OUT / "before_setup.jpg", quality=82, optimize=True)
    print("setup spread", spread.size)

    # Political Track column on the board (right edge)
    board.crop((1668, 410, 1772, 812)).save(OUT / "before_political.jpg", quality=88)

    # Event card anatomy page (p.23)
    p = pix_to_pil(doc[22].get_pixmap(dpi=130))
    w, h = p.size
    p.crop((int(w * 0.07), int(h * 0.3), int(w * 0.93), int(h * 0.62))).save(OUT / "before_events.jpg", quality=84)


if __name__ == "__main__":
    main()
