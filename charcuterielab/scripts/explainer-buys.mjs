// "What to buy" boxes on explainers (14 Dec 2026).
// The 25 most-clicked explainers (Search Console, Nov 15 to Dec 12) answer a
// question that ends in a purchase, but carried almost no product links. Each
// one now gets a short box with three picks lifted from the matching Best Buys
// guides: the pick's name (linking to its card in the guide), the first line
// of its "Why it's here", and the guide's own Amazon button. Nothing is typed
// twice: when a guide's picks or ASINs change, the box follows on the next
// build. Picks without an Amazon button are skipped, never given a search link.
// Plan: claude/content-audit-update-2026-12-14.md (action 1).
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

// slug: [label, insert before this h2 id, Best Buys guides (without "best-") in order of preference]
export const EXPLAINER_BUYS = {
  "does-salami-go-bad": ["Make salami last longer", "on-a-charcuterie-board-the-2-hour-rule", ["vacuum-sealers", "cheese-paper", "food-storage-containers"]],
  "how-to-slice-cured-meat": ["Tools for thin, even slices", "shape-the-slices", ["meat-slicer", "carving-knives"]],
  "how-to-cure-meat-at-home": ["Gear for your first cure", "the-5-steps", ["home-curing-kits", "kitchen-scales", "vacuum-sealers"]],
  "fruit-platter-ideas": ["For serving the platter", "dips", ["serving-platters", "chilled-serving-trays", "caramel-sauce"]],
  "what-to-serve-with-raclette": ["For your raclette night", "raclette-party-timeline", ["raclette-grills", "cast-iron-skillets", "cornichons"]],
  "fondue-dippers": ["The pot and the platter", "3-fondue-platters-to-copy", ["fondue-sets", "serving-platters", "cornichons"]],
  "how-to-fold-meat-charcuterie-board": ["Slices that fold well", "why-the-slices-crack-or-tear", ["salami-brands", "meat-slicer"]],
  "adult-lunchables": ["Boxes and crackers for lunch", "which-box-to-use", ["bento-snack-boxes", "crackers-for-charcuterie"]],
  "finger-foods": ["Party shortcuts and serving gear", "how-to-set-up-the-table", ["frozen-appetizers", "slow-cookers-for-dips", "serving-platters"]],
  "charcuterie-gift-basket": ["Rather send one ready-made?", "shopping-tips", ["charcuterie-gift-baskets-amazon", "charcuterie-gift-boxes"]],
  "what-bread-for-charcuterie-board": ["Bread and crackers we'd buy", "skip", ["crackers-for-charcuterie", "crostini-toasts", "breadsticks"]],
  "make-charcuterie-board-night-before": ["What keeps a board fresh overnight", "day-of", ["cheese-paper", "chilled-serving-trays", "cheese-domes"]],
  "types-of-cured-meat": ["Cured meats worth buying", "how-made", ["salami-brands", "prosciutto-brands", "meats-charcuterie-board"]],
  "how-much-does-a-charcuterie-board-cost": ["Ready-made boards and boxes", "what-it-costs-to-buy-one", ["charcuterie-boxes", "charcuterie-gift-boxes"]],
  "cheeses-from-mild-to-strong": ["For a mild-to-strong tasting", "board", ["cheese-markers", "honey-for-cheese", "cheese-knife-sets"]],
  "how-to-cut-cheese-charcuterie-board": ["The knives that make it easy", "cut-cold-serve-warm", ["cheese-knife-sets", "cheese-slicers"]],
  "how-to-transport-charcuterie-board": ["Gear for getting it there cold", "car", ["soft-coolers", "chilled-serving-trays", "picnic-baskets"]],
  "charcuterie-board-etiquette": ["Make the polite thing the easy thing", "hosts", ["cheese-knife-sets", "small-bowls-for-charcuterie", "cheese-markers"]],
  "types-of-cheese": ["Cut, serve and store any cheese", "how-made", ["cheese-knife-sets", "cheese-paper", "cheese-domes"]],
  "what-to-serve-with-charcuterie-board": ["Easy extras we'd buy", "additional-food-elements", ["crackers-for-charcuterie", "honey-for-cheese", "wine-for-charcuterie-board"]],
  "types-of-salami": ["Salami worth buying", "storage", ["salami-brands", "soppressata-brands", "salami-of-the-month-clubs"]],
  "charcuterie-board-olives": ["Olives we'd buy", "serve", ["olives-for-charcuterie", "green-olives", "small-bowls-for-charcuterie"]],
  "charcuterie-skewers": ["Picks and platters for skewers", "how-to-build-them", ["charcuterie-board-accessories", "serving-platters"]],
  "how-long-charcuterie-board-last": ["Keep the board cold for longer", "board-safety-at-different-occasions", ["chilled-serving-trays", "cheese-domes"]],
  "how-to-store-charcuterie-board": ["What to store leftovers in", "how-long", ["cheese-storage-containers", "cheese-paper", "vacuum-sealers"]],
  "charcuterie-board-nuts": ["Nuts we'd buy", "skip", ["mixed-nuts", "marcona-almonds", "pistachios"]],
  "halal-charcuterie-board": ["Halal meats you can order", "board-for-8", ["halal-salami"]],
  "turkey-charcuterie-board": ["A board big enough for the turkey", "make-ahead-timing", ["end-grain-cutting-boards", "serving-platters"]],
  "leftover-charcuterie": ["What to keep leftovers in", "buy-less-next-time", ["cheese-paper", "vacuum-sealers"]],
  "temperature-guide": ["Keep cheese at the right temperature", "when-you-can-t-wait", ["chilled-serving-trays", "cheese-domes"]],
  "charcuterie-board-sizes": ["Boards in every size", "shape", ["charcuterie-boards", "end-grain-cutting-boards", "marble-and-slate-cheese-boards"]],
  "meat-and-cheese-tray": ["Trays and meats for a tray", "ahead", ["serving-platters", "chilled-serving-trays", "salami-brands"]],
  "wedding-charcuterie-grazing-table": ["Supplies for a grazing table", "the-timeline", ["grazing-table-supplies", "chafing-dishes-and-buffet-servers", "serving-platters"]],
  "how-much-charcuterie-per-person": ["Weigh it, then buy it", "the-budget-calculation", ["kitchen-scales", "meats-charcuterie-board", "cheese-charcuterie-board"]],
  "mold-on-cheese": ["Keep it from molding next time", "sources", ["cheese-paper", "vacuum-sealers", "cheese-domes"]],
  // Super Bowl and Valentine's posts (15 Dec 2026)
  "super-bowl-valentines-day-party": ["What to buy for the game and the date", "one-board-for-both-the-heart", ["queso", "salami-brands", "chocolate-covered-strawberries"]],
  "super-bowl-snack-board": ["Snack board shortcuts we'd buy", "keep-it-safe-and-fresh", ["queso", "tortilla-chips", "pretzels-for-charcuterie"]],
  "how-much-food-super-bowl-party": ["Game-day picks that keep", "buying-for-a-crowd-without-waste", ["queso", "salami-brands", "tortilla-chips"]],
  "galentines-charcuterie-board": ["Sweet extras for the board", "what-to-pour", ["chocolate-covered-strawberries", "store-bought-macarons", "honey-for-cheese", "fig-jam"]],
  "valentines-dessert-board": ["Chocolate we'd put on it", "build-it-in-10-minutes", ["chocolate-truffles", "dark-chocolate", "chocolate-covered-strawberries"]],
  "blue-cheese-charcuterie-board": ["What to put next to the blue", "pairs", ["honey-for-cheese", "fig-jam", "crackers-for-charcuterie"]]
};

