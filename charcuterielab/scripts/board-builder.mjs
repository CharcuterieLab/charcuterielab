// Board Builder: /board-builder/
//
// A "make your own board" tool. People add ingredients one category at a
// time, ask for recommendations, get advice as they go, and finally say how
// many people it's for and get a shopping list with prep and presentation
// steps (free, with a strong newsletter call to action).
//
// Everything it knows comes from the ingredient pages - category, role, price
// tier, serving size, allergens, pairs_with, avoid_with and the "Pair it with /
// Why it works" table - so editing an ingredient page updates the builder on
// the next build.
//
// Files:
//   scripts/board-builder.mjs            data + page HTML (this file)
//   src/board-builder/board-logic.js     scoring, advice, amounts, prep and
//                                        presentation (no DOM, reusable)
//   src/board-builder/board-builder.js   the page's behavior
//   src/board-builder/board-builder.css  the page's styles
// Output: /assets/board-builder-data.json (loaded first) and
//         /assets/board-builder-prep.json (loaded when the list opens)

import { AMAZON_TAG } from "./affiliate.mjs";
import { createHash } from "node:crypto";

// Categories in the order a board is shopped for. `category` must match the
// ingredient frontmatter exactly. `target` is the usual [min, max] count.
export const BOARD_CATEGORIES = [
  { key: "cheese", category: "Cheese", label: "Cheese", add: "Add cheese", tip: "Mix textures: one firm, one soft, one bold.", target: [2, 3], section: "Cheese counter" },
  { key: "meat", category: "Cured Meat & Seafood", label: "Meat & seafood", add: "Add meat", tip: "Pair a delicate slice with something spiced or smoky.", target: [2, 3], section: "Deli & seafood" },
  { key: "crackers", category: "Crackers & Breads", label: "Crackers & bread", add: "Add crackers", tip: "One neutral base and one with flavor covers every cheese.", target: [1, 2], section: "Bakery & cracker aisle" },
  { key: "fruit", category: "Fruit", label: "Fruit", add: "Add fruit", tip: "Acid and sweetness reset the palate between bites.", target: [1, 2], section: "Produce" },
  { key: "spreads", category: "Spreads, Jams & Honey", label: "Spreads & honey", add: "Add a spread", tip: "Something sweet next to the salty cheeses.", target: [1, 2], section: "Condiments & jams" },
  { key: "nuts", category: "Nuts & Seeds", label: "Nuts & seeds", add: "Add nuts", tip: "Nuts fill the gaps and add crunch.", target: [1, 1], section: "Snack aisle" },
  { key: "briny", category: "Pickles, Olives & Briny", label: "Pickles & olives", add: "Add pickles or olives", tip: "Vinegar and brine cut through the fat.", target: [1, 2], section: "Pickles & olives" },
  { key: "finish", category: "Finishing Touches", label: "Finishing touches", add: "Add a finishing touch", tip: "Optional: a garnish, a drizzle or a sweet bite.", target: [0, 1], section: "Spices & extras" },
  // Added last on 29 Nov 2026 so the numeric indexes 0-7 used in board-logic.js stay the same.
  { key: "veg", category: "Vegetables", label: "Vegetables", add: "Add vegetables", tip: "Cold, crunchy vegetables give dips a job and lighten a heavy board.", target: [0, 2], section: "Produce" }
];

// Suggested first picks when the board is still empty.
export const STARTERS = ["brie", "aged-cheddar", "manchego", "prosciutto-di-parma", "genoa-salami", "water-crackers", "grapes", "fig-jam", "marcona-almonds", "castelvetrano-olives"];

const stem = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const shortStem = (value = "") => {
  const s = stem(value);
  const cut = s.replace(/(ies|es|s)$/, "");
  return cut.length >= 3 ? cut : s;
};

const stripTags = (html = "") =>
  String(html)
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

