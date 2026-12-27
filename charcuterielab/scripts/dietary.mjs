// Dietary Hub: /dietary/
//
// Every page is generated from two files:
//   content/dietary/ingredient-diets.json  a verdict (safe / check / skip) and
//                                          a reason per ingredient per diet,
//                                          made by scripts/make_ingredient_diets.py
//   content/dietary/pages.json             the copy: diet pages, answer pages,
//                                          sources
// The build fails if any ingredient is missing a verdict, a page names an
// unknown ingredient or source, or a quick answer runs past its word limit.
//
// Pages: the hub with the Diet Checker, one page per diet, answer pages under
// /dietary/questions/, /dietary/how-we-classify/ and /dietary/mixed-diets/.
// Also exports the "Diet notes" block shown on every ingredient page.

import { readFile } from "node:fs/promises";
import { bhForm } from "./funnel.mjs";
import { card as boardCard } from "./boards.mjs";
import { join } from "node:path";

// 26 Dec 2026: lactose, five more allergens and kosher. DIET_ORDER is what the
// Diet Checker and Board Builder can combine. Kosher is a page of its own: a
// kosher board is dairy or meat, never both, so it can't be one more filter.
const MAIN = ["gluten-free", "nut-free", "vegetarian", "vegan", "dairy-free"];
const ALLERGENS = ["egg-free", "soy-free", "sesame-free", "fish-free", "shellfish-free"];
export const DIET_ORDER = [...MAIN, "low-lactose", ...ALLERGENS];
const ALL = [...DIET_ORDER, "kosher"];
const LABEL = { "gluten-free": "Gluten-free", "nut-free": "Nut-free", vegetarian: "Vegetarian", vegan: "Vegan", "dairy-free": "Dairy-free", "low-lactose": "Low-lactose", "egg-free": "Egg-free", "soy-free": "Soy-free", "sesame-free": "Sesame-free", "fish-free": "Fish-free", "shellfish-free": "Shellfish-free", kosher: "Kosher" };
const PAGE = { "gluten-free": "/dietary/gluten-free/", "nut-free": "/dietary/nut-free/", vegetarian: "/dietary/vegetarian/", vegan: "/dietary/vegan/", "dairy-free": "/dietary/vegan/#list", "low-lactose": "/dietary/lactose-intolerance/", kosher: "/dietary/kosher/", ...Object.fromEntries(ALLERGENS.map((k) => [k, `/dietary/allergies/#${k}`])) };
const codeOf = (idx, slug, k) => VERDICT[idx.verdicts[slug][k].v].code;
const VERDICT = {
  safe: { code: 0, label: "Safe", cls: "dt-safe" },
  check: { code: 1, label: "Check the label", cls: "dt-check" },
  skip: { code: 2, label: "Skip", cls: "dt-skip" }
};
const CODE = ["safe", "check", "skip"];
const MAX_ANSWER = 40;
const MAX_Q_ANSWER = 45;
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const utm = (campaign) => `utm_source=charcuterielab&utm_medium=site&utm_campaign=${campaign}`;

export async function loadDietary(root) {
  try {
    const dir = join(root, "content", "dietary");
    const [pages, verdicts] = await Promise.all([
      readFile(join(dir, "pages.json"), "utf8").then(JSON.parse),
      readFile(join(dir, "ingredient-diets.json"), "utf8").then(JSON.parse)
    ]);
    return { pages, verdicts };
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
}

// ------------------------------------------------------------------ index ---
export function dietaryIndex(data, ingredients, boards = []) {
  const errors = [];
  const bySlug = new Map(ingredients.map((i) => [i.slug, i]));
  const { pages, verdicts } = data;
  for (const i of ingredients) {
    const v = verdicts[i.slug];
    if (!v) { errors.push(`no diet verdicts for ingredient "${i.slug}" (re-run scripts/make_ingredient_diets.py)`); continue; }
    for (const d of ALL) {
      if (!v[d] || !VERDICT[v[d].v] || !v[d].why) errors.push(`${i.slug}: missing or bad "${d}" verdict`);
    }
  }
  for (const s of Object.keys(verdicts)) if (!bySlug.has(s)) errors.push(`verdicts for unknown ingredient "${s}"`);
  const need = (s, where) => { if (!bySlug.has(s)) errors.push(`${where}: unknown ingredient "${s}"`); };
  const src = (id, where) => { if (!pages.sources[id]) errors.push(`${where}: unknown source "${id}"`); };

  const diets = pages.diets;
  const dietBySlug = new Map(diets.map((d) => [d.slug, d]));
  dietBySlug.set("allergies", { slug: "allergies", key: "egg-free", name: "Food allergies", color: "#8a3b2f" });
  for (const d of diets) {
    if (!ALL.includes(d.key)) errors.push(`diet ${d.slug}: unknown key "${d.key}"`);
    if (words(d.answer) > MAX_ANSWER) errors.push(`diet ${d.slug}: quick answer is ${words(d.answer)} words (max ${MAX_ANSWER})`);
    d.swaps.forEach((s) => { need(s.from, `diet ${d.slug} swap`); s.to.forEach((t) => need(t, `diet ${d.slug} swap`)); });
    d.sources.forEach((id) => src(id, `diet ${d.slug}`));
  }
  const seen = new Set();
  for (const q of pages.questions) {
    if (seen.has(q.slug)) errors.push(`question ${q.slug}: duplicate slug`);
    seen.add(q.slug);
    if (!dietBySlug.has(q.diet)) errors.push(`question ${q.slug}: unknown diet "${q.diet}"`);
    if (words(q.answer) > MAX_Q_ANSWER) errors.push(`question ${q.slug}: answer is ${words(q.answer)} words (max ${MAX_Q_ANSWER})`);
    q.ingredients.forEach((s) => need(s, `question ${q.slug}`));
    q.swap.slugs.forEach((s) => need(s, `question ${q.slug} swap`));
    q.sources.forEach((id) => src(id, `question ${q.slug}`));
  }
  if (errors.length) throw new Error(`Dietary Hub data has ${errors.length} problem(s):\n - ${errors.join("\n - ")}`);

  // Board Builder reads item.diets: one code per DIET_ORDER entry
  for (const i of ingredients) i.diets = DIET_ORDER.map((d) => VERDICT[verdicts[i.slug][d].v].code);

  // Published boards that fit each diet: no "skip" item, fewest "check" items
  const fits = new Map(DIET_ORDER.map((d) => [d, []]));
  for (const b of boards) {
    const slugs = [...new Set(b.groups.flatMap((g) => g.items.map((x) => x.slug)).filter((s) => s && bySlug.has(s)))];
    if (slugs.length < 6) continue;
    for (const d of DIET_ORDER) {
      const codes = slugs.map((s) => VERDICT[verdicts[s][d].v].code);
      if (codes.includes(2)) continue;
      fits.get(d).push({ b, checks: codes.filter((c) => c === 1).length, slugs });
    }
  }
  for (const list of fits.values()) list.sort((a, b) => a.checks - b.checks || a.b.slug.localeCompare(b.b.slug));

  const counts = Object.fromEntries(ALL.map((d) => [d, [0, 0, 0]]));
  for (const i of ingredients) ALL.forEach((d) => counts[d][VERDICT[verdicts[i.slug][d].v].code]++);

  return { pages, verdicts, bySlug, diets, dietBySlug, questions: pages.questions, fits, counts, total: ingredients.length };
}

export function dietaryUrls(idx) {
  if (!idx) return [];
  return [
    { loc: "/dietary/", priority: "0.9" },
    ...idx.diets.map((d) => ({ loc: `/dietary/${d.slug}/`, priority: "0.8" })),
    { loc: "/dietary/allergies/", priority: "0.8" },
    { loc: "/dietary/questions/", priority: "0.6" },
    ...idx.questions.map((q) => ({ loc: `/dietary/questions/${q.slug}/`, priority: "0.7" })),
    { loc: "/dietary/mixed-diets/", priority: "0.7" },
    { loc: "/dietary/how-we-classify/", priority: "0.5" }
  ];
}

// Compact data for the Diet Checker. Reasons are de-duplicated into a list.
export function dietaryClientData(idx, categories) {
  const reasons = [];
  const rIdx = new Map();
  const r = (t) => { if (!rIdx.has(t)) { rIdx.set(t, reasons.length); reasons.push(t); } return rIdx.get(t); };
  const cats = categories.filter((c) => [...idx.bySlug.values()].some((i) => i.category === c));
  const items = [...idx.bySlug.values()]
    .sort((a, b) => cats.indexOf(a.category) - cats.indexOf(b.category) || a.title.localeCompare(b.title))
    .map((i) => [i.slug, i.title, cats.indexOf(i.category), i.diets, DIET_ORDER.map((d) => r(idx.verdicts[i.slug][d].why))]);
  return JSON.stringify({ diets: DIET_ORDER.map((d) => ({ key: d, label: LABEL[d], page: PAGE[d] })), cats, reasons, items });
}

// ----------------------------------------------------------- page helpers ---
const inline = (h, s = "") =>
  h.escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, '<a href="$2">$1</a>');

