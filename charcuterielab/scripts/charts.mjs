// 28 Dec 2026 (visitor review round 9, fix 6): three real charts.
//  1. perPerson: bars for how much meat and cheese per guest (2, 3 and 4 oz
//     each for an appetizer, a party spread and a meal) on the Party Planner
//     and the how-much post, above the tables that hold the same numbers.
//  2. ozBars: a small bar under each "Per oz" price in the Best Buys tables,
//     as long as that pick's price per ounce against the dearest in the table.
//  3. boardLayout: a layout sketch on every board plan, drawn by the Board
//     Builder's own code from the plan's ingredients, with a link that opens
//     the plan in the Builder.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createBoard } from "../src/board-builder/board-logic.js";

// ---- 1. per person
const ROWS = [["Appetizer", "a meal follows", 2], ["Party spread", "no meal", 3], ["The board is dinner", "", 4]];
function perPersonFig(id) {
  const max = 8;
  const rows = ROWS.map(([k, sub, oz]) => `<li><span class="pc-k">${k}${sub ? ` <small>${sub}</small>` : ""}</span><span class="pc-bar" aria-hidden="true"><i class="pc-meat" style="width:${(oz / max) * 100}%"></i><i class="pc-cheese" style="width:${(oz / max) * 100}%"></i></span><span class="pc-v">${oz} oz meat + ${oz} oz cheese</span></li>`).join("");
  return `<figure class="pc-chart" aria-labelledby="${id}"><figcaption id="${id}">Meat and cheese per guest</figcaption><ul class="pc-rows">${rows}</ul><p class="pc-key" aria-hidden="true"><span><i class="pc-meat"></i>Cured meat</span><span><i class="pc-cheese"></i>Cheese</span><span class="pc-scale">Each bar runs to 8 oz a guest</span></p></figure>`;
}
export function perPerson(html, path) {
  if (html.includes('class="pc-chart"')) return { html, n: 0 };
  let out = html;
  if (path === "/party-planner/") out = html.replace(/(<h2 id="pp-rules">[^<]*<\/h2>\s*)(<table class="pp-table">)/, (m, a, b) => `${a}${perPersonFig("pc-pp")}\n    ${b}`);
  else if (path === "/blog/how-much-charcuterie-per-person/") {
    const i = html.indexOf("The Basic Formula");
    const j = i < 0 ? -1 : html.indexOf("<table", i);
    const k = j < 0 ? -1 : html.lastIndexOf("<div", j);
    if (k > i) out = html.slice(0, k) + perPersonFig("pc-hm") + "\n" + html.slice(k);
  }
  return { html: out, n: out === html ? 0 : 1 };
}

// ---- 2. price per ounce bars
const cents = (cell) => {
  const t = cell.replace(/<small[\s\S]*?<\/small>/g, "").replace(/<[^>]+>/g, "").trim();
  let m = /^\$(\d+(?:\.\d+)?)$/.exec(t);
  if (m) return Math.round(parseFloat(m[1]) * 100);
  m = /^(\d+(?:\.\d+)?)\u00a2$/.exec(t) || /^(\d+(?:\.\d+)?)¢$/.exec(t);
  return m ? parseFloat(m[1]) : null;
};
export function ozBars(html, path) {
  if (!path.startsWith("/blog/best-") || !html.includes('class="bt bt-oz"') || html.includes("bt-ozbar")) return { html, n: 0 };
  let n = 0;
  const out = html.replace(/<table class="bt bt-oz">[\s\S]*?<\/table>/g, (tb) => {
    const head = (/<thead>[\s\S]*?<\/thead>/.exec(tb) || [""])[0];
    const cols = [...head.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").trim());
    const at = cols.indexOf("Per oz");
    if (at < 0) return tb;
    const rows = [...tb.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)].map((m) => m[0]).filter((r) => r.includes('scope="row"'));
    const cellOf = (row) => [...row.matchAll(/<(th|td)\b[^>]*>[\s\S]*?<\/\1>/g)].map((m) => m[0]);
    const vals = rows.map((r) => { const c = cellOf(r)[at]; return c ? cents(c.replace(/^<t[dh][^>]*>|<\/t[dh]>$/g, "")) : null; });
    const nums = vals.filter((v) => v != null && v > 0);
    if (nums.length < 2) return tb;
    const max = Math.max(...nums);
    const lo = Math.min(...nums);
    let t = tb;
    rows.forEach((r, i) => {
      const v = vals[i];
      if (v == null || v <= 0) return;
      const cells = cellOf(r);
      const c = cells[at];
      const w = Math.max(6, Math.round((v / max) * 100));
      const bar = `<span class="bt-ozbar${v === lo ? " is-lo" : ""}" aria-hidden="true"><i style="width:${w}%"></i></span>`;
      const nc = c.replace(/<\/td>$/, `${bar}</td>`);
      t = t.replace(r, r.replace(c, nc));
    });
    if (t !== tb) n++;
    return t;
  });
  return { html: out, n };
}

