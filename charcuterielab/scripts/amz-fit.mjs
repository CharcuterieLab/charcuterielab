// Amazon picks where they fit (6 Dec 2026, visitor review round 7, item 3).
// Only products already in our Best Buys guides with a checked Amazon listing:
//  - Board plans: a "Gear for this board" row (board, cheese knives, ramekins).
//  - Ingredient pages: an Amazon button beside "The one to buy" in the
//    at-a-glance box, and that row added where a guide's pick is the ingredient
//    itself (Fishwife anchovies on /ingredients/anchovies/, and so on).
//  - Wine pages: a "Pour it in" line with our everyday wine glass.
// Runs after the affiliate pass, so links carry the tag themselves.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AMAZON_TAG } from "./affiliate.mjs";

const amz = (asin) => `https://www.amazon.com/dp/${asin}?tag=${AMAZON_TAG}`;
const btn = (asin, cls = "amz-fit-btn") => `<a class="${cls}" href="${amz(asin)}" target="_blank" rel="noopener sponsored nofollow">Check price on Amazon</a>`;

// ---- board plans
const GEAR = [
  { k: "The board", name: "Royal Craft Wood Large Bamboo Cheese Board", note: "15.5 × 10 in with handles, about $22", asin: "B0723B35QQ", guide: "/blog/best-charcuterie-boards/", more: "All board picks" },
  { k: "Cheese knives", name: "Boska Copenhagen Cheese Knife Set", note: "Soft, semi-hard and hard: every cheese on a board", asin: "B07B5Q337D", guide: "/blog/best-cheese-knife-sets/", more: "All knife picks" },
  { k: "Small bowls", name: "DOWAN 4 oz Ceramic Ramekins, set of 6", note: "Keep olives, jam and honey off the crackers", asin: "B081N5DSF4", guide: "/blog/best-small-bowls-for-charcuterie/", more: "All bowl picks" }
];
function servesMax(html) {
  const y = (html.match(/"recipeYield":"([^"]+)"/) || [])[1] || "";
  const nums = (y.match(/\d+/g) || []).map(Number);
  return nums.length ? Math.max(...nums) : 0;
}
function gearSection(html) {
  const big = servesMax(html) >= 14;
  return `<section class="bl-section bl-gear" aria-labelledby="bl-gear-h">
      <h2 id="bl-gear-h">Gear for this board</h2>
      <p class="bl-gear-lede">The three things that make any board easier, each a pick from our buying guides.${big ? " For this many guests, use two boards side by side." : ""}</p>
      <ul class="bl-gear-list">${GEAR.map((g) => `
        <li><p class="bl-gear-k">${g.k}</p><p class="bl-gear-name">${g.name}</p><p class="bl-gear-note">${g.note}</p><p class="bl-gear-act">${btn(g.asin)} <a class="bl-gear-more" href="${g.guide}">${g.more}</a></p></li>`).join("")}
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
    const sec = gearSection(html);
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