// Rows of the "Pair it with | Why it works" table on an ingredient page.
function pairingRows(html = "") {
  const rows = [];
  for (const table of html.match(/<table>[\s\S]*?<\/table>/g) || []) {
    const head = table.match(/<thead>([\s\S]*?)<\/thead>/);
    if (!head || !/pair/i.test(stripTags(head[1]))) continue;
    for (const tr of table.match(/<tr>[\s\S]*?<\/tr>/g) || []) {
      const cells = [...tr.matchAll(/<td>([\s\S]*?)<\/td>/g)].map((m) => stripTags(m[1]));
      if (cells.length >= 2 && cells[0] && cells[1]) rows.push({ label: stem(cells[0]), why: cells[1] });
    }
  }
  return rows;
}

// Steps of the "How to prep it for the board" list on an ingredient page as
// [bold lead, rest], minus the serving-size step (the shopping list already covers amounts).
function prepSteps(html = "") {
  const m = html.match(/How to prep it for the board<\/h2>\s*<ol>([\s\S]*?)<\/ol>/);
  if (!m) return [];
  return [...m[1].matchAll(/<li>([\s\S]*?)<\/li>/g)]
    .map((li) => {
      const bold = li[1].match(/^<strong>([\s\S]*?)<\/strong>\s*([\s\S]*)$/);
      // kept as written: "Temper 30 minutes." + "Cold cheddar..." or
      // "Decant into a small pot" + "with a honey dipper..."
      const title = stripTags(bold ? bold[1] : "");
      // drop asides that only make sense on the ingredient page itself
      const text = stripTags(bold ? bold[2] : li[1])
        .replace(/\s*This is the whole page\.?/g, "")
        .replace(/ on this page/g, "")
        .replace(/ from this page/g, "")
        .replace(/ on the page/g, "")
        .trim();
      return [title, text];
    })
    .filter(([title, text]) => (title || text) && !/^serve\b/i.test(title))
    .slice(0, 4);
}

export const hash = (value) => createHash("sha1").update(value).digest("hex").slice(0, 12);

export function boardBuilderData(ingredients, { categoryArt }) {
  const bySlug = new Map(ingredients.map((item) => [item.slug, item]));
  // item.c is an index into BOARD_CATEGORIES
  const catIndex = new Map(BOARD_CATEGORIES.map((c, i) => [c.category, i]));
  const usable = ingredients.filter((item) => catIndex.has(item.category));

  const missing = STARTERS.filter((s) => !bySlug.has(s));
  if (missing.length) console.warn(`board-builder: unknown starter ingredients: ${missing.join(", ")}`);

  // Pairing notes: "why it works" text for each pair that one of the two pages
  // explains. Keyed "a|b" with the slugs sorted.
  const notes = {};
  for (const item of usable) {
    const rows = pairingRows(item.html);
    if (!rows.length) continue;
    for (const otherSlug of item.pairsWith) {
      const other = bySlug.get(otherSlug);
      if (!other) continue;
      const full = stem(other.title);
      const short = shortStem(other.title);
      let best = null;
      let bestScore = 0;
      for (const row of rows) {
        const score = row.label.includes(full) ? 2 : row.label.includes(short) ? 1 : 0;
        if (score > bestScore) {
          best = row;
          bestScore = score;
        }
      }
      if (!best) continue;
      const key = [item.slug, otherSlug].sort().join("|");
      // prefer an exact-title match, otherwise keep whichever page got there first
      if (!notes[key] || bestScore === 2) notes[key] = best.why;
    }
  }

  const items = usable.map((item) => ({
    s: item.slug,
    t: item.title,
    c: catIndex.get(item.category),
    r: item.roleGroup,
    b: item.boardRole,
    p: item.priceTier,
    v: item.serving,
    m: item.prepTime,
    a: item.allergens.map((a) => a.toLowerCase()),
    g: item.tags,
    w: item.pairsWith.filter((s) => bySlug.has(s)),
    x: item.avoidWith || [],
    i: item.image || "",
    // diet verdicts in DIET_ORDER (dietary.mjs): 0 safe, 1 check, 2 skip
    ...(item.diets ? { d: item.diets } : {})
  }));

  const data = {
    categories: BOARD_CATEGORIES.map((c) => ({ ...c, tint: categoryArt(c.category).tint, glyph: categoryArt(c.category).glyph })),
    starters: STARTERS.filter((s) => bySlug.has(s)),
    items,
    notes
  };

  const prep = {};
  for (const item of usable) {
    const steps = prepSteps(item.html);
    if (steps.length) prep[item.slug] = steps;
  }

  const json = JSON.stringify(data);
  const prepJson = JSON.stringify(prep);
  return {
    json,
    version: hash(json),
    prepJson,
    prepVersion: hash(prepJson),
    stats: { items: items.length, notes: Object.keys(notes).length, prep: Object.keys(prep).length }
  };
}

