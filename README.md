# War of the Ring Clarity Kit

A fan usability study for *War of the Ring, Second Edition*. It redesigns the cards, the map, the setup and the Political Track for readability, and shows each redesign next to the printed original.

**Live page:** https://gavriel200.github.io/war-of-the-ring/

## Printable PDFs

| File | What it is |
|---|---|
| [All 110 cards](https://gavriel200.github.io/war-of-the-ring/pdf/war-of-the-ring-cards-a4.pdf) | 19 A4 pages, 6 cards per page at the real 67 × 120 mm, with crop marks. Print at 100% / actual size |
| [Army setup, 2 pages](https://gavriel200.github.io/war-of-the-ring/pdf/war-of-the-ring-setup-2-pages-a4.pdf) | Like rulebook pp. 16–17 (Free Peoples page + Shadow page, each with half the board), renumbered in the new order |
| [Army setup, 1 page](https://gavriel200.github.io/war-of-the-ring/pdf/war-of-the-ring-setup-rulebook-a4.pdf) | The same on a single A4 landscape page |
| [Setup with paths](https://gavriel200.github.io/war-of-the-ring/pdf/war-of-the-ring-setup-a4.pdf) · [clean](https://gavriel200.github.io/war-of-the-ring/pdf/war-of-the-ring-setup-plain-a4.pdf) | One page per player with the numbered order, with or without the route lines |

To print the cards in a different style, open the Cards tab, set **Card style**, and press **Print with this style**: it opens the print layout with your settings and the browser's print dialog (choose Save as PDF, A4, 100%, no margins, background graphics on).

## What's in the page

| Tab | What it does |
|---|---|
| Cards | All 110 cards (96 events, 14 characters) in a gallery at the printed 67 × 120 mm size. Zoom any card to compare it with the printed layout (side by side, swipe, or all four designs). Style options: design, die results, highlights, board inset |
| Map | Search all 105 regions, A–N × 1–10 grid, zoom and pan, readable labels, nation colours, a precise region spotlight with neighbours, the cards that name each region, and an A–Z index |
| Setup | Step-by-step army placement per player, nation by nation, with photos of the miniatures for each site and, at the end, what is left of each nation |
| Politics | The Political Track with the real counters; drag or use the buttons, and the rules (passive lock, Threats and Promises, Wormtongue) are checked on every move |

## Source PDFs (not included)

The tools read three PDFs that are Ares Games' copyrighted files, so they are not in this repository. Put them in the repository root to re-run the pipeline:

* `WOTR001-Rulebook-EN-v24_1-web.pdf`: the official rulebook, free from [Ares Games](https://aresgames.eu/download/20980)
* `WotR_Card_Text_Reference_Base_Game_v.2025-01-11.pdf`: the Card Text Reference (BoardGameGeek files section for War of the Ring 2E)
* `cecards.pdf`: first-edition Collector's card sheet (consulted only)

The built page in `dist/` already contains everything it needs.

## Pipeline

```
pip install -r requirements.txt
python tools/extract_cards.py     # Card Text Reference PDF -> data/cards.json (+ typo fixes, card types)
python tools/extract_board.py     # Rulebook PDF -> site/img/board.jpg + "before" crops
python tools/extract_icons.py     # Rulebook PDF -> real dice icons (SVG), miniature photos, counters, Hunt tiles
python tools/build_regions.py     # open region data + 105 hand anchors -> data/regions.json (grid refs)
python tools/trace_regions.py     # board art -> pixel-traced region outlines (seeded watershed)
python tools/region_tags.py       # tags coastal regions and the map's east edge (for cards that describe places)
python tools/build_site.py        # site/ -> dist/ (CSS + JS inlined)
python tools/make_pdfs.py         # print layouts -> pdf/war-of-the-ring-cards-a4.pdf (110 cards, 6 per A4 page at 67 x 120 mm) and three setup sheets (with paths, plain, rulebook style)
node tools/check_tokens.mjs       # checks every nation named on a card is highlighted
```

`trace_regions.py --debug` and `build_regions.py --debug` write overlay images to `scratch/` for checking alignment.

Preview locally: `python -m http.server -d pages 8000` (the page fetches its JSON, so `file://` won't work), then open

* http://localhost:8000/ for the finished kit (Cards, Map, Setup, Politics), the version on GitHub Pages
* http://localhost:8000/study.html for the dev and design-study version: card style options, the four designs, before/after comparisons, plain vs official wording, the Nations and Notes tabs, and the setup order list, sorting tray and checklist

Both are built from the same source; `<meta name="wotr-mode">` picks the version and elements marked `study-only` appear only in the study.

## Publishing

`tools/build_site.py` writes two copies: `dist/` (an HTML fragment for the Claude artifact host) and `pages/` (a complete HTML document for GitHub Pages). To rebuild and deploy `pages/` to the `gh-pages` branch:

```
bash tools/deploy_pages.sh
```

## Editing

* **Plain wording** for the hardest cards: `site/data/wording.json` (fields `pre`, `steps`, `while`, `end`). Other cards use the automatic rules in `RULES` in `site/app.js`.
* **Setup order** (one order, nation by nation): `BY_NATION` in `site/app.js`.
* **Nation colours**: `--n-*` tokens at the top of `site/styles.css`. Icons are in `NI` in `site/app.js`.

## Credits

* `third_party/johnchampaign/`: region nations, settlements, setup, adjacency, rough polygons and card types from [johnchampaign/war-of-the-ring](https://github.com/johnchampaign/war-of-the-ring) (MIT, commit in `SOURCE_COMMIT.txt`). Its polygons derive from [SirMartin/WarOfRingMap](https://github.com/SirMartin/WarOfRingMap).
* Board art, miniature photos, icons and card text © Ares Games / Sophisticated Games, used for a non-commercial fan usability study. Not affiliated with Ares Games, Sophisticated Games or Middle-earth Enterprises.
