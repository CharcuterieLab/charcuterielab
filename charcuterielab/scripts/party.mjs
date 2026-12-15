import { bhForm } from "./funnel.mjs";
// Party Planner: /party-planner/ plus one page per guest count.
//
// One quantity standard for the whole site (the Board Builder uses the same
// numbers in src/board-builder/board-logic.js): meat and cheese per guest are
// 2 oz before a meal, 3 oz as the party food, 4 oz when the board is dinner,
// plus 10% from 20 guests up. Every number on every page comes from plan()
// below, so changing the standard is a one-line change.

// Dates for the byline and schema. Bump UPDATED when the amounts or plans change.
export const PUBLISHED = "2026-09-25";
export const UPDATED = "2026-10-25";
// One photo per guest-count band: 4 | 6-8 | 10-15 | 20-25 | 30-50 | 75-200.
const PARTY_PHOTOS = [[4, 4], [8, 6], [15, 10], [25, 20], [50, 30], [Infinity, 75]];
const partyPhoto = (n) =>
  `/images/charcuterie-board-for-${(PARTY_PHOTOS.find(([max]) => n <= max) || PARTY_PHOTOS[PARTY_PHOTOS.length - 1])[1]}-people.webp`;

const dated = (h) => (h.authorRef ? { author: h.authorRef, datePublished: PUBLISHED, dateModified: UPDATED } : {});
const bylineHtml = (h) => (h.byline ? `<p class="pp-byline">${h.byline(h.longDate ? ` · Updated ${h.longDate(UPDATED)}` : "")}</p>` : "");
export const COUNTS = [4, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200];

export const MODES = {
  app: { label: "Appetizer", long: "Appetizer (a meal follows)", meat: 2, cheese: 2, crackers: [6, 8], fruit: 2, nuts: 0.5, briny: 1, budget: 1 },
  main: { label: "Party spread", long: "Party spread (no meal)", meat: 3, cheese: 3, crackers: [10, 12], fruit: 3, nuts: 1, briny: 1.5, budget: 1.5 },
  meal: { label: "Meal", long: "Meal (the board is dinner)", meat: 4, cheese: 4, crackers: [12, 15], fruit: 4, nuts: 1, briny: 2, budget: 2 }
};

// Per-guest food cost for an appetizer-size portion, from the book's own
// boards: the $25 Budget Board ($20-25 for 6-8), the Classic American Starter
// ($40-65 for 8-12) and the Luxury Splurge ($150-250 for 8-12).
const BUDGET = [["Budget", 3, 4], ["Standard", 5, 7], ["Splurge", 13, 20]];

// Book board to build for each guest count (serving sizes as printed in the book).
export const BOARD_FOR = { 4: 21, 6: 13, 8: 1, 10: 1, 12: 6, 15: 6, 20: 30, 25: 30, 30: 49, 40: 49, 50: 49, 75: 49, 100: 49, 150: 49, 200: 49 };

export const slugFor = (n) => `charcuterie-board-for-${n}-people`;
export const urlFor = (n) => `/party-planner/${slugFor(n)}/`;
export const defaultMode = (n) => (n >= 20 ? "main" : "app");

const FRAC = { 0.25: "¼", 0.5: "½", 0.75: "¾" };
export function lb(oz) {
  // round up to the next quarter pound; under a pound, whole ounces
  if (oz < 16) return `${Math.ceil(oz)} oz`;
  const q = Math.ceil((oz / 16) * 4) / 4;
  const whole = Math.floor(q);
  const f = FRAC[q - whole] || "";
  return `${whole || ""}${f} lb`.replace(/^ /, "");
}
const halfPound = (oz) => Math.ceil(oz / 8) * 8;

export function plan(n, mode) {
  const m = MODES[mode];
  const buf = n >= 20 ? 1.1 : 1;
  const meatOz = n * m.meat * buf;
  const cheeseOz = halfPound(n * m.cheese * buf);
  const varieties = n <= 8 ? [3, 2] : n <= 15 ? ["3–4", 3] : n <= 30 ? ["4–5", "3–4"] : ["5–6", "4–5"];
  const spreads = n <= 10 ? 2 : n <= 25 ? 3 : n <= 50 ? 4 : 5;
  const setup = n <= 6 ? "One 12–14 inch board"
    : n <= 10 ? "One 16–18 inch board"
    : n <= 15 ? "One large 22–28 inch board"
    : n <= 30 ? "Two boards, or two stations on one table"
    : n <= 50 ? "A grazing table, or three stations"
    : "A grazing table in four stations, refilled from the fridge";
  const budget = BUDGET.map(([name, lo, hi]) => [name, Math.round(n * lo * m.budget / 5) * 5, Math.round(n * hi * m.budget / 5) * 5]);
  return {
    n, mode, buffer: buf > 1,
    meat: lb(meatOz), meatOz, packs: Math.ceil(meatOz / 3.5),
    cheese: lb(cheeseOz), cheeseOz,
    crackers: [n * m.crackers[0], n * m.crackers[1]],
    fruit: lb(n * m.fruit * buf), nuts: lb(n * m.nuts * buf), briny: lb(n * m.briny * buf),
    spreads, cheeses: varieties[0], meats: varieties[1], setup, budget
  };
}

