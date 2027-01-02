// Last look at the structured data (29 Dec 2026 site check).
//  1. An Article without a picture gets the page's own share image. Pairing and
//     dietary pages never passed one (256 pages).
//  2. A question marked up as an FAQ but not shown on the page is dropped, since
//     Google wants marked-up answers to be visible (9 ingredient pages).
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const norm = (s) => String(s).replace(/&(#x27|#39|apos|rsquo);/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&[a-z#0-9]+;/gi, " ").replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase();

export function fixSchema(html) {
  let images = 0, dropped = 0;
  const og = (/<meta property="og:image" content="([^"]+)"/.exec(html) || [])[1];
  let shown = null;
  const out = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (all, a, body, z) => {
    if (!/"@type":\s*"(Article|FAQPage)"/.test(body)) return all;
    let d;
    try { d = JSON.parse(body); } catch { return all; }
    let changed = false;
    if (d["@type"] === "Article" && !d.image && og) { d.image = [og]; images++; changed = true; }
    if (d["@type"] === "FAQPage" && Array.isArray(d.mainEntity)) {
      shown ??= norm(html.slice(html.indexOf("<main")).replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " "));
      const keep = d.mainEntity.filter((q) => shown.includes(norm(q.name)));
      if (keep.length !== d.mainEntity.length) { dropped += d.mainEntity.length - keep.length; if (!keep.length) return ""; d.mainEntity = keep; changed = true; }
    }
    return changed ? a + JSON.stringify(d).replace(/</g, "\\u003c") + z : all;
  });
  return { html: out, images, dropped };
}

export async function fixSchemas(dist) {
  let images = 0, dropped = 0;
  async function walk(dir) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const f = join(dir, e.name);
      if (e.isDirectory()) await walk(f);
      else if (e.name.endsWith(".html")) {
        const t = await readFile(f, "utf8");
        const r = fixSchema(t);
        images += r.images; dropped += r.dropped;
        if (r.html !== t) await writeFile(f, r.html);
      }
    }
  }
  await walk(dist);
  return { images, dropped };
}