// ---- 3. board layout sketch
let drawer = null;
function getDrawer(dist) {
  if (drawer) return drawer;
  const src = readFileSync(new URL("../src/board-builder/board-builder.js", import.meta.url), "utf8");
  const a = src.indexOf("const FRUIT_COLORS");
  const b = src.indexOf("// ------------------------------------------------------------------ pieces");
  const data = JSON.parse(readFileSync(join(dist, "assets", "board-builder-data.json"), "utf8"));
  const B = createBoard(data);
  const h = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  // eslint-disable-next-line no-new-func
  const boardSvg = new Function("B", "h", "catOf", "art", `${src.slice(a, b)}\nreturn boardSvg;`)(B, h, (i) => B.catOf(i), (i) => B.cats[i.c]);
  drawer = { B, boardSvg };
  return drawer;
}
export function boardLayout(html, path, dist) {
  if (!/^\/boards\/[^/]+\/$/.test(path) || html.includes('class="bl-layout"')) return { html, n: 0 };
  const s = html.indexOf('<section class="bl-section bl-on"');
  if (s < 0) return { html, n: 0 };
  const e = html.indexOf("</section>", s);
  const sec = html.slice(s, e);
  const g = sec.indexOf('<div class="bl-on-groups">');
  if (g < 0) return { html, n: 0 };
  const { B, boardSvg } = getDrawer(dist);
  const slugs = [...new Set([...sec.matchAll(/href="\/ingredients\/([a-z0-9-]+)\/"/g)].map((m) => m[1]))].filter((x) => B.bySlug.has(x));
  if (slugs.length < 5) return { html, n: 0 };
  const svg = boardSvg(B.get(slugs)).replace('class="bb-board-svg"', 'class="bb-board-svg bl-layout-svg"').replace(/id="bb(Wood|Shadow)"/g, 'id="blL$1"').replace(/url\(#bb(Wood|Shadow)\)/g, "url(#blL$1)");
  const guests = (/data-guests="(\d+)"/.exec(html) || [])[1];
  const link = `/board-builder/?b=${slugs.join(",")}${guests ? `&amp;g=${guests}` : ""}`;
  const fig = `<figure class="bl-layout">${svg}<figcaption>A quick layout sketch of the ${slugs.length} ingredients above, drawn by our <a href="${link}">Board Builder</a>. Open it there to swap things, change the guest count and get the shopping list.</figcaption></figure>\n      `;
  // after the groups div (its closing tag is the last </div> before the CTA or section end)
  const cta = sec.indexOf('<p class="bl-on-cta"');
  const at = cta > 0 ? s + cta : e;
  return { html: html.slice(0, at) + fig + html.slice(at), n: 1 };
}

// Runs from build.mjs right after injectBestTables (the Per oz tables are
// added there, after calmHubs).
export async function injectOzBars(dist) {
  const { readdir, readFile, writeFile } = await import("node:fs/promises");
  let pages = 0;
  for (const d of await readdir(join(dist, "blog"))) {
    if (!d.startsWith("best-")) continue;
    const f = join(dist, "blog", d, "index.html");
    let html;
    try { html = await readFile(f, "utf8"); } catch { continue; }
    const r = ozBars(html, `/blog/${d}/`);
    if (r.n) { await writeFile(f, r.html); pages++; }
  }
  return { pages };
}