export function timeline(n) {
  const big = n >= 20;
  return [
    [big ? "1 week before" : "2–3 days before", big ? "Order large pieces from the deli or warehouse store, and borrow extra boards or platters." : "Buy crackers, nuts, jams and anything shelf-stable."],
    [big ? "2 days before" : "The day before", big ? "Buy the cheese, meat and fruit. Buy crackers and nuts too." : "Buy the cheese, meat and fruit."],
    ["The night before", big ? "Cut the firm cheeses and portion everything into containers, one set per station and one set for the refill. Cover and chill." : "Cut the firm cheeses, cover and chill. Wash the grapes."],
    ["1 hour before", "Take the aged and firm cheeses out so they can warm up. Leave soft cheese like brie in the fridge for now."],
    ["30–45 minutes before", big ? "Take out soft cheese like brie (it needs only 20–30 minutes), then build the stations: cheese first, then meat, then bowls, crackers and fruit." : "Take out soft cheese like brie (it needs only 20–30 minutes), then build the board: cheese first, then meat, then bowls, crackers and fruit."],
    ["While it's out", big ? "Swap in the fresh, fridge-cold refill before any tray has been out 2 hours." : "Keep it out no longer than 2 hours, then refrigerate what's left."]
  ];
}

export function faq(n, P, board) {
  const a = P.app, p = P.main;
  const boards = a.setup.replace(/^One /, "one ");
  const out = [
    [`How much meat and cheese do I need for ${n} people?`, `As an appetizer before a meal, about ${a.meat} of meat and ${a.cheese} of cheese. If the board is the party food with no meal, about ${p.meat} of meat and ${p.cheese} of cheese. If it's dinner, plan ${P.meal.meat} of meat and ${P.meal.cheese} of cheese.${n >= 20 ? " These include a 10% buffer, because crowds eat the favorites first." : ""}`],
    [`How many crackers for ${n} people?`, `${a.crackers[0]} to ${a.crackers[1]} crackers or slices of bread as an appetizer, ${p.crackers[0]} to ${p.crackers[1]} as the party food. Put out half and refill.`],
    [`How big a board do I need for ${n} people?`, `${boards.charAt(0).toUpperCase() + boards.slice(1)}. Guests eat more comfortably from two smaller boards than from one crowded one.`],
    [`How much does a charcuterie board for ${n} people cost?`, `As an appetizer, roughly $${a.budget[0][1]}–$${a.budget[0][2]} on a budget, $${a.budget[1][1]}–$${a.budget[1][2]} for a standard board, and $${a.budget[2][1]}–$${a.budget[2][2]} with splurge cheeses and meats. Prices vary by store and region.`],
    [`How far ahead can I make a charcuterie board for ${n} people?`, `Cut firm cheeses the night before and build the board 30–45 minutes before guests arrive. Perishable food shouldn't sit out more than 2 hours${n >= 20 ? ", so build a fresh refill tray instead of putting everything out at once" : ""}.`]
  ];
  if (board) out.push([`Is there a complete plan for ${n} people?`, `Yes: ${board.name} (board #${board.nn} in 50 Boards Built by Science) serves ${board.serves}${n > 30 ? " per station" : ""}, with the exact shopping list, a timed build and a swap for every ingredient.`]);
  return out;
}

// ---------------------------------------------------------------- pages ---

const USDA = "https://ask.fsis.usda.gov/article/What-is-the-2-Hour-Rule-with-leaving-food-out";

function amountRows(p) {
  return [
    ["Cured meat", p.meat, p.meatOz > 64 ? `${p.meats} kinds · buy sliced at the deli counter or in 1 lb packs` : `${p.meats} kinds · about ${p.packs} packs of 3–4 oz`],
    ["Cheese", p.cheese, `${p.cheeses} kinds`],
    ["Crackers and bread", `${p.crackers[0]}–${p.crackers[1]} pieces`, "Two kinds: one plain, one with flavor"],
    ["Fresh and dried fruit", p.fruit, "Grapes, apples or pears, plus one dried fruit"],
    ["Nuts", p.nuts, "Marcona almonds, candied pecans or walnuts"],
    ["Olives and pickles", p.briny, "Olives plus cornichons or pickled vegetables"],
    ["Spreads and honey", `${p.spreads} kinds`, "A jam, a honey, a mustard"]
  ];
}

function amountsTable(h, p, id) {
  return `<table class="pp-table" id="${id}">
        <thead><tr><th scope="col">Buy</th><th scope="col">Amount</th><th scope="col">Notes</th></tr></thead>
        <tbody>${amountRows(p).map(([a, b, c]) => `<tr><th scope="row">${h.escapeHtml(a)}</th><td><strong>${h.escapeHtml(b)}</strong></td><td>${h.escapeHtml(c)}</td></tr>`).join("")}</tbody>
      </table>`;
}

const modeSwitchJs = `<script>(function(){document.querySelectorAll("[data-pp-modes]").forEach(function(w){var bs=w.querySelectorAll("[data-pp-mode]");function set(m){bs.forEach(function(b){var on=b.dataset.ppMode===m;b.classList.toggle("is-on",on);b.setAttribute("aria-pressed",on)});document.querySelectorAll("[data-pp-panel]").forEach(function(p){p.hidden=p.dataset.ppPanel!==m})}bs.forEach(function(b){b.addEventListener("click",function(){set(b.dataset.ppMode)})});set(w.dataset.ppDefault)})})();</script>`;

