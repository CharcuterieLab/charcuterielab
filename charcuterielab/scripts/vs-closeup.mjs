// 24 Dec 2026: "What each one looks like" on comparison posts (visitor content
// audit). Close-up photos side by side with numbered pins and a caption for
// each, from src/data/vs-closeups.json. Pin positions are percentages of the
// photo in /images/vs/close/. Goes in right after the "at a glance" table.
import { access, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function closeup(slugs, foods) {
  const one = (s) => {
    const f = foods[s];
    const src = f.img || s;
    return `<figure class="vs-look"><div class="vs-look-img"><img src="/images/vs/close/${src}.jpg" width="720" height="540" loading="lazy" decoding="async" alt="${esc(`Close-up of ${f.name}: ${f.pins.map((p) => p[2]).join("; ")}`)}">${f.pins.map((p, i) => `<span class="vs-pin" aria-hidden="true" style="left:${p[0]}%;top:${p[1]}%">${i + 1}</span>`).join("")}</div><figcaption><strong>${esc(f.name)}</strong><ol>${f.pins.map((p) => `<li>${esc(p[2])}</li>`).join("")}</ol></figcaption></figure>`;
  };
  return `<h2 id="looks">What each one looks like</h2>
<div class="vs-looks${slugs.length > 2 ? " vs-looks-3" : ""}">${slugs.map(one).join("")}</div>
<p class="vs-looks-note">These pictures are illustrations. Color and shape vary by brand and age.</p>
`;
}

export async function injectCloseups(dist, root) {
  const { foods, posts } = JSON.parse(await readFile(join(root, "src/data/vs-closeups.json"), "utf8"));
  const done = [], missed = [];
  for (const [slug, slugs] of Object.entries(posts)) {
    const f = join(dist, "blog", slug, "index.html");
    let html; try { html = await readFile(f, "utf8"); } catch { missed.push(`${slug} (no page)`); continue; }
    for (const s of slugs) await access(join(root, "public/images/vs/close", `${foods[s].img || s}.jpg`)); // a missing photo stops the build
    const h2 = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)];
    const i = h2.findIndex((m) => /at a glance|side by side/i.test(m[1]));
    if (i < 0 || !h2[i + 1]) { missed.push(slug); continue; }
    const at = h2[i + 1].index;
    html = html.slice(0, at) + closeup(slugs, foods) + html.slice(at);
    await writeFile(f, html);
    done.push(slug);
  }
  return { done, missed };
}
