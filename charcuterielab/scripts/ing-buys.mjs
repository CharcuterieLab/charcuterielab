// "Buy it" box near the top of ingredient pages (21 Dec 2026).
// Ingredient pages get the most impressions on the site but almost no product
// links. Where a Best Buys guide covers that exact food (brie -> best-brie-brands)
// or a close one (genoa-salami -> best-salami-brands), the page now gets the
// explainer box with up to three of that guide's Amazon picks, right after the
// lede. Picks come from the guide's own cards on each build; picks without an
// Amazon button are skipped, and a page whose guide has none gets no box.
// Plan: content audit, Ingredients improve #1 (claude/content-audit-2026-12-20.md).
import { readFile, writeFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { guidePicks, boxHtml, topic } from "./explainer-buys.mjs";

// Close matches: ingredient slug -> Best Buys guide (without "best-").
const g = (guide, slugs) => Object.fromEntries(slugs.split(" ").map((s) => [s, guide]));
export const CLOSE = {
  ...g("cheddar-brands", "aged-cheddar sharp-white-cheddar smoked-cheddar"),
  ...g("gouda-brands", "aged-gouda smoked-gouda"),
  ...g("provolone-brands", "aged-provolone"),
  ...g("parmesan-brands", "parmigiano-reggiano grana-padano"),
  ...g("cheese-charcuterie-board", "cheese"),
  ...g("mexican-cheeses", "cotija queso-fresco oaxaca"),
  ...g("goat-cheese-brands", "fresh-chevre bucheron crottin-de-chavignol cranberry-goat-cheese drunken-goat humboldt-fog sainte-maure valencay"),
  ...g("blue-cheese-brands", "cambozola danish-blue maytag-blue point-reyes-original-blue rogue-river-blue roquefort bleu-dauvergne shropshire-blue"),
  ...g("triple-creme-cheese", "triple-creme brillat-savarin saint-andre delice-de-bourgogne"),
  ...g("cranberry-cheese", "wensleydale-cranberry"),
  ...g("herb-cheese-spreads", "boursin"),
  ...g("store-bought-cheese-balls", "cheese-ball"),
  ...g("cheese-crisps", "cheddar-crisps parmesan-crisps"),
  ...g("vegan-cheese", "vegan-brie cashew-cheese vegan-cream-cheese"),
  ...g("truffle-cheese", "sottocenere"),
  ...g("swiss-cheese", "baby-swiss emmental jarlsberg"),
  ...g("burrata", "stracciatella"),
  ...g("fresh-mozzarella", "mozzarella-pearls"),
  ...g("salami-brands", "genoa-salami hard-salami calabrese-salami cacciatorini finocchiona fuet salame-felino rosette-de-lyon saucisson-sec wild-boar-salami"),
  ...g("capicola-coppa", "coppa"),
  ...g("prosciutto-brands", "prosciutto-di-parma prosciutto-san-daniele prosciutto-toscano"),
  ...g("spanish-chorizo", "chorizo"),
  ...g("pate", "pate-de-campagne chicken-liver-pate rillettes"),
  ...g("deli-meat-brands", "honey-ham black-forest-ham prosciutto-cotto"),
  ...g("beef-jerky", "biltong"),
  ...g("meat-sticks", "landjager"),
  ...g("tinned-fish", "sardines tinned-mackerel tinned-octopus ventresca-tuna smoked-mussels boquerones smoked-trout"),
  ...g("smoked-salmon", "gravlax"),
  ...g("shrimp-cocktail", "cocktail-shrimp"),
  ...g("crackers-for-charcuterie", "crackers-and-breads butter-crackers everything-crackers seeded-crackers rosemary-crackers olive-oil-crackers sesame-crackers whole-wheat-crackers cream-crackers bath-olivers oatcakes rye-crispbread"),
  ...g("gluten-free-crackers", "almond-flour-crackers cassava-crackers chickpea-crackers flaxseed-crackers rice-crackers nut-thins"),
  ...g("crostini-toasts", "crostini melba-toast bagel-chips"),
  ...g("breadsticks", "grissini"),
  ...g("store-bought-baguettes", "baguette"),
  ...g("pretzels-for-charcuterie", "mini-pretzels pretzel-crisps pretzel-rods soft-pretzel-bites"),
  ...g("olives-for-charcuterie", "kalamata-olives black-olives nicoise-olives oil-cured-olives mixed-marinated-olives blue-cheese-stuffed-olives"),
  ...g("green-olives", "castelvetrano-olives manzanilla-olives cerignola-olives"),
  ...g("olive-tapenade", "tapenade"),
  ...g("marinated-artichoke-hearts", "marinated-artichokes"),
  ...g("pickles-for-charcuterie", "dill-pickles bread-and-butter-pickles pickled-green-beans pickled-okra pickled-red-onions pickled-beets"),
  ...g("jarred-peppers", "peppadew piquillo-peppers roasted-red-peppers pepperoncini banana-peppers stuffed-cherry-peppers"),
  ...g("mustard-for-charcuterie", "dijon-mustard whole-grain-mustard spicy-brown-mustard honey-mustard"),
  ...g("dried-fruit-for-charcuterie", "dried-apricots dried-figs dried-cherries dried-cranberries dried-mango golden-raisins prunes muscatel-raisins"),
  ...g("quince-paste", "membrillo guava-paste"),
  ...g("olive-oil-for-dipping", "olive-oil"),
  ...g("chili-crisp", "chili-oil"),
  ...g("mixed-nuts", "almonds cashews walnuts pecans hazelnuts macadamia-nuts spiced-nut-mix"),
  ...g("store-bought-macarons", "french-macarons"),
  ...g("caramel-sauce", "caramel-dip"),
  ...g("cookie-butter", "speculoos"),
  ...g("spinach-dip", "spinach-artichoke-dip"),
  ...g("milk-chocolate", "chocolate-wafers"),
};

export async function injectIngredientBuys(dist) {
  const dir = join(dist, "ingredients");
  const best = new Set((await readdir(join(dist, "blog"))).filter((d) => d.startsWith("best-")).map((d) => d.slice(5)));
  const exactFor = (s) => [s, `${s}-brands`, `${s}s`, s.replace(/s$/, ""), `${s.replace(/s$/, "")}-brands`, `${s}-for-charcuterie`, `${s}-for-charcuterie-board`, `${s}-for-cheese`].find((c) => best.has(c));
  const cache = new Map();
  const done = [], none = [];
  let picks = 0;
  for (const s of await readdir(dir)) {
    const f = join(dir, s, "index.html");
    if (!existsSync(f)) continue;
    const exact = exactFor(s);
    const guide = exact || (best.has(CLOSE[s]) ? CLOSE[s] : null);
    if (!guide) continue;
    let html = await readFile(f, "utf8");
    if (html.includes('data-xb="1"')) continue;
    if (!cache.has(guide)) cache.set(guide, { slug: guide, ...(await guidePicks(dist, guide)) });
    const l = cache.get(guide);
    if (!l.picks.length) { none.push(s); continue; }
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    const name = h1 ? h1[1].replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim() : topic(guide);
    const label = exact ? `The best ${name.toLowerCase()} to buy` : `${topic(guide)} we'd buy`;
    const rows = l.picks.slice(0, 3).map((p) => ({ ...p, guide }));
    let at = html.indexOf('<details class="ing-fold"><summary><h2>What it is');
    if (at < 0) { const b = html.indexOf('class="post-body ing-body"'); at = b < 0 ? -1 : html.indexOf("<h2", b); }
    if (at < 0) continue;
    html = html.slice(0, at) + boxHtml(label, rows, [l]) + html.slice(at);
    await writeFile(f, html);
    done.push(s);
    picks += rows.length;
  }
  return { done, none, picks };
}
