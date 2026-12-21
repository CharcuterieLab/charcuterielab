// "What to buy" boxes on the dietary pages, plus the Keto book (21 Dec 2026).
// The diet pages had no product links. Each now gets the explainer box with
// picks from the matching Best Buys guides: gluten-free crackers on the
// gluten-free pages, keto snacks on the hub and mixed-diets page, and cheese
// markers everywhere a mixed table needs labels. Only claims the guides make
// are repeated; vegan cheese has no Amazon pick yet, so the vegan and
// vegetarian pages get plant-safe extras (olives, dried fruit) and markers.
// Keto pages (the dietary hub, mixed diets and the keto snacks guide) get a
// Keto & Low-Carb Boards row with the paperback button.
// Plan: content audit, Dietary improve #1 (claude/content-audit-2026-12-20.md).
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { guidePicks, boxHtml, esc } from "./explainer-buys.mjs";
import { KETO_BOOK } from "./boards.mjs";

const GF = ["Gluten-free picks we'd buy", ["gluten-free-crackers", "cheese-markers"], "Sources"];
const PLANT = (who) => [`${who} board extras we'd buy`, ["olives-for-charcuterie", "dried-fruit-for-charcuterie", "cheese-markers"], "Sources"];
// path: [label, guides in order, insert before the h2 that starts with this, keto book row?]
export const DIET_BUYS = {
  "dietary": ["Diet-friendly picks we'd buy", ["keto-snacks", "gluten-free-crackers", "cheese-markers"], "The swap chart", true],
  "dietary/mixed-diets": ["For a table with mixed diets", ["cheese-markers", "gluten-free-crackers", "keto-snacks"], "Questions", true],
  "dietary/gluten-free": [GF[0], GF[1], "Diet label cards"],
  "dietary/questions/is-blue-cheese-gluten-free": GF,
  "dietary/questions/are-gluten-free-crackers-safe-for-celiac": GF,
  "dietary/questions/is-salami-gluten-free": GF,
  "dietary/questions/is-pepperoni-gluten-free": GF,
  "dietary/questions/is-prosciutto-gluten-free": GF,
  "dietary/questions/is-summer-sausage-gluten-free": GF,
  "dietary/vegan": [PLANT("Vegan")[0], PLANT("Vegan")[1], "Diet label cards"],
  "dietary/questions/is-honey-vegan": PLANT("Vegan"),
  "dietary/vegetarian": [PLANT("Vegetarian")[0], PLANT("Vegetarian")[1], "Diet label cards"],
  "dietary/questions/is-parmesan-vegetarian": PLANT("Vegetarian"),
  "dietary/questions/is-gorgonzola-vegetarian": PLANT("Vegetarian"),
  "dietary/questions/which-cheeses-are-vegetarian": PLANT("Vegetarian"),
  "dietary/nut-free": ["Label the board for guests with allergies", ["cheese-markers"], "Diet label cards"],
  "blog/best-keto-snacks": [null, [], "Keto snack questions", true]
};

const ketoRow = () => `<div class="sk-top-row"><div class="sk-top-text"><p class="sk-pill">Our book</p><a class="sk-top-name" href="/books/keto-charcuterie-boards/">Keto &amp; Low-Carb Boards</a><p class="sk-top-line">20 keto boards with the net carbs of every item and full macros per serving.</p></div><div class="sk-top-buy"><a class="button primary sk-buy sk-buy-sm" href="${esc(KETO_BOOK.paperbackUrl)}" target="_blank" rel="noopener">Paperback on Amazon · ${esc(KETO_BOOK.paperbackPrice)}</a></div></div>`;

function before(html, start) {
  const re = /<h2[^>]*>([\s\S]*?)<\/h2>/g;
  let m;
  while ((m = re.exec(html))) if (m[1].replace(/<[^>]+>/g, "").trim().startsWith(start)) return m.index;
  return -1;
}

export async function injectDietBuys(dist) {
  const cache = new Map();
  const done = [], missed = [];
  let picks = 0;
  for (const [path, [label, guides, h2, keto]] of Object.entries(DIET_BUYS)) {
    const f = join(dist, path, "index.html");
    if (!existsSync(f)) { missed.push(`${path} (no page)`); continue; }
    let html = await readFile(f, "utf8");
    if (html.includes('data-db="1"')) continue;
    const lists = [];
    for (const g of guides) {
      if (!cache.has(g)) cache.set(g, { slug: g, ...(await guidePicks(dist, g)) });
      if (cache.get(g).picks.length) lists.push(cache.get(g));
    }
    // One pick per guide when there are 2+ guides, else up to three.
    const per = lists.length >= 2 ? (lists.length === 2 ? [2, 1] : [1, 1, 1]) : [3];
    const rows = lists.flatMap((l, i) => l.picks.slice(0, per[i] || 1).map((p) => ({ ...p, guide: l.slug })));
    let box;
    if (rows.length) {
      box = boxHtml(label, rows, lists);
      if (keto) box = box.replace('<div class="sk-top-row"><p class="sk-top-line">All the picks', `${ketoRow()}\n<div class="sk-top-row"><p class="sk-top-line">All the picks`);
    } else if (keto) {
      box = `<!--nolink--><div class="sk-top xb-buy"><p class="sk-top-label">Want whole keto boards?</p>\n${ketoRow()}\n</div><!--/nolink-->\n`;
    } else { missed.push(`${path} (no Amazon picks)`); continue; }
    let at = before(html, h2);
    if (at < 0) { missed.push(`${path} (no h2 "${h2}")`); continue; }
    while (/<!--nolink-->\s*$/.test(html.slice(0, at))) at = html.slice(0, at).lastIndexOf("<!--nolink-->");
    const wrap = path.startsWith("blog/") ? box : `<div class="gf-skim dt-buys">${box}</div>\n`;
    html = html.slice(0, at) + wrap.replace('<div class="sk-top xb-buy"', '<div class="sk-top xb-buy" data-db="1"') + html.slice(at);
    await writeFile(f, html);
    done.push(path);
    picks += rows.length;
  }
  return { done, missed, picks };
}
