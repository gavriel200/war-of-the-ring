/* War of the Ring Clarity Kit: page logic.
   Data: data/cards.json (tools/extract_cards.py), data/regions.json (build_regions.py + trace_regions.py),
         data/wording.json (hand-written plain rewrites), data/dice_icons.json (tools/extract_icons.py: the real
         Action-die icons from the rulebook). Images in img/fig, img/counter, img/tile come from the rulebook too.
*/
(() => {
  "use strict";
  const BW = 1778, BH = 1229;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  // two builds of one page: the finished kit (default) and the design study (study.html)
  // modes: final (the finished kit), study (design study + dev options), print-cards / print-setup (PDF layouts)
  const MODE = document.querySelector('meta[name="wotr-mode"]')?.content || "final";
  const FINAL = MODE !== "study";
  if (MODE === "final") document.documentElement.classList.add("final");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  };

  /* ================================================================ icons */
  const svg = (body, vb = "0 0 24 24") => `<svg viewBox="${vb}" fill="currentColor" aria-hidden="true">${body}</svg>`;
  let DICE = {};
  /* the real Action-die icon from the rulebook, tinted with currentColor */
  const die = (side, key) => { const d = DICE[`${side}-${key}`]; return d ? `<svg viewBox="${d.viewBox}" aria-hidden="true">${d.paths.map((p) => `<path d="${p.d}" fill="currentColor"${p.evenodd ? ' fill-rule="evenodd"' : ""}/>`).join("")}</svg>` : ""; };
  const NI = {
    dwarves: '<path d="M11 3h2v18h-2z"/><path d="M13 4.5c4 0 7.5 2.4 7.5 5.8S17 16 13 16z"/><path d="M11 6.5c-3 0-5.5 1.5-5.5 3.8S8 14 11 14z" opacity=".75"/>',
    elves: '<path d="M12 2C6.5 7.5 6 14 12 22c6-8 5.5-14.5 0-20z"/><path d="M12 7v12" stroke="rgba(0,0,0,.35)" stroke-width="1.3" fill="none"/>',
    gondor: '<path d="M11.2 22v-9.6L7 8.2l.9-.9 3.3 3.3V5h1.6v5.6l3.3-3.3.9.9-4.2 4.2V22z"/><circle cx="12" cy="3" r="1.4"/><circle cx="6.3" cy="6" r="1.2"/><circle cx="17.7" cy="6" r="1.2"/>',
    north: '<path d="M12 1.5l2.3 8.2 8.2 2.3-8.2 2.3L12 22.5l-2.3-8.2L1.5 12l8.2-2.3z"/>',
    rohan: '<path d="M7.5 22l1.7-7.2c-1.7-2.2-1.6-5.3.6-7.8L12.4 2l1.1 3c3.2 1.1 5.7 3.9 6.1 7.4l-2.4 1.1-2.4-2.1-1.9 1.6L12.6 22z"/>',
    isengard: '<path d="M7.5 22v-8.6L5.4 10.7l1.3-1.1 2.3 2V4.6a1.1 1.1 0 012.2 0V10h.6V3.1a1.1 1.1 0 012.2 0V10h.6V4.1a1.1 1.1 0 012.2 0V10.4h.6V6.3a1.1 1.1 0 012.2 0V15c0 4.2-2.4 7-6 7z"/>',
    sauron: '<path fill-rule="evenodd" d="M1 12C4.3 6.4 8.1 4.4 12 4.4S19.7 6.4 23 12c-3.3 5.6-7.1 7.6-11 7.6S4.3 17.6 1 12zm2.9 0c2.6 3.9 5.3 5.4 8.1 5.4s5.5-1.5 8.1-5.4C17.5 8.1 14.8 6.6 12 6.6S6.5 8.1 3.9 12z"/><path d="M12 6.9c1.3 1.5 1.9 3.2 1.9 5.1s-.6 3.6-1.9 5.1c-1.3-1.5-1.9-3.2-1.9-5.1s.6-3.6 1.9-5.1z"/>',
    southrons: '<path d="M6.2 21.5c-2.4-3.3-.2-6.6 4-7.5 3.9-.9 5.9-2.6 5-5.6-.8-2.6-4-2.6-5-.8l-2.1-1c2-4.2 8.4-4 9.4.9 1.1 5.3-2.4 8.4-6.6 9.4-3.2.8-4.6 2.6-2.9 4.6z"/><circle cx="10.3" cy="7.3" r="1.1"/>',
  };
  const IC = {
    person: '<circle cx="12" cy="7" r="4.2"/><path d="M3.5 21.5c0-5.2 3.8-8.3 8.5-8.3s8.5 3.1 8.5 8.3z"/>',
    ring: '<path fill-rule="evenodd" d="M12 3.5c5 0 9 3.8 9 8.5s-4 8.5-9 8.5-9-3.8-9-8.5 4-8.5 9-8.5zm0 3.2c-3.3 0-5.8 2.4-5.8 5.3s2.5 5.3 5.8 5.3 5.8-2.4 5.8-5.3-2.5-5.3-5.8-5.3z"/>',
    pin: '<path d="M12 2a7 7 0 00-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 00-7-7zm0 4a3 3 0 110 6 3 3 0 010-6z"/>',
    corr: '<path d="M12 2c4.2 6 7 9.2 7 13a7 7 0 01-14 0c0-3.8 2.8-7 7-13z"/>',
    gate: '<rect x="4.5" y="10.5" width="15" height="11" rx="2"/><path d="M7.8 10.5V7.8a4.2 4.2 0 018.4 0v2.7" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    regular: '<rect x="5" y="5" width="14" height="14" rx="2.5"/>',
    elite: '<path d="M12 2l8.5 3.2v6.9c0 5.1-3.6 8.6-8.5 10-4.9-1.4-8.5-4.9-8.5-10V5.2z"/>',
    leader: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.2l1.8 3.8 4.2.5-3.1 2.9.8 4.1L12 15.4l-3.7 2.1.8-4.1L6 10.5l4.2-.5z" fill="rgba(255,255,255,.92)"/>',
    nazgul: '<path d="M12 3.5l2 6.3 8-4.3-4.8 9.3h-3.1L12 21l-2.1-6.2H6.8L2 5.5l8 4.3z"/>',
    die: '<rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="8" cy="8" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="16" cy="16" r="1.8"/>',
    stop: '<path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z"/><path d="M7 11h10v2H7z" fill="#f1e4c6"/>',
    reveal: '<path d="M1.5 12C4.6 6.8 8.3 5 12 5s7.4 1.8 10.5 7c-3.1 5.2-6.8 7-10.5 7S4.6 17.2 1.5 12z"/><circle cx="12" cy="12" r="3.4" fill="#f1e4c6"/>',
  };
  const PIPS = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[7, 7], [12, 12], [17, 17]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6], [17, 6], [7, 12], [17, 12], [7, 18], [17, 18]] };
  const pipDie = (n) => svg(`<rect x="2" y="2" width="20" height="20" rx="4.5" fill="#fffaf0" stroke="currentColor" stroke-width="2"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/>`).join("")}`);
  const SHIELD = '<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M4 2.5h32v19c0 10-7.5 16-16 20-8.5-4-16-10-16-20z" fill="var(--acc2)" stroke="var(--c-gold)" stroke-width="2.2"/><path d="M8 6h24v15.5c0 7.6-5.6 12.6-12 15.7C13.6 34.1 8 29.1 8 21.5z" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1"/></svg>';

  const NATIONS = {
    dwarves: { name: "Dwarves", short: "Dwarves", code: "DW", side: "fp", icon: "axe", hue: "brown", hex: 0x8a5530 },
    elves: { name: "Elves", short: "Elves", code: "EL", side: "fp", icon: "mallorn leaf", hue: "green, shifted toward teal", hex: 0x2a9d78 },
    gondor: { name: "Gondor", short: "Gondor", code: "GO", side: "fp", icon: "White Tree", hue: "dark blue", hex: 0x2b3f91 },
    north: { name: "The North", short: "North", code: "NO", side: "fp", icon: "star", hue: "light blue", hex: 0x3f97d1 },
    rohan: { name: "Rohan", short: "Rohan", code: "RO", side: "fp", icon: "horse", hue: "green, shifted toward olive", hex: 0x55781f },
    isengard: { name: "Isengard", short: "Isengard", code: "IS", side: "sh", icon: "White Hand", hue: "yellow", hex: 0xd6b32a },
    sauron: { name: "Sauron", short: "Sauron", code: "SA", side: "sh", icon: "Eye", hue: "red", hex: 0xb1261c },
    southrons: { name: "Southrons & Easterlings", short: "S & E", code: "SE", side: "sh", icon: "serpent", hue: "orange", hex: 0xdf7a1c },
  };
  const ORIG = { dwarves: "#835547", elves: "#5bb57e", gondor: "#635d91", north: "#7fafcf", rohan: "#3c885d", isengard: "#f2e46f", sauron: "#c76a4f", southrons: "#ebad65" };
  const nColor = (n) => `var(--n-${n || "neutral"})`;
  const inkOn = (n) => n === "isengard" ? "#2a2405" : "#fff";
  const counterImg = (n, active = true) => `img/counter/${n}-${active || !["dwarves", "gondor", "north", "rohan"].includes(n) ? "active" : "passive"}.png`;
  const nChip = (n, label) => n ? `<span class="nchip ${n}" style="background:${nColor(n)}">${svg(NI[n])}${esc(label || NATIONS[n].name)}</span>` : `<span class="tag">No nation</span>`;

  /* ================================================================ state */
  let CARDS = [], REG = [], REGBY = {}, REGID = {}, WORD = {}, NATDATA = {};
  const gal = { show: "new", q: "", filt: new Set(), list: [] };
  const zm = { id: null, mode: FINAL ? "new" : "side", wording: "plain", actual: false };
  const CS = Object.assign({ design: "faithful", dice: "plus", names: "tint", places: "tint", inset: "map", shade: "medium", grid: "off", natic: "on", steps: "roman", title: "center", req: "box", combat: "tint", initpos: "corner", corners: "round", divider: "auto", clayout: "header", cportrait: "mini", cstats: "strip", cact: "line", cabil: "caps", cparts: "sections", dfaces: "die" }, store.get("wotr-cardstyle2", {}));
  // a print page takes its card style from the link (?design=parch&inset=map...), so it prints what the person chose
  if (MODE === "print-cards") { const q = new URLSearchParams(location.search); for (const k of Object.keys(CS)) if (q.has(k)) CS[k] = q.get(k); }
  if (CS.names === "icon") CS.names = "tint"; // the icon option was removed
  const DESIGNS = [["faithful", "Faithful+"], ["parch", "Parchment"], ["banner", "Banner"], ["clean", "Clean"]];
  const STYLE_OPTS = [
    ["design", "Design", DESIGNS],
    ["dice", "Die results", [["plus", "Die + number"], ["in", "Number in die"], ["pip", "Die face"]]],
    ["names", "Characters, Nazgûl, Fellowship", [["tint", "Highlight"], ["off", "Plain"]]],
    ["places", "Places", [["tint", "Nation colour"], ["line", "Underline"]]],
    ["inset", "Board inset", [["crop", "Close-up"], ["whole", "Whole map"], ["wholepin", "Whole map + pins"], ["whole1", "Whole map + one ring"], ["nation", "Nation territory"], ["map", "Clean map"], ["mono", "Colour on grey"], ["duo", "Map + close-up"], ["off", "Off"]]],
    ["shade", "Inset shading", [["light", "Light"], ["medium", "Medium"], ["heavy", "Heavy"]]],
    ["grid", "Grid squares in text", [["off", "Off"], ["on", "On"]]],
    ["natic", "Nation icons in text", [["on", "On"], ["off", "Off"]]],
    ["steps", "Step markers", [["roman", "I II III"], ["num", "1 2 3"], ["dot", "Bullets"], ["none", "None"]]],
    ["title", "Title", [["center", "Centred"], ["left", "Left"]]],
    ["req", "“Requires” style", [["box", "Box"], ["line", "Rule under"], ["plain", "Plain"]]],
    ["combat", "Battle half", [["tint", "Tinted"], ["band", "Faction tint"], ["plain", "Plain"], ["dark", "Darker"], ["solid", "Faction colour"], ["fade", "Fade in"], ["box", "Framed box"], ["parch", "Parchment"], ["stripe", "Side stripe"], ["gold", "Gold border"]]],
    ["initpos", "Initiative", [["corner", "Bottom-left"], ["badge", "Badge by title"]]],
    ["corners", "Corners", [["round", "Rounded"], ["square", "Square"]]],
    ["clayout", "Companions & Minions: layout", [["header", "Portrait by title"], ["hero", "Big portrait"], ["side", "Side column (like printed)"]]],
    ["cportrait", "Companions & Minions: portrait", [["mini", "Miniature"], ["art", "Card art where printed"], ["none", "None"]]],
    ["cstats", "Companions & Minions: stats", [["strip", "Number strip"], ["medals", "Card medallions"], ["text", "One line"]]],
    ["cact", "Companions & Minions: nation", [["line", "Line under stats"], ["corner", "Corner badge"], ["off", "Off"]]],
    ["cparts", "Companions & Minions: parts", [["sections", "Labelled sections"], ["list", "One list"]]],
    ["cabil", "Companions & Minions: abilities", [["caps", "Heading"], ["inline", "Run-in bold"], ["boxed", "Boxed"]]],
    ["divider", "Battle divider", [["auto", "Design default"], ["thin", "Thin line"], ["thick", "Thick bar"], ["double", "Double gold"], ["orb", "Medallion"], ["orbleft", "Medallion by title"], ["band", "Banner"], ["text", "“Or in battle”"], ["none", "None"]]],
  ];
  const styleCls = (design = CS.design) => `v-${design} td-${CS.dice} tn-${CS.names} tp-${CS.places} df-${CS.dfaces} ni-${CS.natic} st-${CS.steps} tt-${CS.title} rq-${CS.req} cbs-${CS.combat} ip-${CS.initpos} co-${CS.corners} dv-${CS.divider}${CS.divider === "auto" ? "" : " dvx"}`;

  /* ================================================================ text */
  let TOKRE = null, PLACE_ALIASES = {}, TOKSIDE = "fp"; // TOKSIDE: whose dice icons to draw in the card being rendered
  const WHO_SH = /^(Saruman|Witch-king|Mouth of Sauron|Nazgûl|Minions?)$/;
  function buildTokenizer() {
    // "North" in "North and South Dunland" / "North or South Dunland" is the place North Dunland
    PLACE_ALIASES = { "the woodland realm": "Woodland Realm", "the grey havens": "Grey Havens", "lorien": "Lórien", "north": "North Dunland" };
    for (const r of REG) PLACE_ALIASES[fold(r.name)] = r.name;
    const rx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const places = [...REG.map((r) => r.name), "the Woodland Realm", "The Grey Havens"].sort((a, b) => b.length - a.length).map((n) => rx(n).replace(/^The /, "[Tt]he "));
    places.push("North(?= (?:and|or|and/or) South Dunland)");
    const who = ["Gandalf the Grey", "Gandalf the White", "Gandalf", "Strider/Aragorn", "Strider", "Aragorn", "Boromir", "Gimli", "Legolas", "Meriadoc", "Peregrin", "Gollum", "Ring-bearers", "Saruman", "Witch-king", "Mouth of Sauron", "Nazgûl", "Fellowship", "Companions?", "Minions?", "Hobbit"];
    // Nations, however the text names them: "the Dwarven, the Elven and the North Nations", "North 1 step", "Southrons".
    // Place names that start with North (North Downs, North Ithilien...) win because places are matched first.
    const nation = ["Southrons? (?:&|and) Easterlings?", "Southrons?", "Easterlings?", "Dwarven", "Dwarves",
      "Elven(?! (?:Rings?|Cloaks|Rope))", "Elves", "Gondor", "Rohan", "Isengard", "Sauron", "(?:the )?North\\b"];
    // die faces named in rules text: "Muster Action die result", "Will of the West die", "Eye" results
    const dtype = `(?:Will of the West|Muster/Army|Muster|Army|Event|Character)(?= (?:[Aa]ction )?di(?:e|ce)\\b)|"Eye"(?= results?)`;
    TOKRE = new RegExp(`(?<place>(?:${places.join("|")}))(?![\\w'])|(?<who>\\b(?:${who.join("|")})\\b)|(?<nat>${nation.join("|")})|(?<dt>${dtype})|(?<unit>\\b(?:Regular|Elite|Leaders?)\\b(?! re-roll))|\\b(?<dieP>[1-6])\\+|'(?<dieQ>[1-6])'|(?<corr>Corruption(?: points?)?)|(?<hunt>Hunt tiles?)|(?<wotw>Will of the West)`, "g");
  }
  const NAT_OF = (s) => /Southron|Easterling/.test(s) ? "southrons" :/Dwar/.test(s) ? "dwarves" : /Elv/.test(s) ? "elves" : /North/.test(s) ? "north" : fold(s);
  function dieTok(n, exact) {
    const label = exact ? n : n + "+";
    if (CS.dice === "in") return `<span class="tk-die" title="a die roll of ${label}">${label}</span>`;
    if (CS.dice === "pip") return `<span class="tk-die" title="a die roll of ${label}">${pipDie(+n)}${exact ? "" : "+"}</span>`;
    return `<span class="tk-die" title="a die roll of ${label}">${svg(IC.die)}${label}</span>`;
  }
  function tokenize(raw, found) {
    let out = "", last = 0;
    for (const m of raw.matchAll(TOKRE)) {
      const g = m.groups, off = m.index;
      out += esc(raw.slice(last, off));
      last = off + m[0].length;
      if (g.place) {
        const r = REGBY[fold(PLACE_ALIASES[fold(g.place)] || g.place)];
        if (!r) { out += esc(m[0]); continue; }
        found && found.add(r.id);
        out += `<span class="tk-place" style="--nc:${nColor(r.nation)}">${esc(g.place)}${CS.grid === "on" ? `<sup>${r.grid}</sup>` : ""}</span>`;
      } else if (g.who) {
        out += `<span class="tk-who ${WHO_SH.test(g.who) ? "shw" : "fpw"}">${esc(g.who)}</span>`;
      } else if (g.nat) {
        const n = NAT_OF(g.nat.replace(/^the /, ""));
        out += `<span class="tk-nat" style="--nc:${nColor(n)}"><span class="ni">${svg(NI[n])}</span>${esc(g.nat)}</span>`;
      } else if (g.dt) {
        const t = g.dt.replace(/"/g, "");
        const [side, key] = t === "Will of the West" ? ["fp", "special"] : t === "Eye" ? ["sh", "special"] : [TOKSIDE, t === "Muster/Army" ? "musterarmy" : t.toLowerCase()];
        out += `<span class="tk-dt ${side}" title="${esc(t)} die result"><span class="dti">${die(side, key)}</span>${esc(g.dt)}</span>`;
      } else if (g.unit) out += esc(g.unit);
      else if (g.dieP) out += dieTok(g.dieP, false);
      else if (g.dieQ) out += dieTok(g.dieQ, true);
      else if (g.corr) out += `<span class="tk-corr">${esc(g.corr)}</span>`;
      else if (g.hunt) out += `<span class="tk-hunt">${esc(g.hunt)}</span>`;
      else if (g.wotw) out += `<span class="tk-wotw">${esc(g.wotw)}</span>`;
    }
    return out + esc(raw.slice(last));
  }
  const NUM = { one: "1", two: "2", three: "3", four: "4", five: "5" };
  const RULES = [
    [/\b[Tt]he Free Peoples player\b/g, "Free Peoples"], [/\b[Tt]he Shadow player\b/g, "Shadow"], [/\bhis\b/g, "their"],
    [/\b(?:one|1) (Combat )?die less\b/g, "1 fewer $1die"],
    [/\(to a minimum of one\)/g, "(min 1)"], [/\(to a minimum of zero\)/g, "(min 0)"], [/\(up to a maximum of (?:five|5)\)/g, "(max 5)"],
    [/Will of the West Action die result/g, "Will of the West die"], [/Muster [Aa]ction die result/g, "Muster die"],
    [/Event Action die result/g, "Event die"], [/Army Action die result/g, "Army die"],
    [/Action die results\b/g, "Action dice"], [/Action die result\b/g, "Action die"], [/"At War(\.?)"/g, "At War$1"],
    [/for each (?:die )?result of (\d)\+/g, "for each $1+"], [/on each result of (\d)\+/g, "on each $1+"],
    [/You must (?:immediately )?discard this card from the table (?:immediately )?/g, "Discard this card "], [/You must discard this card /g, "Discard this card "],
    [/ special Hunt tile \[[^\]]*\]/g, " Hunt tile (shown below)"],
    [/\b(one|two|three|four|five)\b(?! of)/g, (m) => NUM[m]],
  ];
  function reword(text) {
    let n = 0;
    for (const [re, to] of RULES) text = text.replace(re, (...a) => { n++; return typeof to === "function" ? to(a[0]) : a[0].replace(new RegExp(re.source, re.flags.replace("g", "")), to); });
    return { text, n };
  }
  const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
  function structure(lines, plain) {
    const o = { table: false, pre: null, steps: [], whl: null, end: null, edits: 0 };
    const fx = (t) => { if (!plain) return t; const r = reword(t); o.edits += r.n; return r.text; };
    for (const [kind, t0] of lines) {
      if (kind === "pre") {
        if (/^Play on the table/.test(t0)) o.table = true;
        const req = t0.replace(/^Play on the table\.?\s*(?:if\s*)?/, "").replace(/^Play if\s*/, "").trim();
        if (req) o.pre = cap(fx(req));
      } else if (kind === "discard") o.end = (o.end ? o.end + " " : "") + fx(t0);
      else {
        const m = t0.match(/^(?:While this card is in play|When "[^"]+" is in play),\s*(.*)$/);
        if (m && o.table) o.whl = cap(fx(m[1])); else o.steps.push(fx(t0));
      }
    }
    if (plain) o.steps = o.steps.map((s) => s.replace(/^Then, /, "Then "));
    return o;
  }
  const STAGES = [["card", "card reveal"], ["pre", "before the Combat roll"], ["roll", "the Combat roll"], ["reroll", "the Leader re-roll"], ["cas", "casualty removal"], ["after", "after casualties"]];
  function stagesOf(text) {
    const s = new Set(), t = text.toLowerCase();
    if (/cancel the (?:effects of the )?combat card/.test(t)) s.add("card");
    if (/before the combat roll/.test(t)) s.add("pre");
    if (/(?:on|in|during) (?:your|his|their) combat roll|on the combat roll|combat roll of the shadow|their combat roll|combat roll or leader/.test(t)) s.add("roll");
    if (/leader re-?roll/.test(t)) s.add("reroll");
    if (/before you remove casualties/.test(t)) s.add("cas");
    if (/after removing casualties/.test(t)) s.add("after");
    if (/for this combat round/.test(t)) s.add("card");
    if (!s.size) s.add("roll");
    return s;
  }
  /* special Hunt tile named on a card, e.g. "[1, reveal, stop]" */
  function huntTile(c) {
    const m = c.lines.map((l) => l[1]).join(" ").match(/special Hunt tile \[([^\]]+)\]/);
    if (!m) return null;
    const parts = m[1].split(",").map((s) => s.trim().toLowerCase());
    const val = parts[0].replace("die icon", "die");
    return { side: c.faction, val, icons: parts.slice(1).filter((p) => ["reveal", "stop"].includes(p)), eye: val === "eye" };
  }
  function tileHtml(t) {
    if (t.side === "fp" && t.val === "0") return `<div class="htile"><img src="img/tile/fellowship-special.png" alt="Special Hunt tile: 0"></div>`;
    const face = t.val === "die" ? `<span class="big">${svg(IC.die)}</span>` : t.val === "eye" ? `<span class="big">${die("sh", "special")}</span>` : `<b>${esc(t.val.replace("-", "−"))}</b>`;
    return `<div class="htile ${t.side === "sh" ? "sh" : ""} ${t.icons.length ? "has-ic" : ""}" role="img" aria-label="Special Hunt tile: ${esc([t.val, ...t.icons].join(", "))}">${face}${t.icons.length ? `<span class="ic">${t.icons.map((i) => `<i title="${i}">${svg(IC[i])}</i>`).join("")}</span>` : ""}</div>`;
  }
  const tileCaption = (t) => [t.val === "die" ? "Damage: roll a die" : t.val === "eye" ? "Damage: the Eye" : `Damage ${t.val.replace("-", "−")}`, ...t.icons.map(cap)].join(" · ");

  /* ================================================================ places a card refers to without naming them
     ("a Gondor coastal region", "an Elven Stronghold", "within two regions of Moria"...). Each rule maps a phrase in
     the card's official text to the regions it means, using the region data (nation, settlement, coastal, east_edge). */
  const NAT_WORD = { Dwarven: "dwarves", Elven: "elves", Gondor: "gondor", North: "north", Rohan: "rohan", Isengard: "isengard", Sauron: "sauron", "Southron & Easterlings": "southrons", "Southron and Easterling": "southrons", "Southron & Easterling": "southrons" };
  const NATW = Object.keys(NAT_WORD).map((k) => k.replace("&", "\\&")).join("|");
  const regsOf = (n, pred = () => true) => REG.filter((r) => r.nation === n && pred(r));
  const within = (id, k) => { let seen = new Set([id]), front = [id]; for (let i = 0; i < k; i++) { const nx = []; for (const f of front) for (const a of REGID[f].adjacency) if (!seen.has(a)) { seen.add(a); nx.push(a); } front = nx; } return [...seen].map((x) => REGID[x]); };
  const IMPLIED = [
    // "a Gondor coastal region" (Corsairs of Umbar) / "a coastal region" (Círdan's Ships)
    [new RegExp(`(${NATW}) coastal regions?`), (m) => regsOf(NAT_WORD[m[1]], (r) => r.coastal)],
    [new RegExp(`(?<!(?:${NATW}) )coastal region`), () => REG.filter((r) => r.coastal)],
    // "a Rohan region", "Gondor or Rohan region"
    [new RegExp(`(${NATW})(?: or (${NATW}))? regions?\\b`), (m) => [m[1], m[2]].filter(Boolean).flatMap((w) => regsOf(NAT_WORD[w]))],
    // "Elven Stronghold", "Sauron Strongholds", "Gondor City or Stronghold", "Isengard Settlement"
    [new RegExp(`(${NATW}) (City or Stronghold|Strongholds?|Settlements?)\\b`), (m) => regsOf(NAT_WORD[m[1]], (r) =>
      /Settlement/.test(m[2]) ? ["Town", "City", "Stronghold"].includes(r.settlement) : /City/.test(m[2]) ? ["City", "Stronghold"].includes(r.settlement) : r.settlement === "Stronghold")],
    // "a free Rohan region containing a Settlement"
    [new RegExp(`(${NATW}) region containing a Settlement`), (m) => regsOf(NAT_WORD[m[1]], (r) => !!r.settlement && r.settlement !== "Fortification")],
    // "within two regions of Moria"
    [/within two regions of ([A-Z][\w' ]+?)\./, (m) => { const r = REGBY[fold(m[1])]; return r ? within(r.id, 2) : []; }],
    // "adjacent to North or South Dunland"
    [/adjacent to North or South Dunland/, () => ["North Dunland", "South Dunland"].flatMap((n) => REGBY[fold(n)].adjacency.map((a) => REGID[a]))],
    // "inside the Southron and Easterling Nation ... adjacent to the eastern edge of the map"
    [/eastern edge of the map/, () => regsOf("southrons", (r) => r.east_edge)],
  ];
  function impliedPlaces(lines) {
    const text = lines.map((l) => l[1]).join(" ");
    const out = new Set();
    for (const [re, fn] of IMPLIED) { const m = text.match(re); if (m) for (const r of fn(m)) if (r) out.add(r.id); }
    return out;
  }

  /* ================================================================ card renderers */
  const deckSize = (c) => c.deck === "character_card" ? (c.faction === "fp" ? 11 : 3) : 24;
  const sideCls = (c) => c.faction === "fp" ? "fp" : "sh";
  const deckName = (c) => c.deck === "character" ? "Character deck" : c.deck === "strategy" ? "Strategy deck" : "Character card";
  const shortId = (c) => (c.deck === "character_card" ? (c.faction === "fp" ? "Co" : "Mi") : c.type ? c.type[0] : "C") + c.n;
  const typeKey = (c) => (c.type || "Character").toLowerCase();
  const PORTRAIT = { "Gimli": "gimli", "Boromir": "boromir", "Legolas": "legolas", "Gandalf the Grey": "gandalf", "Strider": "strider", "Peregrin Took": "peregrin", "Meriadoc Brandybuck": "meriadoc", "Gandalf the White": "gandalf", "Aragorn": "strider", "Gollum": "gollum", "The Ring-bearers": "ringbearers", "Saruman": "saruman", "The Mouth of Sauron": "mouth", "The Witch-king": "witchking" };
  // rulebook p.25 and p.34: Gandalf, Aragorn, Meriadoc and Peregrin carry the Free Peoples symbol (any nation)
  const ACTIVATES = { "Gimli": "dwarves", "Legolas": "elves", "Boromir": "gondor", "Strider": "north", "Gandalf the Grey": "any", "Gandalf the White": "any", "Aragorn": "any", "Peregrin Took": "any", "Meriadoc Brandybuck": "any", "Saruman": "isengard", "The Witch-king": "sauron", "The Mouth of Sauron": "sauron" };

  function renderOrig(c) {
    const line = ([k, t]) => k === "pre" ? `<b>${esc(t)}</b>` : k === "discard" ? `<i>${esc(t)}</i>` : `<span>${esc(t)}</span>`;
    const sd = sideCls(c);
    if (c.deck === "character_card") {
      return `<div class="wc orig ${sd}"><div class="obg"></div>
        <div class="ohead"><span class="orb sm"></span><div class="otitle">${esc(c.title)}<br><span style="font-size:.72em">${esc(c.subtitle)}</span></div></div>
        <div class="obody fit"><span style="text-align:center">${esc(c.stats)}</span>${c.lines.map(line).join("")}</div>
        <div class="ofoot"><span></span><span>${c.n}/${deckSize(c)}</span></div></div>`;
    }
    const cb = c.combat || { title: "", init: "", lines: [] };
    return `<div class="wc orig ${sd}"><div class="obg"></div>
      <div class="ohead"><span class="orb sm">${die(sd, "event")}</span><div class="otitle">${esc(c.title)}</div><span class="orb sm">${die(sd, typeKey(c))}</span></div>
      <div class="obody fit">${c.lines.map(line).join("")}</div>
      <div class="ocombat fit"><div class="octitle"><span class="orb sm" style="width:7cqw;height:7cqw"></span>${esc(cb.title)}</div>${cb.lines.map(line).join("")}</div>
      <div class="ofoot"><span>${esc(cb.init)}</span><span>${c.n}/${deckSize(c)}</span></div></div>`;
  }

  const ring = (poly) => "M" + poly.map((p) => p.join(" ")).join("L") + "Z";
  /* ---- board insets: several ways to show where the named places are (style option "inset") ---- */
  let INSET_N = 0;
  const NHEX = (n) => n ? "#" + NATIONS[n].hex.toString(16).padStart(6, "0") : "#d9b54a";
  const SHADE = { light: 0.28, medium: 0.5, heavy: 0.74 };
  function bbox(rs) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const r of rs) for (const [x, y] of r.polygon) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return { x0, y0, x1, y1 };
  }
  /* a viewBox of the given aspect around a box, at least minW wide, kept on the board */
  function frame(b, minW, ratio, pad = 90) {
    let w = Math.max(b.x1 - b.x0 + pad, minW), h = Math.max(b.y1 - b.y0 + pad * 0.8, minW / ratio);
    if (w / h > ratio) h = w / ratio; else w = h * ratio;
    w = Math.min(w, BW); h = Math.min(h, BH);
    const vx = Math.max(0, Math.min(BW - w, (b.x0 + b.x1) / 2 - w / 2)), vy = Math.max(0, Math.min(BH - h, (b.y0 + b.y1) / 2 - h / 2));
    return { vx, vy, w, h, sw: w / 360, vb: `${vx.toFixed(0)} ${vy.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}` };
  }
  const IMG = `<image href="img/board.jpg" width="${BW}" height="${BH}"/>`;
  const shadeOut = (rs, a) => `<path fill="#0a0804" fill-opacity="${a}" fill-rule="evenodd" d="M0 0H${BW}V${BH}H0Z ${rs.map((r) => ring(r.polygon)).join(" ")}"/>`;
  /* the target outline: dark halo, nation-colour line, thin light inner line */
  const outlineT = (r, sw, fill = 0.28) => `<path d="${ring(r.polygon)}" fill="none" stroke="rgba(0,0,0,.72)" stroke-width="${(9 * sw).toFixed(1)}" stroke-linejoin="round"/><path d="${ring(r.polygon)}" fill="${NHEX(r.nation)}" fill-opacity="${fill}" stroke="${NHEX(r.nation)}" stroke-width="${(4 * sw).toFixed(1)}" stroke-linejoin="round"/><path d="${ring(r.polygon)}" fill="none" stroke="#ffe9a8" stroke-width="${(1.2 * sw).toFixed(1)}" stroke-linejoin="round"/>`;
  const svgBox = (vb, body, label, cls = "") => `<svg class="${cls}" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Board detail: ${esc(label)}">${body}</svg>`;
  function locator(ids) {
    const rs = ids.map((id) => REGID[id]).filter(Boolean);
    if (!rs.length) return "";
    const label = rs.map((r) => r.name).join(", "), a = SHADE[CS.shade] ?? 0.5, id = "ins" + ++INSET_N;
    const mode = CS.inset === "on" ? "crop" : CS.inset;
    if (mode === "whole" || mode === "wholepin" || mode === "whole1") {
      // the whole board, everything else shaded; the places glow gold. Variants add a pin per place or one ring round the group.
      const sw = BW / 360;
      const glow = rs.map((r) => `<path d="${ring(r.polygon)}" fill="none" stroke="#ffd65c" stroke-opacity=".55" stroke-width="${(7 * sw).toFixed(1)}" stroke-linejoin="round"/>`).join("");
      let extra = "";
      if (mode === "wholepin") extra = rs.map((r) => `<g transform="translate(${r.x} ${r.y}) scale(4.2) translate(-12 -22)"><path d="M12 1a8 8 0 00-8 8c0 5.8 8 14 8 14s8-8.2 8-14a8 8 0 00-8-8z" fill="#ffd65c" stroke="#1a140c" stroke-width="1.6"/><circle cx="12" cy="9" r="3" fill="#1a140c"/></g>`).join("");
      if (mode === "whole1") { const b = bbox(rs); const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, rx = (b.x1 - b.x0) / 2 + 60, ry = (b.y1 - b.y0) / 2 + 60;
        extra = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="rgba(0,0,0,.6)" stroke-width="22"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#ffd65c" stroke-width="11"/>`; }
      return `<div class="inset full">${svgBox(`0 0 ${BW} ${BH}`, IMG + shadeOut(rs, Math.min(0.85, a + 0.15)) + glow + rs.map((r) => outlineT(r, sw * 0.6, 0.5)).join("") + extra, label)}</div>`;
    }
    if (mode === "nation") {
      // the place's whole nation painted in its colour; the place itself strongest
      const nats = new Set(rs.map((r) => r.nation).filter(Boolean));
      const terr = REG.filter((r) => nats.has(r.nation) && !rs.includes(r));
      const f = frame(bbox([...rs, ...terr]), 420, 16 / 9, 60);
      const terrBody = terr.map((r) => `<path d="${ring(r.polygon)}" fill="${NHEX(r.nation)}" fill-opacity=".34" stroke="${NHEX(r.nation)}" stroke-width="${(2 * f.sw).toFixed(1)}" stroke-linejoin="round"/>`).join("");
      return `<div class="inset">${svgBox(f.vb, IMG + shadeOut([...rs, ...terr], a) + terrBody + rs.map((r) => outlineT(r, f.sw, 0.55)).join(""), label)}</div>`;
    }
    if (mode === "map") {
      // a clean drawn map: no board art, just sea, land, light nation tints and the place in solid colour
      const f = frame(bbox(rs), 520, 16 / 9, 160);
      const inView = REG.filter((r) => { const b = bbox([r]); return b.x1 > f.vx && b.x0 < f.vx + f.w && b.y1 > f.vy && b.y0 < f.vy + f.h; });
      const land = inView.map((r) => `<path d="${ring(r.polygon)}" fill="${r.nation ? NHEX(r.nation) : "#e9dcb8"}" fill-opacity="${r.nation ? 0.22 : 1}" stroke="#8d7b58" stroke-width="${(0.9 * f.sw).toFixed(1)}" stroke-linejoin="round"/>`).join("");
      const under = inView.map((r) => `<path d="${ring(r.polygon)}" fill="#efe5c8"/>`).join("");
      const tgt = rs.map((r) => `<path d="${ring(r.polygon)}" fill="${NHEX(r.nation)}" stroke="#1c1610" stroke-width="${(2.6 * f.sw).toFixed(1)}" stroke-linejoin="round"/>`).join("");
      return `<div class="inset">${svgBox(f.vb, `<rect x="0" y="0" width="${BW}" height="${BH}" fill="#9dbccd"/>${under}${land}${tgt}`, label)}</div>`;
    }
    if (mode === "mono") {
      // the board in grey, only the place in full colour
      const f = frame(bbox(rs), 360, 16 / 9);
      const defs = `<defs><filter id="${id}g"><feColorMatrix type="saturate" values="0.08"/><feComponentTransfer><feFuncR type="linear" slope="${1 - a * 0.6}"/><feFuncG type="linear" slope="${1 - a * 0.6}"/><feFuncB type="linear" slope="${1 - a * 0.6}"/></feComponentTransfer></filter><clipPath id="${id}c">${rs.map((r) => `<path d="${ring(r.polygon)}"/>`).join("")}</clipPath></defs>`;
      const body = `${defs}<image href="img/board.jpg" width="${BW}" height="${BH}" filter="url(#${id}g)"/><image href="img/board.jpg" width="${BW}" height="${BH}" clip-path="url(#${id}c)"/>` +
        rs.map((r) => `<path d="${ring(r.polygon)}" fill="none" stroke="rgba(0,0,0,.6)" stroke-width="${(8 * f.sw).toFixed(1)}" stroke-linejoin="round"/><path d="${ring(r.polygon)}" fill="none" stroke="${NHEX(r.nation)}" stroke-width="${(3.4 * f.sw).toFixed(1)}" stroke-linejoin="round"/>`).join("");
      return `<div class="inset">${svgBox(f.vb, body, label)}</div>`;
    }
    const f = frame(bbox(rs), 360, 16 / 9);
    const crop = svgBox(f.vb, IMG + shadeOut(rs, a) + rs.map((r) => outlineT(r, f.sw)).join(""), label);
    if (mode === "duo") {
      // a small whole-board key with the close-up's area marked, beside the close-up
      const key = svgBox(`0 0 ${BW} ${BH}`, IMG + `<rect x="0" y="0" width="${BW}" height="${BH}" fill="#0a0804" fill-opacity=".35"/><rect x="${f.vx.toFixed(0)}" y="${f.vy.toFixed(0)}" width="${f.w.toFixed(0)}" height="${f.h.toFixed(0)}" fill="rgba(255,214,92,.18)" stroke="#ffd65c" stroke-width="22"/>`, "Whole board", "key");
      return `<div class="inset duo">${key}${crop}</div>`;
    }
    return `<div class="inset">${crop}</div>`;
  }

  /* ---- Companion and Minion cards: layout, portrait, stats, activation and ability styles are options ---- */
  const ART = { "Gandalf the Grey": "gandalf-grey", "Gandalf the White": "gandalf-white", "The Witch-king": "witchking" };
  const SLBL = { level: "Level", lead: "Leadership", die: "Action die" };
  function renderChar(c, plain, design, sd, found, T) {
    const stats = (c.stats || "").split(",").map((x) => x.trim()).filter(Boolean).map((x) => {
      const m = x.match(/^(Level|Leadership)\s+(\S+)$/);
      return m ? { k: m[1] === "Level" ? "level" : "lead", v: m[2] } : /Action Die/.test(x) ? { k: "die", v: "+1" } : null;
    }).filter(Boolean);
    const layout = CS.clayout, smode = layout === "side" ? "column" : CS.cstats;
    // the printed portraits are tiny (about 35 px), so the big-portrait layout always uses the miniature
    const src = CS.cportrait === "art" && ART[c.title] && layout !== "hero" ? `img/portrait/${ART[c.title]}.png` : `img/fig/${PORTRAIT[c.title]}.png`;
    const isArt = src.includes("/portrait/");
    const portrait = CS.cportrait === "none" ? "" : `<img class="portrait ${isArt ? "art" : "mini"}" src="${src}" alt="">`;
    const medal = (st) => `<span class="md"><img src="img/cardicon/${st.k}-${sd}.png" alt=""><b>${esc(st.v)}</b><small>${SLBL[st.k]}</small></span>`;
    let statsHtml = "";
    if (stats.length) {
      if (smode === "strip") statsHtml = `<div class="stats">${stats.map((st) => `<div class="stat"><b>${esc(st.v)}</b><small>${st.k === "die" ? "Action die" : SLBL[st.k]}</small></div>`).join("")}</div>`;
      else if (smode === "medals") statsHtml = `<div class="cmed">${stats.map(medal).join("")}</div>`;
      else if (smode === "column") statsHtml = `<div class="cmed vert">${stats.map(medal).join("")}</div>`;
      else statsHtml = `<p class="ctext">${stats.map((st) => st.k === "die" ? "+1 Action die" : `${SLBL[st.k]} <b>${esc(st.v)}</b>`).join(" · ")}</p>`;
    }
    const natTok = (n) => `<span class="tk-nat" style="--nc:${nColor(n)}"><span class="ni">${svg(NI[n])}</span>${esc(NATIONS[n].name)}</span>`;
    const act = ACTIVATES[c.title];
    let actHtml = "";
    if (CS.cact === "line") {
      if (act === "any") actHtml = `Activates <span class="tk-nat any" style="--nc:var(--rfp-frame-2)"><span class="ni wotw">${die("fp", "special")}</span>any Free Peoples nation</span>`;
      else if (act) actHtml = `${c.faction === "fp" ? "Activates" : "Belongs to"} ${natTok(act)}`;
      else actHtml = "Activates no nation";
      actHtml = `<div class="activates">${actHtml}</div>`;
    } else if (CS.cact === "corner" && act) {
      const badge = act === "any" ? `<img src="img/cardicon/nation-fp.png" alt="">` : act === "sauron" ? `<img src="img/cardicon/nation-sh.png" alt="">`
        : `<span class="nbadge" style="background:${nColor(act)};color:${inkOn(act)}">${svg(NI[act])}</span>`;
      actHtml = `<div class="cact" title="${act === "any" ? "Activates any Free Peoples nation" : (c.faction === "fp" ? "Activates " : "Belongs to ") + NATIONS[act].name}">${badge}<small>${act === "any" ? "Any nation" : NATIONS[act].short}</small></div>`;
    }
    // the printed card's parts (rulebook p.25): condition to play, abilities as Guide, other special abilities
    const parts = { play: [], guide: [], abil: [] };
    let named = false;
    for (const [, t] of c.lines) {
      const txt = plain ? reword(t).text : t;
      const m = txt.match(/^([A-Z][\w' -]{2,40}?[.!]) (.*)$/);
      if (m) named = true;
      const name = m ? m[1].replace(/\.$/, "") : null;
      const gi = name === "Guide" ? `<img class="gi" src="img/cardicon/guide.png" alt="">` : "";
      const html = !m ? `<p class="abil">${T(txt)}</p>` : name === "Guide" && CS.cparts === "sections" ? `<p class="abil">${gi}${T(m[2])}</p>` : CS.cabil === "inline" ? `<p class="abil">${gi}<b class="runin">${esc(m[1])}</b> ${T(m[2])}</p>` : `<p class="abil">${gi}<span class="lead">${esc(name)}</span>${T(m[2])}</p>`;
      (name === "Guide" ? parts.guide : !named ? parts.play : parts.abil).push(html);
    }
    const SEC = { play: "Bring into play", guide: "As Guide of the Fellowship", abil: "Abilities" };
    const ab = CS.cparts === "sections"
      ? Object.entries(parts).filter(([, v]) => v.length).map(([k, v]) => `<div class="cpart cp-${k}"><span class="cph">${SEC[k]}</span>${v.join("")}</div>`).join("")
      : [...parts.play, ...parts.guide, ...parts.abil].join("");
    const pl = [...new Set([...found, ...impliedPlaces(c.lines)])];
    const inset = pl.length && CS.inset !== "off" ? locator(pl) : "";
    const no = `<span class="cno">${c.n}/${deckSize(c)}</span>`;
    const title = `<div><div class="tt">${esc(c.title)}</div><div class="tl">${esc(c.subtitle)}</div></div>`;
    const cls = `wc new ${styleCls(design)} ${sd} cl-${layout} ca-${CS.cabil} cn-${CS.cact}`;
    let body;
    if (layout === "hero") body = `<div class="face char" style="grid-template-rows:auto auto auto auto minmax(0,1fr)"><div class="hero">${portrait}${no}</div><div class="hd">${title}</div>${statsHtml}${actHtml}<div class="ev fit">${ab}${inset}</div></div>`;
    else if (layout === "side") body = `<div class="face char" style="grid-template-rows:auto minmax(0,1fr)"><div class="hd">${portrait}${title}${no}</div><div class="sbody"><div class="ev fit">${ab}${inset}</div><div class="scol">${statsHtml}${CS.cact === "line" ? "" : actHtml}</div></div>${CS.cact === "line" ? actHtml.replace('class="activates"', 'class="activates foot"') : ""}</div>`;
    else body = `<div class="face char" style="grid-template-rows:auto auto auto minmax(0,1fr)"><div class="hd">${portrait}${title}${no}</div>${statsHtml}${CS.cact === "corner" ? "" : actHtml}<div class="ev fit">${ab}${inset}</div>${CS.cact === "corner" ? actHtml : ""}</div>`;
    return { html: `<div class="${cls}">${body}</div>`, found, edits: 0, hand: false };
  }

  function renderNew(c, plain, design = CS.design) {
    const found = new Set();
    const T = (s) => tokenize(s, found);
    const sd = sideCls(c);
    TOKSIDE = sd;
    if (c.deck === "character_card") return renderChar(c, plain, design, sd, found, T);
    const w = plain && WORD[c.id];
    const ev = structure(c.lines, plain);
    if (w) { ev.pre = w.pre ?? ev.pre; ev.steps = w.steps ?? (w.while || w.end ? [] : ev.steps); ev.whl = w.while ?? ev.whl; ev.end = w.end ?? ev.end; if (w.while || w.end) ev.table = true; }
    const cb = c.combat, cs = structure(cb.lines, plain);
    const stg = stagesOf(cb.lines.map((l) => l[1]).join(" "));
    const tile = huntTile(c);

    let evh = "";
    if (ev.table) evh += `<span class="ribbon">Stays on the table</span>`;
    if (ev.pre) evh += `<p class="req"><span class="lead">Requires</span>${T(ev.pre)}</p>`;
    if (ev.steps.length) evh += `<ol class="steps ${ev.steps.length === 1 ? "one" : ""}">${ev.steps.map((s) => `<li><span>${T(s)}</span></li>`).join("")}</ol>`;
    if (ev.whl) evh += `<p class="whl"><span class="lead">While in play</span>${T(ev.whl)}</p>`;
    if (ev.end) evh += `<p class="end"><span class="lead">Leaves play</span>${T(ev.end)}</p>`;
    const places = [...new Set([...found, ...impliedPlaces(c.lines)])];
    if (tile) evh += `<div class="tilebox">${tileHtml(tile)}<span class="cap">${esc(tileCaption(tile))}</span></div>`;
    else if (places.length && CS.inset !== "off") evh += locator(places);
    let cbh = cs.pre ? `<p class="req"><span class="lead">Requires</span>${T(cs.pre)}</p>` : "";
    cbh += `<p>${cs.steps.map(T).join(" ")}</p>`;
    const init = esc((cb.init || "").replace("-", "–"));
    const html = `<div class="wc new ${styleCls(design)} ${sd}"><div class="face">
      <div class="hd"><span class="orb" title="Play with an Event die">${die(sd, "event")}</span><div><div class="tt">${esc(c.title)}</div></div><span class="orb" title="Or with a ${esc(c.type)} die">${die(sd, typeKey(c))}</span></div>
      <div class="ev fit">${evh}</div>
      <div class="split"><span class="stx">or in battle</span><span class="sorb">${die(sd, "character")}</span></div>
      <div class="cb fit"><div class="cbt"><span class="cbo">${die(sd, "character")}</span><span>${esc(cb.title)}</span><b class="initb" title="Initiative">${init}</b></div>${cbh}</div>
      <div class="ft"><span>${init}</span><span>${c.n}/${deckSize(c)}</span></div>
    </div></div>`;
    return { html, found, edits: ev.edits + cs.edits, ev, cs, stg, hand: !!w, tile };
  }

  /* size a card's text to fill it: one shared scale --k for its text zones, by binary search.
     Redesigns may grow (short cards stay full); the printed layout only shrinks, to stay faithful. */
  function fitCard(wc) {
    const els = $$(".fit", wc); if (!els.length) return;
    const set = (k) => els.forEach((e) => e.style.setProperty("--k", k.toFixed(3)));
    const ok = () => els.every((e) => e.scrollHeight <= e.clientHeight + 1);
    let lo = 0.5, hi = wc.classList.contains("orig") ? 1 : 1.45;
    set(hi); if (ok()) return;
    for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; set(mid); if (ok()) lo = mid; else hi = mid; }
    set(lo);
  }
  const fit = (root) => (root.classList?.contains("wc") ? [root] : $$(".wc", root)).forEach(fitCard);

  /* ================================================================ gallery + zoom */
  const FILTERS = [
    ["fp", "Free Peoples", (c) => c.faction === "fp", "side"], ["sh", "Shadow", (c) => c.faction === "sh", "side"],
    ["Character", "Character events", (c) => c.type === "Character", "type"], ["Army", "Army events", (c) => c.type === "Army", "type"],
    ["Muster", "Muster events", (c) => c.type === "Muster", "type"], ["character_card", "Companions & Minions", (c) => c.deck === "character_card", "type"],
    ["places", "Names a place", (c) => c._places.size > 0, "x"], ["tile", "Adds a Hunt tile", (c) => !!huntTile(c), "x"], ["hand", "Hand-reworded", (c) => !!WORD[c.id], "x"],
  ];
  const GROUPS = [["fp|character", "Free Peoples · Character deck", "rfp-frame"], ["fp|strategy", "Free Peoples · Strategy deck", "rfp-frame"], ["sh|character", "Shadow · Character deck", "rsh-frame"], ["sh|strategy", "Shadow · Strategy deck", "rsh-frame"], ["fp|character_card", "Companions", "rfp-frame"], ["sh|character_card", "Minions", "rsh-frame"]];
  function cardMatches(c) {
    const groups = {};
    for (const [k, , fn, g] of FILTERS) if (gal.filt.has(k)) (groups[g] ||= []).push(fn);
    for (const fns of Object.values(groups)) if (!fns.some((f) => f(c))) return false;
    if (gal.q) {
      const hay = fold([c.title, c.subtitle || "", ...c.lines.map((l) => l[1]), c.combat?.title || "", ...(c.combat?.lines || []).map((l) => l[1])].join(" "));
      if (!hay.includes(fold(gal.q))) return false;
    }
    return true;
  }
  let fitQueue = [], fitting = false;
  function queueFit(els) {
    fitQueue.push(...els);
    if (fitting) return;
    fitting = true;
    const step = () => {
      if (activeTab !== "cards") { fitting = false; return; }
      fitQueue.splice(0, 8).forEach(fit);
      if (fitQueue.length) requestAnimationFrame(step); else fitting = false;
    };
    requestAnimationFrame(step);
  }
  function renderStyleOpts() {
    $("#styleopts").innerHTML = STYLE_OPTS.map(([k, label, opts]) => `<div class="opt"><span>${label}</span><div class="seg" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button data-sk="${k}" data-sv="${v}" aria-pressed="${CS[k] === v}">${l}</button>`).join("")}</div></div>`).join("");
    $("#stylesum").textContent = `${DESIGNS.find((d) => d[0] === CS.design)[1]} design.${FINAL ? "" : " Open “All designs” on any card to compare them."}`;
    const q = new URLSearchParams(CS); q.set("print", "1");
    const a = $("#print-style"); if (a) a.href = "print-cards.html?" + q;
  }
  function renderGallery() {
    $("#filters").innerHTML = FILTERS.map(([k, l]) => `<button class="chipbtn" data-f="${k}" aria-pressed="${gal.filt.has(k)}">${l}</button>`).join("");
    let html = "";
    gal.list = [];
    for (const [g, label, col] of GROUPS) {
      const cs = CARDS.filter((c) => `${c.faction}|${c.deck}` === g && cardMatches(c));
      if (!cs.length) continue;
      gal.list.push(...cs.map((c) => c.id));
      html += `<div class="ghead"><span class="side" style="background:var(--${col})"></span><h3>${label}</h3><span>${cs.length} card${cs.length > 1 ? "s" : ""}</span></div><div class="grid">` +
        cs.map((c) => `<button class="gitem" data-id="${c.id}" aria-label="Zoom in on ${esc(c.title)}"><div class="cardbox">${gal.show === "new" ? renderNew(c, true).html : renderOrig(c)}</div><span class="cap">${shortId(c)} · ${esc(c.title)}</span></button>`).join("") + "</div>";
    }
    $("#gallery").innerHTML = html || `<p class="note" style="padding:30px 0">No cards match. Clear a filter or the search.</p>`;
    $("#gcount").textContent = `${gal.list.length} of ${CARDS.length} cards`;
    fitQueue = [];
    queueFit($$(".gitem .cardbox", $("#gallery")));
  }
  function initGallery() {
    const size = store.get("wotr-gsize", 190);
    $("#gsize").value = size;
    $("#gallery").style.setProperty("--gw", size + "px");
    $("#gsize").addEventListener("input", (e) => { $("#gallery").style.setProperty("--gw", e.target.value + "px"); store.set("wotr-gsize", +e.target.value); });
    $("#gsize").addEventListener("change", () => queueFit($$(".gitem .cardbox", $("#gallery"))));
    renderStyleOpts();
    $("#styleopts").addEventListener("click", (e) => {
      const b = e.target.closest("[data-sk]"); if (!b) return;
      CS[b.dataset.sk] = b.dataset.sv; store.set("wotr-cardstyle2", CS);
      renderStyleOpts(); renderGallery(); if (!$("#zoom").hidden) renderZoom();
    });
    $("#filters").addEventListener("click", (e) => {
      const b = e.target.closest("[data-f]"); if (!b) return;
      gal.filt.has(b.dataset.f) ? gal.filt.delete(b.dataset.f) : gal.filt.add(b.dataset.f);
      renderGallery();
    });
    let qt;
    $("#q").addEventListener("input", (e) => { clearTimeout(qt); qt = setTimeout(() => { gal.q = e.target.value.trim(); renderGallery(); }, 160); });
    const seg = (ids, vals, fn) => ids.forEach((id, i) => $(id).addEventListener("click", () => { ids.forEach((x, j) => $(x).setAttribute("aria-pressed", i === j)); fn(vals[i]); }));
    seg(["#g-new", "#g-old"], ["new", "old"], (v) => { gal.show = v; renderGallery(); });
    $("#gallery").addEventListener("click", (e) => { const b = e.target.closest(".gitem"); if (b) openZoom(b.dataset.id); });
    seg(["#m-side", "#m-swipe", "#m-new", "#m-all"], ["side", "swipe", "new", "all"], (v) => { zm.mode = v; renderZoom(); });
    // finished kit: one toggle between the new card alone and the new card beside the printed original (remembered)
    if (FINAL) { zm.mode = store.get("wotr-zoom-compare", false) ? "side" : "new"; $("#f-new").setAttribute("aria-pressed", zm.mode === "new"); $("#f-side").setAttribute("aria-pressed", zm.mode === "side"); }
    seg(["#f-new", "#f-side"], ["new", "side"], (v) => { zm.mode = v; store.set("wotr-zoom-compare", v === "side"); renderZoom(); });
    seg(["#w-plain", "#w-official"], ["plain", "official"], (v) => { zm.wording = v; renderZoom(); });
    $("#actual").addEventListener("change", (e) => { zm.actual = e.target.checked; renderZoom(); });
    $("#z-close").addEventListener("click", closeZoom);
    $("#z-prev").addEventListener("click", () => stepZoom(-1));
    $("#z-next").addEventListener("click", () => stepZoom(1));
    $("#zoom").addEventListener("click", (e) => { if (e.target.id === "zoom") closeZoom(); });
    $("#pair").addEventListener("input", (e) => { if (e.target.id === "cut") $(".swipe").style.setProperty("--cut", e.target.value + "%"); });
    $("#pair").addEventListener("click", (e) => {
      const b = e.target.closest("[data-use]"); if (!b) return;
      CS.design = b.dataset.use; store.set("wotr-cardstyle2", CS); renderStyleOpts(); renderGallery(); renderZoom();
    });
    $("#notes").addEventListener("click", (e) => { const b = e.target.closest("[data-goto]"); if (b) { closeZoom(); location.hash = "map"; setTimeout(() => showRegion(b.dataset.goto, true), 60); } });
    document.addEventListener("keydown", (e) => {
      if ($("#zoom").hidden) return;
      if (e.key === "Escape") closeZoom();
      else if (e.key === "ArrowLeft") stepZoom(-1);
      else if (e.key === "ArrowRight") stepZoom(1);
    });
    if (!FINAL && window.matchMedia("(max-width: 640px)").matches) { zm.mode = "swipe"; $("#m-side").setAttribute("aria-pressed", "false"); $("#m-swipe").setAttribute("aria-pressed", "true"); }
    renderGallery();
  }
  let zoomReturn = null;
  function openZoom(id) {
    zm.id = id; zoomReturn = document.activeElement;
    $("#zoom").hidden = false; document.documentElement.style.overflow = "hidden";
    renderZoom(); $("#z-close").focus();
  }
  function closeZoom() { $("#zoom").hidden = true; document.documentElement.style.overflow = ""; zoomReturn?.focus?.(); }
  function stepZoom(d) {
    const list = gal.list.length ? gal.list : CARDS.map((c) => c.id);
    const i = list.indexOf(zm.id);
    zm.id = list[(i + d + list.length) % list.length]; renderZoom();
  }
  function renderZoom() {
    const c = CARDS.find((x) => x.id === zm.id); if (!c) return;
    const plain = zm.wording === "plain", nw = renderNew(c, plain), pair = $("#pair");
    $("#zoom-title").textContent = c.title;
    pair.classList.toggle("actual", zm.actual);
    pair.classList.toggle("all", zm.mode === "all");
    $(".zoom-body").classList.toggle("wide", zm.mode === "all");
    if (zm.mode === "side") pair.innerHTML = `<figure><figcaption>${FINAL ? "Original" : "Printed"}</figcaption><div class="cardbox">${renderOrig(c)}</div></figure><figure><figcaption>${FINAL ? "New" : `Redesign · ${DESIGNS.find((d) => d[0] === CS.design)[1]}`}</figcaption><div class="cardbox">${nw.html}</div></figure>`;
    else if (zm.mode === "new") pair.innerHTML = `<figure>${FINAL ? "" : `<figcaption>Redesign · ${DESIGNS.find((d) => d[0] === CS.design)[1]}</figcaption>`}<div class="cardbox" style="width:min(400px,84vw)">${nw.html}</div></figure>`;
    else if (zm.mode === "all") pair.innerHTML = `<figure><figcaption>Printed</figcaption><div class="cardbox">${renderOrig(c)}</div></figure>` +
      DESIGNS.map(([k, l]) => `<figure><figcaption>${l}${k === CS.design ? " · in use" : ""}</figcaption><div class="cardbox">${renderNew(c, plain, k).html}</div>${k === CS.design ? `<span class="note">In use</span>` : `<button class="btn" data-use="${k}">Use ${l}</button>`}</figure>`).join("");
    else pair.innerHTML = `<figure><figcaption>◀ Printed · Redesign ▶</figcaption><div class="swipe" style="--cut:50%"><div class="cardbox">${renderOrig(c)}</div><div class="cardbox after-layer">${nw.html}</div><div class="handle"></div></div>
        <input type="range" class="swipe-range" id="cut" min="0" max="100" value="50" aria-label="Move the divider between printed and redesigned card"></figure>`;
    fit(pair);
    const li = [];
    if (c.deck === "character_card") {
      li.push("<b>Portrait</b> from the actual miniature.");
      li.push("<b>Which nation it activates</b>, with that nation's counter, which the printed card shows only as a small symbol.");
      li.push("<b>Stats as medallions:</b> Level, Leadership and the extra Action die.");
    } else {
      li.push(`<b>Real die icons:</b> the Event die (left) and the ${esc(c.type)} die (right) can play this card.`);
      if (nw.tile) li.push("<b>The Hunt tile itself</b> is shown, with its damage and icons spelled out.");
      if (nw.ev.pre) li.push("<b>Requirement first,</b> set apart from the effect.");
      if (nw.ev.table) li.push("<b>Table card:</b> “Stays on the table” ribbon, with “While in play” and “Leaves play”.");
      if (nw.ev.steps.length > 1) li.push(`<b>${nw.ev.steps.length} numbered steps</b> instead of one paragraph.`);
      li.push(`<b>Initiative ${esc(c.combat.init)}</b> stays bottom-left, as on the printed card.`);
    }
    if (nw.found.size) li.push(`<b>Places, in their nation's colour:</b> ${[...nw.found].map((id) => `<button class="linkish" data-goto="${id}">${esc(REGID[id].name)}</button>`).join(", ")}.`);
    if (plain && c.deck !== "character_card") li.push(nw.hand ? "<b>Plain wording:</b> hand-written, same rules." : `<b>Plain wording:</b> ${nw.edits} automatic edits.`);
    $("#notes").innerHTML = `<h3>What changed</h3><ul>${li.map((x) => `<li>${x}</li>`).join("")}</ul><p class="note">Style options above the gallery apply here too. ← → for the previous or next card, Esc to close.</p>`;
  }

  /* ================================================================ boards */
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  function makeBoard(host, { pan = false } = {}) {
    host.innerHTML = `<div class="boardinner"><img src="img/board.jpg" alt="War of the Ring game board" width="${BW}" height="${BH}" draggable="false"><svg class="ov" viewBox="0 0 ${BW} ${BH}" preserveAspectRatio="none"></svg></div>`;
    const inner = $(".boardinner", host), s = $("svg", host);
    const L = {}; for (const n of ["tint", "polys", "grid", "labels", "marks", "fx"]) L[n] = el("g", { class: n }, s);
    let z = { x: BW / 2, y: BH / 2, s: 1 };
    const clamp = () => {
      const half = (v, S) => v / 2 / z.s; // visible half-extent in board units
      z.x = Math.min(BW - half(BW), Math.max(half(BW), z.x)); z.y = Math.min(BH - half(BH), Math.max(half(BH), z.y));
    };
    const apply = () => {
      const W = host.clientWidth, H = W * BH / BW;
      if (!W) return;
      clamp();
      const k = W / BW;
      inner.style.transform = z.s === 1 ? "none" : `translate(${W / 2 - z.s * z.x * k}px, ${H / 2 - z.s * z.y * k}px) scale(${z.s})`;
    };
    new ResizeObserver(apply).observe(host);
    const api = {
      host, svg: s, L, moved: false,
      get scale() { return z.s; },
      zoomTo(x, y, sc) { z = { x, y, s: sc }; apply(); },
      zoomBy(f) { z.s = Math.max(1, Math.min(5, z.s * f)); apply(); },
      reset() { z = { x: BW / 2, y: BH / 2, s: 1 }; apply(); },
    };
    if (pan) {
      let d = null;
      host.addEventListener("pointerdown", (e) => { if (z.s > 1) d = { x: e.clientX, y: e.clientY, zx: z.x, zy: z.y }; api.moved = false; });
      host.addEventListener("pointermove", (e) => {
        if (!d) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!api.moved && Math.hypot(dx, dy) < 5) return;
        if (!api.moved) { api.moved = true; inner.classList.add("dragging"); host.setPointerCapture(e.pointerId); }
        const k = host.clientWidth / BW * z.s;
        z.x = d.zx - dx / k; z.y = d.zy - dy / k; apply();
      });
      const up = () => { d = null; inner.classList.remove("dragging"); };
      host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);
      host.addEventListener("wheel", (e) => { e.preventDefault(); api.zoomBy(e.deltaY < 0 ? 1.2 : 1 / 1.2); }, { passive: false });
    }
    return api;
  }
  function drawGrid(b) {
    const cw = BW / 14, rh = BH / 10;
    for (let i = 1; i < 14; i++) el("line", { x1: i * cw, y1: 0, x2: i * cw, y2: BH }, b.L.grid);
    for (let j = 1; j < 10; j++) el("line", { x1: 0, y1: j * rh, x2: BW, y2: j * rh }, b.L.grid);
    for (let i = 0; i < 14; i++) el("text", { x: i * cw + cw / 2, y: 28, "text-anchor": "middle", class: "gridlab" }, b.L.grid).textContent = String.fromCharCode(65 + i);
    for (let j = 0; j < 10; j++) el("text", { x: 10, y: j * rh + rh / 2 + 8, class: "gridlab" }, b.L.grid).textContent = j + 1;
  }
  function outline(g, r) { el("path", { d: ring(r.polygon), class: "sel-halo" }, g); el("path", { d: ring(r.polygon), class: "sel-line" }, g); }

  /* ================================================================ map finder */
  let MAP = null, mapSel = null;
  function initMap() {
    MAP = makeBoard($("#mapboard"), { pan: true });
    drawGrid(MAP);
    for (const r of REG) {
      if (r.nation) el("path", { d: ring(r.polygon), fill: nColor(r.nation) }, MAP.L.tint);
      const p = el("path", { d: ring(r.polygon), class: "poly", "data-id": r.id }, MAP.L.polys);
      el("title", {}, p).textContent = `${r.name} (${r.grid})`;
      el("text", { x: r.x, y: r.y + 5, "text-anchor": "middle", class: "rlab" + (r.settlement && r.settlement !== "Fortification" ? " big" : "") }, MAP.L.labels).textContent = r.name;
    }
    MAP.L.tint.setAttribute("class", "tint");
    const setLayers = () => { MAP.L.labels.style.display = $("#lab-all").checked ? "" : "none"; MAP.L.tint.style.display = $("#lab-tint").checked ? "" : "none"; };
    setLayers();
    $("#lab-all").addEventListener("change", setLayers);
    $("#lab-tint").addEventListener("change", setLayers);
    const cut = $("#mapcut"), applyCut = () => { MAP.svg.style.clipPath = `inset(0 0 0 ${100 - cut.value}%)`; };
    applyCut(); cut.addEventListener("input", applyCut);
    MAP.svg.addEventListener("click", (e) => {
      if (MAP.moved) return; // that was a pan, not a click
      const p = e.target.closest(".poly"); if (!p) return;
      if (p.dataset.id === mapSel) clearRegion(); else showRegion(p.dataset.id, MAP.scale < 1.5);
    });
    $("#map-reset").addEventListener("click", () => MAP.reset());
    $("#map-in").addEventListener("click", () => MAP.zoomBy(1.4));
    $("#map-out").addEventListener("click", () => MAP.zoomBy(1 / 1.4));
    $("#map-clear").addEventListener("click", clearRegion);

    const inp = $("#mapq"), list = $("#mapq-list");
    let opts = [], act = -1;
    const close = () => { list.hidden = true; inp.setAttribute("aria-expanded", "false"); act = -1; };
    const draw = () => {
      const q = fold(inp.value.trim());
      opts = q ? REG.filter((r) => fold(r.name).includes(q)).sort((a, b) => fold(a.name).indexOf(q) - fold(b.name).indexOf(q)).slice(0, 12) : [];
      list.innerHTML = opts.map((r, i) => `<li role="option" id="opt-${i}" aria-selected="${i === act}" data-id="${r.id}"><span style="width:10px;height:10px;border-radius:2px;background:${nColor(r.nation)}"></span>${esc(r.name)}<span class="g">${r.grid}</span></li>`).join("");
      list.hidden = !opts.length; inp.setAttribute("aria-expanded", String(!!opts.length));
      inp.setAttribute("aria-activedescendant", act >= 0 ? `opt-${act}` : "");
    };
    inp.addEventListener("input", () => { act = -1; draw(); });
    inp.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { act = Math.min(opts.length - 1, act + 1); draw(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { act = Math.max(0, act - 1); draw(); e.preventDefault(); }
      else if (e.key === "Enter" && opts.length) { showRegion(opts[Math.max(0, act)].id, true); close(); }
      else if (e.key === "Escape") close();
    });
    list.addEventListener("mousedown", (e) => { const li = e.target.closest("li"); if (li) { e.preventDefault(); showRegion(li.dataset.id, true); close(); } });
    inp.addEventListener("blur", () => setTimeout(close, 120));
    document.addEventListener("keydown", (e) => { if (activeTab === "map" && e.key === "Escape" && !e.target.closest("input")) clearRegion(); });

    const groups = {};
    for (const r of [...REG].sort((a, b) => fold(a.name).localeCompare(fold(b.name)))) (groups[fold(r.name).replace(/^the /, "")[0].toUpperCase()] ||= []).push(r);
    $("#regindex").innerHTML = Object.entries(groups).sort().map(([k, rs]) => `<h4>${k}</h4>` + rs.map((r) => `<button data-id="${r.id}"><span class="sw" style="background:${nColor(r.nation)}"></span><span class="nm">${esc(r.name)}</span><span class="g">${r.grid}</span></button>`).join("")).join("");
    $("#regindex").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) { showRegion(b.dataset.id, true); window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); } });
    clearRegion();
  }
  function clearRegion() {
    mapSel = null; MAP.L.fx.innerHTML = "";
    $("#mapinfo").innerHTML = `<span class="kicker">No region selected</span><p class="note">Search above, select a region on the board, or pick one from the index below. Select a region again, or press Esc, to clear it.</p>`;
  }
  function showRegion(id, zoom) {
    const r = REGID[id]; if (!r) return;
    mapSel = id;
    MAP.L.fx.innerHTML = "";
    el("path", { d: `M0 0H${BW}V${BH}H0Z ${ring(r.polygon)}`, "fill-rule": "evenodd", class: "spot" }, MAP.L.fx);
    for (const a of r.adjacency) if (REGID[a]) el("path", { d: ring(REGID[a].polygon), class: "adj-line" }, MAP.L.fx);
    outline(MAP.L.fx, r);
    el("text", { x: r.x, y: r.y + 6, "text-anchor": "middle", class: "rlab big sel-lab" }, MAP.L.fx).textContent = r.name;
    if (zoom) { MAP.zoomTo(r.x, r.y, 2.4); $("#mapcut").value = 100; $("#mapcut").dispatchEvent(new Event("input")); }
    const cards = CARDS.filter((c) => c._places.has(id));
    const su = r.setup ? Object.entries(r.setup).map(([k, v]) => unitPill(k, v, r.nation || "gondor")).join("") : "Nothing";
    $("#mapinfo").innerHTML = `<span class="kicker">Grid ${r.grid}</span><h3>${esc(r.name)}</h3>
      <div class="chiprow">${nChip(r.nation)}${r.settlement ? `<span class="tag">${r.settlement}</span>` : ""}${r.vp ? `<span class="tag">${r.vp} VP</span>` : ""}</div>
      <dl class="kv"><dt>Starts with</dt><dd><div class="units" style="flex-wrap:wrap">${su}</div></dd>
      <dt>Borders</dt><dd>${r.adjacency.map((a) => REGID[a] ? `<button class="linkish" data-r="${a}">${esc(REGID[a].name)}</button>` : "").join(", ")}</dd>
      <dt>On cards</dt><dd>${cards.length ? cards.map((c) => `<button class="linkish" data-c="${c.id}">${esc(c.title)}</button>`).join(", ") : "Not named on any card"}</dd></dl>
      <button class="btn small" id="map-clear2">Clear selection</button>`;
    $("#map-clear2").addEventListener("click", clearRegion);
  }
  function unitPill(kind, n, nation) {
    const lab = { regular: "Regular", elite: "Elite", leader: "Leader", nazgul: "Nazgûl" }[kind];
    return `<span class="unit"><span style="color:${kind === "nazgul" ? "var(--ink)" : nColor(nation)}">${svg(IC[kind])}</span>${n} ${lab}${n > 1 && kind !== "nazgul" ? "s" : ""}</span>`;
  }

  /* ================================================================ setup */
  const MAP_ORDER = {
    fp: ["Grey Havens", "Ered Luin", "The Shire", "Bree", "North Downs", "Rivendell", "Carrock", "Woodland Realm", "Dale", "Erebor", "Iron Hills", "Lórien", "Fords of Isen", "Helm's Deep", "Edoras", "Dol Amroth", "Pelargir", "Minas Tirith", "Osgiliath"],
    sh: ["North Dunland", "South Dunland", "Orthanc", "Mount Gundabad", "Moria", "Dol Guldur", "North Rhûn", "South Rhûn", "Morannon", "Barad-dûr", "Minas Morgul", "Gorgoroth", "Nurn", "Umbar", "Near Harad", "Far Harad"],
  };
  const NATION_ORDER = { fp: ["dwarves", "elves", "gondor", "north", "rohan"], sh: ["isengard", "sauron", "southrons"] };
  const RULEBOOK = {
    fp: ["Erebor", "Ered Luin", "Iron Hills", "Grey Havens", "Rivendell", "Woodland Realm", "Lórien", "Minas Tirith", "Dol Amroth", "Osgiliath", "Pelargir", "Bree", "Carrock", "Dale", "North Downs", "The Shire", "Edoras", "Fords of Isen", "Helm's Deep"],
    sh: ["Orthanc", "North Dunland", "South Dunland", "Barad-dûr", "Dol Guldur", "Gorgoroth", "Minas Morgul", "Moria", "Mount Gundabad", "Nurn", "Morannon", "Far Harad", "Near Harad", "North Rhûn", "South Rhûn", "Umbar"],
  };
  let SB = null;
  const st = { side: "fp", mode: "nation", i: { fp: 0, sh: 0 }, overview: false };
  let custom = {};
  const byName = (n) => REG.find((r) => fold(r.name) === fold(n));
  const setupNation = (r) => r.nation || "gondor"; // Osgiliath is a neutral fortification; rulebook p.16 lists its units under Gondor
  /* nation order: one nation at a time, each read across the board; tuned by hand at the table */
  const BY_NATION = {
    fp: ["Ered Luin", "Erebor", "Iron Hills", "Grey Havens", "Rivendell", "Woodland Realm", "Lórien", "Dol Amroth", "Pelargir", "Minas Tirith", "Osgiliath", "The Shire", "North Downs", "Bree", "Carrock", "Dale", "Fords of Isen", "Helm's Deep", "Edoras"],
    sh: ["North Dunland", "South Dunland", "Orthanc", "Mount Gundabad", "Moria", "Dol Guldur", "Morannon", "Barad-dûr", "Minas Morgul", "Gorgoroth", "Nurn", "North Rhûn", "South Rhûn", "Umbar", "Near Harad", "Far Harad"],
  };
  const nationOrder = (side) => BY_NATION[side];
  const okey = () => `${st.side}|${st.mode}`;
  const order = () => custom[okey()] || (st.mode === "map" ? MAP_ORDER[st.side] : nationOrder(st.side));
  const rulebookNo = (side, name) => RULEBOOK[side].indexOf(name) + 1;
  function initSetup() {
    custom = store.get("wotr-setup-order6", {});
    SB = makeBoard($("#setupboard"));
    const seg = (ids, key, vals) => ids.forEach((id, i) => $(id).addEventListener("click", () => { st[key] = vals[i]; ids.forEach((x, j) => $(x).setAttribute("aria-pressed", i === j)); st.overview = false; drawSetup(); }));
    seg(["#sp-fp", "#sp-sh"], "side", ["fp", "sh"]);
    $("#setup-overview").addEventListener("click", () => { st.overview = true; SB.reset(); });
    $("#setup-reset").addEventListener("click", () => { st.i[st.side] = 0; st.overview = false; drawSetup(); });
    $("#order-reset").addEventListener("click", () => { delete custom[okey()]; store.set("wotr-setup-order6", custom); drawSetup(); });
    SB.svg.addEventListener("click", (e) => { const g = e.target.closest(".mk"); if (g) go(+g.dataset.i); });
    $("#stepcard").addEventListener("click", (e) => {
      const b = e.target.closest("[data-step]"); if (b) go(st.i[st.side] + +b.dataset.step);
    });
    document.addEventListener("keydown", (e) => {
      if (activeTab !== "setup" || e.target.closest("input, textarea, select")) return;
      if (e.key === "ArrowRight") { go(st.i[st.side] + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { go(st.i[st.side] - 1); e.preventDefault(); }
    });
    initOrderList();
    drawSetup(); drawTray(); drawChecklist();
  }
  function go(i) { st.i[st.side] = Math.max(0, Math.min(order().length, i)); st.overview = false; drawSetup(); }
  function figPhotos(setup, nation) {
    const imgs = [];
    for (const k of ["regular", "elite", "leader", "nazgul"]) for (let j = 0; j < (setup[k] || 0); j++) {
      const src = k === "nazgul" ? "nazgul" : `${nation}-${k}`;
      imgs.push(`<img class="${k}" src="img/fig/${src}.png" alt="${NATIONS[nation].name} ${k}">`);
    }
    return imgs;
  }
  function drawSetup() {
    const ord = order(), i = st.i[st.side], done = i >= ord.length, P = st.side === "fp" ? "F" : "S";
    SB.L.marks.innerHTML = ""; SB.L.fx.innerHTML = "";
    ord.forEach((name, j) => {
      const r = byName(name);
      const g = el("g", { class: "mk" + (j < i ? " done" : j === i ? " cur" : ""), "data-i": j }, SB.L.marks);
      el("circle", { cx: r.x, cy: r.y - 38, r: 21, fill: nColor(setupNation(r)) }, g);
      el("text", { x: r.x, y: r.y - 38, style: `fill:${inkOn(setupNation(r))}` }, g).textContent = P + (j + 1);
      el("title", {}, g).textContent = `${P}${j + 1} ${name}`;
    });
    if (!done) {
      const r = byName(ord[i]);
      outline(SB.L.fx, r);
      el("circle", { cx: r.x, cy: r.y - 38, r: 30, class: "pulse" }, SB.L.fx);
      SB.L.marks.appendChild(SB.L.marks.querySelector(".mk.cur"));
      if (!st.overview) SB.zoomTo(r.x, r.y - 20, 2.3);
    } else SB.reset();

    const side = st.side, total = ord.length, natName = side === "fp" ? "Free Peoples" : "Shadow";
    const nav = `<div class="stepnav"><button class="btn" data-step="-1" ${i === 0 ? "disabled" : ""}>Back</button><button class="btn primary" data-step="${done ? -total : 1}">${done ? "Start again" : i === total - 1 ? "Placed, finish" : "Placed, next site"}</button></div>`;
    const head = `<div class="stephead"><span class="kicker">${natName} · ${done ? "done" : `step ${P}${i + 1} of ${total}`}</span></div><div class="progress"><i style="width:${(Math.min(i, total) / total * 100).toFixed(1)}%"></i></div>`;
    let body;
    if (done) {
      // everything not placed is left in the box as reinforcements, per nation
      const re = Object.entries(NATDATA).filter(([n]) => NATIONS[n].side === side);
      const rows = re.map(([n, d]) => `<div class="left-row">${nChip(n)}<div class="left-figs">${["regular", "elite", "leader", "nazgul"].filter((k) => d.reinforcements[k]).map((k) =>
        `<span class="lf"><img src="img/fig/${k === "nazgul" ? "nazgul" : n + "-" + k}.png" alt=""><b>×${d.reinforcements[k]}</b><small>${{ regular: "Regular", elite: "Elite", leader: "Leader", nazgul: "Nazgûl" }[k]}</small></span>`).join("")}</div></div>`).join("");
      body = `${head}${nav}<div class="site">All ${total} sites placed</div><div class="sitemeta"><span class="note">Left in the box as reinforcements:</span></div>
        <div class="leftover">${rows}</div><div></div>`;
    } else {
      const r = byName(ord[i]), n = setupNation(r);
      const photos = figPhotos(r.setup, n);
      body = `${head}${nav}
        <div class="site" title="${esc(r.name)}">${esc(r.name)}</div>
        <div class="sitemeta">${nChip(n)}<span class="tag">Grid ${r.grid}</span><span class="tag study-only">Rulebook ${side === "fp" ? "blue" : "red"} ${rulebookNo(side, ord[i])}</span></div>
        <div class="figs ${photos.length > 5 ? "many" : ""}"><div class="ground"></div><div class="row">${photos.join("")}</div><span class="lbl">The miniatures to place</span></div>
        <div class="units">${Object.entries(r.setup).map(([k, v]) => unitPill(k, v, n)).join("")}</div>`;
    }
    $("#stepcard").innerHTML = body;
    $("#setup-hint").textContent = "Select a numbered marker to jump to it.";
    drawOrderList();
  }
  let dragFrom = null;
  function initOrderList() {
    const ol = $("#orderlist");
    ol.addEventListener("click", (e) => {
      const mv = e.target.closest("[data-mv]"), li = e.target.closest("li.it"); if (!li) return;
      const j = +li.dataset.i;
      if (mv) { e.stopPropagation(); moveItem(j, j + +mv.dataset.mv); } else go(j);
    });
    ol.addEventListener("dragstart", (e) => { const li = e.target.closest("li.it"); if (!li) return; dragFrom = +li.dataset.i; li.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(dragFrom)); });
    ol.addEventListener("dragend", () => { $$("li", ol).forEach((x) => x.classList.remove("dragging", "over")); dragFrom = null; });
    ol.addEventListener("dragover", (e) => { const li = e.target.closest("li.it"); if (li && dragFrom !== null) { e.preventDefault(); $$("li", ol).forEach((x) => x.classList.toggle("over", x === li)); } });
    ol.addEventListener("drop", (e) => { const li = e.target.closest("li.it"); if (li && dragFrom !== null) { e.preventDefault(); moveItem(dragFrom, +li.dataset.i); } });
  }
  function moveItem(from, to) {
    const ord = [...order()];
    if (to < 0 || to >= ord.length || from === to) return;
    const curName = ord[st.i[st.side]];
    const [x] = ord.splice(from, 1); ord.splice(to, 0, x);
    custom[okey()] = ord; store.set("wotr-setup-order6", custom);
    if (curName) st.i[st.side] = ord.indexOf(curName);
    drawSetup();
  }
  function drawOrderList() {
    const ord = order(), i = st.i[st.side], P = st.side === "fp" ? "F" : "S";
    $("#order-note").innerHTML = FINAL ? `${st.mode === "map" ? "Sweeps the board so your hand never doubles back." : "One nation at a time, read across the board."} Drag a site, or use the arrows, to change the order. It is saved in this browser.${custom[okey()] ? " <b>You have changed this order.</b>" : ""}` : (st.mode === "map"
      ? "Map order sweeps the board so your hand never doubles back. It is a first proposal and will need a few changes after real games."
      : "By nation: one nation at a time, and inside each nation the board is read like a page, top-left to top-right, then down. The rulebook's numbers are shown on each step for cross-checking.")
      + ` Drag a site, or use the arrows, to change the order. Your order is saved in this browser.${custom[okey()] ? " <b>You have changed this order.</b>" : ""}`;
    let html = "", lastN = null;
    ord.forEach((name, j) => {
      const r = byName(name), n = setupNation(r);
      if (st.mode === "nation" && n !== lastN) { html += `<li class="grp"><i style="background:${nColor(n)}"></i>${esc(NATIONS[n].name)}</li>`; lastN = n; }
      html += `<li class="it ${j < i ? "done" : j === i ? "cur" : ""}" draggable="true" data-i="${j}"><span class="grip" aria-hidden="true">⠿</span><span class="n">${P}${j + 1}</span><span class="nm"><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${nColor(n)};margin-right:6px"></span>${esc(name)} <span class="note">${Object.entries(r.setup).map(([k, v]) => v + k[0].toUpperCase()).join(" ")}</span></span>
        <span class="mv"><button data-mv="-1" aria-label="Move ${esc(name)} earlier" ${j === 0 ? "disabled" : ""}>↑</button><button data-mv="1" aria-label="Move ${esc(name)} later" ${j === ord.length - 1 ? "disabled" : ""}>↓</button></span></li>`;
    });
    $("#orderlist").innerHTML = html;
  }
  function drawTray() {
    const K = ["regular", "elite", "leader", "nazgul"];
    const rows = Object.keys(NATIONS).map((n) => {
      const on = { regular: 0, elite: 0, leader: 0, nazgul: 0 };
      for (const r of REG) if (r.setup && setupNation(r) === n) for (const k in r.setup) on[k] += r.setup[k];
      const re = NATDATA[n].reinforcements, cell = (v) => v || '<span style="color:var(--ink-3)">–</span>';
      return `<tr><td>${nChip(n, NATIONS[n].code)}</td>${K.map((k) => `<td>${cell(on[k])}</td>`).join("")}${K.map((k) => `<td>${cell(re[k] || 0)}</td>`).join("")}</tr>`;
    }).join("");
    const h = K.map((k) => `<th>${{ regular: "Reg", elite: "Elite", leader: "Ldr", nazgul: "Naz" }[k]}</th>`).join("");
    $("#tray").innerHTML = `<thead><tr><th></th><th colspan="4" style="text-align:center">On the board</th><th colspan="4" style="text-align:center">Reinforcements</th></tr><tr><th>Nation</th>${h}${h}</tr></thead><tbody>${rows}</tbody>`;
  }
  const CHECK = [
    "Lay out the board with room at the sides for discards and dice.", "Ring-bearers figure on Rivendell.",
    "Fellowship Progress counter on step 0, Hidden side up. Corruption counter on step 0.",
    "Companion cards in the Guide box, Gandalf the Grey on top. Set aside Aragorn, Gandalf the White and Gollum.",
    "Companion figures and counters in the Fellowship of the Ring box. Set aside the Gollum figure.",
    "3 Elven Ring counters in the Free Peoples Elven Rings box, Ring side up.",
    "Set aside the Minion cards and figures (Witch-king, Saruman, Mouth of Sauron).",
    "Split both sides' Event cards into Character and Strategy decks by the card back. Shuffle each.",
    "Beige Hunt tiles in an opaque cup: the Hunt Pool. Set aside the blue and red special tiles.",
    "7 red Action dice to Shadow, 4 blue to Free Peoples. Set the 5 Combat dice aside.",
    "Political counters on the track (see the Politics tab). Only the Elves start active among the Free Peoples.",
    "Place the armies with the step-by-step player above.",
  ];
  function drawChecklist() {
    const done = store.get("wotr-setup-check", []);
    $("#checklist").innerHTML = CHECK.map((t, i) => `<li><label for="ck${i}"><input type="checkbox" id="ck${i}" ${done.includes(i) ? "checked" : ""}><span class="sn">${i + 1}</span><span>${esc(t)}</span></label></li>`).join("");
    $("#checklist").addEventListener("change", () => store.set("wotr-setup-check", $$("#checklist input").map((x, i) => x.checked ? i : -1).filter((i) => i >= 0)));
  }

  /* ================================================================ political track */
  const PT_START = { dwarves: [3, false], north: [3, false], rohan: [3, false], elves: [3, true], gondor: [2, false], southrons: [2, true], isengard: [1, true], sauron: [1, true] };
  let PT = {}, ptSel = "gondor", hist = [];
  const flags = { threats: false, worm: false };
  const stepTxt = (d) => d === 0 ? "At War" : `${d} step${d > 1 ? "s" : ""} from war`;
  const ptReset = () => { PT = Object.fromEntries(Object.entries(PT_START).map(([k, [d, a]]) => [k, { d, a }])); };
  const snap = () => hist.push(JSON.stringify({ PT, flags }));
  function log(msg, cls = "") {
    $("#ptlog").insertAdjacentHTML("afterbegin", `<li class="${cls}">${msg}</li>`);
    const last = $("#ptlast"); last.innerHTML = msg; last.className = "ptlast" + (cls === "blocked" ? " blocked" : "");
  }
  const isFP = (n) => NATIONS[n].side === "fp";
  function activate(n, src) {
    const N = NATIONS[n].name;
    if (!isFP(n)) { log(`${N}: Shadow nations are always active.`); return true; }
    if (PT[n].a) { log(`${N} is already active.`); return true; }
    if (n === "rohan" && flags.worm && !["companion", "fellowship", "attacked", "captured"].includes(src)) { log("Wormtongue is in play: Rohan can't be activated this way.", "blocked"); return false; }
    PT[n].a = true; log(`<b>${N}</b> is now active.`, "good");
    if (n === "rohan" && flags.worm) { flags.worm = false; $("#c-worm").checked = false; log("Wormtongue is discarded: Rohan was activated."); }
    return true;
  }
  function advance(n, src, steps = 1) {
    const s = PT[n], N = NATIONS[n].name;
    if (s.d === 0) { log(`${N} is already At War.`, "blocked"); return false; }
    if (src === "muster" && flags.threats && isFP(n) && !s.a) { log(`Threats and Promises: no Muster die on passive ${N}.`, "blocked"); return false; }
    for (let k = 0; k < steps && s.d > 0; k++) {
      if (s.d === 1 && !s.a) { log(`<b>${N}</b> is passive, so it stops at the lock. Activate it first.`, "blocked"); return k > 0; }
      s.d--;
    }
    log(`<b>${N}</b> moves to ${stepTxt(s.d)}.`, "good");
    if (flags.threats && isFP(n) && ["attacked", "captured", "ability"].includes(src)) { flags.threats = false; $("#c-threats").checked = false; log("Threats and Promises is discarded."); }
    return true;
  }
  const COMP = { dwarves: "Gimli", elves: "Legolas", gondor: "Boromir", north: "Strider" };
  const ABILITY = { dwarves: "Gimli in unconquered Erebor", elves: "Legolas in an unconquered Elven Stronghold", gondor: "Boromir in an unconquered Gondor City or Stronghold" };
  const EVENTS = [
    { name: "Wisdom of Elrond", for: ["dwarves", "elves", "gondor", "north", "rohan"], eff: "Activate, +1", run: (n) => { activate(n, "card"); advance(n, "card"); } },
    { name: "A Power too Great", for: ["elves"], eff: "+1", run: (n) => advance(n, "card") },
    { name: "The Power of Tom Bombadil", for: ["north"], eff: "+1", run: (n) => advance(n, "card") },
    { name: "The Red Arrow", for: ["rohan"], eff: "+1", why: () => PT.gondor.a ? "" : "Needs Gondor active", run: (n) => PT.gondor.a ? advance(n, "card") : log("The Red Arrow needs Gondor to be active.", "blocked") },
    { name: "Book of Mazarbul", for: ["dwarves"], eff: "To At War", note: "A Companion in Erebor or Ered Luin", run: (n) => { activate(n, "card"); PT[n].d = 0; log("<b>Dwarves</b> go straight to At War.", "good"); } },
    { name: "Fear! Fire! Foes!", for: ["north"], eff: "To At War", note: "A Companion in The Shire or Bree", run: (n) => { activate(n, "card"); PT[n].d = 0; log("<b>The North</b> goes straight to At War.", "good"); } },
    { name: "There and Back Again", for: ["dwarves", "elves", "north"], eff: "DW, EL, NO +1", note: "Gimli or Legolas in Dale, Erebor or Woodland Realm", run: () => { activate("dwarves", "card"); activate("north", "card"); ["dwarves", "elves", "north"].forEach((x) => advance(x, "card")); } },
    { name: "Stormcrow (Shadow card)", for: ["dwarves", "elves", "gondor", "north", "rohan"], eff: "−1", note: "The Fellowship or a Companion inside the nation", run: (n) => {
      const s = PT[n];
      if (s.d === 0) log(`Stormcrow can't target ${NATIONS[n].name}: it is At War.`, "blocked");
      else if (s.d === 3) log(`${NATIONS[n].name} is already as far from war as it can be.`, "blocked");
      else { s.d++; log(`<b>${NATIONS[n].name}</b> moves back to ${stepTxt(s.d)}. Free Peoples also lose 1 of its units.`); }
    } },
  ];
  function tokHtml(n) {
    const s = PT[n];
    return `<button class="tok ${s.a ? "" : "passive"}" style="--nc:${nColor(n)}" data-n="${n}" aria-pressed="${n === ptSel}" aria-label="${NATIONS[n].name}, ${s.a ? "active" : "passive"}, ${stepTxt(s.d)}">
      <span class="disc" style="--nc:${nColor(n)}"><img src="${counterImg(n, s.a)}" alt="" draggable="false"></span><span class="name" style="color:${inkOn(n)}">${esc(NATIONS[n].short)}</span><span class="st ${s.a ? "on" : "off"}">${s.a ? "Active" : "Passive"}</span></button>`;
  }
  function drawTrack() {
    const col = (side, d) => `<div class="ptcol" data-d="${d}" data-side="${side}">${Object.keys(NATIONS).filter((n) => NATIONS[n].side === side && PT[n].d === d).map(tokHtml).join("")}</div>`;
    const head = `<div></div><div class="pthead"><b>3 steps</b><span>from war</span></div><div class="pthead"><b>2 steps</b><span>from war</span></div><div class="pthead"><b>1 step</b><span>from war</span></div><div></div><div class="pthead war"><b>At War</b><span>fully mobilised</span></div>`;
    const lane = (side) => `<div class="lane-lab ${side}">${side === "fp" ? "Free<br>Peoples" : "Shadow"}</div>${[3, 2, 1].map((d) => col(side, d)).join("")}<div class="gate" title="${side === "fp" ? "Passive nations stop here" : ""}">${side === "fp" ? svg(IC.gate) : ""}</div>${col(side, 0)}`;
    $("#ptrack").innerHTML = `<div class="ptgrid">${head}${lane("fp")}${lane("sh")}</div>
      <div class="ptlegend"><div></div><div style="grid-column:span 3">Not At War: armies can't enter other nations or attack, and Muster dice can't recruit them.</div><div></div><div>Passive nations stop at the lock until activated.</div></div>`;
  }
  function drawBar() {
    const n = ptSel, s = PT[n], N = NATIONS[n], war = s.d === 0, fp = isFP(n);
    const lockBlocked = s.d === 1 && !s.a;
    $("#ptbar").style.setProperty("--nc", nColor(n));
    $("#ptbar").innerHTML = `<div class="who"><span class="disc" style="--nc:${nColor(n)}"><img src="${counterImg(n, s.a)}" alt=""></span>
        <div><span class="kicker">${fp ? "Free Peoples" : "Shadow"}</span><h3>${esc(N.name)}</h3><div class="state">${s.a ? "Active" : "Passive"} · ${stepTxt(s.d)}</div></div></div>
      <ul class="rules"><li class="${war ? "yes" : ""}">Enter other nations</li><li class="${war ? "yes" : ""}">Attack</li><li class="${war ? "yes" : ""}">Recruit with Muster dice</li></ul>
      <div class="ptbtns">
        <button class="btn" data-p="back" ${s.d === 3 ? "disabled" : ""}>◀ Away from war</button>
        ${fp && !s.a ? `<button class="btn wake" data-p="wake">Activate</button>` : ""}
        <button class="btn go" data-p="fwd" ${war ? "disabled" : ""} title="${lockBlocked ? "Passive: activate it first" : ""}">Toward war ▶</button>
      </div>`;
  }
  function actBtn(key, label, eff, why = "", disabled = false) {
    return `<button class="act" data-a="${key}" ${disabled ? "disabled" : ""}><b>${label}</b><span class="eff">${eff}</span>${why ? `<span class="why">${why}</span>` : ""}</button>`;
  }
  function drawActions() {
    const n = ptSel, s = PT[n], fp = isFP(n), N = NATIONS[n].name;
    const musterBlocked = s.d === 0 ? "Already At War" : (!s.a && s.d === 1) ? "Passive: stops at the lock" : (flags.threats && fp && !s.a) ? "Threats and Promises is in play" : "";
    let h = `<div class="actgroup"><h4>In play · ${esc(N)}</h4>`;
    if (fp) h += actBtn("enter", "An enemy Army enters one of its regions", "Activate", n === "rohan" && flags.worm ? "Blocked while Wormtongue is in play" : "");
    h += actBtn("attacked", "One of its Armies is attacked", fp ? "Activate, +1" : "+1");
    h += actBtn("captured", "One of its Settlements is captured", fp ? "Activate, +1" : "+1");
    if (fp) {
      h += actBtn("fellowship", "The Fellowship is declared in its City or Stronghold", "Activate");
      h += actBtn("companion", `${COMP[n] ? COMP[n] + ", or " : ""}Gandalf, Aragorn, Merry or Pippin ends a move in its City or Stronghold`, "Activate");
    }
    h += actBtn("muster", "Use a Muster die", "+1", musterBlocked, !!musterBlocked);
    if (ABILITY[n]) h += actBtn("ability", `${COMP[n]}'s ability: ${ABILITY[n]}`, "+1", "Uses any Action die");
    h += `</div>`;
    const evs = EVENTS.filter((e) => e.for.includes(n));
    if (evs.length) h += `<div class="actgroup"><h4>Event cards</h4>${evs.map((e) => actBtn("ev" + EVENTS.indexOf(e), esc(e.name), e.eff, (e.why && e.why()) || e.note || "")).join("")}</div>`;
    $("#ptactions").innerHTML = h;
  }
  function drawPT() { drawTrack(); drawBar(); drawActions(); $("#pt-undo").disabled = !hist.length; }
  function ptAction(a) {
    const n = ptSel; snap();
    if (a === "enter") activate(n, "enter");
    else if (a === "attacked") { activate(n, "attacked"); advance(n, "attacked"); }
    else if (a === "captured") { activate(n, "captured"); advance(n, "captured"); }
    else if (a === "fellowship") activate(n, "fellowship");
    else if (a === "companion") activate(n, "companion");
    else if (a === "muster") advance(n, "muster");
    else if (a === "ability") advance(n, "ability");
    else if (a.startsWith("ev")) { const e = EVENTS[+a.slice(2)]; log(`Played <b>${esc(e.name)}</b>.`); e.run(n); }
    drawPT();
  }
  function manualMove(n, d, tokEl) {
    const s = PT[n], N = NATIONS[n].name;
    if (s.d === d) { drawPT(); return; }
    if (d === 0 && isFP(n) && !s.a) { log(`<b>${N}</b> is passive and can't enter At War. Activate it first.`, "blocked"); tokEl?.classList.add("shake"); setTimeout(() => tokEl?.classList.remove("shake"), 450); return; }
    snap(); s.d = d; log(`<b>${N}</b> moved to ${stepTxt(d)}.`, "good"); drawPT();
  }
  function initPT() {
    ptReset(); drawPT();
    log("Starting positions from setup. Select a nation, then use the buttons, or drag it.");
    $("#ptbar").addEventListener("click", (e) => {
      const b = e.target.closest("[data-p]"); if (!b || b.disabled) return;
      const n = ptSel, s = PT[n];
      if (b.dataset.p === "fwd") { if (s.d === 1 && !s.a) { log(`<b>${NATIONS[n].name}</b> is passive, so it stops at the lock. Activate it first.`, "blocked"); $(`.tok[data-n="${n}"]`)?.classList.add("shake"); return; } snap(); advance(n, "manual"); drawPT(); }
      if (b.dataset.p === "back") { snap(); s.d = Math.min(3, s.d + 1); log(`<b>${NATIONS[n].name}</b> moved back to ${stepTxt(s.d)}.`); drawPT(); }
      if (b.dataset.p === "wake") { snap(); activate(n, "manual"); drawPT(); }
    });
    $("#ptactions").addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) ptAction(b.dataset.a); });
    $("#pt-undo").addEventListener("click", () => { const h = hist.pop(); if (!h) return; const o = JSON.parse(h); PT = o.PT; Object.assign(flags, o.flags); $("#c-threats").checked = flags.threats; $("#c-worm").checked = flags.worm; log("Undone."); drawPT(); });
    $("#pt-reset").addEventListener("click", () => { snap(); ptReset(); log("Back to the starting positions."); drawPT(); });
    $("#c-threats").addEventListener("change", (e) => { flags.threats = e.target.checked; log(`Threats and Promises ${flags.threats ? "is in play" : "removed"}.`); drawActions(); });
    $("#c-worm").addEventListener("change", (e) => { flags.worm = e.target.checked; log(`Wormtongue ${flags.worm ? "is in play" : "removed"}.`); drawActions(); });
    let drag = null;
    const track = $("#ptrack");
    track.addEventListener("pointerdown", (e) => { const t = e.target.closest(".tok"); if (!t) return; drag = { n: t.dataset.n, el: t, x: e.clientX, y: e.clientY, ghost: null }; t.setPointerCapture(e.pointerId); });
    track.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) { drag.ghost = drag.el.cloneNode(true); drag.ghost.classList.add("ghost"); document.body.appendChild(drag.ghost); drag.el.style.opacity = ".3"; }
      if (drag.ghost) {
        drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px";
        const col = document.elementFromPoint(e.clientX, e.clientY)?.closest(".ptcol");
        $$(".ptcol", track).forEach((c) => c.classList.remove("drop-ok", "drop-bad"));
        if (col && col.dataset.side === NATIONS[drag.n].side) col.classList.add(+col.dataset.d === 0 && isFP(drag.n) && !PT[drag.n].a ? "drop-bad" : "drop-ok");
      }
    });
    const end = (e) => {
      if (!drag) return;
      const d0 = drag; drag = null;
      $$(".ptcol", track).forEach((c) => c.classList.remove("drop-ok", "drop-bad"));
      ptSel = d0.n;
      if (!d0.ghost) { drawPT(); return; }
      d0.ghost.remove(); d0.el.style.opacity = "";
      const col = document.elementFromPoint(e.clientX, e.clientY)?.closest(".ptcol");
      if (col && col.dataset.side === NATIONS[d0.n].side) manualMove(d0.n, +col.dataset.d, d0.el); else drawPT();
    };
    track.addEventListener("pointerup", end); track.addEventListener("pointercancel", end);
    track.addEventListener("keydown", (e) => {
      const t = e.target.closest(".tok"); if (!t) return;
      const n = t.dataset.n;
      if (e.key === "ArrowRight") { e.preventDefault(); ptSel = n; manualMove(n, Math.max(0, PT[n].d - 1), t); }
      if (e.key === "ArrowLeft") { e.preventDefault(); ptSel = n; manualMove(n, Math.min(3, PT[n].d + 1), t); }
      setTimeout(() => $(`.tok[data-n="${n}"]`)?.focus(), 0);
    });
  }

  /* ================================================================ nations */
  function initNations() {
    $("#natlist").innerHTML = Object.entries(NATIONS).map(([n, N]) => `<div class="panel nat"><div class="big" style="background:${nColor(n)}"><img src="${counterImg(n)}" alt="${esc(N.name)} political counter"></div>
      <div><span class="code">${N.code} · ${N.side === "fp" ? "Free Peoples" : "Shadow"}</span><h3><span class="ic" style="background:${nColor(n)};color:${inkOn(n)}">${svg(NI[n])}</span>${esc(N.name)}</h3><p>${FINAL ? `Political counter, and icon: ${N.icon}.` : `Real counter in a ${N.hue} ring, so the colour stays even when the nation is passive. Small icon: ${N.icon}.`}</p></div></div>`).join("");
    $("#sw-orig").innerHTML = Object.keys(NATIONS).map((n) => `<div class="swatch" style="background:${ORIG[n]}" title="${NATIONS[n].name} (printed)"></div>`).join("");
    $("#sw-new").innerHTML = Object.keys(NATIONS).map((n) => `<div class="swatch" style="background:${nColor(n)};color:${inkOn(n)}" title="${NATIONS[n].name}">${svg(NI[n])}</div>`).join("");
    $("#cvdseg").addEventListener("click", (e) => {
      const b = e.target.closest("[data-cvd]"); if (!b) return;
      $$("#cvdseg button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      $("#cvd").className = "panel cvd" + (b.dataset.cvd === "none" ? "" : " cvd-on-" + b.dataset.cvd);
    });
    const G = [[die("fp", "event"), "Event die", "Plays any Event card"], [die("fp", "character"), "Character die", "Plays Character events"], [die("fp", "army"), "Army die", "Plays Army events"],
      [die("fp", "muster"), "Muster die", "Plays Muster events"], [die("fp", "special"), "Will of the West", "Free Peoples special"], [die("sh", "special"), "Eye", "Shadow special: the Hunt"],
      [svg(IC.ring), "Fellowship", "Highlighted on cards"], [svg(IC.nazgul), "Nazgûl", "Highlighted on cards"], [svg(IC.person), "Character", "Companion or Minion named"],
      [svg(IC.die), "Die result", "5+ means 5 or 6"], [svg(IC.corr), "Corruption", "In red on cards"], [svg(IC.gate), "Passive lock", "Political Track"],
      [svg(IC.regular), "Regular", "Army unit"], [svg(IC.elite), "Elite", "Army unit"], [svg(IC.leader), "Leader", "Free Peoples"], [svg(IC.pin), "Place", "In its nation's colour"]];
    $("#icongrid").innerHTML = G.map(([i, a, b]) => `<div class="panel">${i}<div><b>${a}</b>${b}</div></div>`).join("");
  }

  /* ================================================================ tabs */
  const TABS = FINAL ? ["cards", "map", "setup", "politics"] : ["cards", "map", "setup", "politics", "nations", "notes"];
  let activeTab = null;
  function showTab() {
    const t = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "cards";
    if (t === activeTab) return;
    activeTab = t;
    for (const x of TABS) { $("#tab-" + x).hidden = x !== t; $(`.tabs [data-tab="${x}"]`).setAttribute("aria-selected", String(x === t)); }
    window.scrollTo(0, 0);
    if (t === "cards") queueFit($$(".gitem .cardbox", $("#gallery")));
    if (t === "setup") requestAnimationFrame(drawSetup);
  }

  /* ================================================================ print layouts (rendered to PDF by tools/make_pdfs.py) */
  const ready = () => { document.body.dataset.ready = "1"; };
  /* A4 portrait, 3 x 2 cards at 67 x 120 mm (201 x 240 mm), edge to edge so one cut separates two cards,
     crop marks in the margins */
  async function printCards() {
    const order = GROUPS.flatMap(([g]) => CARDS.filter((c) => `${c.faction}|${c.deck}` === g));
    const per = 6, sheets = [];
    for (let i = 0; i < order.length; i += per) sheets.push(order.slice(i, i + per));
    const X = [4.5, 71.5, 138.5, 205.5], Y = [28.5, 148.5, 268.5];
    const marks = X.map((x) => `<i class="cm v" style="left:${x}mm;top:17mm"></i><i class="cm v" style="left:${x}mm;top:270.5mm"></i>`).join("") +
      Y.map((y) => `<i class="cm h" style="top:${y}mm;left:0"></i><i class="cm h" style="top:${y}mm;left:206mm"></i>`).join("");
    const hint = `<div class="print-hint"><b>Print these ${order.length} cards:</b> press Ctrl+P (⌘P on a Mac), choose <b>Save as PDF</b> or your printer, paper <b>A4</b>, scale <b>100% / Actual size</b>, margins <b>None</b>, and turn on <b>Background graphics</b>. Then cut along the marks.</div>`;
    $("#print").innerHTML = hint + sheets.map((cs, s) => `<section class="sheet a4p">${marks}
      <div class="cards">${cs.map((c) => `<div class="cardbox">${renderNew(c, true).html}</div>`).join("")}</div>
      <p class="sheet-foot">War of the Ring Clarity Kit · cards ${s * per + 1}–${s * per + cs.length} of ${order.length} · sheet ${s + 1} of ${sheets.length} · print at 100% (actual size) on A4, then cut along the marks</p></section>`).join("");
    await document.fonts?.ready;
    fit($("#print"));
    // opened from "Print with this style": show the browser's print dialog (choose Save as PDF, A4, 100%)
    if (new URLSearchParams(location.search).get("print") === "1") setTimeout(() => window.print(), 300);
    ready();
  }
  /* A4 landscape, one page per player: the board with the numbered sites in placement order, and the list */
  async function printSetup(variant) {
    if (variant === "rulebook") return printRulebook();
    if (variant === "spread") return printRulebook(true);
    const page = (side) => {
      const ord = BY_NATION[side], P = side === "fp" ? "F" : "S", ink = side === "fp" ? "#1f4d68" : "#7c2216";
      const pts = ord.map((n) => byName(n));
      // dashed path through each nation's sites, in order
      const paths = variant === "plain" ? "" : NATION_ORDER[side].map((nat) => { const rs = pts.filter((r) => setupNation(r) === nat); return rs.length > 1 ? `<polyline points="${rs.map((r) => `${r.x},${r.y - 40}`).join(" ")}" fill="none" stroke="${NHEX(nat)}" stroke-width="7" stroke-dasharray="16 10" stroke-linecap="round" opacity=".95"/>` : ""; }).join("");
      const markers = pts.map((r, i) => `<g><circle cx="${r.x}" cy="${r.y - 40}" r="27" fill="${NHEX(setupNation(r))}" stroke="#fff" stroke-width="4"/><text x="${r.x}" y="${r.y - 40}" fill="${inkOn(setupNation(r))}" font-family="Cinzel, serif" font-weight="700" font-size="24" text-anchor="middle" dominant-baseline="central">${P}${i + 1}</text></g>`).join("");
      const board = `<svg class="pboard" viewBox="0 0 ${BW} ${BH}">${IMG}<rect width="${BW}" height="${BH}" fill="#fff" fill-opacity=".12"/>${paths}${markers}</svg>`;
      let n = 0;
      const groups = NATION_ORDER[side].map((nat) => {
        const items = ord.filter((nm) => setupNation(byName(nm)) === nat);
        const rows = items.map((nm) => { n = ord.indexOf(nm) + 1; const r = byName(nm);
          return `<li><b class="no" style="background:${NHEX(nat)};color:${inkOn(nat)}">${P}${n}</b><span class="nm">${esc(nm)}</span><span class="u">${Object.entries(r.setup).map(([k, v]) => `<span>${svg(IC[k])}${v}</span>`).join("")}</span></li>`; }).join("");
        const re = NATDATA[nat].reinforcements;
        const reTxt = ["regular", "elite", "leader", "nazgul"].filter((k) => re[k]).map((k) => `<span>${svg(IC[k])}${re[k]}</span>`).join("");
        return `<div class="pg"><h4 style="background:${NHEX(nat)};color:${inkOn(nat)}">${svg(NI[nat])}${esc(NATIONS[nat].name)}</h4><ol>${rows}</ol><p class="re">Reinforcements <span class="u">${reTxt}</span></p></div>`;
      }).join("");
      return `<section class="sheet a4l"><header class="ph" style="border-color:${ink}"><div><span class="kick">War of the Ring · Second Edition</span><h1>Army setup · ${side === "fp" ? "Free Peoples" : "Shadow"}</h1></div>
        <p>Place one nation at a time, in the numbered order: ${P}1 to ${P}${ord.length}. Units: <span class="u">${svg(IC.regular)} Regular ${svg(IC.elite)} Elite ${svg(IC.leader)} Leader${side === "sh" ? ` ${svg(IC.nazgul)} Nazgûl` : ""}</span></p></header>
        <div class="pbody">${board}<div class="plist">${groups}</div></div>
        <p class="sheet-foot">War of the Ring Clarity Kit · ${side === "fp" ? "Free Peoples F1–F19" : "Shadow S1–S16"} · board art © Ares Games</p></section>`;
    };
    $("#print").innerHTML = page("fp") + page("sh");
    await document.fonts?.ready;
    await Promise.all($$("#print image").map(() => new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = "img/board.jpg"; })));
    ready();
  }

  /* close copy of the rulebook's Army Setup spread (pp. 16-17) on one A4 landscape page, renumbered in the kit's order:
     Free Peoples list on the left, Shadow list on the right, plain numbers in blue and red squares */
  async function printRulebook(spread = false) {
    const UN = { regular: "Regular", elite: "Elite", leader: "Leader", nazgul: "Nazgûl" };
    const units = (o) => ["regular", "elite", "leader", "nazgul"].filter((k) => o[k]).map((k) => `${o[k]} ${UN[k]}`).join(", ") + ".";
    const col = (side) => NATION_ORDER[side].map((nat) => {
      const ord = BY_NATION[side];
      const items = ord.filter((nm) => setupNation(byName(nm)) === nat).map((nm) => {
        const r = byName(nm);
        return `<div class="rb-it"><b class="rb-no">${ord.indexOf(nm) + 1}</b><div><b>${esc(nm)}:</b><br>${units(r.setup)}</div></div>`;
      }).join("");
      return `<div class="rb-nat"><h3>${esc(NATIONS[nat].name)}</h3>${items}<p class="rb-re"><b>Reinforcements:</b><br>${units(NATDATA[nat].reinforcements)}</p></div>`;
    }).join("");
    const marks = ["fp", "sh"].flatMap((side) => BY_NATION[side].map((nm, i) => { const r = byName(nm);
      return `<g><rect x="${r.x - 20}" y="${r.y - 60}" width="40" height="40" fill="${side === "fp" ? "#1d4f9c" : "#c4251c"}" stroke="#fff" stroke-width="3"/><text x="${r.x}" y="${r.y - 40}" fill="#fff" font-family="Georgia, serif" font-weight="700" font-size="27" text-anchor="middle" dominant-baseline="central">${i + 1}</text></g>`; })).join("");
    if (spread) {
      // two A4 portrait pages like rulebook pp. 16-17: each page holds one side's list and half of the board
      const half = (x0) => `<svg class="rb-board" viewBox="${x0} 0 ${BW / 2} ${BH}">${IMG}${marks}</svg>`;
      const foot = (n) => `<p class="sheet-foot">War of the Ring Clarity Kit · Army setup in the kit's order · page ${n} of 2 · print both pages and lay them side by side · board art © Ares Games</p>`;
      $("#print").innerHTML = `<section class="sheet a4p rb rbs"><div class="rb-panel"><div class="rb-band">Army Setup · Free Peoples</div>
          <div class="rb-body"><div class="rb-col fp">${col("fp")}</div>${half(0)}</div></div>${foot(1)}</section>
        <section class="sheet a4p rb rbs"><div class="rb-panel"><div class="rb-band right">Shadow · Army Setup</div>
          <div class="rb-body sh">${half(BW / 2)}<div class="rb-col sh">${col("sh")}</div></div></div>${foot(2)}</section>`;
      await document.fonts?.ready;
      await new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = "img/board.jpg"; });
      return ready();
    }
    $("#print").innerHTML = `<section class="sheet a4l rb"><div class="rb-panel">
      <div class="rb-band">Army Setup</div>
      <div class="rb-body"><div class="rb-col fp">${col("fp")}</div>
        <svg class="rb-board" viewBox="0 0 ${BW} ${BH}">${IMG}${marks}</svg>
        <div class="rb-col sh">${col("sh")}</div></div></div>
      <p class="sheet-foot">War of the Ring Clarity Kit · Army setup in the kit's order (blue: Free Peoples, red: Shadow) · board art © Ares Games</p></section>`;
    await document.fonts?.ready;
    await new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = "img/board.jpg"; });
    ready();
  }

  /* ================================================================ boot */
  async function boot() {
    const [cards, regions, wording, dice] = await Promise.all(["data/cards.json", "data/regions.json", "data/wording.json", "data/dice_icons.json"].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); })));
    CARDS = cards; REG = regions.regions; WORD = wording; NATDATA = regions.nations; DICE = dice;
    for (const r of REG) { REGBY[fold(r.name)] = r; REGID[r.id] = r; }
    buildTokenizer();
    for (const c of CARDS) { const f = new Set(); [...c.lines, ...(c.combat?.lines || [])].forEach(([, t]) => tokenize(t, f)); for (const id of impliedPlaces(c.lines)) f.add(id); c._places = f; }
    if (MODE === "print-cards") return printCards();
    if (MODE.startsWith("print-setup")) return printSetup(MODE === "print-setup" ? "paths" : MODE.slice("print-setup-".length));
    initMap(); initSetup(); initPT(); initNations();
    window.addEventListener("hashchange", showTab);
    showTab();
    initGallery();
    document.fonts?.ready.then(() => queueFit($$(".gitem .cardbox", $("#gallery"))));
    document.addEventListener("click", (e) => {
      const r = e.target.closest("[data-r]"); if (r) showRegion(r.dataset.r, true);
      const c = e.target.closest("[data-c]"); if (c) { location.hash = "cards"; openZoom(c.dataset.c); }
    });
  }
  boot().catch((err) => {
    document.querySelector("main").insertAdjacentHTML("afterbegin", `<div class="wrap" style="padding-top:20px"><div class="panel pad" style="border-color:var(--bad)">The card and map data didn't load (${esc(err.message)}). Reload the page; if it keeps happening, the data files are missing from the published artifact.</div></div>`);
    console.error(err);
  });
})();