// The builder itself is JavaScript, so Google could only read the 154-word intro.
// These two sections give it real text to match against the searches next door to
// "charcuterie board builder" — planner, maker, generator, how much per person.
// Figures match /party-planner/ (2 oz each before a meal, 3 as the party food, 4 as
// dinner) so the two pages never disagree.
function builderFaq(itemCount) {
  return [
    [
      "Is the charcuterie board builder free?",
      `Yes. Building a board, browsing all ${itemCount} ingredients and reading the pairing notes costs nothing and needs no account. The finished shopping list, with the exact amounts for your guest count, unlocks with a free email subscribe.`
    ],
    [
      "Is this a charcuterie board generator?",
      "Not quite. A generator hands you a board someone else decided on. This one suggests and you choose: pick one ingredient you already like and it ranks everything else against it, so the board comes out yours. If you would rather start from a board that is already planned, there are 50 of them in the board ideas library."
    ],
    [
      "How much charcuterie do I need per person?",
      "About 2 oz each of meat and cheese per guest before a meal, 3 oz of each when the board is the party food, and 4 oz of each when it is dinner. Tell the builder which of those you are doing and it works out the amounts for your exact headcount."
    ],
    [
      "Can I use it as a party board planner?",
      "Yes. It plans for anything from 1 to 200 guests, and the shopping list comes out sorted by store aisle with prep steps and a layout plan for the board itself."
    ],
    [
      "Can I print the shopping list?",
      "Yes. The finished list has a print button, and it prints clean for the store or saves as a PDF."
    ],
    [
      "Can I plan a board around food I already have?",
      "Yes. Tap \"I already have some\" at the top, pick what is in your kitchen, and the builder suggests what goes with it. Your list then splits into what to buy and what you have at home, with the amount you need of each."
    ],
    [
      "Can I save a board and come back to it?",
      "Yes. Your board stays in your browser as you build, and every board gets its own link you can bookmark or send to whoever is doing the shopping."
    ],
    [
      "What can I put on the board?",
      `All ${itemCount} ingredients come from our own ingredient guides: cheeses, cured meats, fruit, spreads, pickles, nuts and crackers, each with what it pairs with, why it works, and how to prep it.`
    ]
  ];
}

