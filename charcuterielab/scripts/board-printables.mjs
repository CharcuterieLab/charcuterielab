// Free printables, one per board (29 Dec 2026): the board page on paper.
//   node scripts/board-printables.mjs <outdir> [folder that holds the fonts]
// writes one print-ready HTML file per board, from the same data and the same
// functions the page uses. Then render each to PDF (US Letter, no margins) and
// save as public/downloads/boards/<slug>-shopping-list.pdf. The file name is
// kept from the older shopping lists so every link to it still works.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { planOf, sizes, scaleQty, mapSvg } from "./board-plan.mjs";

const root = new URL("..", import.meta.url).pathname;
const out = process.argv[2];
if (!out) throw new Error("Give an output folder");
mkdirSync(out, { recursive: true });
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const css = readFileSync(join(root, "src/styles/parts/board-plan.css"), "utf8").split("\n").filter((l) => /^\.(bm|sh|sl)|^\[class/.test(l)).join("\n");
const FACES = [["Lora", 700, "lora-latin-700-normal"], ["SS", 400, "source-sans-3-latin-400-normal"], ["SS", 700, "source-sans-3-latin-700-normal"]].map(([n, w, f]) => `@font-face{font-family:${n};font-weight:${w};src:url(${process.argv[3] || join(root, "public/fonts")}/${f}.woff2)}`).join("\n");
const LABEL = /^(Easy version|Budget swap|Smaller budget|Gluten-free|Spend less|Add a little|Alcohol-free|Vegetarian|Not sure)$/;

for (const f of readdirSync(join(root, "content/boards"))) {
  const b = JSON.parse(readFileSync(join(root, "content/boards", f), "utf8"));
  const p = planOf(b.slug);
  if (!p) continue;
  const S = sizes(b, p), m = mapSvg(b, p);
  const facts = [`Serves ${p.guests}`, b.board_size && `${b.board_size}`.replace(/"/g, "\u2033"), b.prep_time && `Prep ${b.prep_time}`, b.cost].filter(Boolean).join("  \u00b7  ");
  const head = (k) => `<header><div><p class="k">Charcuterie Lab \u00b7 free printable</p><h1>${esc(b.h1)}</h1><p class="f">${esc(facts)}</p></div><p class="pg">${k} of 2</p></header>`;
  const foot = `<footer><span>charcuterielab.com/boards/${b.slug}/</span><span>Perishable food: no more than 2 hours out, or 1 hour above 90\u00b0F.</span></footer>`;
  const rows = p.groups.map((g) => `<tbody><tr class="g"><th colspan="4">${esc(g.name)}</th></tr>${g.items.map((i) => `<tr><td><i></i>${esc(i.name)}${i.note ? ` <small>${esc(i.note)}</small>` : ""}</td>${S.map(([k]) => `<td class="q${k === 1 ? " on" : ""}">${esc(scaleQty(i.qty, k)) || "as needed"}</td>`).join("")}</tr>`).join("")}</tbody>`).join("");
  const swaps = p.swaps.map(([a, u, y]) => (LABEL.test(a) ? `<li><b>${esc(a)}:</b> ${esc(u)}</li>` : `<li><b>Out of ${esc(a)}?</b> Use ${esc(u)}. ${esc(y)}</li>`)).join("");
  const steps = p.steps.map((s, k) => `<li><b class="n">${k + 1}</b><div><h3>${esc(s.t)}</h3>${s.x ? `<p>${esc(s.x).replace(/\*+/g, "")}</p>` : s.i.map(([n, t, c]) => `<p>${c ? `<em>${c}</em>` : ""}<b>${esc(n)}:</b> ${esc(t)}</p>`).join("")}</div></li>`).join("");
  const legend = m.legend.map(([n, t]) => `<li><em>${n}</em>${esc(t)}</li>`).join("");
  writeFileSync(join(out, `${b.slug}.html`), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(b.h1)}: free printable | Charcuterie Lab</title><style>
${FACES}
:root{--sans:SS,Arial,sans-serif;--serif:Lora,Georgia,serif;--gold:#c79a3c;--muted:#5f5247;--ink:#2b1a10}
@page{size:8.5in 11in;margin:0}*{box-sizing:border-box}body{margin:0;font:13px/1.36 var(--sans);color:var(--ink)}
.page{width:8.5in;height:11in;padding:.42in .5in .4in;position:relative;overflow:hidden;break-after:page}.page:last-child{break-after:auto}
.fit{transform-origin:0 0}
header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #8c4522;padding-bottom:8px;margin-bottom:10px}
h1{font:700 25px/1.15 var(--serif);margin:2px 0;color:#8c4522}h2{font:700 16px var(--serif);margin:12px 0 5px;color:#8c4522}h3{font:700 13.5px var(--sans);margin:0 0 1px}
.k,.f,.pg{margin:0;font-size:12px;color:var(--muted)}.k{font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:10.5px}.pg{white-space:nowrap}
footer{position:absolute;left:.5in;right:.5in;bottom:.24in;display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted)}
table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:3.2px 8px 3.2px 0;border-bottom:1px solid #e6dcc8;vertical-align:top}thead th{font-size:12px;border-bottom:2px solid #c9b48e}thead small,td small{color:var(--muted);font-weight:400}
.g th{padding:7px 0 2px;color:#8c4522;font-size:12.5px;border-bottom:1px solid #c9b48e}.q{width:17%}.on{font-weight:700;background:#f5efdf;padding-left:6px}thead .on{padding-left:6px}
td i{display:inline-block;width:11px;height:11px;border:1.4px solid #7a6a57;border-radius:2px;margin:0 8px -1px 1px}
ul,ol{list-style:none;margin:0;padding:0}.sw li{margin:0 0 3px}
.map{display:grid;grid-template-columns:${p.shape === "round" ? "2.7in" : "3.9in"} 1fr;gap:.22in;align-items:start}.map ol{columns:${m.legend.length > 9 ? 2 : 1};column-gap:12px;font-size:12px}.map li{break-inside:avoid;margin:0 0 3px;padding-left:23px;position:relative}
em{font-style:normal;font:700 10px var(--sans);display:inline-grid;place-items:center;min-width:17px;height:17px;border:1.4px solid #b9a27c;border-radius:50%;margin-right:5px}.map li em{position:absolute;left:0;top:0}
.steps{columns:2;column-gap:.28in}.steps li{break-inside:avoid;display:grid;grid-template-columns:24px 1fr;gap:7px;margin:0 0 9px}.steps p{margin:0 0 1.5px;font-size:12.5px;line-height:1.34}.n{display:grid;place-items:center;width:22px;height:22px;border-radius:6px;background:#8c4522;color:#fff;font-size:12.5px}
.tl{display:grid;grid-template-columns:repeat(${Math.min(5, b.timeline.length)},1fr);gap:8px}.tl li{border-top:3px solid #c79a3c;padding-top:4px;font-size:11.5px;line-height:1.32}.tl b{display:block}
${css}</style></head><body>
<section class="page"><div class="fit">${head(1)}<h2 style="margin-top:0">Shopping list</h2><table><thead><tr><th>Item</th>${S.map(([k, g, n]) => `<th class="${k === 1 ? "on" : ""}">${g} people<br><small>${n}</small></th>`).join("")}</tr></thead>${rows}</table><h2>Three swaps</h2><ul class="sw">${swaps}</ul></div>${foot}</section>
<section class="page"><div class="fit">${head(2)}<div class="map"><div>${m.svg}</div><ol>${legend}</ol></div><h2>Build it</h2><ol class="steps">${steps}</ol><h2>Timeline</h2><ol class="tl">${b.timeline.map((t) => `<li><b>${esc(t.when)}</b>${esc(t.what)}</li>`).join("")}</ol></div>${foot}</section>
</body></html>`);
}
