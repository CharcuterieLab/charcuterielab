// "What to buy" box on the Party Planner count pages (21 Dec 2026).
// The count pages had the best click rate on the site but no product links.
// Each /party-planner/charcuterie-board-for-N-people/ page now gets the same
// box the explainers use, right after the shopping list: crackers and salami
// from their Best Buys guides, plus the gear that fits the party size (knives
// for small boards, platters for 25+, grazing-table supplies for 50+). Picks
// come from the guides' own cards and Amazon buttons, so they update with the
// guides. Cheese has no Amazon pick (it's perishable), so the box sends people
// to the cheese-by-type guide instead of linking a product.
// Plan: content audit, Party Planner improve #2 (claude/content-audit-2026-12-20.md).
import { readFile, writeFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { guidePicks, boxHtml } from "./explainer-buys.mjs";

const gearFor = (n) => (n >= 50 ? "grazing-table-supplies" : n >= 25 ? "serving-platters" : "cheese-knife-sets");

export async function injectPartyBuys(dist) {
  const dir = join(dist, "party-planner");
  if (!existsSync(dir)) return { done: [], picks: 0 };
  const cache = new Map();
  const get = async (g) => { if (!cache.has(g)) cache.set(g, { slug: g, ...(await guidePicks(dist, g)) }); return cache.get(g); };
  const done = [];
  let picks = 0;
  for (const d of await readdir(dir)) {
    const m = d.match(/^charcuterie-board-for-(\d+)-people$/);
    if (!m) continue;
    const n = Number(m[1]);
    const f = join(dir, d, "index.html");
    if (!existsSync(f)) continue;
    let html = await readFile(f, "utf8");
    if (html.includes('data-xb="1"')) continue;
    const at = html.indexOf('<section class="pp-section" aria-labelledby="pp-cost">');
    if (at < 0) continue;
    const lists = [];
    for (const g of ["crackers-for-charcuterie", "salami-brands", gearFor(n)]) { const l = await get(g); if (l.picks.length) lists.push(l); }
    const rows = lists.map((l) => ({ ...l.picks[0], guide: l.slug }));
    if (!rows.length) continue;
    const box = boxHtml(`What to buy for ${n} people: our Best Buys picks`, rows, lists)
      .replace('<div class="sk-top-row"><p class="sk-top-line">All the picks, with sources:', '<div class="sk-top-row"><p class="sk-top-line">For the cheese, see <a href="/blog/best-cheese-charcuterie-board/">the best cheese by type</a>. All the picks, with sources:');
    html = html.slice(0, at) + `<div class="pp-section pp-buys gf-skim">${box}</div>\n  ` + html.slice(at);
    await writeFile(f, html);
    done.push(n);
    picks += rows.length;
  }
  return { done, picks };
}
