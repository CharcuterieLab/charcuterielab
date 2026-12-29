// Amazon picks where they fit (6 Dec 2026, visitor review round 7, item 3).
// Only products already in our Best Buys guides with a checked Amazon listing:
//  - Board plans: "Worth ordering ahead", 1 to 3 picks matched to the board.
//  - Ingredient pages: an Amazon button beside "The one to buy" in the
//    at-a-glance box, and that row added where a guide's pick is the ingredient
//    itself (Fishwife anchovies on /ingredients/anchovies/, and so on).
//  - Wine pages: a "Pour it in" line with our everyday wine glass.
// Runs after the affiliate pass, so links carry the tag themselves.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AMAZON_TAG } from "./affiliate.mjs";
import { planOf } from "./board-plan.mjs";
import { pickFits } from "./boards.mjs";

const amz = (asin) => `https://www.amazon.com/dp/${asin}?tag=${AMAZON_TAG}`;
const btn = (asin, cls = "amz-fit-btn") => `<a class="${cls}" href="${amz(asin)}" target="_blank" rel="noopener sponsored nofollow">Check price on Amazon</a>`;

// ---- board plans (29 Dec 2026: 1 to 3 picks matched to the board, not the
// same three everywhere): one tool this board needs, then up to two shelf-stable
// foods that are on its list and that a buying guide already picked.
const TOOL = {
  fondue: { k: "For the fondue", name: "Cuisinart Electric Fondue Set", note: "Holds the cheese at a steady melt while you pour the lava and refill", asin: "B00018RR48", guide: "/blog/best-fondue-sets/" },
  ice: { k: "To keep it cold", name: "Prodyne Appetizers on Ice, 16-inch", note: "A tray over ice, so the seafood stays chilled on the table", asin: "B06ZYS6GX8", guide: "/blog/best-chilled-serving-trays/" },
  labels: { k: "To name each cheese", name: "Slate Cheese Labels with Soapstone Chalk", note: "Write the cheese, the wine or \u201cgluten-free\u201d and wipe it off after", asin: "B078H313JC", guide: "/blog/best-charcuterie-board-accessories/" },
  bowls: { k: "For the dips and jars", name: "DOWAN 4 oz Ceramic Ramekins, set of 6", note: "Small enough for the jam, honey, dips and olives on this board", asin: "B081N5DSF4", guide: "/blog/best-small-bowls-for-charcuterie/" },
  round: { k: "The board", name: "Lipper International Acacia Lazy Susan, 18-inch", note: "A round board that turns, so everyone reaches every side", asin: "B008DCH9A6", guide: "/blog/best-lazy-susans/" },
  small: { k: "The board", name: "Royal Craft Wood Large Bamboo Cheese Board", note: "15.5 \u00d7 10 in with handles, a good fit for a small group", asin: "B0723B35QQ", guide: "/blog/best-charcuterie-boards/" },
  knives: { k: "Cheese knives", name: "Boska Copenhagen Cheese Knife Set", note: "One knife each for soft, semi-hard and hard cheese", asin: "B07B5Q337D", guide: "/blog/best-cheese-knife-sets/" },
  whiskey: { k: "To pour it in", name: "Glencairn Whisky Glass", note: "The tulip glass made for tasting whiskey", asin: "B00L9LX3K8", guide: "/blog/best-whiskey-glasses/" }
};
const LABELS = new Set(["wine-and-cheese-pairing-board", "all-cheese-board", "gluten-free-charcuterie-board", "office-party-charcuterie-board", "american-cheese-board", "50th-birthday-charcuterie-board"]);
const BOWLY = /bowl|ramekin|small dish|\bjar\b/i;
function toolsFor(slug, p) {
  const text = JSON.stringify(p.steps), size = (planBoards.get(slug) || "").match(/\d+/g) || [];
  const out = [];
  if (slug === "fondue-volcano-board") out.push("fondue");
  if (/oyster|seafood|caviar|koi-pond|lighthouse|octopus/.test(slug)) out.push("ice");
  if (slug === "whiskey-and-smoke-board") out.push("whiskey");
  if (LABELS.has(slug)) out.push("labels");
  if ((text.match(new RegExp(BOWLY, "gi")) || []).length >= 3) out.push("bowls");
  if (p.shape === "round" && Number(size[size.length - 1] || 0) >= 16 && Number(size[0] || 0) <= 20) out.push("round");
  if (p.shape === "rect" && size.length && Number(size[size.length - 1]) <= 16) out.push("small");
  const cheeses = p.groups.filter((g) => /chees/i.test(g.name) && !/vegan|nut chees/i.test(g.name)).reduce((a, g) => a + g.items.length, 0);
  if (cheeses >= 3) out.push("knives");
  if (!out.length) out.push(p.shape === "shaped" ? "bowls" : "knives");
  return out;
}
// Hardest to find in a regular store first.
const FOODS = ["honeycomb", "membrillo", "truffle-honey", "castelvetrano-olives", "marrons-glaces", "turron", "smoked-oysters", "sardines", "anchovies", "blini", "marcona-almonds", "bacon-jam", "tapenade", "hot-honey", "chorizo", "fig-jam", "cornichons", "pepper-jelly", "whole-grain-mustard", "marinated-artichokes", "summer-sausage", "beef-jerky", "parmesan-crisps", "pistachios", "water-crackers", "medjool-dates", "dried-apricots", "dark-chocolate", "honey", "pretzel-crisps", "pita-chips", "kettle-chips", "shortbread", "cheese-straws", "toffee", "strawberry-jam", "cranberry-sauce", "balsamic-glaze", "pesto", "dill-pickles"];
const planBoards = new Map();
const ingCache = new Map();
function ingPick(slug, dist, picks) {
  if (ingCache.has(slug)) return ingCache.get(slug);
  let r = null, h = "";
  try { h = readFileSync(join(dist, "ingredients", slug, "index.html"), "utf8"); } catch {}
  const row = h.match(/<dt>The one to buy<\/dt><dd><a href="\/blog\/(best-[^/]+)\/">([^<]*)<\/a>/);
  const [guide, name] = row ? [row[1], unesc(row[2]).trim()] : ING_ADD[slug] || [];
  if (guide) { const pm = picks(guide); let asin = pm.get(name); if (!asin) for (const [k, v] of pm) if (k.startsWith(name + " ")) { asin = v; break; } if (asin) r = { name, asin, guide: `/blog/${guide}/` }; }
  ingCache.set(slug, r);
  return r;
}
function gearSection(html, slug, dist, picks) {
  const p = planOf(slug);
  if (!p) return "";
  const size = (html.match(/<dt>Board<\/dt><dd>([\s\S]*?)<\/dd>/) || [])[1] || "";
  planBoards.set(slug, size.replace(/<[^>]+>/g, ""));
  const tools = toolsFor(slug, p);
  const items = new Map(p.groups.flatMap((g) => g.items).filter((i) => i.slug).map((i) => [i.slug, i]));
  const foods = [];
  for (const s of FOODS) {
    if (foods.length === 2 || !items.has(s)) continue;
    const it = items.get(s), k = ingPick(s, dist, picks);
    if (!k || !pickFits(it.name, k.name) || foods.some((f) => f.asin === k.asin)) continue;
    if (/keto|carnivore|high-protein-charc/.test(slug) && /honey|jam|dates|apricot|cracker|sauce/.test(s)) continue;
    foods.push({ k: it.name, name: k.name, note: it.qty ? `This board needs ${it.qty}` : "On this board's list", asin: k.asin, guide: k.guide });
  }
  const list = [...tools.slice(0, foods.length ? 1 : 2).map((t) => TOOL[t]), ...foods].slice(0, 3);
  return `<section class="bl-section bl-gear" aria-labelledby="bl-gear-h">
      <h2 id="bl-gear-h">Worth ordering ahead</h2>
      <p class="bl-gear-lede">${foods.length ? "Picks from our buying guides that suit this board." : "Picks from our buying guides that make this board easier."}</p>
      <ul class="bl-gear-list is-${list.length}">${list.map((g) => `
        <li><p class="bl-gear-k">${esc(g.k)}</p><p class="bl-gear-name">${esc(g.name)}</p><p class="bl-gear-note">${esc(g.note)}</p><p class="bl-gear-act">${btn(g.asin)} <a class="bl-gear-more" href="${g.guide}">All our picks</a></p></li>`).join("")}
      </ul>
    </section>
    `;
}

