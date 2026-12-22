"""Extract every card from the official Card Text Reference PDF into data/cards.json.

Usage:  python tools/extract_cards.py
Reads:  WotR_Card_Text_Reference_Base_Game_v.2025-01-11.pdf
        third_party/johnchampaign/event-cards.json   (Army / Muster / Character type per card)
Writes: data/cards.json and site/data/cards.json

The reference PDF has a reliable font structure, which is what the parser keys on:
  * 4.9pt bold    -> card title (event title, or combat title after the dashed rule)
  * 4.5pt bold    -> precondition ("Play if ..." / "Play on the table ...")
  * 4.5pt italic  -> discard condition for cards that stay on the table
  * a line of '-' -> separator between the event half and the combat half
  * 3.6pt bold    -> "n/24" counters (ignored, cards are numbered by order instead)
"""
import difflib
import json
import pathlib
import re

import pymupdf

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "WotR_Card_Text_Reference_Base_Game_v.2025-01-11.pdf"
TYPES = ROOT / "third_party" / "johnchampaign" / "event-cards.json"

# Typos found in the official reference document (v.2025-01-11). Each is reported in the audit.
TYPO_FIXES = {
    "Mithril Coat and String": "Mithril Coat and Sting",
    "Eleven Rope": "Elven Rope",
    "the deek": "the deck",
    "Gondar": "Gondor",
    "contianing": "containing",
    "Aragom": "Aragorn",
    "Isuldur": "Isildur",
    "AII ": "All ",
    "re -roll": "re-roll",
    "Wizard's Staff'": "Wizard's Staff\"",
    " ar Pelargir": " or Pelargir",
    "maximum of 15 Combat dice": "maximum of 5 Combat dice",
    "is a gift": "is a Gift",
    "(Level ,": "(Level ∞,",
    "free Peoples": "Free Peoples",
}


def fix(t: str) -> str:
    for a, b in TYPO_FIXES.items():
        t = t.replace(a, b)
    return re.sub(r"\s+", " ", t).strip()


def read_lines():
    doc = pymupdf.open(SRC)
    cols = {"fp": [], "sh": []}
    for pi, page in enumerate(doc):
        for block in page.get_text("dict")["blocks"]:
            for line in block.get("lines", []):
                spans = line["spans"]
                text = "".join(s["text"] for s in spans).strip()
                x, y = line["bbox"][0], line["bbox"][1]
                if not text or y < 60 or y > 575:
                    continue
                cols["fp" if x < 395 else "sh"].append(
                    (pi, y, x, spans[0]["font"], round(spans[0]["size"], 1), text))
    for rows in cols.values():
        rows.sort(key=lambda r: (r[0], r[1], r[2]))
    return cols


def parse(cols):
    cards = []
    for faction, rows in cols.items():
        section, cur, part = None, None, "event"
        for (_pi, _y, x, font, size, raw) in rows:
            t = fix(raw)
            if re.fullmatch(r"\d+/\d+", t) or "Card Text Reference" in t or t in ("Free Peoples Army", "Shadow Army"):
                continue
            if t.endswith("Cards") and (x < 45 or 395 < x < 410):
                section, cur, part = t, None, "event"
                continue
            if set(t) <= {"-"}:
                part = "combat"
                continue
            bold, italic = "Bold" in font, "Italic" in font
            if bold and size >= 4.8:
                if section.startswith(("Companion", "Minion")):
                    m = re.match(r"(.*?) - (.*?)(?: \((.*)\))?$", t)
                    cur = {"faction": faction, "deck": "character_card", "title": m.group(1) if m else t,
                           "subtitle": m.group(2) if m else "", "stats": m.group(3) if m and m.group(3) else "",
                           "lines": []}
                    cards.append(cur)
                    continue
                if part == "combat" and cur and "combat" not in cur:
                    m = re.match(r"(.*?)\s*\(Initiative ([\d\-]+)\)", t)
                    cur["combat"] = {"title": m.group(1) if m else t, "init": m.group(2) if m else "", "lines": []}
                    continue
                cur = {"faction": faction, "deck": "character" if section.startswith("Character") else "strategy",
                       "title": t, "lines": []}
                cards.append(cur)
                part = "event"
                continue
            kind = "pre" if (bold and t.startswith("Play")) else ("discard" if italic else "text")
            target = cur["combat"]["lines"] if (part == "combat" and "combat" in cur) else cur["lines"]
            # a wrapped line continues the previous one when that one has not ended its sentence
            if target and target[-1][0] == kind and not re.search(r"[.!?\"”]$", target[-1][1]):
                target[-1] = [kind, target[-1][1] + " " + t]
            else:
                target.append([kind, t])
    return cards


def add_types(cards):
    ref = json.loads(TYPES.read_text(encoding="utf-8"))["cards"]
    by_name = {(c["side"] == "FreePeoples", c["name"].lower()): c for c in ref}
    counters = {}
    for c in cards:
        key = (c["faction"], c["deck"])
        counters[key] = counters.get(key, 0) + 1
        c["n"] = counters[key]
        c["id"] = f'{c["faction"]}-{c["deck"].replace("_card", "c")}-{c["n"]:02d}'
        if c["deck"] == "character_card":
            continue
        names = [k[1] for k in by_name if k[0] == (c["faction"] == "fp")]
        match = difflib.get_close_matches(c["title"].lower(), names, 1, 0.7)
        via = by_name[(c["faction"] == "fp", match[0])]["playableVia"] if match else None
        c["type"] = {"character": "Character", "army": "Army", "muster": "Muster"}.get(via, "Character" if c["deck"] == "character" else None)
        if not match:
            print("no type match for", c["title"])


def main():
    cards = parse(read_lines())
    add_types(cards)
    out = json.dumps(cards, ensure_ascii=False, indent=1)
    for p in (ROOT / "data" / "cards.json", ROOT / "site" / "data" / "cards.json"):
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(out, encoding="utf-8")
    counts = {}
    for c in cards:
        k = f'{c["faction"]}/{c["deck"]}/{c.get("type", "-")}'
        counts[k] = counts.get(k, 0) + 1
    print(len(cards), "cards", json.dumps(counts, indent=1))


if __name__ == "__main__":
    main()
