// "Buy the pair" boxes and partner guide links on pairing pages (14 Dec 2026).
// Pairing pages name the foods that go with an ingredient, and the jarred or
// boxed ones (honey, crackers, nuts, mustard, chocolate...) usually have a
// Best Buys guide with an Amazon pick. Two additions, both built from the
// guides' own pages so nothing is typed twice:
//   1. A box under "The 5 best pairings" (or near the top of the ranked list on
//      drink pages) with up to 3 partners' top Amazon picks, in pairing order.
//   2. In the ranked lists, an "Our picks" link after each partner that has a
//      guide, pointing at that guide.
// Partners map to guides only when the guide sells that food: walnuts are not
// sent to a mixed-nuts guide, figs not to fig jam. Picks without an Amazon
// button are never shown, and no search links are made.
// Plan: claude/content-audit-update-2026-12-14.md (Pairings).
import { readFile, writeFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { guidePicks, esc, topic } from "./explainer-buys.mjs";

// partner slug -> Best Buys guide (without "best-"), when the names differ.
const SYN = {
  honey: "honey-for-cheese", "raw-honey": "honey-for-cheese", "truffle-honey": "truffle-honey", "hot-honey": "hot-honey",
  "water-crackers": "water-crackers", "gluten-free-crackers": "gluten-free-crackers",
  "whole-grain-mustard": "mustard-for-charcuterie", "spicy-brown-mustard": "mustard-for-charcuterie", "dijon-mustard": "mustard-for-charcuterie", mustard: "mustard-for-charcuterie",
  "smoked-almonds": "smoked-almonds", "marcona-almonds": "marcona-almonds", pistachios: "pistachios", "candied-pecans": "candied-pecans",
  "mixed-nuts": "mixed-nuts",
  "dill-pickles": "pickles-for-charcuterie", pickles: "pickles-for-charcuterie", cornichons: "cornichons", pepperoncini: "jarred-peppers", "peppadew-peppers": "jarred-peppers",
  "dark-chocolate": "dark-chocolate", "chocolate-covered-pretzels": "chocolate-covered-pretzels", "chocolate-truffles": "chocolate-truffles",
  "mini-pretzels": "pretzels-for-charcuterie", pretzels: "pretzels-for-charcuterie", "pita-chips": "pita-chips", "kettle-chips": "kettle-chips",
  crostini: "crostini-toasts", breadsticks: "breadsticks", grissini: "breadsticks", "fruit-and-nut-crisps": "fruit-and-nut-crisps", "cheese-straws": "cheese-straws",
  "olive-oil": "olive-oil-for-dipping", "kalamata-olives": "olives-for-charcuterie", "castelvetrano-olives": "olives-for-charcuterie", olives: "olives-for-charcuterie", "green-olives": "green-olives",
  "olive-tapenade": "olive-tapenade", tapenade: "olive-tapenade", hummus: "hummus", blini: "blini", "pepper-jelly": "pepper-jelly",
  "fig-jam": "fig-jam", "quince-paste": "quince-paste", membrillo: "quince-paste", "balsamic-glaze": "balsamic-glaze", "bacon-jam": "bacon-jam", honeycomb: "honeycomb",
  "strawberry-jam": "strawberry-jam", "medjool-dates": "medjool-dates", "dried-apricots": "dried-fruit-for-charcuterie", "dried-cherries": "dried-fruit-for-charcuterie", "dried-cranberries": "dried-fruit-for-charcuterie",
  "cocktail-cherries": "cocktail-cherries", "marinated-artichoke-hearts": "marinated-artichoke-hearts", "smoked-oysters": "smoked-oysters", caviar: "caviar",
  "beef-jerky": "beef-jerky", "summer-sausage": "summer-sausage", "jamon-serrano": "jamon-serrano", "jamon-iberico": "jamon-iberico", nduja: "nduja",
  "genoa-salami": "salami-brands", salami: "salami-brands", soppressata: "soppressata-brands", pate: "pate", "meat-sticks": "meat-sticks"
};

// A pick only stands in for a partner when its name names that food
// ("Dried cranberries" never shows an apricot pick from the dried-fruit guide).
const ALIAS = { grissini: ["breadstick"], "meat-sticks": ["stick"], honeycomb: ["honeycomb", "comb"], "olive-oil": ["olive oil", "extra virgin"], membrillo: ["quince", "membrillo"], "whole-grain-mustard": ["whole grain"] };
const STOP = new Set(["mini", "whole", "grain", "dried", "fresh", "aged", "smoked", "spicy", "brown", "sticks", "beef", "with", "and", "mustard", "olives", "olive"]);
function namesPartner(slug, partner, pick) {
  const n = pick.toLowerCase();
  if (ALIAS[slug] && ALIAS[slug].some((a) => n.includes(a))) return true;
  const words = partner.toLowerCase().replace(/&amp;|\(.*?\)/g, " ").split(/[^a-z]+/).filter((w) => w.length >= 3 && !STOP.has(w));
  return words.some((w) => n.includes(w.slice(0, Math.max(3, w.length - 2))));
}

// Drink pages (wine, beer, spirits, cocktails, zero-proof): their partners are
// mostly cheeses Amazon doesn't sell, so the box leads with what you pour or
// pour into, then adds one food partner that has a pick (17 Dec 2026).
const DRINK_GEAR = [
  [/^\/pairings\/zero-proof\/coffee\/$/, []], // food partners only (21 Dec 2026)
  [/^\/pairings\/zero-proof\/$/, ["non-alcoholic-wine", "non-alcoholic-beer", "sparkling-cider"], "Bottles to try for Dry January"],
  [/^\/pairings\/wine\/(champagne-prosecco|moscato)\/$/, ["champagne-glasses", "ice-buckets-and-wine-chillers", "wine-preservers"]],
  [/^\/pairings\/wine\/mulled-wine\/$/, ["mulled-wine", "hot-cocoa-mix"]],
  [/^\/pairings\/wine\/(port|sherry)\/$/, ["wine-decanters", "wine-glasses"]],
  [/^\/pairings\/wine\/[^/]+\/$/, ["wine-glasses", "wine-openers"]],
  [/^\/pairings\/beer\/hard-cider\/$/, ["pretzels-for-charcuterie", "sparkling-cider"]],
  [/^\/pairings\/beer\/[^/]+\/$/, ["pretzels-for-charcuterie", "non-alcoholic-beer"]],
  [/^\/pairings\/cocktails\/$/, ["cocktail-cherries", "smoke-infusers"], "What to buy for cocktail night"],
  // gin, tequila, rum and sake (20 Dec 2026): no gear guide fits, so food partners only
  [/^\/pairings\/spirits\/(gin|tequila-mezcal|rum|sake)\/$/, []],
  [/^\/pairings\/spirits\/[^/]+\/$/, ["cocktail-cherries", "smoke-infusers"]]
];

function partnerGuide(slug, guides) {
  for (const g of [SYN[slug], slug, `${slug}-brands`, `${slug}-for-charcuterie`, `${slug}-for-cheese`]) if (g && guides.has(g)) return g;
  return null;
}

async function pairingPages(dist) {
  const out = [];
  const root = join(dist, "pairings");
  for (const sec of await readdir(root, { withFileTypes: true })) {
    if (!sec.isDirectory()) continue;
    const direct = join(root, sec.name, "index.html");
    if (existsSync(direct)) out.push(direct);
    for (const sub of await readdir(join(root, sec.name), { withFileTypes: true })) {
      const f = join(root, sec.name, sub.name, "index.html");
      if (sub.isDirectory() && existsSync(f)) out.push(f);
    }
  }
  return out;
}

function boxHtml(subject, rows, guides, label) {
  const items = rows.map((p) => `<div class="sk-top-row"><div class="sk-top-text"><p class="sk-pill">${esc(p.partner)}${p.rank ? ` · Pairing #${p.rank}` : p.pill && !label ? "" : p.pill ? ` · ${esc(p.pill)}` : ""}</p><a class="sk-top-name" href="/blog/best-${p.guide}/#${p.id}">${esc(p.name)}</a>${p.line ? `<p class="sk-top-line">${esc(p.line)}</p>` : ""}</div><div class="sk-top-buy"><a class="button primary sk-buy sk-buy-sm" href="${p.amazon}" target="_blank" rel="noopener">Check price on Amazon</a></div></div>`).join("\n");
  const more = guides.map((g) => `<a href="/blog/best-${g.slug}/">${esc(g.title)}</a>`).join(" · ");
  // Pairing pages have no .post-body, so the .gf-skim wrapper carries the sk-top styles.
  return `<!--nolink--><div class="gf-skim"><div class="sk-top xb-buy pb-buy" data-pb="1"><p class="sk-top-label">${label ? esc(label) : `Buy the pair${subject ? `: what to get with ${esc(subject)}` : ""}`}</p>
${items}
<div class="sk-top-row"><p class="sk-top-line">All the picks, with sources: ${more}</p></div>
</div></div><!--/nolink-->\n`;
}

export async function injectPairingBuys(dist) {
  const guides = new Map();
  for (const d of await readdir(join(dist, "blog"))) if (d.startsWith("best-")) guides.set(d.slice(5), null);
  const picksOf = async (g) => { if (guides.get(g) === null) guides.set(g, await guidePicks(dist, g)); return guides.get(g); };
  let boxes = 0, links = 0, pages = 0, drinkBoxes = 0;
  const none = [];
  for (const f of await pairingPages(dist)) {
    let html = await readFile(f, "utf8");
    if (html.includes('data-pb="1"')) continue;
    // Partners in page order: the podium first, then the ranked lists.
    const order = [], rank = new Map();
    const podium = html.match(/<ol class="pr-podium">([\s\S]*?)<\/ol>/);
    if (podium) for (const m of podium[1].matchAll(/<h3><a href="\/(?:ingredients|pairings\/food)\/([^/"]+)\/">([^<]+)<\/a><\/h3>/g)) { if (!rank.has(m[1])) { rank.set(m[1], rank.size + 1); order.push([m[1], m[2]]); } }
    for (const m of html.matchAll(/<p class="pr-rank-name"><a href="\/(?:ingredients|pairings\/food)\/([^/"]+)\/">([^<]+)<\/a>/g)) if (!order.some(([s]) => s === m[1])) order.push([m[1], m[2]]);
    const path = "/" + f.slice(dist.length).replace(/^\/+/, "").replace(/index\.html$/, "");
    const drink = DRINK_GEAR.find(([re]) => re.test(path));
    if (drink) {
      if (html.includes('data-pb="1"')) continue;
      const foods = [];
      for (const m of html.matchAll(/href="\/pairings\/food\/([^/"]+)\/">([^<]+)<\/a>/g)) if (!foods.some(([x]) => x === m[1])) foods.push([m[1], m[2]]);
      const rows = [], used = [], seen = new Set();
      for (const g of drink[1]) {
        if (rows.length >= (drink[1].length >= 3 ? 3 : 2) || !guides.has(g)) continue;
        const gp = await picksOf(g);
        const p = gp.picks.find((x) => !seen.has(x.amazon));
        if (!p) continue;
        seen.add(p.amazon); rows.push({ ...p, guide: g, partner: topic(g), rank: 0 }); used.push({ slug: g, title: gp.title });
      }
      for (const [slug, name] of foods) {
        if (rows.length >= 3) break;
        const g = partnerGuide(slug, guides);
        if (!g || used.some((u) => u.slug === g)) continue;
        const gp = await picksOf(g);
        const p = gp.picks.find((x) => !seen.has(x.amazon) && namesPartner(slug, name, x.name));
        if (!p) continue;
        seen.add(p.amazon); rows.push({ ...p, guide: g, partner: (n => n.charAt(0).toUpperCase() + n.slice(1))(name.replace(/&amp;/g, "&")), rank: 0 }); used.push({ slug: g, title: gp.title });
      }
      if (rows.length >= 2) {
        const who = ((html.match(/<h2 id="best-h">The best pairings for ([^<]+)<\/h2>/) || [])[1] || "").replace(/&amp;/g, "&");
        const label = drink[2] || (who ? `What to buy for ${who} night` : "What to buy for the board");
        let at = -1;
        const best = html.search(/<section class="bl-section"[^>]*aria-labelledby="best-h"/);
        if (best >= 0) { const e = html.indexOf("</section>", best); at = e >= 0 ? e + 10 : -1; }
        if (at < 0) at = html.indexOf('<ul class="pr-items">');
        if (at >= 0) { html = html.slice(0, at) + boxHtml("", rows, used, label) + html.slice(at); boxes++; drinkBoxes++; await writeFile(f, html); }
        else none.push(path);
      }
      continue;
    }
    if (!order.length) continue;
    pages++;
    // 2. "Our picks" links in the ranked lists.
    html = html.replace(/(<p class="pr-rank-name"><a href="\/(?:ingredients|pairings\/food)\/([^/"]+)\/">[^<]+<\/a>[\s\S]*?<\/p><p class="pr-rank-why">)([\s\S]*?)(<\/p>)/g, (all, head, slug, why, end) => {
      const g = partnerGuide(slug, guides);
      if (!g || why.includes("pb-link")) return all;
      links++;
      return `${head}${why} <a class="pb-link" href="/blog/best-${g}/">Our picks &rarr;</a>${end}`;
    });
    // 1. The box: the first 3 partners whose guide has an Amazon pick.
    const rows = [], used = [], seen = new Set();
    for (const [slug, name] of order) {
      if (rows.length >= 3) break;
      const g = partnerGuide(slug, guides);
      if (!g || used.some((u) => u.slug === g)) continue;
      const gp = await picksOf(g);
      const p = gp.picks.find((x) => !seen.has(x.amazon) && namesPartner(slug, name, x.name));
      if (!p) continue;
      seen.add(p.amazon);
      rows.push({ ...p, guide: g, partner: name.replace(/&amp;/g, "&"), rank: rank.get(slug) || 0 });
      used.push({ slug: g, title: gp.title });
    }
    if (rows.length >= 2) {
      const subject = (html.match(/<h2 id="top-h">The 5 best pairings for ([^<]+)<\/h2>/) || [])[1] || "";
      let at = html.search(/<section class="bl-section"[^>]*aria-labelledby="bite-h"/);
      if (at < 0) { const t = html.search(/<section class="bl-section"[^>]*aria-labelledby="top-h"/); if (t >= 0) { const e = html.indexOf("</section>", t); at = e >= 0 ? e + 10 : -1; } }
      if (at < 0) at = html.search(/<section class="bl-section[^"]*fp-all/);
      if (at >= 0) { html = html.slice(0, at) + boxHtml(subject.replace(/&amp;/g, "&"), rows, used) + html.slice(at); boxes++; }
      else none.push(f.replace(dist, ""));
    }
    await writeFile(f, html);
  }
  return { pages, boxes, links, none, drinkBoxes };
}
