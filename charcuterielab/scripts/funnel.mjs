// Sales funnel pieces for the books and printables.
//
// 1. "Board #N in the book": every post, board and holiday page that matches a
//    board in 50 Boards Built by Science says so, with that board's photo, and
//    sells the book with the specific promise instead of a generic banner.
// 2. The printables get real pages on the site (/printables/ and one page per
//    product) and a matched card on the pages whose question they answer.
// 3. A free sample (the intro, contents and board 01 in full) for an email.
//
// Board facts come from content/boards/*.json (all 50 book-1 boards are there,
// drafts included), so numbers, names and photos can never drift from the book.
import { readdir, readFile } from "node:fs/promises";
import { SELL_PLANS } from "./board-plan.mjs";
import { join } from "node:path";

export const SAMPLE_PDF = "/downloads/charcuterie-lab-free-board-01.pdf";
// The site-wide email offer: a free two-page printable made by
// `python3 scripts/party-pdfs.py cheatsheet`.
export const CHEAT_PDF = "/downloads/charcuterie-cheat-sheet.pdf";
export const CHEAT_IMG = "/images/charcuterie-cheat-sheet.webp";
// beehiiv embedded subscribe form for the cheat sheet (created 2 Oct 2026).
export const BEEHIIV_LOADER = "https://subscribe-forms.beehiiv.com/v3/loader.js";
export const CHEAT_FORM_ID = "caa8cdee-ee7d-4936-b95f-3e7f9a1f24b1";
export const CHEAT_THANKS = "/thanks/cheat-sheet/";

// One-step beehiiv signup (the "Cheat sheet" form). beehiiv redirects every
// signup to /thanks/cheat-sheet/. A page that promises a different freebie (the
// Party Planner list, the diet label cards, board 01) passes `extra`: the page
// remembers it for this tab, and the thank-you page offers that download too.
const escAttr = (x) => String(x).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
// Per-placement beehiiv forms (12 Oct 2026). Duplicate the "Cheat sheet" form
// in beehiiv (Subscribers > Subscribe forms), keep the same redirect to
// /thanks/cheat-sheet/, and paste each new form's id here. Until then every
// placement uses the main form. beehiiv then reports signups per placement.
export const FORM_IDS = {
  high: "",    // the box under the quick answer (campaign cheat_hi_*)
  slide: "",   // the slide-in (slide_*)
  page: "",    // /newsletter/ (newsletter_page_*)
  home: "",    // home page hero and footer section (cheat_home*)
  bottom: ""   // end-of-page panels and everything else
};
const placementOf = (campaign = "") => /^cheat_hi_/.test(campaign) ? "high" : /^slide_/.test(campaign) ? "slide" : /^newsletter_page/.test(campaign) ? "page" : /^cheat_home/.test(campaign) ? "home" : "bottom";
export function bhForm(id, campaign, extra = null) {
  const formId = FORM_IDS[placementOf(campaign)] || CHEAT_FORM_ID;
  const remember = extra
    ? `\n        <script>try{sessionStorage.setItem("cl-extra",JSON.stringify(${JSON.stringify({ l: extra.label, u: extra.pdf }).replace(/</g, "\\u003c")}))}catch(e){}</script>`
    : "";
  return `<div class="fx-bh-form" id="${escAttr(id)}" data-campaign="${escAttr(campaign)}">
        <script async src="${BEEHIIV_LOADER}" data-beehiiv-form="${formId}"></script>
        <noscript><a class="button primary" href="https://charcuterie-lab-report.beehiiv.com/subscribe">Get the cheat sheet</a></noscript>${remember}
      </div>`;
}

// The book's own table of contents groups (pages 5-6 of the book).
export const BOOK_SECTIONS = [
  ["Classic & Everyday", [1, 7, 8, 13, 14, 35]],
  ["International Flavors", [2, 3, 4, 5, 38, 39, 40, 41]],
  ["Occasions & Celebrations", [6, 18, 19, 21, 22, 23, 24, 30, 31, 32, 33, 50]],
  ["Seasons & Settings", [20, 25, 26, 27, 36, 37, 48]],
  ["Pairings & Themes", [9, 10, 11, 12, 28, 29, 34, 42, 43, 44, 45, 47, 49]],
  ["Dietary & Lifestyle", [15, 16, 17, 46]]
];

export async function loadBookBoards(root) {
  const dir = join(root, "content", "boards");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json"));
  const all = await Promise.all(files.map(async (f) => JSON.parse(await readFile(join(dir, f), "utf8"))));
  // Live $3 single-board plans on Gumroad (written by gumroad-automation/sync_site_products.py).
  let singles = {};
  try {
    // Board plans are free on their pages during the test, so no $3 singles in the shop.
    if (SELL_PLANS) singles = JSON.parse(await readFile(join(root, "src", "data", "board-products.json"), "utf8"));
  } catch {}
  const map = new Map();
  for (const b of all) {
    if (b.book !== "main" || !/^B1-\d\d$/.test(b.number || "")) continue;
    const n = Number(b.number.slice(3));
    const name = /^the /i.test(b.title) ? b.title : `The ${b.title}`;
    map.set(n, {
      n,
      nn: String(n).padStart(2, "0"),
      name,
      slug: b.slug,
      published: b.status === "published",
      image: b.image,
      serves: b.serves || "",
      cost: b.cost || "",
      prep: b.prep_time || "",
      level: b.difficulty || "",
      single: singles[String(Number(b.number.slice(3)))] || null
    });
  }
  return map;
}

