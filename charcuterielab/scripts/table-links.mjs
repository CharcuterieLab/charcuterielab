// Comparison tables link to their picks (1 Dec 2026).
//
// Buying guides have a "Side by side" table and a set of pick cards
// (id="pick-N"), but the table was plain text: no product name linked to its
// card, and "Check price" cells linked nowhere. This pass runs on the built
// pages. In any table whose first column names a pick on the same page:
//   - the product name links to that pick's card (#pick-N), where the full
//     review and buy button are;
//   - a "Check price" cell becomes that pick's own buy link.
// Matching is strict (every word in the table cell must appear in the pick's
// name), so a row that names something else is left alone.

import { readFile, writeFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const words = (s) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;|’/g, "'")
  .toLowerCase().replace(/[^a-z0-9&' ]+/g, " ").split(/\s+/).filter((w) => w && !["the", "a", "and", "&", "of"].includes(w));

function cards(html) {
  const out = [];
  const re = /<(?:article|div)[^>]*\bid="pick-(\d+)"[^>]*>([\s\S]*?)(?=<(?:article|div)[^>]*\bid="pick-\d+"|<\/section>|<h2\b)/g;
  for (const m of html.matchAll(re)) {
    const h3 = /<h3[^>]*>([\s\S]*?)<\/h3>/.exec(m[2]);
    if (!h3) continue;
    const buy = /<a\b[^>]*\bhref="(https?:\/\/(?!charcuterielab\.com)[^"]+)"[^>]*>/.exec(m[2]);
    out.push({ n: m[1], w: words(h3[1]), buy: buy ? buy[1] : "" });
  }
  return out;
}

function match(cell, list) {
  const w = words(cell);
  if (w.length < 2) return null;
  let best = null, bestScore = 0;
  for (const c of list) {
    const hit = w.filter((x) => c.w.includes(x)).length;
    const ok = hit === w.length || (w.length >= 4 && hit >= w.length - 1);
    if (ok && hit > bestScore) { best = c; bestScore = hit; }
  }
  return best;
}

export function linkTables(html) {
  if (!html.includes('id="pick-') || !html.includes("<table")) return { html, names: 0, prices: 0 };
  const list = cards(html);
  if (!list.length) return { html, names: 0, prices: 0 };
  let names = 0, prices = 0;
  html = html.replace(/<table\b[\s\S]*?<\/table>/g, (table) => {
    return table.replace(/<tr>([\s\S]*?)<\/tr>/g, (row, inner) => {
      const first = /^(\s*<td\b[^>]*>)([\s\S]*?)(<\/td>)/.exec(inner);
      if (!first || /<a\b/.test(first[2])) return row;
      const c = match(first[2], list);
      if (!c) return row;
      // Wrap the visible text (inside the mobile-label span if there is one).
      const cell = first[2].replace(/(<span class="t-v">)?([\s\S]*?)(<\/span>)?$/, (m, a = "", txt, b = "") => `${a}<a href="#pick-${c.n}">${txt.trim()}</a>${b}`);
      names++;
      let rest = inner.slice(first[0].length);
      if (c.buy) {
        rest = rest.replace(/(<td\b[^>]*>(?:<span class="t-v">)?)\s*Check price\s*((?:<\/span>)?<\/td>)/g, (m, a, b) => {
          prices++;
          return `${a}<a href="${c.buy}" target="_blank" rel="noopener sponsored nofollow">Check price</a>${b}`;
        });
      }
      return `<tr>${first[1]}${cell}${first[3]}${rest}</tr>`;
    });
  });
  return { html, names, prices };
}

export async function injectTableLinks(dist) {
  const dir = join(dist, "blog");
  let pages = 0, names = 0, prices = 0;
  if (!existsSync(dir)) return { pages, names, prices };
  for (const slug of await readdir(dir)) {
    const file = join(dir, slug, "index.html");
    if (!existsSync(file)) continue;
    const before = await readFile(file, "utf8");
    const r = linkTables(before);
    if (r.names) { await writeFile(file, r.html); pages++; names += r.names; prices += r.prices; }
  }
  return { pages, names, prices };
}