function badge(v, text = "") {
  const x = VERDICT[v];
  return `<span class="dt-badge ${x.cls}">${text || x.label}</span>`;
}

function crumbHtml(h, crumbs) {
  return `<p class="ing-crumb">${crumbs
    .map(([n, u], i) => (i === crumbs.length - 1 ? h.escapeHtml(n) : `<a href="${u}">${h.escapeHtml(n)}</a>`))
    .join(' <span aria-hidden="true">/</span> ')}</p>`;
}

function subnav(idx, current) {
  const links = [["/dietary/", "Diet Checker"], ...idx.diets.map((d) => [`/dietary/${d.slug}/`, d.name]), ["/dietary/allergies/", "Allergies"], ["/dietary/mixed-diets/", "Mixed diets"], ["/dietary/questions/", "Questions"], ["/dietary/how-we-classify/", "How we classify"]];
  return `<nav class="pr-subnav" aria-label="Dietary Hub sections">${links.map(([u, l]) => `<a href="${u}"${u === current ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;
}

function schema(h, idx, { name, url, description, crumbs, faq = [], list = [], howto = null }) {
  const updated = idx.pages.updated;
  const out = [
    { "@context": "https://schema.org", "@type": "Article", headline: name, description, url: h.absoluteUrl(url), datePublished: updated, dateModified: updated, author: h.authorRef || { "@type": "Organization", name: "Charcuterie Lab" }, publisher: { "@type": "Organization", name: "Charcuterie Lab" } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: h.absoluteUrl(u) })) }
  ];
  if (faq.length) out.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  if (list.length) out.push({ "@context": "https://schema.org", "@type": "ItemList", itemListElement: list.map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, ...(u ? { url: h.absoluteUrl(u) } : {}) })) });
  if (howto) out.push({ "@context": "https://schema.org", "@type": "HowTo", name: howto.name, step: howto.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.lead.replace(/\.$/, ""), text: s.text })) });
  return out.map((s) => `  <script type="application/ld+json">${h.jsonForScript(s)}</script>`).join("\n");
}

// 14 Nov 2026: every dietary page fell through to the book cover, so this
// takes an image and falls back to the hub photo rather than the book.
const DIET_PHOTOS = { "/dietary/": "dietary-hub", "/dietary/vegan/": "plant-based", "/dietary/nut-free/": "nut-free", "/dietary/gluten-free/": "gluten-free" };
const dietPhoto = (url) => `/images/${DIET_PHOTOS[url] || "dietary-hub"}.webp`;

function page(h, idx, { url, title, description, crumbs, faq, list, howto, name, body, script = "" }) {
  return h.layout({
    title,
    description,
    canonical: url,
    image: dietPhoto(url),
    type: "article",
    published: idx.pages.updated,
    modified: idx.pages.updated,
    head: schema(h, idx, { name: name || title, url, description, crumbs, faq, list, howto }),
    body: `<main class="bl-main pr-main dt-main">
  <div class="bl-inner pr-inner">
    ${crumbHtml(h, crumbs)}
    ${subnav(idx, url)}
${body}
  </div>
${h.newsletterPanel("dt-email", `dietary_${url.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "hub"}`)}
</main>
${script}`
  });
}

function faqHtml(h, faq) {
  return `<div class="ebook-faq-list">
        ${faq.map((f, i) => `<details${i === 0 ? " open" : ""}><summary>${h.escapeHtml(f.q)}</summary><p>${inline(h, f.a)}</p></details>`).join("\n        ")}
      </div>`;
}

function sourcesHtml(h, idx, ids) {
  return `<section class="bl-section dt-sources" aria-labelledby="src-h">
      <h2 id="src-h">Sources</h2>
      <ul>${ids.map((id) => idx.pages.sources[id]).map((s) => `<li><a href="${h.escapeHtml(s.url)}" rel="noopener" target="_blank">${h.escapeHtml(s.name)}</a></li>`).join("")}</ul>
      <p class="dt-reviewed">Reviewed ${h.escapeHtml(longDate(idx.pages.updated))}. Brands change their recipes, so we re-check these pages every 6 months. For a serious allergy or celiac disease, read every label and ask your guest. <a href="/dietary/how-we-classify/">How we classify ingredients</a>.</p>
    </section>`;
}

function longDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${d}, ${y}`;
}

// Cross-contact setup drawing on /dietary/allergies/ (26 Dec 2026)
const SAFE_PLATE_SVG = `<figure class="dt-plate"><svg viewBox="0 0 640 270" role="img" aria-labelledby="dt-plate-t" xmlns="http://www.w3.org/2000/svg"><title id="dt-plate-t">The allergy-safe plate sits at one end of the table with its own knife and label. The main board sits at the other end.</title>
<rect x="8" y="8" width="624" height="254" rx="16" fill="#f3ead8"/>
<circle cx="140" cy="128" r="74" fill="#fff" stroke="#5a6b3c" stroke-width="6"/><circle cx="118" cy="108" r="20" fill="#e9b949"/><circle cx="162" cy="112" r="16" fill="#7b3f8c"/><circle cx="122" cy="154" r="17" fill="#b33a3a"/><circle cx="164" cy="152" r="18" fill="#9bb06b"/>
<rect x="228" y="86" width="9" height="86" rx="4" fill="#5a6b3c"/><rect x="226" y="64" width="13" height="30" rx="5" fill="#9aa3a8"/>
<line x1="318" y1="36" x2="318" y2="204" stroke="#a9572b" stroke-width="3" stroke-dasharray="7 7"/>
<rect x="376" y="58" width="226" height="140" rx="14" fill="#8a5a3b"/><circle cx="420" cy="100" r="22" fill="#f4efe4"/><circle cx="478" cy="98" r="18" fill="#b33a3a"/><circle cx="536" cy="102" r="21" fill="#e9b949"/><circle cx="436" cy="156" r="19" fill="#d9b88a"/><circle cx="496" cy="154" r="17" fill="#a9572b"/><circle cx="554" cy="156" r="19" fill="#7b3f8c"/>
<rect x="352" y="86" width="9" height="86" rx="4" fill="#a9572b"/><rect x="350" y="64" width="13" height="30" rx="5" fill="#9aa3a8"/>
<g font-family="Source Sans 3, Arial, sans-serif" font-weight="700" fill="#17130e" text-anchor="middle"><text x="152" y="232" font-size="19">Safe plate: build it first</text><text x="488" y="232" font-size="19">Main board</text><text x="318" y="250" font-size="15" fill="#8f4422">Keep them apart</text></g></svg><figcaption>Own plate, own knife, own end of the table.</figcaption></figure>`;

const LABELS_PDF = "/downloads/dietary/diet-label-cards.pdf";

function labelsLead(h, id, campaign) {
  return `<aside class="dt-lead" aria-labelledby="${id}-h">
      <div>
        <p class="eyebrow">Free printable</p>
        <h2 id="${id}-h">Diet label cards for your board</h2>
        <p>Fold-over tent cards for Gluten-free, Nut-free, Contains nuts, Vegetarian, Vegan, Dairy-free and Contains pork, plus blanks. Print, cut, fold.</p>
      </div>
      <div class="dt-lead-form">
        ${bhForm(id, campaign, { label: "Download the diet label cards (PDF, 2 pages)", pdf: LABELS_PDF })}
        <p class="fx-fine">The cards open on the next page, with the free cheat sheet. You'll also get the weekly Lab Report; leave any time.</p>
      </div>
    </aside>`;
}

const ingLink = (h, idx, s) => {
  const it = idx.bySlug.get(s);
  return it ? `<a href="/ingredients/${s}/">${h.escapeHtml(it.title)}</a>` : h.escapeHtml(s);
};

// Verdict tables by category, server-rendered so they work with JS off.
function verdictTables(h, idx, categories, keys, { open = ["Cheese", "Cured Meat & Seafood", "Crackers & Breads"] } = {}) {
  const items = [...idx.bySlug.values()];
  return categories
    .filter((c) => items.some((i) => i.category === c))
    .map((cat) => {
      const rows = items
        .filter((i) => i.category === cat)
        .sort((a, b) => codeOf(idx, a.slug, keys[0]) - codeOf(idx, b.slug, keys[0]) || a.title.localeCompare(b.title));
      const n = (code) => rows.filter((i) => codeOf(idx, i.slug, keys[0]) === code).length;
      return `<details class="dt-cat"${open.includes(cat) ? " open" : ""}>
        <summary><strong>${h.escapeHtml(cat)}</strong> <span class="dt-cat-count">${n(0)} safe · ${n(1)} check · ${n(2)} skip</span></summary>
        <div class="dt-table-wrap"><table class="dt-table">
          <thead><tr><th scope="col">Ingredient</th>${keys.map((k) => `<th scope="col">${LABEL[k]}</th>`).join("")}</tr></thead>
          <tbody>${rows.map((i) => `<tr><th scope="row"><a href="/ingredients/${i.slug}/">${h.escapeHtml(i.title)}</a></th>${keys.map((k) => { const v = idx.verdicts[i.slug][k]; return `<td data-label="${LABEL[k]}">${badge(v.v)}<span class="dt-why">${h.escapeHtml(v.why)}</span></td>`; }).join("")}</tr>`).join("")}</tbody>
        </table></div>
      </details>`;
    })
    .join("\n      ") + `<script>try{if(matchMedia("(max-width: 820px)").matches)document.querySelectorAll("details.dt-cat[open]").forEach(function(d){d.open=false})}catch(e){}</script>`;
}

function boardCards(h, idx, key, n = 3) {
  const fits = (idx.fits.get(key) || []).slice(0, n);
  if (!fits.length) return "";
  const B = (s) => h.escapeHtml(s);
  return `<ul class="pr-boards dt-boards">${fits.map(({ b, checks }) => `<li><a href="/boards/${b.slug}/"><img src="${B((h.thumb || ((x) => x))(b.image))}" alt="" width="600" height="400" loading="lazy" decoding="async"><span>${B(b.h1 || b.title)}</span><small>${checks ? `${checks} item${checks > 1 ? "s" : ""} to check on the label` : "Every item fits as listed"}</small></a></li>`).join("")}</ul>`;
}

function kitCard(h, slug, campaign) {
  return h.printCard && slug ? h.printCard(slug, campaign) : "";
}

// ------------------------------------------------------------------ pages ---
export function dietaryPages(h, idx, { categories, scriptSrc, dataSrc }) {
  const out = [];
  const add = (path, html) => out.push({ path: `${path.replace(/^\//, "")}index.html`, html });
  const B = (s) => h.escapeHtml(s);
  const dietName = (d) => d.name.toLowerCase();

  // ---------------------------------------------------------------- hub
  {
    const url = "/dietary/";
    const crumbs = [["Home", "/"], ["Dietary Hub", url]];
    const faq = [
      { q: "How do I make a charcuterie board for mixed diets?", a: "Plan for the strictest need first. Allergies and celiac disease need their own plate, built first. Vegetarian and vegan guests need clear labels. Most parties work as one board plus a small safe plate." },
      { q: "What's on a gluten-free charcuterie board?", a: "Plain cheese, whole cured ham like prosciutto, fruit, olives, nuts and crackers labeled gluten-free, served on their own plate." },
      { q: "Which cheeses aren't vegetarian?", a: "Parmigiano-Reggiano, Pecorino Romano, Gruyère, Gorgonzola and Roquefort are usually made with animal rennet. Look for vegetarian or microbial rennet on the label." },
      { q: "What replaces nuts on a nut-free board?", a: "Roasted pumpkin and sunflower seeds, bought from a nut-free facility." }
    ];
    const swaps = idx.diets.flatMap((d) => d.swaps.slice(0, 2).map((s) => ({ ...s, d })));
    // Dietary hub upgrade (3 Nov 2026): diets the checker doesn't cover get a
    // card that leads to the boards and posts written for them, and every
    // diet-friendly board is one tap away, holiday ones first in Nov-Dec.
    const allBoards = h.allBoards || [];
    const bBy = new Map(allBoards.map((b) => [b.slug, b]));
    const postOk = (s) => !h.postSlugs || h.postSlugs.has(s);
    const keto = allBoards.filter((b) => b.book === "keto" || b.category === "keto-low-carb");
    const plant = allBoards.filter((b) => b.book === "plant" || b.slug === "vegan-charcuterie-board");
    const more = [
      { name: "Keto and low-carb", href: "/boards/keto-low-carb/", color: "#7a5a1e", text: `No crackers, more cheese and meat: ${keto.length} keto boards with net carbs per serving, from a 15-minute weeknight board to Thanksgiving.`, k: `${keto.length} board plans`, ok: keto.length > 0 },
      { name: "Pregnancy-safe", href: "/blog/pregnancy-safe-charcuterie-board/", color: "#8f4a6b", text: "Skip cold cured meat, raw-milk cheese, refrigerated pâté and smoked salmon. Swap in prosciutto crisps, baked brie and pasteurized cheese.", k: "What to skip and what to swap", ok: postOk("pregnancy-safe-charcuterie-board") },
      { name: "Kid-friendly", href: bBy.has("kid-friendly-charcuterie-board") ? "/boards/kid-friendly-charcuterie-board/" : "/blog/charcuterie-board-for-kids/", color: "#2f6f8f", text: "Mild cheeses, easy finger food and fun shapes, sized for a kids' party.", k: "Board plan and ideas", ok: bBy.has("kid-friendly-charcuterie-board") || postOk("charcuterie-board-for-kids") },
      { name: "Food allergies", href: "/dietary/allergies/", color: "#8a3b2f", text: "All nine major allergens on one page: where milk, egg, wheat, nuts, soy, sesame, fish and shellfish hide on a board.", k: "What to skip and what to check", ok: true },
      { name: "Halal", href: "/blog/halal-charcuterie-board/", color: "#2f5d50", text: "Halal-certified beef, turkey and chicken, cheese with the right rennet, and the jams and candy that hide wine or gelatin.", k: "What to buy and what to check", ok: postOk("halal-charcuterie-board") },
      { name: "Dairy-free", href: "/blog/dairy-free-charcuterie-board/", color: "#4e6b3a", text: "Dairy-free without going vegan: cured meats, plant cheeses, and the crackers and spreads that hide butter.", k: "Swaps and a full board", ok: postOk("dairy-free-charcuterie-board") }
    ].filter((x) => x.ok);
    const moreDiets = more.length ? `<section class="bl-section" aria-labelledby="more-diets-h">
      <h2 id="more-diets-h">More diets</h2>
      <ul class="pr-tiles dt-tiles">
        ${more.map((d) => `<li><a href="${d.href}" style="--t:${d.color}"><strong>${B(d.name)}</strong><span>${B(d.text)}</span><em>${B(d.k)}</em></a></li>`).join("\n        ")}
      </ul>
    </section>` : "";
    const row = (title, list, href, label) => list.length ? `<div class="dt-brow">
        <div class="dt-brow-head"><h3>${B(title)}</h3>${href ? `<a href="${href}">${B(label || `All ${list.length}`)} &rarr;</a>` : ""}</div>
        <ul class="bl-grid dt-board-row">${list.slice(0, 8).map((b) => boardCard(b, h)).join("")}</ul>
      </div>` : "";
    const HOL_DIET = ["keto-thanksgiving-charcuterie-board", "plant-based-fall-harvest-board", "keto-christmas-charcuterie-board", "plant-based-holiday-board", "keto-game-day-board", "plant-based-date-night-board"].map((s) => bBy.get(s)).filter(Boolean);
    const gfKids = ["gluten-free-charcuterie-board", "dairy-free-keto-board", "kid-friendly-charcuterie-board", "vegan-charcuterie-board"].map((s) => bBy.get(s)).filter(Boolean);
    const boardRows = allBoards.length ? `<section class="bl-section dt-boards-sec" id="diet-boards" aria-labelledby="diet-boards-h">
      <h2 id="diet-boards-h">Boards for every diet</h2>
      <p class="bl-note">Full board plans built for the diet, each with a shopping list. Swipe for more.</p>
      ${row("Holiday boards for every diet", HOL_DIET, "", "")}
      ${row("Plant-based and vegan", plant, "/boards/plant-based/", `All ${plant.length} plant-based boards`)}
      ${row("Keto and low-carb", keto, "/boards/keto-low-carb/", `All ${keto.length} keto boards`)}
      ${row("Gluten-free, dairy-free and kids", gfKids, "/boards/dietary-kids/", "More dietary boards")}
    </section>` : "";
    const body = `
    <header class="pr-hero dt-hero">
      <p class="eyebrow">Dietary Hub</p>
      <h1>Charcuterie Boards for Every Diet</h1>
      <p class="pr-answer">Pick the diets at your party and see all ${idx.total} ingredients in our library sorted into <strong>Safe</strong>, <strong>Check the label</strong> and <strong>Skip</strong>, with the reason for each. Then build the board for your guest count.</p>
    </header>

    <section class="dt-checker" id="checker" aria-labelledby="checker-h" data-src="${dataSrc}">
      <h2 id="checker-h">Diet Checker</h2>
      <div class="dt-controls">
        <div class="dt-diets" role="group" aria-label="Diets at your party">
          ${[...MAIN, "low-lactose"].map((d) => `<button type="button" class="pr-chip" data-diet="${d}" aria-pressed="false">${LABEL[d]}</button>`).join("\n          ")}
        </div>
        <p class="dt-more-h" id="dt-more-h">Other allergies</p>
        <div class="dt-diets" role="group" aria-labelledby="dt-more-h">
          ${ALLERGENS.map((d) => `<button type="button" class="pr-chip" data-diet="${d}" aria-pressed="false">${LABEL[d]}</button>`).join("\n          ")}
        </div>
        <div class="dt-row">
          <label class="dt-field">Guests <input id="dt-guests" type="number" min="2" max="200" value="12" inputmode="numeric"></label>
          <label class="dt-field dt-grow"><span class="sr-only">Search ingredients</span><input id="dt-q" type="search" placeholder="Search: brie, salami, crackers…" autocomplete="off"></label>
        </div>
      </div>
      <div id="dt-result" class="dt-result" aria-live="polite">
        <p class="dt-hint">Choose one or more diets above.</p>
      </div>
      <noscript><p class="dt-hint">The checker needs JavaScript. Every verdict is also listed on the diet pages: ${idx.diets.map((d) => `<a href="/dietary/${d.slug}/">${B(d.name)}</a>`).join(", ")}.</p></noscript>
    </section>

    <section class="bl-section" aria-labelledby="diets-h">
      <h2 id="diets-h">Guides by diet</h2>
      <ul class="pr-tiles dt-tiles">
        ${idx.diets.map((d) => `<li><a href="/dietary/${d.slug}/" style="--t:${d.color}"><strong>${B(d.name)}</strong><span>${B(d.description)}</span><em>${idx.counts[d.key][0]} safe · ${idx.counts[d.key][1]} check · ${idx.counts[d.key][2]} skip</em></a></li>`).join("\n        ")}
      </ul>
      <p class="bl-note">Several diets at one party? Read <a href="/dietary/mixed-diets/">one board or two</a> first.</p>
    </section>

    ${moreDiets}

    ${boardRows}

    <section class="bl-section" aria-labelledby="swaps-h">
      <h2 id="swaps-h">The swap chart</h2>
      <div class="dt-table-wrap"><table class="dt-table dt-swaps">
        <thead><tr><th scope="col">Instead of</th><th scope="col">Use</th><th scope="col">For</th><th scope="col">Why</th></tr></thead>
        <tbody>${swaps.map((s) => `<tr><th scope="row">${ingLink(h, idx, s.from)}</th><td>${s.to.map((t) => ingLink(h, idx, t)).join(", ")}</td><td><a href="/dietary/${s.d.slug}/">${B(s.d.name)}</a></td><td>${B(s.note)}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>

    ${labelsLead(h, "dt-labels-hub", "diet_labels_hub")}
    ${kitCard(h, "mixed-diet-party-planner", "diet_checker")}

    <section class="bl-section" id="faq" aria-labelledby="faq-h">
      <h2 id="faq-h">Questions</h2>
      ${faqHtml(h, faq)}
      <h3 class="dt-qs-h">Quick answers</h3>
      <ul class="dt-qlist">${idx.questions.map((q) => `<li><a href="/dietary/questions/${q.slug}/">${B(q.q)}</a> <span class="dt-verdict-sm">${B(q.verdict)}</span></li>`).join("")}</ul>
    </section>
    <p class="dt-reviewed">Reviewed ${B(longDate(idx.pages.updated))}. Verdicts are a starting point for shopping. For a serious allergy or celiac disease, read every label and ask your guest. <a href="/dietary/how-we-classify/">How we classify ingredients</a>.</p>`;
    add(url, page(h, idx, {
      url,
      title: "Charcuterie for Every Diet: Diet Checker & Swaps",
      description: `Check ${idx.total} charcuterie ingredients for gluten, nuts, dairy, lactose, egg, soy, sesame, fish and shellfish, plus vegetarian and vegan.`,
      name: "Charcuterie Boards for Every Diet",
      crumbs,
      faq,
      list: idx.diets.map((d) => [d.h1, `/dietary/${d.slug}/`]),
      body,
      script: `<script type="module" src="${scriptSrc}"></script>`
    }));
  }

  // ------------------------------------------------------------ diet pages
  for (const d of idx.diets) {
    const url = `/dietary/${d.slug}/`;
    const crumbs = [["Home", "/"], ["Dietary Hub", "/dietary/"], [d.name, url]];
    const keys = d.key === "vegan" ? ["vegan", "dairy-free"] : [d.key];
    const canCheck = DIET_ORDER.includes(keys[0]);
    const c = idx.counts[d.key];
    const qs = idx.questions.filter((q) => q.diet === d.slug);
    const boards = boardCards(h, idx, d.key);
    const builder = `/board-builder/?d=${keys[0]}&g=8&${utm(`diet_${d.slug}_builder`)}`;
    const body = `
    <header class="pr-hero dt-hero" style="--t:${d.color}">
      <p class="eyebrow">Dietary Hub · ${B(d.name)}</p>
      <h1>${B(d.h1)}</h1>
      <p class="pr-answer">${inline(h, d.answer)}</p>
      <p class="dt-stats"><span>${badge("safe", `${c[0]} safe`)}</span><span>${badge("check", `${c[1]} check the label`)}</span><span>${badge("skip", `${c[2]} skip`)}</span> <span class="dt-of">of ${idx.total} ingredients</span></p>
      <nav class="dt-jump" aria-label="On this page"><a href="#list">Safe, check, skip</a><a href="#swaps">Swaps</a>${boards ? `<a href="#boards">Boards</a>` : ""}<a href="#setup">Setup</a><a href="#labels">Labels</a><a href="#faq">Questions</a></nav>
    </header>

    <section class="bl-section dt-intro">
      ${d.intro.map((p) => `<p>${inline(h, p)}</p>`).join("\n      ")}
    </section>

    <section class="bl-section" id="list" aria-labelledby="list-h">
      <h2 id="list-h">What's ${dietName(d)}, what to check, what to skip</h2>
      <p class="bl-note"><strong>Safe</strong>: nothing in the usual recipe breaks the diet. <strong>Check the label</strong>: some brands or recipes do. <strong>Skip</strong>: the usual recipe does. Tap a category to open it${canCheck ? `, or use the <a href="/dietary/?d=${keys[0]}#checker">Diet Checker</a> to combine diets` : ""}.</p>
      ${verdictTables(h, idx, categories, keys)}
    </section>

    <section class="bl-section" id="swaps" aria-labelledby="swaps-h">
      <h2 id="swaps-h">Swaps</h2>
      <div class="dt-table-wrap"><table class="dt-table dt-swaps">
        <thead><tr><th scope="col">Instead of</th><th scope="col">Use</th><th scope="col">Why</th></tr></thead>
        <tbody>${d.swaps.map((s) => `<tr><th scope="row">${ingLink(h, idx, s.from)}</th><td>${s.to.map((t) => ingLink(h, idx, t)).join(", ")}</td><td>${B(s.note)}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>

    ${kitCard(h, d.kit, `diet_${d.slug}`)}

    ${boards ? `<section class="bl-section" id="boards" aria-labelledby="boards-h">
      <h2 id="boards-h">Boards from our library that fit</h2>
      <p class="bl-note">Checked item by item against the list above.</p>
      ${boards}
      <p><a class="pr-more" href="${builder}">Or build your own ${dietName(d)} board for your guest count &rarr;</a></p>
    </section>` : d.boards_note ? `<section class="bl-section" id="boards" aria-labelledby="boards-h">
      <h2 id="boards-h">Boards to build</h2>
      ${d.boards_note.map((p) => `<p>${inline(h, p)}</p>`).join("\n      ")}
    </section>` : `<section class="bl-section" id="boards"><p><a class="pr-more" href="${builder}">Build a ${dietName(d)} board for your guest count in the Board Builder &rarr;</a></p></section>`}

    <section class="bl-section" id="setup" aria-labelledby="setup-h">
      <h2 id="setup-h">How to set up the board</h2>
      <ol class="dt-steps">${d.setup.map((s) => `<li><strong>${B(s.lead)}</strong> ${inline(h, s.text)}</li>`).join("")}</ol>
      <p class="bl-note">Food safety for every board: perishable food out no more than 2 hours, or 1 hour above 90°F (USDA).</p>
    </section>

    <section class="bl-section" id="labels" aria-labelledby="labels-h">
      <h2 id="labels-h">What to read on the label</h2>
      <ul class="dt-checklist">${d.labels.map((l) => `<li>${inline(h, l)}</li>`).join("")}</ul>
    </section>

    ${labelsLead(h, `dt-labels-${d.slug}`, `diet_labels_${d.slug}`)}

    ${qs.length ? `<section class="bl-section" aria-labelledby="qs-h">
      <h2 id="qs-h">Quick answers</h2>
      <ul class="dt-qlist">${qs.map((q) => `<li><a href="/dietary/questions/${q.slug}/">${B(q.q)}</a> <span class="dt-verdict-sm">${B(q.verdict)}</span></li>`).join("")}</ul>
    </section>` : ""}

    <section class="bl-section" id="faq" aria-labelledby="faq-h">
      <h2 id="faq-h">Questions</h2>
      ${faqHtml(h, d.faq)}
    </section>

    ${sourcesHtml(h, idx, d.sources)}`;
    add(url, page(h, idx, {
      url,
      title: d.title,
      description: d.description,
      name: d.h1,
      crumbs,
      faq: d.faq,
      howto: { name: `How to set up a ${dietName(d)} charcuterie board`, steps: d.setup },
      body
    }));
  }

  // ----------------------------------------------------------- allergies
  {
    const url = "/dietary/allergies/";
    const a = idx.pages.allergies;
    const crumbs = [["Home", "/"], ["Dietary Hub", "/dietary/"], ["Food allergies", url]];
    const qs = idx.questions.filter((q) => q.diet === "allergies");
    const listOf = (key, v) => [...idx.bySlug.values()].filter((i) => idx.verdicts[i.slug][key].v === v).sort((x, y) => x.title.localeCompare(y.title));
    const links = (items) => items.map((i) => `<a href="/ingredients/${i.slug}/">${B(i.title)}</a>`).join(", ");
    const body = `
    <header class="pr-hero dt-hero" style="--t:#8a3b2f">
      <p class="eyebrow">Dietary Hub · Food allergies</p>
      <h1>${B(a.h1)}</h1>
      <p class="pr-answer">${inline(h, a.answer)}</p>
      <nav class="dt-jump" aria-label="On this page"><a href="#nine">The nine</a>${ALLERGENS.map((k) => `<a href="#${k}">${LABEL[k]}</a>`).join("")}<a href="#setup">Safe setup</a><a href="#faq">Questions</a></nav>
    </header>

    <section class="bl-section dt-intro">
      ${a.intro.map((p) => `<p>${inline(h, p)}</p>`).join("\n      ")}
    </section>

    <section class="bl-section" id="nine" aria-labelledby="nine-h">
      <h2 id="nine-h">The nine major allergens on a board</h2>
      <div class="dt-table-wrap"><table class="dt-table">
        <thead><tr><th scope="col">Allergen</th><th scope="col">Where you expect it</th><th scope="col">Where it hides</th></tr></thead>
        <tbody>${a.nine.map((n) => `<tr><th scope="row"><a href="${n.href}">${B(n.name)}</a></th><td data-label="Expect it">${inline(h, n.plain)}</td><td data-label="Hides in">${inline(h, n.hides)}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>

    ${ALLERGENS.map((k) => { const x = a.allergens[k]; const skip = listOf(k, "skip"), check = listOf(k, "check"); return `<section class="bl-section dt-allergen" id="${k}" aria-labelledby="${k}-h">
      <h2 id="${k}-h">${B(x.title)}</h2>
      <p>${inline(h, x.text)}</p>
      <p>${badge("skip")} ${links(skip)}</p>
      <details class="dt-cat"><summary><strong>Check the label</strong> <span class="dt-cat-count">${check.length} ingredients</span></summary><p class="dt-allergen-list">${links(check)}</p></details>
      <p><strong>Use instead:</strong> ${x.swap.map((s) => ingLink(h, idx, s)).join(", ")}. <a href="/dietary/?d=${k}#checker">See all ${idx.counts[k][0]} ${LABEL[k].toLowerCase()} ingredients &rarr;</a></p>
    </section>`; }).join("\n\n    ")}

    <section class="bl-section" id="setup" aria-labelledby="setup-h">
      <h2 id="setup-h">How to set up a safe plate</h2>
      ${SAFE_PLATE_SVG}
      <ol class="dt-steps">${a.setup.map((s) => `<li><strong>${B(s.lead)}</strong> ${inline(h, s.text)}</li>`).join("")}</ol>
    </section>

    ${labelsLead(h, "dt-labels-allergies", "diet_labels_allergies")}

    ${qs.length ? `<section class="bl-section" aria-labelledby="qs-h">
      <h2 id="qs-h">Quick answers</h2>
      <ul class="dt-qlist">${qs.map((q) => `<li><a href="/dietary/questions/${q.slug}/">${B(q.q)}</a> <span class="dt-verdict-sm">${B(q.verdict)}</span></li>`).join("")}</ul>
    </section>` : ""}

    <section class="bl-section" id="faq" aria-labelledby="faq-h">
      <h2 id="faq-h">Questions</h2>
      ${faqHtml(h, a.faq)}
    </section>
    ${sourcesHtml(h, idx, a.sources)}`;
    add(url, page(h, idx, { url, title: a.title, description: a.description, name: a.h1, crumbs, faq: a.faq, howto: { name: "How to set up an allergy-safe plate", steps: a.setup }, body }));
  }

  // -------------------------------------------------------- answer pages
  for (const q of idx.questions) {
    const d = idx.dietBySlug.get(q.diet);
    const url = `/dietary/questions/${q.slug}/`;
    const crumbs = [["Home", "/"], ["Dietary Hub", "/dietary/"], ["Questions", "/dietary/questions/"], [q.q, url]];
    const keys = q.keys || (d.key === "vegan" ? ["vegan", "dairy-free"] : [d.key]);
    const slugs = q.ingredientsFromCategory ? [...idx.bySlug.values()].filter((i) => i.category === q.ingredientsFromCategory).sort((a, b) => codeOf(idx, a.slug, keys[0]) - codeOf(idx, b.slug, keys[0]) || a.title.localeCompare(b.title)).map((i) => i.slug) : q.ingredients;
    const body = `
    <header class="pr-hero dt-hero dt-q-hero" style="--t:${d.color}">
      <p class="eyebrow">Quick answer · <a href="/dietary/${d.slug}/">${B(d.name)}</a></p>
      <h1>${B(q.q)}</h1>
      <p class="dt-verdict">${B(q.verdict)}</p>
      <p class="pr-answer">${inline(h, q.answer)}</p>
    </header>

    <section class="bl-section dt-intro">
      ${q.body.map((p) => `<p>${inline(h, p)}</p>`).join("\n      ")}
    </section>

    <section class="bl-section" aria-labelledby="check-h">
      <h2 id="check-h">What to check</h2>
      <ul class="dt-checklist">${q.check.map((c) => `<li>${inline(h, c)}</li>`).join("")}</ul>
    </section>

    <section class="bl-section" aria-labelledby="tbl-h">
      <h2 id="tbl-h">Our verdicts</h2>
      <div class="dt-table-wrap"><table class="dt-table">
        <thead><tr><th scope="col">Ingredient</th>${keys.map((k) => `<th scope="col">${LABEL[k]}</th>`).join("")}</tr></thead>
        <tbody>${slugs.map((s) => `<tr><th scope="row">${ingLink(h, idx, s)}</th>${keys.map((k) => { const v = idx.verdicts[s][k]; return `<td data-label="${LABEL[k]}">${badge(v.v)}<span class="dt-why">${B(v.why)}</span></td>`; }).join("")}</tr>`).join("")}</tbody>
      </table></div>
    </section>

    <section class="bl-section" aria-labelledby="swap-h">
      <h2 id="swap-h">What to use instead</h2>
      <p>${inline(h, q.swap.text)}</p>
      <p class="pr-chips">${q.swap.slugs.map((s) => `<a class="pr-chip" href="/ingredients/${s}/">${B(idx.bySlug.get(s).title)}</a>`).join("")}</p>
      ${q.guide ? `<p>Picking a brand? Our <a href="${q.guide[1]}">${B(q.guide[0])}</a> guide ranks the ones worth buying. Check each label against the list above before you serve it.</p>` : ""}
      <p><a class="pr-more" href="/dietary/${d.slug}/">${d.slug === "allergies" ? "The full allergy guide: all nine allergens" : `The full ${dietName(d)} guide: every ingredient, swaps and setup`} &rarr;</a></p>
    </section>

    ${kitCard(h, d.kit, `diet_q_${q.slug}`)}

    ${sourcesHtml(h, idx, q.sources)}`;
    add(url, page(h, idx, {
      url,
      title: q.title,
      description: q.description,
      name: q.q,
      crumbs,
      faq: [{ q: q.q, a: q.answer }],
      body
    }));
  }

  // ------------------------------------------------------ questions index
  {
    const url = "/dietary/questions/";
    const crumbs = [["Home", "/"], ["Dietary Hub", "/dietary/"], ["Questions", url]];
    const body = `
    <header class="pr-hero dt-hero">
      <p class="eyebrow">Dietary Hub</p>
      <h1>Charcuterie Diet Questions, Answered</h1>
      <p class="pr-answer">Short, sourced answers to the questions hosts ask most about gluten, nuts, lactose, allergens, rennet and kosher rules on a charcuterie board.</p>
    </header>
    ${[...idx.diets, idx.dietBySlug.get("allergies")].map((d) => { const qs = idx.questions.filter((q) => q.diet === d.slug); return qs.length ? `<section class="bl-section">
      <h2><a href="/dietary/${d.slug}/">${B(d.name)}</a></h2>
      <ul class="dt-qlist">${qs.map((q) => `<li><a href="/dietary/questions/${q.slug}/">${B(q.q)}</a> <span class="dt-verdict-sm">${B(q.verdict)}</span><br><span class="dt-why">${B(q.answer)}</span></li>`).join("")}</ul>
    </section>` : ""; }).join("\n    ")}`;
    add(url, page(h, idx, { url, title: "Charcuterie Diet Questions, Answered", description: "Is salami gluten-free? Is Parmesan vegetarian? Does mortadella have nuts? Short, sourced answers for hosts.", crumbs, list: idx.questions.map((q) => [q.q, `/dietary/questions/${q.slug}/`]), body }));
  }

  // ------------------------------------------------------- mixed diets
  {
    const url = "/dietary/mixed-diets/";
    const m = idx.pages.mixed;
    const crumbs = [["Home", "/"], ["Dietary Hub", "/dietary/"], ["Mixed diets", url]];
    const conflicts = [
      ["Vegan", "Nut-free", "Most plant cheeses are made from cashews or almonds.", "Use hummus (contains sesame), baba ganoush, marinated vegetables and olives as the vegan center.", "/dietary/?d=vegan,nut-free#checker"],
      ["Gluten-free", "Nut-free", "Nut-Thins and almond-flour crackers are gluten-free but full of nuts.", "Use rice or cassava crackers labeled gluten-free.", "/dietary/?d=gluten-free,nut-free#checker"],
      ["Vegetarian", "Gluten-free", "Few conflicts, but vegetarian guests eat more crackers when there's no meat.", "Buy extra gluten-free crackers and an extra cheese.", "/dietary/?d=vegetarian,gluten-free#checker"],
      ["Vegan", "Gluten-free", "Crackers have to pass two checks: no wheat, no butter or honey.", "Rice, cassava and chickpea crackers usually pass both. Read the label.", "/dietary/?d=vegan,gluten-free#checker"],
      ["Nut-free", "Sesame allergy", "Hummus, tahini, za'atar and sesame crackers all contain sesame.", "Ask about every allergy, not just the one you were told.", "/dietary/?d=nut-free,sesame-free#checker"]
    ];
    const faq = [
      { q: "Should I make separate boards for different diets?", a: "For allergies and celiac disease, give the guest their own plate, built first. For vegetarian and vegan guests, one labeled board usually works." },
      { q: "How do I label food for dietary needs?", a: "Put a small card on or next to every item: Gluten-free, Nut-free, Contains nuts, Vegetarian, Vegan. Keep the packaging nearby so guests can read the labels." },
      { q: "How many boards do I need for a big party?", a: "Our Party Planner uses one station below 20 guests, two up to 30, three up to 50 and four above that. Make one station the allergy-safe one." }
    ];
    const body = `
    <header class="pr-hero dt-hero">
      <p class="eyebrow">Dietary Hub</p>
      <h1>${B(m.title)}</h1>
      <p class="pr-answer">${inline(h, m.answer)}</p>
    </header>

    <section class="bl-section" aria-labelledby="order-h">
      <h2 id="order-h">Plan in this order</h2>
      <ol class="dt-steps">
        <li><strong>Ask every guest.</strong> One line on the invitation: "Anything you can't eat?" Allergies first, then diets.</li>
        <li><strong>Allergies and celiac disease get separation.</strong> Their own plate or small board, built first with clean hands and knives, on a different part of the table.</li>
        <li><strong>Then pick ingredients that pass every diet.</strong> Open the <a href="/dietary/#checker">Diet Checker</a>, choose all the diets at once, and shop from the Safe list.</li>
        <li><strong>Vegetarian and vegan guests need labels.</strong> A card on every cheese and spread answers the questions before they're asked.</li>
        <li><strong>Size it with the Party Planner.</strong> The usual amounts apply: 2 oz of meat and cheese each per guest before a meal, 3 oz when the board is the party food. <a href="/party-planner/">Party Planner</a>.</li>
      </ol>
    </section>

    <section class="bl-section" aria-labelledby="conf-h">
      <h2 id="conf-h">Where diets collide</h2>
      <div class="dt-table-wrap"><table class="dt-table">
        <thead><tr><th scope="col">Diets</th><th scope="col">The conflict</th><th scope="col">The fix</th></tr></thead>
        <tbody>${conflicts.map(([a, b, c, f, link]) => `<tr><th scope="row"><a href="${link}">${B(a)} + ${B(b)}</a></th><td>${B(c)}</td><td>${B(f)}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>

    ${kitCard(h, "mixed-diet-party-planner", "diet_mixed")}
    ${labelsLead(h, "dt-labels-mixed", "diet_labels_mixed")}

    <section class="bl-section" id="faq" aria-labelledby="faq-h">
      <h2 id="faq-h">Questions</h2>
      ${faqHtml(h, faq)}
    </section>
    ${sourcesHtml(h, idx, ["fda-faster", "fda-label", "fda-gf"])}`;
    add(url, page(h, idx, { url, title: m.title, description: m.description, name: m.title, crumbs, faq, body }));
  }

  // --------------------------------------------------- how we classify
  {
    const url = "/dietary/how-we-classify/";
    const k = idx.pages.classify;
    const crumbs = [["Home", "/"], ["Dietary Hub", "/dietary/"], ["How we classify", url]];
    const body = `
    <header class="pr-hero dt-hero">
      <p class="eyebrow">Dietary Hub</p>
      <h1>${B(k.title)}</h1>
      <p class="pr-answer">${inline(h, k.intro)}</p>
    </header>

    <section class="bl-section" aria-labelledby="v-h">
      <h2 id="v-h">The three verdicts</h2>
      <div class="dt-table-wrap"><table class="dt-table">
        <tbody>
          <tr><th scope="row">${badge("safe")}</th><td>Nothing in the usual recipe breaks the diet. Example: prosciutto for gluten-free.</td></tr>
          <tr><th scope="row">${badge("check")}</th><td>Some brands or recipes break the diet and others don't, so the label decides. Example: salami for gluten-free, cheddar for vegetarian.</td></tr>
          <tr><th scope="row">${badge("skip")}</th><td>The usual recipe breaks the diet. Example: Parmigiano-Reggiano for vegetarian, because its official recipe requires calf rennet.</td></tr>
        </tbody>
      </table></div>
    </section>

    <section class="bl-section" aria-labelledby="how-h">
      <h2 id="how-h">How the verdicts are made</h2>
      <ol class="dt-steps">
        <li><strong>Start from the ingredient page.</strong> Each of our ${idx.total} ingredient pages lists its category, its type and its allergens.</li>
        <li><strong>Apply the rules.</strong> Wheat, rye or oats means skip for gluten-free. Tree nuts or peanuts means skip for nut-free. Whole-muscle cured meats are safe for gluten-free; salami and sausages are check, because some brands add binders.</li>
        <li><strong>Hand-check the exceptions.</strong> Cheeses with animal rennet, nuts hiding in mortadella and pink peppercorns, malt vinegar in chutney and more. Each exception has its own reason.</li>
        <li><strong>Re-check every 6 months.</strong> Recipes change. The reviewed date is at the bottom of every page.</li>
      </ol>
    </section>

    <section class="bl-section" aria-labelledby="n-h">
      <h2 id="n-h">The numbers</h2>
      <div class="dt-table-wrap"><table class="dt-table">
        <thead><tr><th scope="col">Diet</th><th scope="col">Safe</th><th scope="col">Check the label</th><th scope="col">Skip</th></tr></thead>
        <tbody>${ALL.map((d) => `<tr><th scope="row"><a href="${PAGE[d]}">${LABEL[d]}</a></th><td>${idx.counts[d][0]}</td><td>${idx.counts[d][1]}</td><td>${idx.counts[d][2]}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>

    <section class="bl-section" aria-labelledby="l-h">
      <h2 id="l-h">What this isn't</h2>
      <p>These verdicts help you shop and plan. They aren't medical advice and they can't see the package in your hand. For a serious allergy or celiac disease, read every label, keep the packaging, and ask your guest what they need.</p>
    </section>

    ${sourcesHtml(h, idx, Object.keys(idx.pages.sources))}`;
    add(url, page(h, idx, { url, title: k.title, description: k.description, name: k.title, crumbs, body }));
  }

  return out;
}

// "Diet notes" block for an ingredient page
export function ingredientDietBlock(h, idx, item) {
  if (!idx || !idx.verdicts[item.slug]) return "";
  const v = idx.verdicts[item.slug];
  return `<section class="ing-related dt-ing" aria-labelledby="dt-ing-h">
      <h2 id="dt-ing-h">Diet notes</h2>
      <ul class="dt-inglist">${[...MAIN, ...(v["dairy-free"].v === "safe" ? [] : ["low-lactose"]), ...ALLERGENS.filter((k) => v[k].v !== "safe"), "kosher"].map((d) => `<li><a href="${PAGE[d]}">${LABEL[d]}</a> ${badge(v[d].v)} <span class="dt-why">${h.escapeHtml(v[d].why)}</span></li>`).join("")}</ul>
      <p><a class="pr-more" href="/dietary/#checker">Check a whole board against several diets &rarr;</a></p>
    </section>`;
}