// Posts that match a book board by topic. First match wins, so the specific
// patterns sit above the general ones (baby shower before shower, skewer
// before antipasto, Valentine's before date night).
const POST_RULES = [
  [20, /thanksgiving|friendsgiving/],
  [21, /valentine/],
  [22, /new-years?-eve|nye/],
  [23, /st-patrick/],
  [24, /easter/],
  [31, /baby-shower/],
  [19, /wedding|bridal/],
  [32, /graduation/],
  [50, /birthday|anniversary|50th/],
  [6, /christmas|holiday|winter|hanukkah/],
  [26, /fall-|autumn|harvest|halloween/],
  [25, /picnic|beach/],
  [7, /summer|backyard/],
  [8, /game-day|super-bowl|football|tailgate/],
  [27, /camping/],
  [28, /movie/],
  [29, /book-club/],
  [30, /office/],
  [33, /cocktail/],
  [18, /date-night|board-two|for-two/],
  [45, /skewer/],
  [2, /italian|antipasto/],
  [3, /spanish|tapas|chorizo-manchego/],
  [4, /french|brasserie/],
  [5, /greek|mediterranean/],
  [38, /tex-mex|mexican/],
  [39, /japanese/],
  [40, /mezze|middle-eastern/],
  [41, /nordic|scandinavian/],
  [37, /bbq/],
  [34, /seafood|smoked-salmon/],
  [44, /truffle/],
  [15, /kid/],
  [16, /vegan|dairy-free|vegetarian|plant-based/],
  [17, /gluten/],
  [46, /keto|low-carb/],
  [11, /brunch|breakfast/],
  [47, /dessert|chocolate/],
  [10, /beer/],
  [9, /wine/],
  [13, /budget|cheap|25-dollar/],
  [14, /luxury|expensive/],
  [49, /grazing|large-group|crowd/],
  [43, /best-meats|meat-lover/],
  [42, /best-cheese|cheese-board|all-cheese/],
  [1, /beginner|easy-charcuterie|how-to-make|first-board|what-goes-on|charcuterie-board-ideas/]
];

export function bookBoardFor(post, bookBoards, libraryBoard = null) {
  const explicit = Number(post.bookBoard || 0);
  if (explicit && bookBoards.has(explicit)) return bookBoards.get(explicit);
  if (libraryBoard && libraryBoard.book === "main" && /^B1-/.test(libraryBoard.number || "")) {
    return bookBoards.get(Number(libraryBoard.number.slice(3))) || null;
  }
  for (const [n, re] of POST_RULES) if (re.test(post.slug)) return bookBoards.get(n) || null;
  return null;
}

export function makeFunnel(h) {
  const { escapeHtml: esc, ebookHref, ebookPrice, paperbackUrl, paperbackPrice, withTracking, newsletterUrl } = h;
  const perBoard = `${Math.round((Number(ebookPrice.replace("$", "")) / 50) * 100)}¢`;

  const buyButtons = (campaign) => `<div class="book-buy">
      <a class="button primary book-buy-ebook" href="${ebookHref(campaign)}" target="_blank" rel="noopener">Get the ebook · ${ebookPrice}</a>
      <a class="button book-buy-print" href="${paperbackUrl}" target="_blank" rel="noopener">Paperback · ${paperbackPrice}</a>
    </div>`;

  // "Just this board" option: the board's 5-page plan as a $3 PDF, when it's live on Gumroad.
  function singleLine(board, campaign) {
    if (!board || !board.single) return "";
    // Bundles (17 Oct 2026): the pack this board comes in, when there is one.
    const pack = (h.bundlesForBoard ? h.bundlesForBoard(board.n) : [])[0];
    const packLine = pack ? `<p class="fx-single">Hosting more than once? It's in ${/^the\s/i.test(pack.title) ? "" : "the "}<a href="/printables/${esc(pack.slug)}/">${esc(pack.title)}</a> with ${(pack.boards || []).length + (pack.contains || []).length - 1} more plans · ${esc(pack.priceShort)} <span>${esc(pack.separately)} separately</span></p>` : "";
    return `<p class="fx-single">Only need this one? <a href="${esc(withTracking(board.single.url, `${campaign}_single`))}" target="_blank" rel="noopener">Get just the ${esc(board.name.replace(/^The /, ""))} plan · ${esc(board.single.price)}</a> <span>5-page printable PDF</span></p>${packLine}`;
  }

  // The matched book card: "The Thanksgiving Board is board #20 in the book".
  function bookCard(board, campaign, { headingLevel = 2, lead = "" } = {}) {
    const H = `h${headingLevel}`;
    if (!board) {
      return `<aside class="fx-book fx-book-general" aria-label="The Charcuterie Lab book">
    <a class="fx-book-photo" href="/ebook/"><img src="${(h.thumb || ((x) => x))("/images/book-3d-mockup.webp")}" alt="Charcuterie Lab: 50 Boards Built by Science" width="220" height="220" loading="lazy" decoding="async"></a>
    <div class="fx-book-copy">
      <p class="eyebrow">The Charcuterie Lab book</p>
      <${H}>50 boards, every one fully planned</${H}>
      <p>${lead || "Each board has an exact shopping list with amounts and prices, a timed build from prep to serving, and a swap for every ingredient."}</p>
      ${buyButtons(campaign)}
      <p class="fx-fine">That's ${perBoard} a board. <a href="/ebook/#sample">Read board 01 free</a></p>
    </div>
  </aside>`;
    }
    const facts = [board.serves && `Serves ${board.serves}`, board.cost, board.prep && `${board.prep} prep`].filter(Boolean).join(" · ");
    return `<aside class="fx-book" aria-label="Board ${board.nn} in the book">
    <a class="fx-book-photo" href="/ebook/#board-${board.nn}"><img src="${esc((h.thumb || ((x) => x))(board.image))}" alt="${esc(board.name)}, board ${board.nn} in Charcuterie Lab" width="300" height="164" loading="lazy" decoding="async"><span class="fx-num">#${board.nn}</span></a>
    <div class="fx-book-copy">
      <p class="eyebrow">Board #${board.nn} in the book</p>
      <${H}>${esc(board.name)}, fully planned</${H}>
      <p>${lead || `The exact shopping list with amounts and prices, a timed build from prep to serving, and a swap for every ingredient. Plus 49 more boards.`}</p>
      ${facts ? `<p class="fx-facts">${esc(facts)}</p>` : ""}
      ${buyButtons(campaign)}
      ${singleLine(board, campaign)}
      <p class="fx-fine">That's ${perBoard} a board. <a href="/ebook/#sample">Read board 01 free</a></p>
    </div>
  </aside>`;
  }

  // Slim one-line bar for the top of a post, replacing the big banner: the
  // reader came for the answer, so the answer comes first.
  function bookStrip(campaign, board = null) {
    const text = board ? `${esc(board.name)} is board #${board.nn} in <em>50 Boards Built by Science</em>` : `<em>50 Boards Built by Science</em>: every board fully planned`;
    return `<aside class="fx-strip" aria-label="The Charcuterie Lab book"><img src="${(h.thumb || ((x) => x))("/images/book-cover.jpg", "s")}" alt="" width="28" height="36" loading="lazy" decoding="async"><span>${text}</span><a href="${ebookHref(campaign)}" target="_blank" rel="noopener">Ebook ${ebookPrice} &rarr;</a></aside>`;
  }

  // Mobile-only bottom bar. Appears after the reader is a third of the way
  // down, can be closed, and stays closed for the visit.
  function stickyBar(campaign, board = null) {
    const label = board ? `Board #${board.nn}, fully planned` : "50 boards, fully planned";
    return `<div class="fx-sticky" data-fx-sticky hidden>
    <a href="${ebookHref(campaign)}" target="_blank" rel="noopener"><strong>${esc(label)}</strong><span>Ebook ${ebookPrice}</span></a>
    <button type="button" aria-label="Close" data-fx-close>&times;</button>
  </div>
  <script>(function(){var b=document.querySelector("[data-fx-sticky]");if(!b)return;var k="fx-sticky-closed";try{if(sessionStorage.getItem(k))return}catch(e){}var mq=window.matchMedia("(max-width: 760px)");function on(){var s=window.scrollY/(document.documentElement.scrollHeight-window.innerHeight||1);b.hidden=!(mq.matches&&s>0.33&&s<0.97)}window.addEventListener("scroll",on,{passive:true});b.querySelector("[data-fx-close]").addEventListener("click",function(){b.remove();window.removeEventListener("scroll",on);try{sessionStorage.setItem(k,"1")}catch(e){}})})();</script>`;
  }

  // Free sample: the one-step beehiiv form. The thank-you page offers board 01
  // next to the cheat sheet, and the welcome email links it as well.
  function sampleForm(id, campaign, { compact = false } = {}) {
    return `<div class="fx-sample-bh${compact ? " fx-compact" : ""}">
      ${bhForm(id, campaign, { label: "Download board 01 (PDF, 11 pages)", pdf: SAMPLE_PDF })}
      <p class="fx-fine">Board 01 and the cheat sheet open on the next page. You'll also get the weekly Lab Report; leave any time.</p>
    </div>`;
  }

  // Free Cheat Sheet for an email. beehiiv's embedded form (one step, on the
  // page). After signup beehiiv sends the reader to /thanks/cheat-sheet/, where
  // the download is. The form, its button text and the redirect live in
  // beehiiv (Subscribers > Subscribe forms > "Cheat sheet"). Without
  // JavaScript the reader gets a plain link to the beehiiv signup page instead.
  function cheatForm(id, campaign) {
    return bhForm(id, campaign);
  }

  function leadBox(id, campaign, { title = "The Charcuterie Cheat Sheet", intro = "" } = {}) {
    return `<aside class="fx-lead" aria-label="Free Charcuterie Cheat Sheet">
    <img class="fx-lead-img" src="${CHEAT_IMG}" alt="Page 1 of the Charcuterie Cheat Sheet" width="480" height="621" loading="lazy" decoding="async">
    <div class="fx-lead-copy">
      <p class="eyebrow">Free printable</p>
      <h2>${esc(title)}</h2>
      ${intro ? `<p>${esc(intro)}</p>` : ""}
      <ul>
        <li>How much meat, cheese and crackers for 4 to 50 guests</li>
        <li>The 7-step build order and when to take each cheese out of the fridge</li>
        <li>Four pairing rules that make every bite better</li>
      </ul>
      ${cheatForm(id, campaign)}
    </div>
  </aside>`;
  }

  return { bookCard, bookStrip, stickyBar, sampleForm, buyButtons, perBoard, leadBox, cheatForm, singleLine };
}

