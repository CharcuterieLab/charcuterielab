// 23 Dec 2026: Best Buys guides (visitor content audit). Applied last, on the
// built pages:
// 1. "Compare all N at a glance": one small table of price, size, price per
//    ounce, score and store, read off the guide's own cards so it can't drift.
// 2. Prices from src/data/best-prices.json go on the cards and in the top box
//    too, with the price per ounce, and every food guide says what the food
//    usually costs an ounce when we have a checked price for it.
// 3. "How to choose" tips from src/data/best-choose.json, for guides whose
//    only advice was how to serve it.
// A price we haven't seen is never guessed: the cell says "Check price".
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const strip = (s = "") => s.replace(/<[^>]+>/g, "").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (iso) => { const [y, m, d] = iso.split("-"); return `${MONTHS[+m - 1]} ${+d}, ${y}`; };
const usd = (x) => `$${Number.isInteger(x) ? x : x.toFixed(2)}`;
const perOz = (x) => (x < 0.995 ? `${Math.round(x * 100)}¢` : `$${x.toFixed(2)}`);

// Guides whose own table already compares the same picks with prices.
const HAS_TABLE = new Set(["amazon-charcuterie-board-sets-reviewed", "best-meat-slicer", "best-charcuterie-gift-baskets-amazon", "best-charcuterie-gift-boxes", "best-charcuterie-board-accessories", "charcuterie-cup-supplies", "cheese-advent-calendars-2026", "charcuterie-price-index"]);
const SCORE_KEYS = ["Our score", "Score", "Rated", "Rating", "Ranked", "Sporked", "Tested", "Won", "Awards", "Award", "Picked by", "Reviews"];
const SIZE_KEYS = ["Size", "Weight", "Sizes", "Capacity", "Count", "Pieces", "Volume"];
const HOSTS = { "amazon.com": "Amazon", "a.co": "Amazon", "walmart.com": "Walmart", "target.com": "Target", "costco.com": "Costco", "samsclub.com": "Sam's Club", "traderjoes.com": "Trader Joe's", "aldi.us": "Aldi", "wholefoodsmarket.com": "Whole Foods", "igourmet.com": "igourmet", "murrayscheese.com": "Murray's", "totalwine.com": "Total Wine", "wine.com": "Wine.com", "wine-searcher.com": "Wine-Searcher", "webstaurantstore.com": "WebstaurantStore", "kroger.com": "Kroger", "publix.com": "Publix", "wegmans.com": "Wegmans", "heb.com": "H-E-B", "williams-sonoma.com": "Williams Sonoma", "crateandbarrel.com": "Crate & Barrel", "surlatable.com": "Sur La Table", "etsy.com": "Etsy", "goldbelly.com": "Goldbelly", "instacart.com": "Instacart", "worldmarket.com": "World Market" };

const cut = (s, n) => {
  s = s.replace(/\s*\([^)]*\)/g, "").trim();
  if (s.length <= n) return s;
  const first = s.split(/;|\. |, and /)[0].trim();
  if (first.length <= n) return first;
  const parts = first.split(/, /); let o = parts[0];
  for (const p of parts.slice(1)) { if ((o + ", " + p).length > n) break; o += ", " + p; }
  if (o.length <= n) return o;
  return o.slice(0, n).replace(/\s+\S*$/, "").replace(/[,;:]$/, "") + "…";
};

function readCards(html) {
  const tops = Object.fromEntries([...html.matchAll(/<a class="sk-top-name" href="#(pick-\d+)">[\s\S]*?<div class="sk-top-buy">(?:<span class="sk-price">([\s\S]*?)<\/span>)?/g)].map((m) => [m[1], strip(m[2])]));
  return [...html.matchAll(/<article class="sk-card" id="pick-(\d+)">([\s\S]*?)<\/article>/g)].map((m) => {
    const b = m[2], facts = {};
    for (const f of b.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)) facts[strip(f[1])] = strip(f[2]);
    const our = (b.match(/<span class="sk-label">Our score<\/span>\s*<b>([\d.]+)<\/b>/) || [])[1];
    const pill = strip((b.match(/<p class="sk-pill">([\s\S]*?)<\/p>/) || [])[1]);
    const act = (b.match(/<div class="sk-actions">([\s\S]*?)<\/div>/) || [])[1] || "";
    const btn = act.match(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/) || [];
    return { n: m[1], name: strip((b.match(/<h3>([\s\S]*?)<\/h3>/) || [])[1]), facts, our, top: tops[`pick-${m[1]}`] || "", btn: (btn[0] || "").match(/^<a ([^>]*)>/)?.[1].replace(/\s*class="[^"]*"/, "") || "", pill, href: btn[1] || "", label: strip(btn[2]) };
  });
}