// Count pages (14 Dec 2026): an instant form, the same as the hub's "send it
// free" box. It posts to /api/subscribe and opens the PDF in place, instead of
// the beehiiv embed, which loaded slowly and sent readers to a thank-you page
// away from their list. Already-subscribed readers get the download straight
// away. The page path (with #list) reaches beehiiv as quick_party_planner_...
function leadForm(h, id, campaign, pdf, n) {
  return `<form class="pp-send-form" data-pp-lead="${id}" action="/newsletter/" method="get" novalidate>
        <div class="pp-send-row"><label class="sr-only" for="${id}">Email address</label><input id="${id}" type="email" name="email" placeholder="Your email address" autocomplete="email" inputmode="email" required><input class="qs-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="button primary">Send me the plan</button></div>
        <p class="pp-send-note fx-fine" aria-live="polite">Free PDF for ${n} people, then the weekly Lab Report. Leave any time.</p>
      </form>
      <div class="pp-send-done" data-pp-lead-done hidden><p><strong>You&rsquo;re in.</strong> Your plan for ${n}:</p><a class="button primary" href="${pdf}" download>Download the shopping list for ${n} (PDF)</a></div>
      <script>(function(){var f=document.querySelector('[data-pp-lead="${id}"]'),d=f&&f.nextElementSibling;if(!f||!d)return;var sub=false;try{sub=!!localStorage.getItem("cl-sub")}catch(e){}if(sub){f.hidden=true;d.hidden=false;d.querySelector("p").innerHTML="<strong>Your plan for ${n}:</strong>";return}f.addEventListener("submit",function(e){e.preventDefault();var i=f.querySelector("input[type=email]"),b=f.querySelector("button"),t=f.querySelector(".pp-send-note"),v=i.value.trim();if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v)){t.textContent="Please enter a full email address, like name@example.com.";i.focus();return}b.disabled=true;b.textContent="Sending\\u2026";fetch("/api/subscribe",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:v,page:location.pathname+"#list",website:f.website.value})}).then(function(r){return r.json().catch(function(){return{ok:false}})}).then(function(j){if(!j.ok)throw j;try{localStorage.setItem("cl-sub","1")}catch(e){}f.hidden=true;d.hidden=false}).catch(function(j){b.disabled=false;b.textContent="Send me the plan";t.textContent=j&&j.error==="invalid_email"?"That address didn't work. Check it and try again.":"That didn't go through. Try again in a moment."})})})();</script>`;
}

export function pdfFor(n) {
  return `/downloads/party-planner/charcuterie-shopping-list-${n}-people.pdf`;
}

function crumbs(h, items) {
  return `  <script type="application/ld+json">${h.jsonForScript({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: h.absoluteUrl(url) })) })}</script>`;
}

function faqSchema(h, list) {
  return `  <script type="application/ld+json">${h.jsonForScript({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: list.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) })}</script>`;
}

// Where to shop: picks from our store guides, priced with the same level estimates as the cost table.
const STORES = [
  { name: "Aldi", tag: "Lowest cost", level: [0, 0], url: "/blog/best-aldi-charcuterie-items/",
    picks: ["Emporium Selection Not Your Average Cheddar", "Emporium Selection Double Crème Brie", "Appleton Farms Prosciutto"],
    note: () => "Aldi's own-brand cheeses and meats keep a board at the budget end." },
  { name: "Costco", tag: "Best for big groups", level: [0, 1], url: "/blog/best-costco-charcuterie-items/",
    picks: ["Kirkland Signature Manchego", "Columbus Salame", "Crunchmaster Multi-Seed crackers"],
    note: (n) => n >= 20 ? "At this size the big packs get used up, so the low price per pound pays off." : "The packs are big for a small group, so buy two or three items here and the rest elsewhere." },
  { name: "Trader Joe's", tag: "Most variety", level: [1, 1], url: "/blog/best-trader-joes-charcuterie-items/",
    picks: ["Unexpected Cheddar", "Triple Crème Brie", "Salame di Parma", "Fig Butter"],
    note: () => "Small packs and unusual cheeses make a standard board easy without a deli counter." }
];
function storeCards(h, n, p, mode) {
  const range = (lv) => `$${p.budget[lv[0]][1]}–$${p.budget[lv[1]][2]}`;
  return `<h3 class="pp-store-h">Where to shop for ${n} people</h3>
    <div class="pp-stores">${STORES.map((s) => `<div class="pp-store"><p class="pp-store-tag">${h.escapeHtml(s.tag)}</p><h4>${h.escapeHtml(s.name)}</h4><p class="pp-store-cost"><strong>About ${range(s.level)}</strong> ${mode === "main" ? "as the party food" : "as an appetizer"}</p><ul>${s.picks.map((x) => `<li>${h.escapeHtml(x)}</li>`).join("")}</ul><p class="pp-store-note">${h.escapeHtml(s.note(n))}</p><a href="${s.url}">Our ${h.escapeHtml(s.name)} picks</a></div>`).join("")}</div>
    <p class="bl-note">Store ranges use the budget and standard estimates above; they aren't store quotes. Picks come from our store buying guides.</p>`;
}