// ---------------------------------------------------------------- ebook ---

export function ebookSections(h, bookBoards, F) {
  const esc = h.escapeHtml;
  const picks = [1, 20, 6, 9, 13, 8, 18, 49].map((n) => bookBoards.get(n)).filter(Boolean);
  const card = (b) => `<article id="sample-${b.nn}">
          <a href="${b.published ? `/boards/${b.slug}/` : `#board-${b.nn}`}"><img src="${esc((h.thumb || ((x) => x))(b.image))}" alt="${esc(b.name)}" width="400" height="218" loading="lazy" decoding="async"></a>
          <span>Board ${b.nn}</span>
          <h3>${esc(b.name)}</h3>
          <p>${esc([b.serves && `Serves ${b.serves}`, b.cost, b.level].filter(Boolean).join(" · "))}</p>
          ${b.published ? `<a class="fx-more" href="/boards/${b.slug}/">See the free preview &rarr;</a>` : ""}
          ${b.single ? `<a class="fx-single-pill" href="${esc(h.withTracking(b.single.url, `ebook_sample_${b.nn}_single`))}" target="_blank" rel="noopener">Just this board · ${esc(b.single.price)}</a>` : ""}
        </article>`;
  const samples = `<section class="ebook-section ebook-samples">
    <div class="ebook-section-inner">
      <p class="section-kicker">Sample boards inside</p>
      <h2>Real boards you can shop for, build, and serve.</h2>
      <p>Eight of the fifty, with their numbers in the book. Each one is five pages: shopping list, timed build, placement steps, swaps and upgrades.</p>
      <div class="ebook-sample-grid fx-sample-grid">
        ${picks.map(card).join("\n        ")}
      </div>
    </div>
  </section>`;

  const pages = [
    ["look-shopping-list", "Page 1 of every board: the shopping list", "Quantities, estimated prices and a stats bar: board size, prep time, total cost, difficulty."],
    ["look-build-steps", "Page 2: the timeline and build steps", "A countdown from prep to serving, then where each item goes and why."],
    ["look-substitutions", "Page 4: swaps that keep the logic", "Every core ingredient has a swap, with why it still works."],
    ["look-thanksgiving-swaps", "Board 20: Thanksgiving", "Seasonal boards swap for what's in the store that month."],
    ["look-contents", "The contents", "Fifty boards in six groups, from a $25 board to a 50th celebration."]
  ];
  const look = `<section class="ebook-section fx-look" id="look-inside">
    <div class="ebook-section-inner">
      <p class="section-kicker">Look inside</p>
      <h2>Real pages from the book</h2>
      <p>Every board follows the same five-page blueprint, so once you've used one, you can use them all. Tap a page to see it full size.</p>
      <div class="fx-look-grid">
        ${pages.map(([f, t, d]) => `<figure>
          <a href="/images/book/${f}.webp" target="_blank" rel="noopener"><img src="/images/book/${f}-sm.webp" alt="${esc(t)}" width="360" height="466" loading="lazy" decoding="async"></a>
          <figcaption><strong>${esc(t)}</strong>${esc(d)}</figcaption>
        </figure>`).join("\n        ")}
      </div>
    </div>
  </section>`;

  const sample = `<section class="ebook-section fx-sample" id="sample">
    <div class="ebook-section-inner fx-sample-inner">
      <img src="/images/book/look-shopping-list-sm.webp" alt="Board 01 shopping list page" width="360" height="466" loading="lazy" decoding="async">
      <div>
        <p class="section-kicker">Free sample</p>
        <h2>Read board 01 before you buy</h2>
        <p>The Classic American Starter Board, all five pages, plus the introduction and the full contents: 11 pages as a PDF. Build it this weekend and see if the system works for you.</p>
        ${F.sampleForm("sample-email", "ebook_sample")}
      </div>
    </div>
  </section>`;

  const list = `<section class="ebook-section fx-all" id="all-boards">
    <div class="ebook-section-inner">
      <p class="section-kicker">All 50 boards</p>
      <h2>Every board in the book</h2>
      ${[...bookBoards.values()].some((b) => b.single) ? `<p>Want to try one first? Boards marked with a price are also sold on their own as a 5-page printable plan.</p>` : ""}
      <div class="fx-all-groups">
        ${BOOK_SECTIONS.map(([name, nums]) => `<div class="fx-all-group">
          <h3>${esc(name)} <span>${nums.length} boards</span></h3>
          <ol>${nums.map((n) => bookBoards.get(n)).filter(Boolean).map((b) => `<li id="board-${b.nn}"><b>${b.nn}</b> ${b.published ? `<a href="/boards/${b.slug}/">${esc(b.name.replace(/^The /, ""))}</a>` : esc(b.name.replace(/^The /, ""))}${b.single ? ` <a class="fx-single-pill" href="${esc(h.withTracking(b.single.url, `ebook_list_${b.nn}_single`))}" target="_blank" rel="noopener" aria-label="Buy just ${esc(b.name.replace(/^The /, ""))} for ${esc(b.single.price)}">${esc(b.single.price)}</a>` : ""}</li>`).join("")}</ol>
        </div>`).join("\n        ")}
      </div>
    </div>
  </section>`;

  return { samples, look, sample, list };
}

// ----------------------------------------------------------- printables ---

// Order of the groups on /printables/ (products.json "group"). Holidays first.
const GROUPS = ["Bundles", "Holidays and parties", "Cheese", "Boards by style", "Planning and pairing", "More printables"];

// Which printable answers which page. Returns a product slug.
export function printableFor({ kind, slug = "", title = "", category = "" }) {
  const s = `${slug} ${title}`.toLowerCase();
  if (/dairy-free|vegan|plant-based/.test(s)) return "";
  if (kind === "chart" || kind === "drink" || /wine|sommelier|champagne|prosecco|port\b|pinot|cabernet|chardonnay|beer|cider/.test(s)) return "wine-cheese-pairing-guide";
  if (kind === "builder") return "classic-entertaining-board-blueprint";
  if (/how-to-make|build-sequence|beginner|easy-charcuterie|what-goes-on|presentation|quantities|serving-size|per-person|how-much|board-ideas|appetizer|large-group|grazing/.test(s)) return "classic-entertaining-board-blueprint";
  if (category === "Cheese" || /cheese|brie|cheddar|gouda|manchego|parmesan|gorgonzola|stilton|chevre|feta|gruyere|camembert|comte|taleggio|burrata/.test(s)) return "cheese-board-field-guide";
  return "classic-entertaining-board-blueprint";
}

const SCIENCE_CARD_CHEESES = ["brie", "aged-cheddar", "aged-gouda", "manchego", "parmesan", "parmigiano-reggiano", "gorgonzola", "stilton", "goat-cheese", "chevre", "fresh-chevre", "feta", "muenster", "smoked-gouda", "brie-de-meaux", "gruyere", "camembert", "comte"];

export function makePrintables(h, products) {
  const esc = h.escapeHtml;
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const buy = (p, campaign, label = "") => `<a class="button primary" href="${esc(h.withTracking(p.url, campaign))}" target="_blank" rel="noopener">${esc(label || `Get the PDF · ${p.priceShort}`)}</a>`;

  function card(slug, campaign, { lead = "", item = null } = {}) {
    const p = bySlug.get(slug);
    if (!p) return "";
    let line = lead || p.hook;
    if (false && item && SCIENCE_CARD_CHEESES.includes(item.slug)) {
      line = `${item.title} is one of the 15 cheeses on the card: its best fruits, meats, crackers, condiments and drinks on one printable page.`;
    }
    return `<aside class="fx-print" aria-label="Printable: ${esc(p.title)}">
    <a class="fx-print-img" href="/printables/${p.slug}/"><img src="${esc((h.thumb || ((x) => x))(p.image))}" alt="${esc(p.title)} preview" width="240" height="240" loading="lazy" decoding="async"></a>
    <div>
      <p class="eyebrow">Printable · ${esc(p.priceShort)} · ${esc(p.pagesLabel)}</p>
      <h2>${esc(p.title)}</h2>
      <p>${esc(line)}</p>
      <div class="fx-print-actions">${buy(p, campaign)}<a class="fx-more" href="/printables/${p.slug}/">What's inside &rarr;</a></div>
    </div>
  </aside>`;
  }

  function productSchema(p) {
    return {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.title,
      description: p.metaDescription,
      image: h.absoluteUrl(p.image),
      brand: { "@type": "Brand", name: "Charcuterie Lab" },
      url: h.absoluteUrl(`/printables/${p.slug}/`),
      offers: { "@type": "Offer", price: p.price.replace("$", ""), priceCurrency: "USD", availability: "https://schema.org/InStock", url: p.url }
    };
  }

  function productPage(p) {
    // The packs this printable is part of (17 Oct 2026), cheapest first.
    const packs = products.filter((b) => b.url && b.slug !== p.slug && (b.contains || []).includes(p.slug)).sort((a, b) => parseFloat(a.price.slice(1)) - parseFloat(b.price.slice(1)));
    const bundle = packs[0];
    const inBundle = !!bundle;
    const others = bundle ? (bundle.contains || []).length + (bundle.boards || []).length - 1 : 0;
    const faq = [
      ["How do I get it?", "Checkout is on Gumroad. You get an instant download link by email, and the PDF stays in your Gumroad library."],
      ["What size does it print?", `${p.format}. It prints on any home printer, and reads fine on a phone too.`],
      ["Can I print it more than once?", "Yes. Print it for every party; it doesn't expire."],
      ["What if it's not what I expected?", "Reply to your Gumroad receipt within 30 days and you'll get a full refund. No forms."],
      ["Can I share it?", p.share || "It's for your own parties and events. Print as many copies as you like for your guests, but please don't resell or post the file."],
      ["Who made it?", "Jimmy Wilson at Charcuterie Lab, who also runs a local charcuterie catering business. Every amount follows the same standard as the free Party Planner on this site."],
      ...(inBundle ? [["Is it in a bundle?", `Yes. It's in ${packs.map((b) => `${/^the\s/i.test(b.title) ? "" : "the "}${b.title} (${b.pagesLabel} for ${b.priceShort})`).join(" and ")}.`]] : []),
      ...(p.bundle ? [["Can I buy them one at a time?", `Yes, each plan is sold on its own too. Together they're ${p.separately}; the pack is ${p.priceShort}, so you save ${p.save}.`]] : [])
    ];
    return h.layout({
      title: `${p.seoTitle} | Charcuterie Lab`,
      canonical: `/printables/${p.slug}/`,
      image: p.image,
      description: p.metaDescription,
      head: `  <script type="application/ld+json">${h.jsonForScript(productSchema(p))}</script>
  <script type="application/ld+json">${h.jsonForScript({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) })}</script>
${h.breadcrumbSchema([["Home", "/"], ["Shop", "/shop/"], ["Printables", "/shop/printables/"], [p.title, `/printables/${p.slug}/`]])}`,
      body: `<main class="fx-product">
  <nav class="fx-crumbs" aria-label="Breadcrumb"><a href="/shop/">Shop</a> / <a href="/shop/printables/">Printables</a> / ${esc(p.title)}</nav>
  <section class="fx-product-hero">
    <img src="${esc(p.image)}" alt="${esc(p.title)}: printable PDF cover" width="480" height="480">
    <div>
      <p class="section-kicker">${p.bundle ? `Bundle · ${esc(p.pagesLabel)} · save ${esc(p.save)}` : "Printable · Instant PDF"}</p>
      <h1>${esc(p.title)}</h1>
      <p class="fx-product-lead">${esc(p.hook)}</p>
      <p class="fx-product-price">${esc(p.priceShort)} <span>${esc(p.pagesLabel)} · ${esc(p.format)}</span></p>
      ${buy(p, `printable_${p.slug}_hero`)}
      <p class="fx-fine">Instant download · Print at home · 30-day refund if it's not what you expected</p>
      ${inBundle ? `<p class="fx-fine">Or get it with ${others} more in the <a href="/printables/${bundle.slug}/">${esc(bundle.title)}</a>: ${esc(bundle.pagesLabel)} for ${esc(bundle.priceShort)} (${esc(bundle.separately)} separately).</p>` : ""}
    </div>
  </section>
  ${(p.previews || []).length ? `<section class="fx-gallery" aria-label="Look inside">
    <h2>Look inside</h2>
    <div class="fx-gallery-grid">${p.previews.map((src, i) => `<a href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc((h.thumb || ((x) => x))(src, "m"))}" alt="${esc(p.title)}: inside pages, preview ${i + 1} of ${p.previews.length}" width="640" height="480" loading="lazy" decoding="async"></a>`).join("")}</div>
  </section>` : ""}
  <section class="fx-product-body">
    <div>
      <h2>What's inside</h2>
      <ul class="fx-checks">${p.includes.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <h2>Who it's for</h2>
      <p>${esc(p.who)}</p>
      <h2>Questions</h2>
      <div class="ebook-faq-list">${faq.map(([q, a], i) => `<details${i === 0 ? " open" : ""}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
    </div>
    <aside class="fx-product-side">
      <p class="eyebrow">Free on the site</p>
      <ul>${(p.free || []).map(([t, u]) => `<li><a href="${u}">${esc(t)}</a></li>`).join("")}</ul>
    </aside>
  </section>
  ${h.bookCard(null, `printable_${p.slug}_book`, { lead: "Want the whole system? The book has 50 complete boards, each with a shopping list, a timed build and a swap for every ingredient." })}
</main>`
    });
  }

  // Shop rebuild (2 Nov 2026). /shop/ is a short storefront: the book that
  // sells (50 Boards) first, a "What are you shopping for?" row, the books,
  // the bundles, six favorite printables and a $3 plans teaser. The full
  // catalog lives on /shop/printables/. Holiday printables lead Oct–Dec.
  const inSeason = (d = new Date()) => d.getMonth() >= 9;
  const T = (src, size = "m") => (h.thumb || ((x) => x))(src, size);
  const lookInside = (p) => (p.previews || []).length ? `<details class="fx-look"><summary>Look inside</summary><div class="fx-look-row">${p.previews.map((src, i) => `<a href="/printables/${p.slug}/"><img src="${esc(T(src))}" alt="${esc(p.title)}: inside, preview ${i + 1} of ${p.previews.length}" width="640" height="480" loading="lazy" decoding="async"></a>`).join("")}</div></details>` : "";
  const pcard = (p, campaign) => `<article class="fx-p-card">
        <a href="/printables/${p.slug}/"><img src="${esc(T(p.image))}" alt="${esc(p.title)} preview" width="320" height="320" loading="lazy" decoding="async"></a>
        <p class="eyebrow">${esc(p.priceShort)} · ${esc(p.pagesLabel)}${p.bundle ? ` · save ${esc(p.save)}` : ""}</p>
        <h3><a href="/printables/${p.slug}/">${esc(p.title)}</a></h3>
        <p>${esc(p.hook)}</p>
        <div class="fx-print-actions">${buy(p, campaign)}<a class="fx-more" href="/printables/${p.slug}/">What's inside &rarr;</a></div>
        ${lookInside(p)}
      </article>`;
  const singlesOf = (bookBoards) => [...bookBoards.values()].filter((b) => b.single).sort((a, b) => a.n - b.n);
  const scard = (b) => `<article class="fx-p-card">
        <a href="${esc(h.withTracking(b.single.url, `printables_single_${b.nn}`))}" target="_blank" rel="noopener"><img src="${esc(T(b.image))}" alt="${esc(b.name)}" width="320" height="175" loading="lazy" decoding="async"></a>
        <p class="eyebrow">Board ${b.nn} · ${esc(b.single.price)} · 5-page PDF</p>
        <h3>${esc(b.name.replace(/^The /, ""))}</h3>
        <p>${esc([b.serves && `Serves ${b.serves}`, b.cost].filter(Boolean).join(" · "))}</p>
        <div class="fx-print-actions"><a class="button primary" href="${esc(h.withTracking(b.single.url, `printables_single_${b.nn}`))}" target="_blank" rel="noopener">Get the plan · ${esc(b.single.price)}</a>${b.published ? `<a class="fx-more" href="/boards/${b.slug}/">Free preview &rarr;</a>` : ""}</div>
      </article>`;
  const groupsInOrder = () => (inSeason() ? ["Bundles", "Holidays and parties", ...GROUPS.filter((g) => g !== "Bundles" && g !== "Holidays and parties")] : GROUPS);
  const SHOP_FAQ = [
    ["Is there a free printable charcuterie shopping list?", "Yes. Board 01 from the book, the Classic American Starter, is free as an 11-page PDF with its full shopping list, and the Board Builder prints a shopping list sized to your guest count."],
    ["What's the difference between the printables and the books?", "Each printable is one focused tool: a pairing chart, a cheese card or one complete board plan. The books are many complete boards in the same format: 50 in the first book, 25 shaped showpieces in Impossible Boards, and so on."],
    ["How do I download them?", "Checkout is on Gumroad. The download link arrives by email straight away, and the PDF stays in your Gumroad library. Paperbacks are on Amazon."],
    ["What if it's not what I expected?", "Reply to your Gumroad receipt within 30 days for a full refund on any PDF. No forms."]
  ];
  const faqHtml = `<section class="fx-p-faq ebook-faq-list" aria-label="Questions">
    <h2>Questions</h2>
    ${SHOP_FAQ.map(([q, a], i) => `<details${i === 0 ? " open" : ""}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n    ")}
  </section>`;
  const faqSchema = `<script type="application/ld+json">${h.jsonForScript({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: SHOP_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) })}</script>`;

  function landing(bookBoards) {
    const b01 = bookBoards.get(1);
    const singles = singlesOf(bookBoards);
    const eb = h.ebooks || [];
    const main = eb[0];
    const paid = products.filter((p) => p.url);
    const bundles = paid.filter((p) => p.bundle);
    const pick = (slugs) => slugs.map((s) => bySlug.get(s)).filter((p) => p && p.url);
    const season = inSeason();
    const favs = pick(season
      ? ["classic-entertaining-board-blueprint", "grazing-table-planner", "british-christmas-cheese-board", "cheese-board-field-guide", "wine-cheese-pairing-guide", "new-years-eve-blini-bar"]
      : ["classic-entertaining-board-blueprint", "grazing-table-planner", "cheese-board-field-guide", "wine-cheese-pairing-guide", "pairing-card-deck", "spend-smart-board-plan"]);
    const nPrint = paid.filter((p) => !p.bundle).length;
    // "What are you shopping for?": each answer lists two or three products.
    const item = (href, img, title, price) => `<li><a href="${href}"><img src="${esc(T(img, "s"))}" alt="" width="56" height="56" loading="lazy" decoding="async"><span><strong>${esc(title)}</strong><span>${esc(price)}</span></span></a></li>`;
    const pItem = (s) => { const p = bySlug.get(s); return p && p.url ? item(`/printables/${p.slug}/`, p.image, p.title, `${p.priceShort} · ${p.pagesLabel}`) : ""; };
    const bItem = (b, note) => (b ? item(b.page, b.cover, b.title, note) : "");
    const intents = [
      season
        ? { k: "Hosting the holidays", items: [pItem("fall-thanksgiving-pack"), pItem("holiday-hosting-pack"), pItem("grazing-table-planner")] }
        : { k: "Hosting a party", items: [pItem("big-crowd-pack"), pItem("grazing-table-planner"), pItem("classic-entertaining-board-blueprint")] },
      { k: "A gift", items: [bItem(main, `Paperback ${main && main.paperbackPrice ? main.paperbackPrice : ""} · ebook ${main ? main.price : ""}`), bItem(eb.find((b) => /Impossible/.test(b.title)), "Shaped showpiece boards"), item("/gifts/", "/images/50-boards-06-holiday-entertaining.webp", "The Gift Guide", "Gifts under $25 and up")] },
      { k: "One board tonight", items: [pItem("classic-entertaining-board-blueprint"), pItem("spend-smart-board-plan"), item("/boards/", "/images/50-boards-01-classic-american-starter.webp", "Pick any board in the library", "Full plans, free")] },
      { k: "A cheese lover", items: [pItem("cheese-lovers-pack"), pItem("cheese-board-field-guide"), pItem("soft-cheese-field-guide")] }
    ];
    const cheapest = paid.map((p) => p.priceShort || p.price).sort((x, y) => parseFloat(x.replace(/[^0-9.]/g, "")) - parseFloat(y.replace(/[^0-9.]/g, "")))[0] || "$3";
    return h.layout({
      title: "Shop Charcuterie Printables, Shopping Lists & Ebooks",
      canonical: "/shop/",
      image: main ? main.cover : products[0].image,
      description: `Charcuterie books and printable board plans: 50 Boards Built by Science in paperback and ebook, holiday packs, and cheese and pairing guides. Instant PDFs from ${cheapest}.`,
      head: `  <script type="application/ld+json">${h.jsonForScript({ "@context": "https://schema.org", "@type": "ItemList", name: "Charcuterie Lab shop", itemListElement: [...eb.map((b) => ({ url: h.absoluteUrl(b.page), name: b.title })), ...bundles.concat(favs).map((p) => ({ url: h.absoluteUrl(`/printables/${p.slug}/`), name: p.title }))].map((x, i) => ({ "@type": "ListItem", position: i + 1, ...x })) })}</script>
  ${faqSchema}
${h.breadcrumbSchema([["Home", "/"], ["Shop", "/shop/"]])}`,
      body: `<main class="fx-printables shop-v2" id="shop-all">
  <header class="fx-p-hero shop2-hero">
    <p class="section-kicker">Shop</p>
    <h1>Charcuterie books and printable board plans</h1>
    ${main ? `<div class="shop2-feature">
      <a class="shop2-cover" href="${main.page}"><img src="${esc(T(main.cover, "m"))}" alt="${esc(main.title)} book cover" width="320" height="414" fetchpriority="high" decoding="async"></a>
      <div class="shop2-feature-copy">
        <p class="eyebrow">Best seller · paperback and ebook</p>
        <h2><a href="${main.page}">${esc(main.title)}</a></h2>
        <p>${esc(main.line)}</p>
        <div class="shop2-buy">
          ${main.paperbackUrl ? `<a class="button primary" href="${esc(main.paperbackUrl)}" target="_blank" rel="noopener">Paperback on Amazon · ${esc(main.paperbackPrice)}</a>` : ""}
          <a class="button" href="${esc(h.withTracking(main.url, "shop_hero_ebook"))}" target="_blank" rel="noopener">Ebook · ${esc(main.price)} · instant PDF</a>
        </div>
        ${season ? `<p class="shop2-gift"><strong>Giving it for Christmas?</strong> Amazon shows the delivery date at checkout, so order the paperback by mid-December. The ebook arrives by email in a minute.</p>` : ""}
        <p class="shop2-fine"><a href="${main.page}">Look inside the book &rarr;</a></p>
        <!--aff-note-->
      </div>
    </div>` : ""}
    <p class="fx-p-trust">Made by Jimmy Wilson at Charcuterie Lab · Printables are instant PDFs from ${esc(cheapest)} on Gumroad · 30-day refund on every PDF</p>
  </header>

  <section class="shop2-intent" aria-labelledby="shop2-intent-h">
    <h2 id="shop2-intent-h">What are you shopping for?</h2>
    <div class="shop2-intent-grid">
      ${intents.map((x) => `<div class="shop2-intent-card"><p class="eyebrow">${esc(x.k)}</p><ul>${x.items.join("")}</ul></div>`).join("\n      ")}
    </div>
  </section>

  <nav class="shop-jump" aria-label="Shop sections"><a href="#ebooks">Books</a><a href="#bundles">Bundles</a><a href="#printables">Printables</a>${singles.length ? '<a href="#singles">$3 board plans</a>' : ""}<a href="#free">Free</a></nav>

  ${eb.length ? `<section class="fx-p-paid shop2-books" id="ebooks" aria-labelledby="fx-ebooks">
    <h2 id="fx-ebooks">The books: every board fully planned</h2>
    <div class="shop2-book-grid">
      ${eb.map((b) => `<article class="shop2-book">
        <a href="${b.page}"><img src="${esc(T(b.cover, "s"))}" alt="${esc(b.title)} cover" width="240" height="310" loading="lazy" decoding="async"></a>
        <h3><a href="${b.page}">${esc(b.title)}</a></h3>
        <p>${esc(b.line)}</p>
        <div class="shop2-book-buy"><a class="button primary" href="${esc(h.withTracking(b.url, "printables_hub_ebook"))}" target="_blank" rel="noopener">Ebook · ${esc(b.price)}</a>${b.paperbackUrl ? `<a class="fx-more" href="${esc(b.paperbackUrl)}" target="_blank" rel="noopener">${esc(b.altLabel || "Paperback")}${b.paperbackPrice ? ` · ${esc(b.paperbackPrice)}` : ""}</a>` : ""}</div>
      </article>`).join("\n      ")}
    </div>
  </section>` : ""}

  ${bundles.length ? `<section class="fx-p-paid" id="bundles" aria-labelledby="fx-bundles">
    <h2 id="fx-bundles">Bundles: save up to $8</h2>
    <div class="fx-p-grid">
      ${bundles.map((p) => pcard(p, "printables_hub")).join("\n      ")}
    </div>
  </section>` : ""}

  <section class="fx-p-paid" id="printables" aria-labelledby="fx-paid">
    <h2 id="fx-paid">Favorite printables</h2>
    <div class="fx-p-grid">
      ${favs.map((p) => pcard(p, "printables_hub")).join("\n      ")}
    </div>
    <p class="bl-more-wrap"><a class="button" href="/shop/printables/">See all ${nPrint} printables</a></p>
  </section>

  ${singles.length ? `<section class="fx-p-paid shop2-singles" id="singles" aria-labelledby="fx-singles">
    <h2 id="fx-singles">Single board plans: ${esc(singles[0].single.price)} each</h2>
    <p class="fx-p-sub">One complete board as a 5-page printable: the exact shopping list with amounts and prices, a step-by-step build, swaps and upgrades.</p>
    <div class="fx-p-grid fx-p-single-grid">
      ${singles.slice(0, 4).map(scard).join("\n      ")}
    </div>
    <p class="bl-more-wrap"><a class="button" href="/shop/printables/#singles">See all ${singles.length} single plans</a> <a class="fx-more" href="/boards/">or browse the Board Library &rarr;</a></p>
  </section>` : ""}

  <section class="fx-p-free" id="free" aria-labelledby="fx-free">
    <h2 id="fx-free">Free printables</h2>
    <a class="fx-p-nl" href="/newsletter/"><strong>Get the free cheat sheet</strong><span>How much to buy for 4 to 50 guests, plus a subscriber-only printable most weeks in the Lab Report &rarr;</span></a>
    <div class="fx-p-free-grid">
      <article class="fx-p-free-card fx-p-sample">
        <img src="/images/book/look-shopping-list-sm.webp" alt="Board 01 shopping list" width="360" height="466" loading="lazy" decoding="async">
        <div>
          <p class="eyebrow">Free · 11-page PDF</p>
          <h3>Charcuterie board shopping list and plan: ${esc(b01 ? b01.name : "Board 01")}</h3>
          <p>A full board from the book: shopping list with quantities and prices, timed build, placement steps, swaps and upgrades. For 8 to 12 people.</p>
          ${h.sampleForm("printables-sample", "printables_sample", { compact: true })}
        </div>
      </article>
      <a class="fx-p-free-card" href="/board-builder/"><div><p class="eyebrow">Free · prints from your browser</p><h3>Shopping list sized to your guest count</h3><p>Pick your cheeses, meats and extras in the Board Builder, then print the list, prep steps and a layout.</p><span class="fx-more">Open the Board Builder &rarr;</span></div></a>
      <a class="fx-p-free-card" href="/pairings/wine-and-cheese-chart/"><div><p class="eyebrow">Free · prints from your browser</p><h3>Wine and cheese pairing chart</h3><p>Twelve wines against thirty cheeses on one page, with beer and cider columns if you want them.</p><span class="fx-more">Open the chart &rarr;</span></div></a>
    </div>
  </section>
  ${faqHtml}
</main>`
    });
  }

  // Every printable, bundle and single plan (2 Nov 2026): /shop/printables/.
  function printablesPage(bookBoards) {
    const singles = singlesOf(bookBoards);
    const paid = products.filter((p) => p.url);
    const groups = groupsInOrder().map((g) => [g, paid.filter((p) => (p.group || "More printables") === g)]).filter(([, ps]) => ps.length);
    const id = (g) => g === "Bundles" ? "bundles" : g.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, "");
    return h.layout({
      title: "All Charcuterie Printables: Plans, Guides & Lists",
      canonical: "/shop/printables/",
      image: (paid.find((p) => p.bundle) || paid[0]).image,
      description: `Every Charcuterie Lab printable: ${paid.filter((p) => !p.bundle).length} board plans and guides, ${paid.filter((p) => p.bundle).length} money-saving bundles${singles.length ? ` and ${singles.length} single board plans` : ""}. Instant PDF downloads with a 30-day refund.`,
      head: `  <script type="application/ld+json">${h.jsonForScript({ "@context": "https://schema.org", "@type": "ItemList", name: "Charcuterie Lab printables", itemListElement: paid.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: h.absoluteUrl(`/printables/${p.slug}/`), name: p.title })) })}</script>
  <script type="application/ld+json">${h.jsonForScript({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Shop", "/shop/"], ["Printables", "/shop/printables/"]].map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: h.absoluteUrl(url) })) })}</script>
  ${faqSchema}`,
      body: `<main class="fx-printables">
  <header class="fx-p-hero">
    <nav class="fx-crumbs" aria-label="Breadcrumb"><a href="/shop/">Shop</a> / Printables</nav>
    <h1>All charcuterie printables</h1>
    <p>Board plans, shopping lists, cheese and pairing guides and money-saving bundles. Instant PDF downloads on Gumroad: print it, take it to the store and build from it.</p>
    <p class="fx-p-trust">Made by Jimmy Wilson at Charcuterie Lab · 30-day refund on every PDF · Print as often as you like</p>
  </header>
  <nav class="shop-jump" aria-label="Printable sections">${groups.map(([g]) => `<a href="#${id(g)}">${esc(g === "Bundles" ? "Bundles" : g)}</a>`).join("")}${singles.length ? '<a href="#singles">Single boards</a>' : ""}</nav>
  ${groups.map(([g, ps]) => `<section class="fx-p-paid" id="${id(g)}" aria-labelledby="g-${id(g)}">
    <h2 id="g-${id(g)}">${esc(g === "Bundles" ? "Bundles: save up to $8" : g)}</h2>
    <div class="fx-p-grid">
      ${ps.map((p) => pcard(p, "printables_all")).join("\n      ")}
    </div>
  </section>`).join("\n  ")}
  ${singles.length ? `<section class="fx-p-paid fx-p-singles" id="singles" aria-labelledby="fx-singles">
    <h2 id="fx-singles">Single board plans: ${esc(singles[0].single.price)} each</h2>
    <p class="fx-p-sub">One complete board from the books as a 5-page printable: exact shopping list with amounts and prices, step-by-step build, swaps and upgrades. Like it? Your receipt has a code for ${esc(singles[0].single.price)} off the full book.</p>
    <div class="fx-p-grid fx-p-single-grid${singles.length > 12 ? " is-capped" : ""}" id="shop-singles-grid">
      ${singles.map(scard).join("\n      ")}
    </div>
    ${singles.length > 12 ? `<p class="bl-more-wrap"><button type="button" class="button bl-more" data-singles-more>Show all ${singles.length} board plans</button></p>
    <script>(function(){var b=document.querySelector("[data-singles-more]"),g=document.getElementById("shop-singles-grid");if(!b||!g)return;if(location.hash==="#singles"){}b.addEventListener("click",function(){g.classList.remove("is-capped");b.parentNode.hidden=true})})();</script>` : ""}
  </section>` : ""}
  <p class="bl-more-wrap"><a class="button" href="/shop/">&larr; Back to the shop: books and favorites</a></p>
  ${faqHtml}
</main>`
    });
  }

  return { card, productPage, landing, printablesPage, bySlug };
}