const TIER = /^(\${1,4})(?:\s|$|,|\()/;
function cardPrice(c) {
  for (const t of [c.facts.Price, c.top]) {
    if (!t) continue;
    const m = t.match(/((?:about|around|from|under|roughly)\s+)?\$(\d[\d,]*(?:\.\d\d?)?)(?:\s?(?:–|-|to)\s?\$?(\d[\d,]*(?:\.\d\d?)?))?(\s?(?:\/|an?|per)\s?(?:liter|lb|pound|bottle|month|box))?/i);
    if (m) return `${m[1] ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() : ""}$${m[2]}${m[3] ? `–${m[3]}` : ""}${(m[4] || "").replace(/\s?\/\s?|\s?per\s/, " a ")}`;
  }
  const t = TIER.exec(c.facts.Price || "");
  if (t) return c.facts.Price.split(/[,(;]/)[0].trim().slice(0, 16);
  return "";
}
function sellerOf(c) {
  const w = c.facts.Where || c.facts.Store || c.facts.Find;
  if (w && !/^https?:/.test(w)) { const x = cut(w.replace(/,?\s*(?:about|around)?\s*\$.*$/i, "").replace(/\.\s*$/, ""), 38); if (x.length > 2) return x.replace(/\s+(?:at most|and deli|in the and)?…$/, "…"); }
  const h = (c.href.match(/^https?:\/\/(?:www\.|shop\.|locations\.)?([^/]+)/) || [])[1] || "";
  for (const k in HOSTS) if (h === k || h.endsWith("." + k)) return HOSTS[k];
  const l = c.label.match(/(?:\bat|\bon|\bfrom)\s+(?:the\s+)?([A-Z][^,]{2,28})$/);
  if (l) return l[1];
  return h ? "Maker's site" : "";
}
const sizeOf = (c) => { const s = cut(c.facts[SIZE_KEYS.find((k) => c.facts[k])] || "", 24); return /…|basis|^\d$/.test(s) ? "" : s; };
const dataPrice = (d) => (d.hi ? `${usd(d.p)}–${String(d.hi.toFixed(2)).replace(/\.00$/, "")}` : usd(d.p)) + (d.per ? " a lb" : d.each ? " an oz" : "");
const dataSize = (d) => (d.per ? "By the pound" : d.each ? "By weight" : `${+d.oz.toFixed(2)} ${d.fl ? "fl oz" : "oz"}`);

export function tableUp(html, slug, { PR, CH }) {
  if (!html.includes('class="sk-cards"')) return { html, n: 0 };
  const cs = readCards(html);
  const g = PR.guides[slug] || {}, P = g.picks || {}, food = !PR.notFood.includes(slug);
  const SAY = PR.say[slug] || {};
  const st = { n: 1, table: 0, choose: 0, oz: 0, food: food ? 1 : 0, noprice: 0 };
  if (cs.length < 3) return { html, ...st };

  // Card and top-box prices, with the price per ounce.
  for (const c of cs) {
    const d = P[c.n];
    if (!d) continue;
    c.d = d; c.oz = d.p / (d.per ? 16 : d.oz);
    const each = `${perOz(c.oz)} ${d.fl ? "a fluid ounce" : "an ounce"}`;
    const re = new RegExp(`(<article class="sk-card" id="pick-${c.n}">[\\s\\S]*?<dl class="sk-facts">)([\\s\\S]*?)(</dl>)`);
    html = html.replace(re, (all, a, body, z) => {
      const had = /<dt>Price<\/dt>\s*<dd>([\s\S]*?)<\/dd>/.exec(body);
      let txt;
      if (d.shelf || !had) txt = d.per ? `${dataPrice(d)}${d.shelf ? ` at ${d.shelf}` : ""} (${each})` : `${dataPrice(d)} for ${dataSize(d)}${d.shelf ? ` at ${d.shelf}` : ""} (${each})`;
      else if (/an ounce|\/\s?oz|per ounce|per oz|¢/i.test(strip(had[1]))) return all;
      else txt = `${strip(had[1])} (${each})`;
      const dd = `<dt>Price</dt><dd>${esc(txt)}</dd>`;
      return a + (had ? body.replace(had[0], () => dd) : `<div>${dd}</div>${body}`) + z;
    });
    if (d.shelf) { // the quick answer box at the top (qa-fun.mjs)
      const txt = `${dataPrice(d)}${d.per || d.each ? "" : ` for ${dataSize(d)}`}`;
      html = html.replace(new RegExp(`(<a class="qa-name" href="#pick-${c.n}">(?:(?!</li>)[\\s\\S])*?<span class="qa-price">)[\\s\\S]*?(</span>)`), (all, a, z) => a + esc(txt) + z);
      html = html.replace(new RegExp(`(<a class="sk-top-name" href="#pick-${c.n}">(?:(?!sk-top-row)[\\s\\S])*?<span class="sk-price">)[^<]*(</span>)`), (all, a, z) => a + esc(txt) + z);
    }
  }

  // What this food usually costs an ounce.
  const priced = cs.filter((c) => c.d);
  let typ = "";
  if (food) {
    const t = g.typical, when = day(PR.checked);
    if (t && t.note) typ = `${esc(t.note)}, about <strong>${perOz(t.mid)} an ounce</strong> (checked ${when}).`.replace(/(an ounce at Walmart|¢ to \$1\.19 an ounce), about <strong>[^<]*<\/strong>/, "$1");
    else if (t) typ = `<strong>About ${perOz(t.mid)} ${/pickles|giardiniera|hot-sauce/.test(slug) ? "a fluid ounce" : "an ounce"}</strong> at ${esc(t.store)}, with most from ${perOz(t.lo)} to ${perOz(t.hi)} (${t.n} products, ${when}).`;
    else if (priced.length > 1) {
      const o = priced.map((c) => c.oz).sort((a, b) => a - b);
      typ = perOz(o[0]) === perOz(o[o.length - 1]) ? `<strong>About ${perOz(o[0])} an ounce</strong> for the picks we could price.` : `<strong>${perOz(o[0])} to ${perOz(o[o.length - 1])} an ounce</strong> across the ${priced.length} picks we could price.`;
    } else if (priced.length) typ = `<strong>${perOz(priced[0].oz)} ${priced[0].d.fl ? "a fluid ounce" : "an ounce"}</strong> for ${esc(priced[0].name)}, the one pick here with a price and size we could check.`;
    if (typ) { st.oz = 1; typ = `<p class="bt-typ"><span>${g.typical ? "Usual cost" : "Per ounce"}</span> ${typ}</p>`; }
  }

  // The table.
  let table = "";
  const own = [...html.matchAll(/<table[\s\S]*?<\/table>/g)].map((x) => x[0]).some((t) => /<th[^>]*>\s*(?:<[^>]+>)*\s*(Price|Cost)/i.test(t) && cs.filter((c) => strip(t).toLowerCase().includes(c.name.toLowerCase().slice(0, 14))).length >= cs.length / 2);
  if (!HAS_TABLE.has(slug) && !own) {
    const rows = cs.map((c) => {
      const sk = SCORE_KEYS.find((k) => c.facts[k] && (k === "Picked by" || k === "Won" || /\d|best|won|winner|pick|recommend|favou?rite|list|top|honou?r|champ|medal|finalist|star/i.test(c.facts[k])) && !/°F|only/.test(c.facts[k]));
      return { c, score: c.our ? `${c.our} / 5` : sk ? cut((/^(Won|Picked by|Ranked)$/.test(sk) && sk === "Won" ? "Won " : sk === "Picked by" ? "Picked by " : "") + c.facts[sk], 44) : "",
        price: c.d ? dataPrice(c.d) : SAY[c.n] || cardPrice(c), from: c.d && c.d.shelf ? c.d.shelf : "",
        size: c.d ? dataSize(c.d) : sizeOf(c), store: sellerOf(c), pill: c.pill };
    });
    const has = (k, n = 1) => rows.filter((r) => r[k]).length >= n;
    const showScore = has("score"), showSize = has("size", 2) || rows.some((r) => r.c.d), showOz = priced.length > 0;
    const stores = new Set(rows.map((r) => r.store).filter(Boolean));
    const showStore = has("store"), showFor = !showOz && has("pill", 3);
    const best = priced.length > 2 && !/charcuterie-items|holiday|trader-joes|whole-foods/.test(slug) ? priced.reduce((a, b) => (b.oz < a.oz ? b : a)) : null;
    st.noprice = rows.filter((r) => !r.price).length;
    const scoreHead = rows.filter((r) => r.c.our).length ? "Our score" : "Score or test";
    const dash = '<span class="bt-none">–</span>';
    const anyShelf = rows.some((r) => r.from);
    table = `<h2 id="side-by-side">Compare all ${cs.length} at a glance</h2>
${typ}<div class="bt-wrap"><table class="bt${showOz ? " bt-oz" : ""}">
<thead><tr><th scope="col">Pick</th>${showFor ? '<th scope="col">Known for</th>' : ""}${showScore ? `<th scope="col">${scoreHead}</th>` : ""}<th scope="col">Price</th>${showSize ? '<th scope="col" class="bt-wide">Size</th>' : ""}${showOz ? '<th scope="col">Per oz</th>' : ""}${showStore ? '<th scope="col" class="bt-wide">Store</th>' : ""}</tr></thead>
<tbody>${rows.map((r) => `<tr${best === r.c ? ' class="bt-low"' : ""}><th scope="row"><a href="#pick-${r.c.n}">${esc(r.c.name)}</a>${r.store ? `<small class="bt-phone">${esc(r.store)}</small>` : ""}</th>${showFor ? `<td>${r.pill ? esc(r.pill) : dash}</td>` : ""}${showScore ? `<td>${r.score ? esc(r.score) : dash}</td>` : ""}<td>${r.price ? esc(r.price) : /href="http/.test(r.c.btn) ? `<a ${r.c.btn}>See price</a>` : '<span class="bt-none">Varies</span>'}${r.from && !r.store.includes(r.from) && !r.c.name.includes(r.from) ? `<small>at ${esc(r.from)}</small>` : ""}${r.size && showSize ? `<small class="bt-phone">${esc(r.size)}</small>` : ""}</td>${showSize ? `<td class="bt-wide">${r.size ? esc(r.size) : dash}</td>` : ""}${showOz ? `<td>${r.c.d ? `<strong>${perOz(r.c.oz)}</strong>${best === r.c ? "<small>lowest</small>" : ""}` : dash}</td>` : ""}${showStore ? `<td class="bt-wide">${r.store ? esc(r.store) : dash}</td>` : ""}</tr>`).join("\n")}</tbody></table></div>
<p class="bt-note">Tap a name for the full write-up. ${anyShelf ? `Prices at ${esc([...new Set(rows.map((r) => r.from).filter(Boolean))].join(" and "))} were checked online ${day(PR.checked)}; any others are from when we reviewed the pick.` : (rows.some((r) => r.price) ? "Prices are from when we reviewed each pick." : "")}${rows.some((r) => r.price) ? " Your store may differ." : ""}${rows.some((r) => !r.price && /href="http/.test(r.c.btn)) ? " “See price” opens the seller, because that price changes too often to print." : ""}</p>
`;
    st.table = 1;
  } else if (typ) table = typ + "\n";
  if (table) {
    const at = html.search(/<h2[^>]*\sid="picks"/);
    const alt = at > 0 ? at : html.indexOf('<div class="sk-cards">');
    html = html.slice(0, alt) + table + html.slice(alt);
    if (st.table) html = html.replace(/(<nav class="sk-jump"[^>]*>)/, '$1<a href="#side-by-side">Compare</a>');
  }

  // How to choose.
  const ch = CH[slug];
  if (ch) {
    const block = `<h2 id="choose">${esc(ch.h)}</h2>
<ul class="sk-checks">${ch.tips.map(([a, b]) => `<li><strong>${esc(a)}</strong> ${esc(b)}</li>`).join("")}</ul>
`;
    let at = html.search(/<h2[^>]*\sid="(?:how-to-choose|what-to-look-for)"/);
    if (at < 0) { // no advice section: right after the cards
      const last = html.lastIndexOf('<article class="sk-card"'), end = html.indexOf("</article>", last);
      at = html.indexOf("</div>", end) + 6;
    }
    if (at > 6) {
      html = html.slice(0, at) + block + html.slice(at);
      html = html.replace(/(<nav class="sk-jump"[^>]*>(?:(?!<\/nav>)[\s\S])*?<a href="#picks">[^<]*<\/a>)/, '$1<a href="#choose">How to choose</a>');
      st.choose = 1;
    }
  }
  return { html, ...st };
}

export async function injectBestTables(dist, root) {
  const PR = JSON.parse(await readFile(join(root, "src/data/best-prices.json"), "utf8"));
  const CH = JSON.parse(await readFile(join(root, "src/data/best-choose.json"), "utf8"));
  const t = { pages: 0, table: 0, choose: 0, oz: 0, food: 0, noOz: [], missed: [] };
  for (const e of await readdir(join(dist, "blog"), { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const f = join(dist, "blog", e.name, "index.html");
    let html; try { html = await readFile(f, "utf8"); } catch { continue; }
    const r = tableUp(html, e.name, { PR, CH });
    if (!r.n) continue;
    t.pages++; t.table += r.table; t.choose += r.choose; t.oz += r.oz; t.food += r.food;
    if (r.food && !r.oz) t.noOz.push(e.name);
    if (CH[e.name] && !r.choose) t.missed.push(e.name);
    if (r.html !== html) await writeFile(f, r.html);
  }
  return t;
}