export function boardBuilderPage({ breadcrumbSchema, layout, escapeHtml, bookBar, labNext, book, dataVersion, prepVersion, scriptVersion, styleVersion, newsletterUrl, itemCount }) {
  // Kept under 155 characters so Google shows the whole line: the old one ran to
  // 177 and was being cut off mid-sentence in the results (13 Nov 2026).
  const description =
    "Free charcuterie board planner. Pick what you like, see what pairs with it and why, then get a shopping list with amounts for 1 to 200 guests.";
  const FAQ = builderFaq(itemCount);
  return layout({
    title: "Charcuterie Board Builder: Free Planner & Shopping List | Charcuterie Lab",
    canonical: "/board-builder/",
    image: "/images/50-boards-01-classic-american-starter.webp",
    description,
    head: `  <link rel="stylesheet" href="/assets/board-builder.css?v=${styleVersion}">
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Charcuterie Board Builder",
    url: "https://charcuterielab.com/board-builder/",
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description
  }).replaceAll("<", "\\u003c")}</script>
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))
  }).replaceAll("<", "\\u003c")}</script>
${breadcrumbSchema([["Home", "/"], ["Board Builder", "/board-builder/"]])}`,
    body: `<main class="bb-main" id="bb" data-src="/assets/board-builder-data.json?v=${dataVersion}" data-prep="/assets/board-builder-prep.json?v=${prepVersion}" data-newsletter="${escapeHtml(newsletterUrl)}" data-ebook="${escapeHtml(book.ebookUrl)}" data-ebook-price="${escapeHtml(book.ebookPrice)}" data-paperback="${escapeHtml(book.paperbackUrl)}" data-paperback-price="${escapeHtml(book.paperbackPrice)}" data-amz-tag="${AMAZON_TAG}">
  ${bookBar("board_builder_top", "Want 50 boards already planned?")}
  <section class="bb-intro">
    <div class="bb-wrap">
      <p class="bb-kicker">Board Builder</p>
      <h1>Make your own charcuterie board</h1>
      <p class="bb-lede">Free to use. Pick what you like, and the builder suggests what goes with it and tells you why. When your board is done, enter your guest count and unlock the full shopping list with a free newsletter subscribe.</p>
      <ul class="bb-perks">
        <li><strong>${itemCount} ingredients</strong> with pairing notes from our ingredient guides</li>
        <li><strong>Ideas that fit your board</strong>, ranked by what you've already picked</li>
        <li><strong>Diet filters:</strong> gluten-free, nut-free, dairy-free, vegetarian, vegan, plus egg, soy, sesame, fish, shellfish and more</li>
        <li><strong>Amounts for 1 to 200 guests</strong>, sorted by store aisle, with prep and layout</li>
      </ul>
    </div>
  </section>

  <div class="bb-wrap bb-app" id="bb-app">
    <noscript><p class="bb-note">The board builder needs JavaScript turned on. You can still browse every ingredient on the <a href="/ingredients/">ingredients page</a>.</p></noscript>
    <p class="bb-loading">Loading the builder…</p>
  </div>
  <div class="bb-bar" id="bb-bar" hidden></div>
  <dialog class="bb-picker" id="bb-picker" aria-labelledby="bb-picker-title"></dialog>

  <section class="bb-how" id="how-it-works" aria-labelledby="bb-how-title">
    <div class="bb-wrap">
      <h2 id="bb-how-title">How the charcuterie board builder works</h2>
      <ol class="bb-steps">
        <li><strong>Start with one thing you like.</strong> A cheese, a cured meat, a jam, whatever you already know you want. Or tap <strong>I already have some</strong> and start with what is in your kitchen.</li>
        <li><strong>Take the suggestions, or ignore them.</strong> Each time you add something, the builder re-ranks all ${itemCount} ingredients against what is already on your board and tells you why each one works.</li>
        <li><strong>Filter for the table you actually have.</strong> Gluten-free, nut-free, dairy-free, vegetarian and vegan filters hide anything that does not fit.</li>
        <li><strong>Set your guest count and get the list.</strong> Amounts for 1 to 200 people, sorted by store aisle, with prep steps and a layout plan for the board.</li>
      </ol>
      <p class="bb-how-note">Want a board that is already planned? Browse <a href="/blog/charcuterie-board-ideas/">170+ board ideas</a>, or work out quantities on their own with the <a href="/party-planner/">party planner</a>.</p>
    </div>
  </section>

  <section class="bb-faq" id="faq" aria-labelledby="bb-faq-title">
    <div class="bb-wrap">
      <h2 id="bb-faq-title">Questions about the board builder</h2>
      <div class="ebook-faq-list">${FAQ.map(([q, a], k) => `<details${k === 0 ? " open" : ""}><summary>${escapeHtml(q)}</summary><p>${escapeHtml(a)}</p></details>`).join("")}</div>
    </div>
  </section>

  ${labNext("board_builder_next", { skip: ["builder"] })}
</main>
<script type="module" src="/assets/board-builder.js?v=${scriptVersion}"></script>`
  });
}
