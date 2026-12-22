// Checks the card-text highlighter: every nation word in every card text (official wording, and the
// hand-written plain wording) must end up highlighted as a nation, place or character.
// Usage: node tools/check_tokens.mjs        (exit code 1 if anything is missed)
import fs from "fs";

const cards = JSON.parse(fs.readFileSync("site/data/cards.json", "utf8"));
const word = JSON.parse(fs.readFileSync("site/data/wording.json", "utf8"));
const regs = JSON.parse(fs.readFileSync("site/data/regions.json", "utf8")).regions.map((r) => r.name);
const src = fs.readFileSync("site/app.js", "utf8");
// reuse the exact pattern lists from the page
const grab = (name) => eval(src.match(new RegExp(`const ${name} = (\\[[^;]*?\\]);`, "s"))[1]);
const who = grab("who"), nation = grab("nation");
const rx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const places = [...regs, "the Woodland Realm", "The Grey Havens"].sort((a, b) => b.length - a.length).map((n) => rx(n).replace(/^The /, "[Tt]he "));
places.push("North(?= (?:and|or|and/or) South Dunland)");
const RE = new RegExp(`(?<place>(?:${places.join("|")}))(?![\\w'])|(?<who>\\b(?:${who.join("|")})\\b)|(?<nat>${nation.join("|")})`, "g");

const texts = [];
for (const c of cards) {
  for (const [, t] of c.lines) texts.push([c.title, t]);
  for (const [, t] of c.combat?.lines || []) texts.push([c.title, t]);
}
for (const [id, w] of Object.entries(word)) if (!id.startsWith("_")) for (const t of [w.pre, w.while, w.end, ...(w.steps || [])].filter(Boolean)) texts.push([id, t]);

const NATWORD = /\b(Dwarv\w*|Elv\w*|Gondor|North|Rohan|Isengard|Sauron|Southrons?|Easterlings?)\b/g;
let missed = 0, hits = 0;
for (const [title, t] of texts) {
  const covered = new Array(t.length).fill(null);
  for (const m of t.matchAll(RE)) {
    const k = m.groups.place ? "place" : m.groups.who ? "who" : "nation";
    if (k === "nation") hits++;
    for (let i = m.index; i < m.index + m[0].length; i++) covered[i] = k;
  }
  for (const m of t.matchAll(NATWORD)) {
    if (/^Elven (Rings?|Cloaks|Rope)/.test(t.slice(m.index))) continue; // items, not the nation
    if (!covered[m.index]) { missed++; console.log("MISSED:", title, "|", t.slice(Math.max(0, m.index - 30), m.index + 30)); }
  }
  const d = t.search(/North (and|or|and\/or) South Dunland/);
  if (d >= 0) console.log(`"North … South Dunland" in ${title} → highlighted as ${covered[d]}`);
}
console.log(`${texts.length} texts, ${hits} nation highlights, ${missed} nation words missed`);
process.exit(missed ? 1 : 0);