const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const decode = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

function firstSentence(text, max = 120) {
  const t = decode(text);
  const m = t.match(/^.{20,}?[.!?](?=\s|$)/);
  let s = (m ? m[0] : t).trim();
  if (s.length > max) s = s.slice(0, s.lastIndexOf(" ", max - 1)).replace(/[,;:]$/, "") + "…";
  return s;
}

// The guide's cards, in order, with only those carrying an Amazon button.
export async function guidePicks(dist, slug) {
  const f = join(dist, "blog", `best-${slug}`, "index.html");
  if (!existsSync(f)) return { title: "", picks: [] };
  const html = await readFile(f, "utf8");
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  const title = h1 ? decode(strip(h1[1])) : slug;
  const picks = [];
  for (const m of html.matchAll(/<article class="sk-card" id="(pick-\d+)">([\s\S]*?)<\/article>/g)) {
    const [, id, card] = m;
    const amz = card.match(/class="[^"]*\bsk-buy\b[^"]*" href="(https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10})/);
    const name = card.match(/<h3>([\s\S]*?)<\/h3>/);
    if (!amz || !name) continue;
    const pill = card.match(/<p class="sk-pill">([\s\S]*?)<\/p>/);
    const why = card.match(/<p class="sk-why"><strong>[^<]*<\/strong>\s*([\s\S]*?)<\/p>/);
    picks.push({ id, name: decode(strip(name[1])), pill: pill ? decode(strip(pill[1])) : "", line: why ? firstSentence(strip(why[1])) : "", amazon: amz[1] });
  }
  return { title, picks };
}

// "crackers-for-charcuterie" -> "Crackers", "chilled-serving-trays" -> "Chilled serving trays"
export const topic = (slug) => { const t = slug.replace(/-(for-charcuterie-board|for-charcuterie|charcuterie-board|for-cheese-board|for-cheese|brands)$/, "").replace(/-/g, " "); return (t.charAt(0).toUpperCase() + t.slice(1)).replace(/^Non alcoholic/, "Non-alcoholic"); };

export function boxHtml(label, rows, guides) {
  const many = guides.length > 1;
  const items = rows.map((p) => `<div class="sk-top-row"><div class="sk-top-text"><p class="sk-pill">${esc(many ? (p.pill ? `${topic(p.guide)} · ${p.pill}` : topic(p.guide)) : (p.pill || topic(p.guide)))}</p><a class="sk-top-name" href="/blog/best-${p.guide}/#${p.id}">${esc(p.name)}</a>${p.line ? `<p class="sk-top-line">${esc(p.line)}</p>` : ""}</div><div class="sk-top-buy"><a class="button primary sk-buy sk-buy-sm" href="${p.amazon}" target="_blank" rel="noopener">Check price on Amazon</a></div></div>`).join("\n");
  const more = guides.map((g) => `<a href="/blog/best-${g.slug}/">${esc(g.title)}</a>`).join(" · ");
  return `<!--nolink--><div class="sk-top xb-buy" data-xb="1"><p class="sk-top-label">${esc(label)}</p>
${items}
<div class="sk-top-row"><p class="sk-top-line">All the picks, with sources: ${more}</p></div>
</div><!--/nolink-->\n`;
}

export async function injectExplainerBuys(dist) {
  const done = [], missed = [];
  let picks = 0;
  const cache = new Map();
  for (const [slug, [label, before, guides]] of Object.entries(EXPLAINER_BUYS)) {
    const f = join(dist, "blog", slug, "index.html");
    if (!existsSync(f)) { missed.push(`${slug} (no page)`); continue; }
    let html = await readFile(f, "utf8");
    if (html.includes('data-xb="1"')) continue;
    const lists = [];
    for (const g of guides) {
      if (!cache.has(g)) cache.set(g, await guidePicks(dist, g));
      const gp = cache.get(g);
      if (gp.picks.length) lists.push({ slug: g, ...gp });
    }
    // Round-robin across guides, so each guide gives its best pick first.
    const rows = [], seen = new Set();
    // One pick per guide when three or more have picks, two when two do.
    const cap = lists.length >= 3 ? 1 : lists.length === 2 ? 2 : 3;
    for (let i = 0; rows.length < 3 && lists.some((l) => l.picks[i]); i++) {
      for (const l of lists) {
        const p = l.picks[i];
        const n = rows.filter((r) => r.guide === l.slug).length;
        if (p && !seen.has(p.amazon) && n < cap && rows.length < 3) { seen.add(p.amazon); rows.push({ ...p, guide: l.slug }); }
      }
    }
    if (!rows.length) { missed.push(`${slug} (no Amazon picks in ${guides.join(", ")})`); continue; }
    // Insert before the chosen h2; if the book shelf sits right there, use the next h2.
    let at = html.indexOf(`<h2 id="${before}"`);
    if (at < 0) { missed.push(`${slug} (no h2 #${before})`); continue; }
    const back = html.slice(Math.max(0, at - 6000), at);
    if (/<aside class="book-shelf"[\s\S]*<\/aside>\s*$/.test(back)) {
      const next = html.indexOf("<h2", at + 4);
      if (next > 0) at = next;
    }
    // Never split a nolink marker from the block it opens.
    while (/<!--nolink-->\s*$/.test(html.slice(0, at))) at = html.slice(0, at).lastIndexOf("<!--nolink-->");
    const used = lists.filter((l) => rows.some((r) => r.guide === l.slug));
    html = html.slice(0, at) + boxHtml(label, rows, used) + html.slice(at);
    await writeFile(f, html);
    done.push(slug);
    picks += rows.length;
  }
  return { done, missed, picks };
}