// ---- ingredient pages
// "The one to buy" rows already name a Best Buys pick; its ASIN is read from
// the built guide page (buyIndex), so it always matches the guide card.
const ING_ADD = {
  // ingredient slug: [guide slug, exact pick name] where the page has no "The one to buy" row
  anchovies: ["best-tinned-fish", "Fishwife Anchovies in Spanish Extra Virgin Olive Oil"],
  "bacon-jam": ["best-bacon-jam", "TBJ Gourmet Classic Bacon Jam"],
  "balsamic-glaze": ["best-balsamic-glaze", "DeLallo Balsamic Glaze"],
  "beef-jerky": ["best-beef-jerky", "Old Trapper Old Fashioned Beef Jerky"],
  blini: ["best-blini", "French Mini Blinis (2 inch, 16 pack)"],
  "dried-mango": ["best-dried-fruit-for-charcuterie", "Philippine Brand Dried Mangoes"],
  honeycomb: ["best-honeycomb", "Savannah Bee Company Raw Honeycomb"],
  "marcona-almonds": ["best-marcona-almonds", "Mitica Marcona Almonds with Rosemary"],
  "marrons-glaces": ["best-marrons-glaces", "Clément Faugier Marrons Glacés (11-piece tin)"],
  "medjool-dates": ["best-medjool-dates", "Natural Delights Whole Medjool Dates"],
  "mini-pretzels": ["best-pretzels-for-charcuterie", "Snack Factory Pretzel Crisps Original"],
  panettone: ["best-panettone", "Madi Gran Panettone"],
  "pecorino-romano": ["best-pecorino-romano", "Locatelli Pecorino Romano"],
  "peppermint-bark": ["best-peppermint-bark", "Ghirardelli Dark Chocolate Peppermint Bark"],
  pesto: ["best-pesto", "DeLallo Simply Pesto Traditional Basil"],
  pistachios: ["best-pistachios", "Wonderful Pistachios, Roasted & Salted"],
  sardines: ["best-tinned-fish", "Nuri Sardines in Pure Olive Oil"],
  "smoked-oysters": ["best-smoked-oysters", "Geisha Fancy Smoked Oysters in Sunflower Oil"],
  "smoked-trout": ["best-tinned-fish", "Fangst Smoked Rainbow Trout (Regnbue Ørred)"],
  turron: ["best-turron", "1880 Turrón (Alicante and Jijona)"],
  "truffle-honey": ["best-truffle-honey", "Sabatino Tartufi Truffle Honey"]
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unesc = (s) => s.replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

// guide slug -> Map(pick name -> ASIN), read from the built guide pages
export function buyIndex(readGuide) {
  const cache = new Map();
  return (slug) => {
    if (cache.has(slug)) return cache.get(slug);
    const m = new Map();
    const h = readGuide(slug) || "";
    for (const c of h.matchAll(/<article class="sk-card" id="pick-\d+">[\s\S]*?<h3>([\s\S]*?)<\/h3>[\s\S]*?<\/article>/g)) {
      const a = c[0].match(/class="button[^"]*sk-buy"[^>]*href="https:\/\/www\.amazon\.com\/dp\/([A-Z0-9]{10})/) || c[0].match(/sk-actions"><a class="button[^"]*" href="https:\/\/www\.amazon\.com\/dp\/([A-Z0-9]{10})/);
      if (a && !a[1].startsWith("B0H")) m.set(unesc(c[1].replace(/<[^>]+>/g, "").trim()), a[1]);
    }
    for (const r of h.matchAll(/<a class="sk-top-name" href="#pick-\d+">([^<]*)<\/a>[\s\S]*?<div class="sk-top-buy">([\s\S]*?)<\/div>/g)) {
      const a = r[2].match(/href="https:\/\/www\.amazon\.com\/dp\/([A-Z0-9]{10})/);
      const name = unesc(r[1].trim());
      if (a && !a[1].startsWith("B0H") && !m.has(name)) m.set(name, a[1]);
    }
    cache.set(slug, m);
    return m;
  };
}

function ingredient(html, path, picks) {
  const slug = path.split("/")[2];
  // existing "The one to buy" row
  const row = html.match(/<dt>The one to buy<\/dt><dd><a href="\/blog\/(best-[^/]+)\/">([^<]*)<\/a>( <span class="ing-glance-note">[^<]*<\/span>)?<\/dd>/);
  if (row) {
    const name = unesc(row[2]).trim(), pm = picks(row[1]);
    // exact name, or the card's longer name ("Geisha Fancy Smoked Oysters" -> "... in Sunflower Oil")
    let asin = pm.get(name);
    if (!asin) for (const [k, v] of pm) if (k.startsWith(name + " ")) { asin = v; break; }
    if (!asin) return { html, n: 0 };
    return { html: html.replace(row[0], row[0].replace(/<\/dd>$/, ` ${btn(asin, "amz-fit-btn ing-amz")}</dd>`)), n: 1 };
  }
  const add = ING_ADD[slug];
  if (!add) return { html, n: 0 };
  const asin = picks(add[0]).get(add[1]);
  if (!asin) return { html, n: 0 };
  const dd = `<div><dt>The one to buy</dt><dd><a href="/blog/${add[0]}/">${esc(add[1])}</a> <span class="ing-glance-note">our Best Buys pick</span> ${btn(asin, "amz-fit-btn ing-amz")}</dd></div>`;
  const at = html.indexOf("<div><dt>Price</dt>", html.indexOf('class="ing-glance"'));
  if (at < 0) return { html, n: 0 };
  return { html: html.slice(0, at) + dd + html.slice(at), n: 1 };
}

// ---- wine pages
const GLASS = { name: "Schott Zwiesel All-Purpose (Tritan crystal)", asin: "B088SQSSSH" };
const NO_GLASS = new Set(["mulled-wine", "port", "sherry"]);
function wine(html, path) {
  const slug = path.split("/")[3];
  if (!slug || NO_GLASS.has(slug)) return { html, n: 0 };
  const line = `<p class="amz-fit-glass"><strong>Pour it in:</strong> ${GLASS.name}, our everyday pick: dishwasher-safe crystal that works for reds, whites and sparkling. ${btn(GLASS.asin)} <a href="/blog/best-wine-glasses/">All glass picks</a></p>`;
  // after the line to the main wine guide (added 22 Nov), else after the byline
  for (const re of [/(<p class="pr-guide-line">[\s\S]*?<\/p>)/, /(<p class="pr-byline">[\s\S]*?<\/p>)/]) {
    if (re.test(html)) return { html: html.replace(re, `$1\n      ${line}`), n: 1 };
  }
  return { html, n: 0 };
}

let picksFor = null;
export function amzFit(html, path, dist) {
  if (!picksFor) picksFor = buyIndex((slug) => { try { return readFileSync(join(dist, "blog", slug, "index.html"), "utf8"); } catch { return ""; } });
  const picks = picksFor;
  if (/^\/boards\/[^/]+\/$/.test(path) && html.includes('"recipeYield"') && !html.includes("bl-gear")) {
    const sec = gearSection(html, path.split("/")[2], dist, picks);
    if (!sec) return { html, n: 0 };
    for (const t of ['<section class="bl-section" aria-labelledby="bl-when">', '<section class="bl-section" aria-labelledby="bl-faq">']) {
      if (html.includes(t)) return { html: html.replace(t, sec + t), n: 1, kind: "board" };
    }
    return { html, n: 0 };
  }
  if (/^\/ingredients\/[^/]+\/$/.test(path) && html.includes('class="ing-glance"') && !html.includes("ing-amz")) {
    const r = ingredient(html, path, picks); return { ...r, kind: "ingredient" };
  }
  if (/^\/pairings\/wine\/[^/]+\/$/.test(path) && !html.includes("amz-fit-glass")) {
    const r = wine(html, path); return { ...r, kind: "wine" };
  }
  return { html, n: 0 };
}