export function partyPage(h, n, { bookBoards, libraryByNumber, known, builderLink }) {
  const P = { app: plan(n, "app"), main: plan(n, "main"), meal: plan(n, "meal") };
  const dm = defaultMode(n);
  const d = P[dm];
  const book = bookBoards.get(BOARD_FOR[n]);
  const lib = book ? libraryByNumber.get(book.n) : null;
  const builder = lib && known ? builderLink(lib, known).replace(/&g=\d+&m=\w+/, `&g=${Math.min(n, 200)}&m=${dm}`) : `/board-builder/?g=${n}&m=${dm}`;
  const Q = faq(n, P, book);
  // Answer first, as a short list a visitor can shop from (26 Oct 2026).
  const E = h.escapeHtml;
  const answer = `<strong>For ${n} people${dm === "main" ? " (the board is the party food)" : " (appetizer before a meal)"}:</strong> ${E(d.meat)} cured meat · ${E(d.cheese)} cheese · ${d.crackers[0]}–${d.crackers[1]} crackers · ${E(d.fruit)} fruit · ${d.spreads} spreads.<span class="pp-alt">${dm === "main" ? `Before a meal: ${E(P.app.meat)} meat, ${E(P.app.cheese)} cheese.` : `Party food: ${E(P.main.meat)} meat, ${E(P.main.cheese)} cheese.`} Dinner: ${E(P.meal.meat)} meat, ${E(P.meal.cheese)} cheese.</span>`;
  const i = COUNTS.indexOf(n);
  const near = [COUNTS[i - 1], COUNTS[i + 1]].filter(Boolean);
  const stations = n < 20 ? 1 : n <= 30 ? 2 : n <= 50 ? 3 : 4;
  const builds = n > 30 ? Math.ceil(n / 25) : 1;
  const T = timeline(n);
  // Scale photos (14 Nov 2026). Seven of these pages shared one picture and the
  // 4-person page used a Valentine's board, on the section with the site's best
  // CTR, whose whole subject is how the spread changes with guest count.
  // The board photo wins over the linked book's image here for that reason.
  const title = `Charcuterie Board for ${n} People: How Much to Buy`;
  const printCard = h.printCard(n >= 20 ? "grazing-table-planner" : "classic-entertaining-board-blueprint", `party_print_${n}`) || h.printCard("complete-board-builder-bundle", `party_print_${n}`);

  return h.layout({
    title: `${title} | Charcuterie Lab`,
    canonical: urlFor(n),
    image: partyPhoto(n),
    description: `For ${n} people: about ${d.meat} of meat, ${d.cheese} of cheese, ${d.crackers[0]}–${d.crackers[1]} crackers and ${d.spreads} spreads. Full shopping list, cost, board size and timeline.`.slice(0, 158),
    head: `${faqSchema(h, Q)}
${crumbs(h, [["Party Planner", "/party-planner/"], [`${n} people`, urlFor(n)]])}
  <script type="application/ld+json">${h.jsonForScript({ "@context": "https://schema.org", "@type": "HowTo", name: `How to plan a charcuterie board for ${n} people`, ...dated(h), step: T.map(([when, what], k) => ({ "@type": "HowToStep", position: k + 1, name: when, text: what })) })}</script>`,
    body: `<main class="pp-main">
  <nav class="fx-crumbs" aria-label="Breadcrumb"><a href="/party-planner/">Party Planner</a> / ${n} people</nav>
  <header class="pp-hero">
    <p class="section-kicker">Party Planner</p>
    <h1>Charcuterie board for ${n} people</h1>
    <p class="pp-answer">${answer}</p>
    ${bylineHtml(h)}
  </header>

  <section class="pp-section" aria-labelledby="pp-list">
    <h2 id="pp-list">What to buy for ${n} people</h2>
    <div class="pp-modes" role="group" aria-label="How is it being served?" data-pp-modes data-pp-default="${dm}">
      ${Object.entries(MODES).map(([k, m]) => `<button type="button" class="pp-mode" data-pp-mode="${k}" aria-pressed="${k === dm}">${h.escapeHtml(m.label)}<span>${m.meat} oz each</span></button>`).join("")}
    </div>
    ${Object.keys(MODES).map((k) => `<div class="pp-panel" data-pp-panel="${k}"${k === dm ? "" : " hidden"}>
      <p class="pp-panel-k">${h.escapeHtml(MODES[k].long)}</p>
      ${amountsTable(h, P[k], `pp-t-${k}`)}
    </div>`).join("\n    ")}
    <p class="bl-note">${n >= 20 ? "Amounts include a 10% buffer for a crowd. " : ""}Based on ${MODES.app.meat} oz each of meat and cheese per guest before a meal, ${MODES.main.meat} oz as the party food and ${MODES.meal.meat} oz as the meal. <a href="/party-planner/#rules">How we worked it out</a>.</p>
    <div class="pp-actions">
      <a class="button primary" href="${builder}">Build it in the Board Builder for ${n}</a>
      <button type="button" class="button" onclick="window.print()">Print this list</button>
    </div>
    <div class="pp-lead-box">
      <p><strong>Get this plan for ${n} as a free printable:</strong> the shopping list with checkboxes, all three party sizes and the make-ahead timeline.</p>
      ${leadForm(h, `pp-email-${n}`, `party_list_${n}`, pdfFor(n), n)}
    </div>
  </section>

  <section class="pp-section" aria-labelledby="pp-cost">
    <h2 id="pp-cost">How much it costs</h2>
    <table class="pp-table pp-cost">
      <thead><tr><th scope="col">Level</th>${Object.values(MODES).map((m) => `<th scope="col">${h.escapeHtml(m.label)}</th>`).join("")}</tr></thead>
      <tbody>${BUDGET.map(([name], r) => `<tr><th scope="row">${name}</th>${Object.keys(MODES).map((k) => `<td>$${P[k].budget[r][1]}–$${P[k].budget[r][2]}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>
    <p class="bl-note">Estimates for the food only, scaled from the costs of the boards in our book. Store, region and season all change the total. <a href="/blog/how-much-does-a-charcuterie-board-cost/">What a charcuterie board really costs</a>.</p>
    ${storeCards(h, n, P[dm], dm)}
  </section>

  <section class="pp-section" aria-labelledby="pp-setup">
    <h2 id="pp-setup">Board size and setup</h2>
    <p><strong>${h.escapeHtml(d.setup)}.</strong> ${stations > 1 ? `Split the food into ${stations} identical stations so guests don't queue at one end. Each station gets every cheese, meat and cracker, and its own knives.` : "Keep bowls for olives, jams and honey on the board so nothing rolls into the crackers."} See <a href="/blog/charcuterie-board-sizes/">board sizes</a>${n >= 30 ? ` and <a href="/blog/grazing-table/">how to build a grazing table</a>` : ""}.</p>
  </section>

  <section class="pp-section" aria-labelledby="pp-time">
    <h2 id="pp-time">Timeline</h2>
    <ol class="bl-timeline">${T.map(([w, t]) => `<li><b>${h.escapeHtml(w)}</b><span>${h.escapeHtml(t)}</span></li>`).join("")}</ol>
    <p class="bl-note">Perishable food shouldn't sit out more than 2 hours (1 hour above 90°F). <a href="${USDA}" target="_blank" rel="noopener">USDA guidance</a>.</p>
  </section>

  ${book ? h.bookCard(book, `party_book_${n}`, { lead: `A complete board for this size: ${book.name} serves ${book.serves}${builds > 1 ? `, so build it ${builds} times over and split it across the stations` : ""}. The book has its exact shopping list with amounts and prices, a timed build, where every item goes and why, and a swap for every ingredient.` }) : ""}
  ${lib ? `<p class="bl-note pp-free-board">Or see the free preview of <a href="/boards/${lib.slug}/">${h.escapeHtml(lib.h1 || lib.title)}</a>.</p>` : ""}

  <section class="pp-section" aria-labelledby="pp-near">
    <h2 id="pp-near">Other guest counts</h2>
    <ul class="pp-counts">${COUNTS.map((c) => `<li>${c === n ? `<span aria-current="page">${c}</span>` : `<a href="${urlFor(c)}">${c}</a>`}</li>`).join("")}</ul>
    <p class="bl-note">${near.map((c) => `Hosting ${c} instead? <a href="${urlFor(c)}">See the plan for ${c}</a>.`).join(" ")}${n >= 50 ? ` Planning a wedding? See <a href="/blog/wedding-charcuterie-grazing-table/">how much charcuterie for a wedding of 50 to 200</a>.` : ""}</p>
  </section>

  ${printCard}

  <section class="pp-section" id="faq" aria-labelledby="pp-faq">
    <h2 id="pp-faq">Questions about a board for ${n}</h2>
    <div class="ebook-faq-list">${Q.map(([q, a], k) => `<details${k === 0 ? " open" : ""}><summary>${h.escapeHtml(q)}</summary><p>${h.escapeHtml(a)}</p></details>`).join("")}</div>
  </section>
</main>
${h.newsletterPanel("pp-news", `party_${n}`)}
${modeSwitchJs}`
  });
}

export function partyHub(h, { bookBoards }) {
  const hubFaq = [
    ["How much charcuterie per person?", `About ${MODES.app.meat} oz of meat and ${MODES.app.cheese} oz of cheese per person before a meal, ${MODES.main.meat} oz of each when the board is the party food, and ${MODES.meal.meat} oz of each when it's dinner. Add 10% from 20 guests up.`],
    ["How many crackers per person?", `${MODES.app.crackers[0]}–${MODES.app.crackers[1]} as an appetizer, ${MODES.main.crackers[0]}–${MODES.main.crackers[1]} as the party food, ${MODES.meal.crackers[0]}–${MODES.meal.crackers[1]} as a meal.`],
    ["How many cheeses should I serve?", "Three for up to 8 guests, three or four up to 15, four or five up to 30, and five or six in bigger amounts for a crowd. More kinds doesn't mean more food; it means smaller pieces of each."],
    ["How long can a charcuterie board sit out?", "No more than 2 hours, or 1 hour above 90°F, per USDA guidance for perishable food. For a long party, keep a refill tray in the fridge."]
  ];
  const chart = COUNTS.map((n) => ({ n, p: plan(n, defaultMode(n)), a: plan(n, "app") }));
  // 13 Nov 2026: the calculator gives the whole list (nuts and olives too),
  // how many kinds, the setup and the board to build; an occasion row sets
  // the serving style; and the list can be sent as the free PDF for the
  // nearest guest count (site's own /api/subscribe, no page leave).
  const boardFor = Object.fromEntries(COUNTS.map((n) => { const b = bookBoards.get(BOARD_FOR[n]); return [n, b && b.published && b.slug ? { name: b.name.replace(/^The /, ""), url: `/boards/${b.slug}/` } : null]; }));
  const OCCASIONS = [
    ["thanksgiving", "Thanksgiving", "app", 12, "Before the turkey: keep it light so everyone saves room.", "/holidays/thanksgiving/", "Thanksgiving boards"],
    ["friendsgiving", "Friendsgiving", "main", 10, "Split it: one guest brings the cheeses, one the meats, one the crackers and fruit. You do the board and the spreads.", "/blog/friendsgiving-charcuterie-board/", "Friendsgiving board"],
    ["christmas", "Christmas party", "main", 20, "The board is the party food, so plan the bigger amounts and a refill tray.", "/holidays/christmas/", "Christmas boards"],
    ["nye", "New Year's Eve", "main", 16, "A long night: set out half, keep half cold, and refill around 10.", "/boards/new-years-eve-charcuterie-board/", "New Year's Eve board"],
    ["office", "Office party", "main", 25, "Two stations so the line moves, and label anything with nuts.", "/boards/office-party-charcuterie-board/", "Office party board"],
    ["gameday", "Game day", "main", 12, "Grazing for 3 hours or more: refill at halftime.", "/boards/game-day-charcuterie-board/", "Game day board"]
  ];
  const data = JSON.stringify({ modes: MODES, counts: COUNTS, boards: boardFor, occ: OCCASIONS, pdf: Object.fromEntries(COUNTS.map((n) => [n, pdfFor(n)])) });
  return h.layout({
    title: "How Much Charcuterie Do I Need? Party Planner, 4–200 Guests",
    canonical: "/party-planner/",
    image: "/images/how-much-charcuterie-per-person.webp",
    description: `How much charcuterie you need: ${MODES.app.meat} oz each of meat and cheese per guest before a meal, ${MODES.main.meat} oz as the party food. Plans for 4 to 200 guests.`,
    head: `${faqSchema(h, hubFaq)}
  <script type="application/ld+json">${h.jsonForScript({ "@context": "https://schema.org", "@type": "ItemList", name: "Charcuterie board plans by guest count", ...dated(h), itemListElement: COUNTS.map((n, i) => ({ "@type": "ListItem", position: i + 1, url: h.absoluteUrl(urlFor(n)), name: `Charcuterie board for ${n} people` })) })}</script>
${h.breadcrumbSchema([["Home", "/"], ["Party Planner", "/party-planner/"]])}`,
    body: `<main class="pp-main">
  <header class="pp-hero">
    <p class="section-kicker">Party Planner</p>
    <h1>How much charcuterie do I need?</h1>
    <p class="pp-answer"><strong>Per guest:</strong> ${MODES.app.meat} oz meat and ${MODES.app.cheese} oz cheese before a meal. ${MODES.main.meat} oz of each if it's the party food. ${MODES.meal.meat} oz of each if it's dinner.<span class="pp-alt">Over 20 guests? Add 10%.</span></p>
    ${bylineHtml(h)}
  </header>

  <section class="pp-section pp-picker" aria-labelledby="pp-pick">
    <h2 id="pp-pick">Work it out for your party</h2>
    <div class="pp-occ" role="group" aria-label="Pick your occasion"><span class="pp-occ-k">Occasion</span>${OCCASIONS.map(([k, label]) => `<button type="button" class="pp-occ-b" data-occ="${k}" aria-pressed="false">${h.escapeHtml(label)}</button>`).join("")}</div>
    <form class="pp-pick-form" data-pp-picker onsubmit="return false">
      <label for="pp-n">Guests</label>
      <input id="pp-n" type="number" inputmode="numeric" min="1" max="300" value="12">
      <div class="pp-modes" role="group" aria-label="How is it being served?">
        ${Object.entries(MODES).map(([k, m]) => `<button type="button" class="pp-mode${k === "app" ? " is-on" : ""}" data-pick-mode="${k}" aria-pressed="${k === "app"}">${h.escapeHtml(m.label)}<span>${m.meat} oz each</span></button>`).join("")}
      </div>
    </form>
    <p class="pp-occ-line" data-pp-occ-line hidden></p>
    <div class="pp-pick-out" data-pp-out aria-live="polite"></div>
    <div class="pp-send" data-pp-send>
      <form class="pp-send-form" data-pp-send-form action="/newsletter/" method="get" novalidate>
        <p class="pp-send-h"><strong>Get this list as a free printable</strong> <span data-pp-send-n>for 12 people</span>, with checkboxes and the make-ahead timeline.</p>
        <div class="pp-send-row"><label class="sr-only" for="pp-send-email">Email address</label><input id="pp-send-email" type="email" name="email" placeholder="Your email address" autocomplete="email" inputmode="email" required><input class="qs-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="button primary">Send it free</button></div>
        <p class="pp-send-note" aria-live="polite">Free PDF now, then the weekly Lab Report. Leave any time.</p>
      </form>
      <div class="pp-send-done" data-pp-send-done hidden><p><strong>You&rsquo;re in.</strong> Your list:</p><a class="button primary" data-pp-send-dl href="${pdfFor(12)}" download>Download the shopping list (PDF)</a></div>
    </div>
    <noscript><p>Pick your guest count below for the full plan.</p></noscript>
  </section>

  <section class="pp-section" aria-labelledby="pp-chart">
    <h2 id="pp-chart">Quick chart: how much for 4 to 200 guests</h2>
    <div class="pp-scroll"><table class="pp-table pp-chart">
      <thead><tr><th scope="col">Guests</th><th scope="col">Meat</th><th scope="col">Cheese</th><th scope="col">Crackers</th><th scope="col">Setup</th><th scope="col">Plan</th></tr></thead>
      <tbody>${chart.map(({ n, a }) => `<tr><th scope="row">${n}</th><td>${a.meat}</td><td>${a.cheese}</td><td>${a.crackers[0]}–${a.crackers[1]}</td><td>${h.escapeHtml(a.setup)}</td><td><a href="${urlFor(n)}">For ${n} &rarr;</a></td></tr>`).join("")}</tbody>
    </table></div>
    <p class="bl-note">Appetizer amounts (a meal follows). For a party with no meal, multiply meat and cheese by 1.5; if the board is dinner, double them. Each guest-count page has all three.</p>
  </section>

  <section class="pp-section" aria-labelledby="pp-by">
    <h2 id="pp-by">Plan by guest count</h2>
    <p class="pp-by-note">Amounts before a meal, the same as the chart above. Each plan also has the party-food and dinner amounts.</p>
    <ul class="pp-count-cards">${COUNTS.map((n) => { const b = bookBoards.get(BOARD_FOR[n]); const a = plan(n, "app"); return `<li><a href="${urlFor(n)}"><strong>${n} people</strong><span>${a.meat} meat · ${a.cheese} cheese</span>${b ? `<em>Build: ${h.escapeHtml(b.name.replace(/^The /, ""))}</em>` : ""}</a></li>`; }).join("")}</ul>
    <p class="bl-note">Just two of you? See the <a href="/blog/charcuterie-board-two/">board for two</a>.</p>
  </section>

  <section class="pp-section" id="rules" aria-labelledby="pp-rules">
    <h2 id="pp-rules">The rules behind the numbers</h2>
    <table class="pp-table">
      <thead><tr><th scope="col">Per guest</th>${Object.values(MODES).map((m) => `<th scope="col">${h.escapeHtml(m.label)}</th>`).join("")}</tr></thead>
      <tbody>
        <tr><th scope="row">Cured meat</th>${Object.values(MODES).map((m) => `<td>${m.meat} oz</td>`).join("")}</tr>
        <tr><th scope="row">Cheese</th>${Object.values(MODES).map((m) => `<td>${m.cheese} oz</td>`).join("")}</tr>
        <tr><th scope="row">Crackers or bread</th>${Object.values(MODES).map((m) => `<td>${m.crackers[0]}–${m.crackers[1]}</td>`).join("")}</tr>
        <tr><th scope="row">Fruit</th>${Object.values(MODES).map((m) => `<td>${m.fruit} oz</td>`).join("")}</tr>
        <tr><th scope="row">Nuts</th>${Object.values(MODES).map((m) => `<td>${m.nuts} oz</td>`).join("")}</tr>
        <tr><th scope="row">Olives and pickles</th>${Object.values(MODES).map((m) => `<td>${m.briny} oz</td>`).join("")}</tr>
      </tbody>
    </table>
    <ul class="pp-rules">
      <li><strong>Add 10% from 20 guests up.</strong> Crowds eat unevenly and the favorites run out first.</li>
      <li><strong>Spreads go by count, not per person:</strong> 2 up to 10 guests, 3 up to 25, then 4 or 5.</li>
      <li><strong>More guests, a few more kinds:</strong> 3 cheeses and 2 meats up to 8 guests; 5 or 6 cheeses in bigger pieces for a crowd.</li>
      <li><strong>Two boards beat one crowded board</strong> from about 20 guests. From 40, set up a grazing table in stations.</li>
      <li><strong>Two hours out, then refill.</strong> Perishable food shouldn't sit out longer (<a href="${USDA}" target="_blank" rel="noopener">USDA</a>).</li>
    </ul>
    <p class="bl-note">More detail: <a href="/blog/how-much-charcuterie-per-person/">how much charcuterie per person</a>, <a href="/blog/how-much-cheese-charcuterie-board/">how much cheese</a>, <a href="/blog/charcuterie-board-sizes/">board sizes</a>, <a href="/blog/grazing-table/">grazing tables</a>.</p>
  </section>

  <section class="pp-section" aria-labelledby="pp-occ">
    <h2 id="pp-occ">Planning for an occasion?</h2>
    <p><a href="/boards/office-party-charcuterie-board/">Office party</a> · <a href="/boards/cocktail-party-charcuterie-board/">Cocktail party</a> · <a href="/boards/game-day-charcuterie-board/">Game day</a> · <a href="/holidays/thanksgiving/">Thanksgiving</a> · <a href="/holidays/christmas/">Christmas</a> · <a href="/boards/new-years-eve-charcuterie-board/">New Year's Eve</a> · <a href="/boards/">All boards</a></p>
  </section>

  ${h.printCard("grazing-table-planner", "party_hub_print") || h.printCard("complete-board-builder-bundle", "party_hub_print")}
  ${h.bookCard(null, "party_hub_book")}

  <section class="pp-section" id="faq" aria-labelledby="pp-hfaq">
    <h2 id="pp-hfaq">Questions</h2>
    <div class="ebook-faq-list">${hubFaq.map(([q, a], k) => `<details${k === 0 ? " open" : ""}><summary>${h.escapeHtml(q)}</summary><p>${h.escapeHtml(a)}</p></details>`).join("")}</div>
  </section>
</main>
${h.newsletterPanel("pp-news", "party_hub")}
<script>(function(){var D=${data};var f=document.querySelector("[data-pp-picker]");if(!f)return;var n=f.querySelector("#pp-n"),out=document.querySelector("[data-pp-out]"),mode="app",occ=null,ol=document.querySelector("[data-pp-occ-line]");
function lb(oz){if(oz<16)return Math.ceil(oz)+" oz";var q=Math.ceil(oz/16*4)/4,w=Math.floor(q),fr={0.25:"¼",0.5:"½",0.75:"¾"}[q-w]||"";return (w||"")+fr+" lb"}
function near(g){var best=D.counts[0];D.counts.forEach(function(c){if(Math.abs(c-g)<Math.abs(best-g))best=c});return best}
function kinds(g){return g<=8?["3","2"]:g<=15?["3–4","3"]:g<=30?["4–5","3–4"]:["5–6","4–5"]}
function setup(g){return g<=6?"One 12–14 inch board":g<=10?"One 16–18 inch board":g<=15?"One large 22–28 inch board":g<=30?"Two boards, or two stations on one table":g<=50?"A grazing table, or three stations":"A grazing table in four stations, refilled from the fridge"}
function setMode(m){mode=m;f.querySelectorAll("[data-pick-mode]").forEach(function(x){var on=x.dataset.pickMode===m;x.classList.toggle("is-on",on);x.setAttribute("aria-pressed",on)})}
function draw(){var g=Math.max(1,Math.min(300,parseInt(n.value,10)||1)),m=D.modes[mode],b=g>=20?1.1:1,c=Math.ceil(g*m.cheese*b/8)*8,s=g<=10?2:g<=25?3:g<=50?4:5,k=near(g),kd=kinds(g),bd=D.boards[k];
out.innerHTML='<ul class="pp-out-list"><li><strong>'+lb(g*m.meat*b)+'</strong> cured meat</li><li><strong>'+lb(c)+'</strong> cheese</li><li><strong>'+g*m.crackers[0]+'–'+g*m.crackers[1]+'</strong> crackers</li><li><strong>'+lb(g*m.fruit*b)+'</strong> fruit</li><li><strong>'+lb(g*m.nuts*b)+'</strong> nuts</li><li><strong>'+lb(g*m.briny*b)+'</strong> olives &amp; pickles</li><li><strong>'+s+'</strong> spreads</li></ul><ul class="pp-out-more"><li><span>Kinds</span>'+kd[0]+' cheeses, '+kd[1]+' meats</li><li><span>Setup</span>'+setup(g)+'</li>'+(bd?'<li><span>Board to build</span><a href="'+bd.url+'">'+bd.name+'</a></li>':'')+(g>=20||mode==="meal"?'<li><span>Feeding a crowd?</span>Add 4–6 appetizers: <a href="/blog/christmas-appetizers/">Christmas</a> or <a href="/blog/new-years-eve-appetizers/">New Year&#39;s Eve</a></li>':'')+'</ul>'+(b>1?'<p class="pp-out-note">Includes 10% extra for a crowd.</p>':'')+'<p class="pp-out-links"><a class="button primary" href="/board-builder/?g='+Math.min(g,200)+'&m='+mode+'">Build it for '+g+'</a> <a class="fx-more" href="/party-planner/charcuterie-board-for-'+k+'-people/">Full plan for '+k+' people &rarr;</a></p>';
var sn=document.querySelector("[data-pp-send-n]"),dl=document.querySelector("[data-pp-send-dl]");if(sn)sn.textContent="for "+k+" people";if(dl){dl.href=D.pdf[k];dl.textContent="Download the shopping list for "+k+" (PDF)"}}
f.querySelectorAll("[data-pick-mode]").forEach(function(btn){btn.addEventListener("click",function(){setMode(btn.dataset.pickMode);draw()})});
document.querySelectorAll("[data-occ]").forEach(function(btn){btn.addEventListener("click",function(){var o=D.occ.filter(function(x){return x[0]===btn.dataset.occ})[0];if(!o)return;var on=occ!==o[0];occ=on?o[0]:null;document.querySelectorAll("[data-occ]").forEach(function(x){var a=on&&x===btn;x.classList.toggle("is-on",a);x.setAttribute("aria-pressed",a)});if(on){setMode(o[2]);if(!n.dataset.touched)n.value=o[3];ol.innerHTML="<strong>"+o[1]+":</strong> "+o[4]+' <a href="'+o[5]+'">'+o[6]+" &rarr;</a>";ol.hidden=false}else ol.hidden=true;draw()})});
n.addEventListener("input",function(){n.dataset.touched="1";draw()});draw();
var sf=document.querySelector("[data-pp-send-form]"),sd=document.querySelector("[data-pp-send-done]"),sub=false;try{sub=!!localStorage.getItem("cl-sub")}catch(e){}
if(sf&&sub){sf.hidden=true;sd.hidden=false;sd.querySelector("p").innerHTML="<strong>Your free printable list:</strong>"}
if(sf)sf.addEventListener("submit",function(e){e.preventDefault();var i=sf.querySelector("input[type=email]"),bt=sf.querySelector("button"),nt=sf.querySelector(".pp-send-note"),v=i.value.trim();if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v)){nt.textContent="Please enter a full email address, like name@example.com.";i.focus();return}bt.disabled=true;bt.textContent="Sending\\u2026";fetch("/api/subscribe",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:v,page:location.pathname+"#list",website:sf.website.value})}).then(function(r){return r.json().catch(function(){return{ok:false}})}).then(function(j){if(!j.ok)throw j;try{localStorage.setItem("cl-sub","1")}catch(e){}sf.hidden=true;sd.hidden=false}).catch(function(){bt.disabled=false;bt.textContent="Send it free";nt.textContent="That didn't go through. Try again in a moment."})});
})();</script>`
  });
}
