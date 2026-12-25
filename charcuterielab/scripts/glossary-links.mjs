// 24 Dec 2026: the first time a page uses a glossary word (bloomy rind, PDO,
// casing...) it links to that word in /blog/charcuterie-glossary/. Runs on the
// built ingredient and blog pages. Two links a page at most, only in running
// text: never inside links, headings, tables, quotes, buttons or scripts.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const PAGE = "/blog/charcuterie-glossary/";
const MAX = 2;
const TERMS = [
  ["bloomy-rind", /\bbloomy[- ]rinds?\b/i], ["washed-rind", /\bwashed[- ]rinds?\b/i],
  ["pdo", /\bPDO\b/], ["dop", /\b(?:DOP|AOP)\b/], ["pgi", /\bPGI\b/],
  ["affinage", /\baffinage\b/i], ["casing", /\bcasings?\b/i], ["creamline", /\bcreamline\b/i],
  ["rennet", /\brennet\b/i], ["annatto", /\bannatto\b/i], ["nitrites", /\bnitrites?\b/i],
  ["pasta-filata", /\bpasta filata\b/i], ["crystals", /\btyrosine\b/i], ["tempering", /\btempering\b/i]
];
const SKIP = new Set(["a", "h1", "h2", "h3", "h4", "h5", "h6", "table", "blockquote", "button", "script", "style", "summary", "label", "nav", "header", "footer", "aside", "figure", "form", "svg", "template", "noscript"]);
const VOID = new Set(["img", "br", "hr", "input", "source", "meta", "link", "wbr", "path", "circle", "rect", "line"]);
const SKIP_PAGES = new Set(["charcuterie-glossary"]);

export function linkTerms(html) {
  const start = html.indexOf("<main");
  let end = html.lastIndexOf("</main>");
  const src = html.slice(0, end).search(/<h2[^>]*>\s*Sources\s*<\/h2>/i); // leave source lists alone
  if (src > start) end = src;
  if (start < 0 || end < 0) return { html, n: 0 };
  const parts = html.slice(start, end).split(/(<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<[^>]+>)/);
  const used = new Set();
  let skip = 0, text = 0, n = 0;
  for (let i = 0; i < parts.length && n < MAX; i++) {
    const p = parts[i];
    if (i % 2) {
      const m = /^<(\/?)([a-z0-9]+)/i.exec(p);
      if (!m || /^<(script|style)/i.test(p)) continue;
      const tag = m[2].toLowerCase();
      if (VOID.has(tag) || p.endsWith("/>")) continue;
      const d = m[1] ? -1 : 1;
      if (SKIP.has(tag)) skip = Math.max(0, skip + d);
      if (tag === "p" || tag === "li") text = Math.max(0, text + d);
      continue;
    }
    if (skip || !text || p.length < 25) continue;
    for (const [id, re] of TERMS) {
      if (used.has(id)) continue;
      const m = re.exec(p);
      if (!m) continue;
      parts[i] = `${p.slice(0, m.index)}<a class="gl-link" href="${PAGE}#${id}">${m[0]}</a>${p.slice(m.index + m[0].length)}`;
      used.add(id); n++;
      break;
    }
  }
  return n ? { html: html.slice(0, start) + parts.join("") + html.slice(end), n } : { html, n: 0 };
}

export async function injectGlossaryLinks(dist) {
  const glossary = await readFile(join(dist, PAGE, "index.html"), "utf8");
  for (const [id] of TERMS) if (!glossary.includes(`id="${id}"`)) throw new Error(`Glossary links: no entry #${id}`);
  let pages = 0, links = 0;
  for (const dir of ["ingredients", "blog"]) {
    for (const e of await readdir(join(dist, dir), { withFileTypes: true })) {
      if (!e.isDirectory() || SKIP_PAGES.has(e.name)) continue;
      const f = join(dist, dir, e.name, "index.html");
      let html; try { html = await readFile(f, "utf8"); } catch { continue; }
      const r = linkTerms(html);
      if (r.n) { await writeFile(f, r.html); pages++; links += r.n; }
    }
  }
  return { pages, links };
}
