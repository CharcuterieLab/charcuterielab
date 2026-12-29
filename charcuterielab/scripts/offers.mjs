// Gumroad-first offers (5 Oct 2026). The site's job is to sell the Gumroad
// printables and ebooks, with the Amazon paperbacks as the second option.
//
// Every content page gets ONE matched offer near the top (after the page's
// header) and the same offer in the mobile sticky bar. The offer is picked by
// OFFER_RULES below from the page's path and title: the first rule that
// matches AND has a live product (a Gumroad URL in src/data/products.json)
// wins. Products without a URL are skipped, so a new product starts showing
// on its pages the moment its URL is added. Book targets:
//   "book:main"  - 50 Boards Built by Science (Gumroad ebook, Amazon paperback)
//   "book:board" - the same book, sold as "Board #N is in the book" when the
//                  page matches one of its 50 boards
//   "book:world" - Around the World in 16 Boards
import { existsSync, readFileSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { bhForm, CHEAT_IMG } from "./funnel.mjs";
import { CHEAT, QS_JS, qsForm } from "./quick-subscribe.mjs";

const MEAT = /salami|best-pate|pate-de-campagne|rillettes|pepperoni|soppressata|saucisson|prosciutto|coppa|capicola|bresaola|chorizo|nduja|mortadella|finocchiona|speck|pancetta|cured-meat|best-meats|meat-lover|jamon|lomo|fuet|culatello|guanciale|summer-sausage|rosette|landjager|cured meat/;
const CHEESE = /cheese|pepper-jack|brie|cheddar|gouda|manchego|parmesan|parmigiano|gorgonzola|stilton|chevre|feta|gruyere|camembert|comte|taleggio|burrata|mozzarella|stracciatella|havarti|roquefort|boursin|halloumi|ricotta|mascarpone|epoisses|fontina|pecorino|asiago|raclette|reblochon|mimolette|jarlsberg|emmental|provolone|blue-cheese|bleu|triple-creme|mahon|idiazabal|morbier|muenster|edam|cotija|labneh|grana/;
const WINE = /wine|champagne|prosecco|pinot|cabernet|chardonnay|riesling|merlot|malbec|wine\/rose|sangiovese|chianti|beaujolais|sauvignon|sommelier|pairings\/drinks|pairings\/beer|pairings\/cocktails|beer|cider|ipa|stout|lager|mocktail|zero-proof/;

// Rules are tested against the page path (plus the ingredient category).
// [test, candidates in order, lead line for the first candidate]. The first
// candidate with a live product wins; a fallback uses its own default lead.
export const OFFER_RULES = [
  // Impossible Boards (Oct 2026): shaped and showpiece boards sell the book.
  [/themed-charcuterie|shaped-charcuterie|impossible-boards|jack-o-lantern|charcuterie-board-for-kids|charcuterie-board-birthday/, ["book:impossible", "book:board"], "Want a board that steals the show?"],
  [/around-the-world|bavarian|german|korean|thai|indian|moroccan|portuguese|turkish|peruvian|vietnamese|brazilian|argentine|caribbean|dim-sum|swiss-alpine|ploughman|eastern-european/, ["book:world"], "Love a world board?"],
  // Board business (Oct 14, 2026): the $9.99 starter kit, live once its Gumroad URL is in products.json.
  [/charcuterie-business|sell-charcuterie|grazing-business/, ["charcuterie-business-starter-kit", "grazing-table-planner"], "Starting a board business?"],
  // Bundles (17 Oct 2026): holiday and party pages get the pack that matches.
  // Advent calendar pages (20 Oct 2026): the DIY kit, live once its Gumroad URL is in products.json.
  [/advent-calendar/, ["diy-cheese-advent-calendar-kit", "cheese-board-field-guide"], "Making your own?"],
  // Types of Cheese guide (3 Nov 2026): the reader wants to learn cheeses, so the pack of cheese guides.
  [/types-of-cheese/, ["cheese-lovers-pack", "cheese-board-field-guide"], "Love cheese?"],
  // Types of Cured Meat guide (14 Nov 2026): the meat field guide, then the salami party kit.
  [/types-of-cured-meat|italian-cured-meats/, ["cured-meat-field-guide", "salami-tasting-party-kit"], "Love cured meat?"],
  [/thanksgiving/, ["fall-thanksgiving-pack", "holiday-hosting-pack", "book:board"], "Hosting Thanksgiving?"],
  [/friendsgiving|halloween|fall-charcuterie|fall-harvest|autumn/, ["fall-thanksgiving-pack", "book:board"], "Hosting this fall?"],
  [/\/holidays\/(christmas|hanukkah|new-years-eve)\/|christmas-charcuterie|christmas-morning|christmas-appetizers|seven-fishes|new-years-eve-appetizers|christmas-party|holiday-charcuterie|holiday-entertaining|holiday-party|hanukkah|new-years-eve-charcuterie/, ["holiday-hosting-pack", "book:board"], "Hosting the holidays?"],
  [/super-bowl|game-day|football|tailgate|fantasy-draft/, ["game-day-pack", "book:board"], "Hosting game day?"],
  [/baby-shower|pregnan/, ["baby-shower-board-kit", "book:board", "classic-entertaining-board-blueprint"], "Hosting a baby shower?"],
  [/smoked-salmon|lox|brunch|bagel|breakfast/, ["brunch-lox-board-plan", "new-years-eve-blini-bar", "complete-board-builder-bundle"], "Planning a brunch board?"],
  [/night-before|make-ahead|how-long|store|storage|leftover|transport/, ["make-ahead-board-timeline", "classic-entertaining-board-blueprint"], "Making it ahead?"],
  [/gluten|celiac/, ["gluten-free-board-kit", "book:board", "complete-board-builder-bundle"], "Hosting a gluten-free guest?"],
  [/nut-free|nut-allerg|have-nuts|nuts-safe/, ["nut-free-allergy-board-kit", "complete-board-builder-bundle"], "Hosting a nut-free guest?"],
  [/vegan|vegetarian|plant-based|dairy-free/, ["vegetarian-vegan-board-kit", "book:plant", "complete-board-builder-bundle"], "Feeding vegetarian guests?"],
  [/\/dietary\/|mixed-diet|kosher|halal/, ["mixed-diet-party-planner", "complete-board-builder-bundle"], "Mixed diets at the party?"],
  // Pairing tools (15 Nov 2026): the Combination Lab, the meat and cheese chart and the rules page get the card deck too.
  [/\/pairings\/(classics|meat-and-cheese-chart|how-pairing-works)\//, ["pairing-card-deck", "wine-cheese-pairing-guide"], "Pairing by hand?"],
  [/\/pairings\/food\//, ["pairing-card-deck", "wine-cheese-pairing-guide"], "Pairing by hand?"],
  [/stracciatella|burrata/, ["burrata-stracciatella-board-plan", "cheese-board-field-guide"], "Serving burrata?"],
  [/stilton|cream-crackers|bath-olivers|wensleydale|red-leicester|oatcakes|digestive-biscuits|christmas-cheese|cheese-course/, ["british-christmas-cheese-board", "cheese-board-field-guide"], "Hosting Christmas?"],
  [/blini|gravlax|caviar|salmon-roe|new-years/, ["new-years-eve-blini-bar", "book:board"], "Hosting New Year's Eve?"],
  [/salami-vs-pepperoni|soppressata|saucisson/, ["cured-meat-field-guide", "salami-tasting-party-kit"], "Building around cured meats?"],
  [/salami-rose|fold-meat/, ["board-styling-playbook", "salami-tasting-party-kit"], "Want it to look styled?"],
  [/types-of-salami|\/pepperoni\/|best-salami|best-pepperoni|genoa-salami|calabrese|finocchiona|salami/, ["salami-tasting-party-kit", "cured-meat-field-guide"], "Love salami?"],
  [/boquerones|sobrasada|tapas|spanish|chorizo|manchego|membrillo|jamon|serrano|iberico|marcona|piquillo|mahon|idiazabal|lomo|fuet|salchichon|quince/, ["spanish-tapas-board-kit", "book:board"], "Going Spanish?"],
  [/labneh|halloumi|mezze|hummus|za-atar|tzatziki|baba-ganoush|muhammara|dukkah|harissa|feta/, ["mezze-board-plan"], "Building a mezze board?"],
  [/brie|camembert|boursin|triple-creme|humboldt|taleggio|cambozola|soft-cheese|fromager/, ["soft-cheese-field-guide", "cheese-board-field-guide"], "Serving soft cheese?"],
  [/-pairing\/|pairing-by-contrast|salt-sweet|acid-rule|texture-contrast|umami|bubbles-cut-fat|cheese-rind-types|how-to-taste-cheese|spicy-salami-and-wine/, ["pairing-card-deck", "wine-cheese-pairing-guide"], "Pairing by hand?"],
  [/build-sequence|etiquette|rosemary|thyme|garnish|presentation|layout|arrange|salami-river|prosciutto-rose|board-photography|color-and-flavor|edible-flowers|fresh-basil|fresh-mint|board-shapes/, ["board-styling-playbook", "classic-entertaining-board-blueprint"], "Want it to look styled?"],
  [/expensive|budget|cheap|dollar|luxury|splurge|best-charcuterie-brands|board-cost/, ["spend-smart-board-plan", "book:board"], "Spending smart?"],
  [/grazing|large-group|crowd|meat-and-cheese-tray|deli-tray|party-platter|wedding|for-(20|25|30|40|50|100)-people|charcuterie-cups|jarcuterie|charcuterie-skewers/, ["grazing-table-planner", "complete-board-builder-bundle"], "Feeding a crowd?"],
  [/date-night|for-two|board-two|valentine|anniversary|galentine|romantic/, ["book:two", "book:board", "complete-board-builder-bundle"], "Planning a night for two?"],
  [/keto|low-carb|carnivore|diabetes/, ["book:keto", "book:board", "complete-board-builder-bundle"], "Keeping it keto?"],
  // Brand buying guides (Oct 11): shoppers comparing jars and bars get the
  // pairing deck; shoppers comparing staples get the spend-smart plan.
  [/best-(fig-jam|honey-for-cheese|hot-honey|pepper-jelly|mustard|balsamic|dark-chocolate|pesto|cranberry-sauce|pimento-cheese|cream-cheese|strawberry-jam|shortbread|butter-for-butter-board|prosecco)/, ["pairing-card-deck", "wine-cheese-pairing-guide"], "What goes with it?"],
  [/best-(crackers|water-crackers|olives|mixed-nuts|pickles|pretzels|pita-chips|meat-sticks|french-onion-dip|kettle-chips|queso|spinach-dip|string-cheese|tortilla-chips|salsa|guacamole|ranch-dip|aldi|costco|walmart|sams-club|target|kroger|publix|heb|trader-joes-charcuterie|wegmans|safeway|sprouts|lidl)/, ["spend-smart-board-plan", "classic-entertaining-board-blueprint"], "Shopping for a board?"],
  // Beer and cider pages (22 Nov 2026) were offered the wine guide; the card deck fits.
  [/\/pairings\/beer\/|\/blog\/beer-pairing\//, ["pairing-card-deck", "wine-cheese-pairing-guide"], "Pouring beer?"],
  [WINE, ["wine-cheese-pairing-guide"], "Pouring wine?"],
  [MEAT, ["cured-meat-field-guide", "salami-tasting-party-kit"], "Building around cured meats?"],
  [CHEESE, ["cheese-board-field-guide", "cheese-pairing-science-card"], "Choosing cheeses?"],
  [/thanksgiving|friendsgiving|christmas|holiday|new-years|valentine|st-patrick|easter|halloween|super-bowl|game-day|hanukkah|birthday|graduation|office|cocktail|date-night|board-two|for-two|book-club|movie|camping|picnic|beach|summer|fall-|winter|budget|25-dollar|luxury|expensive|keto|kid|\/boards\//, ["book:board", "complete-board-builder-bundle"], "Want the full plan?"],
  [/how-to|beginner|easy|what-goes-on|presentation|how-much|per-person|quantit|serving|party-planner|board-builder|ideas|appetizer|build-sequence|bread|cracker|shapes|sizes|mistakes|layout|arrange/, ["classic-entertaining-board-blueprint", "complete-board-builder-bundle"], "Building your first board?"],
  [/./, ["classic-entertaining-board-blueprint", "book:main"], "Planning a board?"]
];

// The lead line when a fallback product is used instead of the rule's first pick.
const DEFAULT_LEAD = {
  "complete-board-builder-bundle": "Planning a board?",
  "classic-entertaining-board-blueprint": "Building a board?",
  "cheese-pairing-science-card": "Choosing cheeses?",
  "wine-cheese-pairing-guide": "Pouring wine?",
  "grazing-table-planner": "Feeding a crowd?",
  "book:board": "Want the full plan?",
  "book:main": "Want every board planned?",
  "book:world": "Love a world board?",
  "book:plant": "Going plant-based?",
  "book:keto": "Keeping it keto?",
  "book:two": "Planning a night for two?",
  "cured-meat-field-guide": "Building around cured meats?",
  "salami-tasting-party-kit": "Love salami?",
  "cheese-board-field-guide": "Choosing cheeses?",
  "new-years-eve-blini-bar": "Serving smoked salmon?",
  "soft-cheese-field-guide": "Serving soft cheese?",
  "spanish-tapas-board-kit": "Going Spanish?",
  "board-styling-playbook": "Want it to look styled?",
  "spend-smart-board-plan": "Spending smart?",
  "pairing-card-deck": "Pairing by hand?",
  "mezze-board-plan": "Building a mezze board?",
  "burrata-stracciatella-board-plan": "Serving burrata?",
  "british-christmas-cheese-board": "Hosting Christmas?",
  "diy-cheese-advent-calendar-kit": "Making your own?",
  "charcuterie-business-starter-kit": "Starting a board business?",
  "holiday-hosting-pack": "Hosting the holidays?",
  "fall-thanksgiving-pack": "Hosting this fall?",
  "game-day-pack": "Hosting game day?",
  "big-crowd-pack": "Feeding a crowd?",
  "date-night-pack": "Planning a night in?",
  "every-guest-dietary-pack": "Mixed diets at the party?",
  "cheese-lovers-pack": "Love cheese?",
  "field-guide-duo": "Shopping the counters?",
  "pairing-pack": "Pairing by hand?"
};

// Party-planning pages (17 Oct 2026): board plans, holidays, store guides and
// occasion posts. The matched paid card sits right under the email box here,
// not two sections down, because people on these pages are planning to buy.
const PLAN = /^\/(boards|holidays)\/[^/]+\/$|^\/blog\/[^/]*(thanksgiving|friendsgiving|christmas|hanukkah|new-years|holiday|super-bowl|game-day|football|tailgate|date-night|board-two|valentine|galentine|anniversary|baby-shower|bridal|wedding|graduation|birthday|office-party|cocktail-party|grazing|halloween|easter|st-patrick|picnic|camping|movie-night|book-club|-party|for-\d+-people)/;

// Pages that are already sales pages, or shouldn't carry an offer.
// Free store shopping lists (14 Oct 2026): each store guide, plus the Costco
// and Trader Joe's board posts, offers its store's PDF for the email signup.
const STORE_LISTS = (() => {
  try {
    return JSON.parse(readFileSync(new URL("../src/data/store-lists.json", import.meta.url), "utf8")).stores || [];
  } catch {
    return [];
  }
})();

const STORE_PAGES = new Set(STORE_LISTS.flatMap((x) => [x.guide, ...(x.pages || [])]).filter(Boolean).map((x) => `/blog/${x}/`));
const isPlan = (path) => PLAN.test(path) || STORE_PAGES.has(path);

const SKIP = /^\/(newsletter|printables|shop|books|gifts|ebook|around-the-world|thanks|privacy|search|downloads|blog\/unique-charcuterie-books)(\/|$)/;


// FAQ written as paragraphs ("<p><strong>Question?</strong> answer</p>", a
// "post-callout" question followed by its answer, or an <h3> question) becomes
// tap-to-open questions. The text stays in the page, so search engines and the
// FAQ schema see all of it; only the first answer starts open.
export function foldFaq(html) {
  const head = /<h2[^>]*>[^<]*(?:FAQ|Questions|questions|Frequently)[^<]*<\/h2>/.exec(html);
  if (!head) return html;
  // 9 Nov 2026: skip the <!--/nolink--> marker that follows a linked heading
  // (it stays in place, before the folded list); it stopped 121 posts folding.
  const start = head.index + head[0].length + /^(?:\s|<!--[\s\S]*?-->)*/.exec(html.slice(head.index + head[0].length))[0].length;
  const plain = (x) => x.replace(/<[^>]+>/g, "").trim();
  const items = [];
  let pos = start;
  const nextBlock = (at) => {
    const ws = /^\s*/.exec(html.slice(at))[0].length;
    const rest = html.slice(at + ws, at + ws + 20000);
    const m = /^<(p|ul|ol)\b[^>]*>[\s\S]*?<\/\1>/.exec(rest);
    return m ? { at: at + ws, end: at + ws + m[0].length, text: m[0] } : null;
  };
  for (;;) {
    const ws = /^\s*/.exec(html.slice(pos))[0].length;
    const rest = html.slice(pos + ws, pos + ws + 20000);
    let m, q, ans = [], end;
    if ((m = /^<p><strong>([\s\S]*?)<\/strong>\s*([\s\S]*?)<\/p>/.exec(rest)) && /\?\s*$/.test(plain(m[1])) && plain(m[2])) {
      q = m[1]; ans = [`<p>${m[2]}</p>`]; end = pos + ws + m[0].length;
    } else if ((m = /^<p class="post-callout">([\s\S]*?)<\/p>/.exec(rest)) && /\?\s*$/.test(plain(m[1])) || (m = /^<h3[^>]*>([\s\S]*?)<\/h3>/.exec(rest)) && /\?\s*$/.test(plain(m[1]))) {
      q = m[1]; end = pos + ws + m[0].length;
      for (let b = nextBlock(end); b && !/^<p class=|^<p><strong>/.test(b.text); b = nextBlock(end)) { ans.push(b.text); end = b.end; }
      if (!ans.length) break;
    } else break;
    items.push({ q, ans });
    pos = end;
  }
  if (items.length < 2) return html;
  const block = `\n<div class="faq-fold">${items.map((it, i) => `<details class="faq-item"${i === 0 ? " open" : ""}><summary>${it.q}</summary>${it.ans.join("")}</details>`).join("")}</div>`;
  return html.slice(0, start) + block + html.slice(pos);
}

export function makeOffers(h, products, books) {
  const esc = h.escapeHtml;
  const live = new Map(products.filter((p) => p.url).map((p) => [p.slug, p]));
  const thumb = h.thumb || ((x) => x);

  function asOffer(target, ctx) {
    if (target === "book:world" && books.world) return { type: "ebook", ...books.world };
    if (target === "book:main") return { type: "ebook", ...books.main };
    if (target === "book:plant" && books.plant) return { type: "ebook", ...books.plant };
    if (target === "book:keto" && books.keto) return { type: "ebook", ...books.keto };
    if (target === "book:two" && books.two) return { type: "ebook", ...books.two };
    if (target === "book:impossible" && books.impossible) return { type: "ebook", ...books.impossible };
    if (target === "book:board") {
      const b = ctx.bookBoard;
      if (!b) return null;
      return { type: "ebook", ...books.main, boardN: b.nn, title: `${b.name}, fully planned`, hook: `It's board #${b.nn} in 50 Boards Built by Science: the exact shopping list with amounts and prices, a timed build and a swap for every ingredient. Plus 49 more boards.` };
    }
    if (target === "board:single") {
      const b = ctx.bookBoard;
      if (!b || !b.single) return null;
      return { type: "single", key: `single-${b.nn}`, board: b, title: `${b.name}, fully planned`, price: b.single.price, url: b.single.url, image: b.image, page: b.slug && b.published ? `/boards/${b.slug}/` : "/shop/printables/#singles", hook: "This board as a 5-page printable: the exact shopping list with amounts and prices, a step-by-step build, and swaps for anything the store is out of." };
    }
    const p = live.get(target);
    return p ? { type: "printable", slug: p.slug, title: p.title, price: p.priceShort || p.price, url: p.url, image: p.image, hook: p.hook, pages: p.pagesLabel, bundle: !!p.bundle, save: p.save, separately: p.separately } : null;
  }

  // The packs that include a printable or a single board plan, best value first.
  const packs = [...live.values()].filter((p) => p.bundle);
  // The pairing printables point to the Pairing Pack first (16 Nov 2026), not the Cheese Lover's Pack.
  const PACK_FIRST = { "pairing-card-deck": "pairing-pack", "wine-cheese-pairing-guide": "pairing-pack" };
  const packFor = (o) => (o.type !== "single" && PACK_FIRST[o.slug] && packs.find((p) => p.slug === PACK_FIRST[o.slug])) || packs.find((p) => (o.type === "single" ? (p.boards || []).includes(o.board.n) : (p.contains || []).includes(o.slug)));

  function pick(ctx) {
    // A board page whose plan is live as a $3 PDF sells exactly that plan.
    if (/^\/boards\/[^/]+\/$/.test(ctx.path) && ctx.bookBoard && ctx.bookBoard.single) return { ...asOffer("board:single", ctx), lead: "Making this board?" };
    const o = pickRaw(ctx);
    // Ingredient pages: speak to the ingredient ("Serving Brie?").
    if (/^\/ingredients\/[^/]+\/$/.test(ctx.path) && ctx.category && ctx.title) return { ...o, lead: `Serving ${ctx.title}?` };
    return o;
  }

  function pickRaw(ctx) {
    const hay = `${ctx.path} ${ctx.category || ""}`.toLowerCase();
    for (const [re, cands, lead] of OFFER_RULES) {
      if (!re.test(hay)) continue;
      for (const [i, c] of cands.entries()) {
        const o = asOffer(c, ctx);
        if (o) return { ...o, lead: i === 0 ? lead : DEFAULT_LEAD[c] || "Planning a board?" };
      }
    }
    return { ...asOffer("book:main", ctx), lead: "Planning a board?" };
  }

  // The second option under the main button.
  function alt(o, campaign, ctx = {}) {
    const pack = o.type !== "ebook" && !o.bundle ? packFor(o) : null;
    const packLine = pack ? ` · Or the <a href="/printables/${esc(pack.slug)}/">${esc(pack.title)}</a>: ${esc(pack.pagesLabel)} for ${esc(pack.priceShort)}` : "";
    if (o.type === "single") {
      return `Instant download · 30-day refund${packLine || ` · <a href="${esc(books.main.page)}">All 50 boards: the book</a>`}`;
    }
    if (o.bundle) {
      const b = ctx.bookBoard;
      const just = b && b.single && live.get(o.slug) && (live.get(o.slug).boards || []).includes(b.n) ? ` · <a href="${esc(h.withTracking(b.single.url, `${campaign}_single`))}" target="_blank" rel="noopener">Just the ${esc(b.name.replace(/^The /, ""))}: ${esc(b.single.price)}</a>` : "";
      return `<a href="/printables/${esc(o.slug)}/">See what's inside</a> · ${esc(o.separately)} separately${just}`;
    }
    if (o.type === "printable") {
      return `<a href="/printables/${esc(o.slug)}/">See what's inside</a> · Instant PDF · 30-day refund${packLine}`;
    }
    const bundle = live.get("complete-board-builder-bundle");
    if (!o.paperbackUrl) return `<a href="/shop/printables/">Or browse the printables from $3</a>`;
    return `<a href="${esc(o.paperbackUrl)}" target="_blank" rel="noopener">${o.altLabel ? `Prefer ${esc(o.altLabel)}? On Amazon · ${esc(o.paperbackPrice)}` : `Prefer paper? Paperback on Amazon · ${esc(o.paperbackPrice)}`}</a> · <a href="/shop/printables/">Printables from $3</a>`;
  }

  function top(ctx, campaign) {
    const o = pick(ctx);
    const href = h.withTracking(o.url, campaign);
    const eyebrow = o.bundle ? `Bundle · ${o.pages} · ${o.price} · save ${o.save}` : o.type === "single" ? `Printable plan · ${o.price} · 5-page PDF` : o.type === "printable" ? `Printable PDF · ${o.price} · instant download` : `Ebook · ${o.price} · instant PDF`;
    const img = thumb(o.image, "s");
    const page = o.type === "printable" ? `/printables/${o.slug}/` : o.page;
    return `<aside class="fx-top" aria-label="${esc(o.type === "ebook" ? "Ebook" : o.bundle ? "Bundle" : "Printable")} for this page" data-offer="${esc(o.slug || o.key)}">
  <a class="fx-top-img" href="${esc(page)}" tabindex="-1" aria-hidden="true"><img src="${esc(img)}" alt="" width="96" height="96" loading="lazy" decoding="async"></a>
  <div class="fx-top-copy">
    <p class="fx-top-eyebrow">${esc(eyebrow)}</p>
    <p class="fx-top-title"><strong>${esc(o.lead)}</strong> ${esc(o.title)}</p>
    <p class="fx-top-hook">${esc(o.hook)}</p>
    <p class="fx-top-alt">${alt(o, campaign, ctx)}</p>
  </div>
  <a class="button primary fx-top-buy" href="${esc(href)}" target="_blank" rel="noopener">${o.bundle ? `Get the pack · ${esc(o.price)}` : o.type === "single" ? `Get the plan · ${esc(o.price)}` : o.type === "printable" ? `Get it · ${esc(o.price)}` : `Get the ebook · ${esc(o.price)}`}</a>
</aside>`;
  }

  // The email ask, high on the page (8 Oct 2026): right after the page's quick
  // answer, before the paid card. Compact, so the article still starts within
  // the first two phone screens.
  // Section-matched freebies (12 Oct 2026). Same beehiiv form; the page
  // remembers which PDF it promised and /thanks/cheat-sheet/ offers it next
  // to the cheat sheet. Made by scripts/lead-pdfs.py.
  const FREEBIES = {
    best: { short: "Free: our #1 picks on one printable list", title: "Top Picks: the best brand of everything", line: "Our #1 pick from every buying guide on one printable list to take to the store, plus the cheat sheet and the weekly Lab Report.", img: "/images/leads/best-buys-top-picks.webp", label: "Download the Top Picks list (PDF)", pdf: "/downloads/best-buys-top-picks.pdf" },
    holiday: { short: "Free holiday board countdown plans", title: "Holiday board countdown plans", line: "Thanksgiving, Hanukkah, Christmas and New Year's Eve: when to shop, prep and build, how much to buy and a shopping list for each. Plus the weekly Lab Report.", img: "/images/leads/holiday-board-countdown.webp", label: "Download the holiday countdown plans (PDF)", pdf: "/downloads/holiday-board-countdown.pdf" },
    // Types of Cheese guide (8 Nov 2026): the 3-page Cheese Chart made by scripts/types-of-cheese/printables.mjs.
    cheesechart: { short: "Free: the printable Cheese Chart", eyebrow: "Free 3-page printable", title: "The Cheese Chart: all 100 cheeses", line: "The 8 families, a strength scale, if-you-like-this-try-that ladders and all 100 cheeses with what to serve them with, plus a box to tick off each one you've tried. Plus the weekly Lab Report.", img: "/images/leads/cheese-chart.webp", label: "Download the Cheese Chart (PDF)", pdf: "/downloads/cheese-chart.pdf" },
    // Types of Cured Meat guide (14 Nov 2026): the 3-page Cured Meat Chart made by scripts/types-of-cured-meat/printables.mjs.
    meatchart: { short: "Free: the printable Cured Meat Chart", eyebrow: "Free 3-page printable", title: "The Cured Meat Chart: all 100 meats", line: "The 8 families, a strength scale, which ones to cook first, if-you-like-this-try-that ladders and all 100 meats with what to serve them with, plus a box to tick off each one you've tried. Plus the weekly Lab Report.", img: "/images/leads/meat-chart.webp", label: "Download the Cured Meat Chart (PDF)", pdf: "/downloads/meat-chart.pdf" },
    cheese: { short: "Free cheese counter card", title: "The Cheese Counter Card", line: "Take it shopping: how much cheese to buy, one pick from each texture, fridge-out times and what to ask at the counter. Plus the weekly Lab Report.", img: "/images/leads/cheese-counter-card.webp", label: "Download the Cheese Counter Card (PDF)", pdf: "/downloads/cheese-counter-card.pdf" },
    // Pairing Hub (15 Nov 2026): the meat and cheese chart as a 2-page PDF made by
    // scripts/pairings-chart-printable.mjs, with a pairing-specific promise.
    // "weekly" replaces "one board idea a week" in every line that names the newsletter.
    mcchart: { short: "Free: the Meat & Cheese Pairing Chart", eyebrow: "Free 2-page printable", title: "The Meat & Cheese Pairing Chart", line: "6 cured meats against 7 cheese families, with the reason for every square, plus the best cheeses for each meat on one page. Then a star ingredient and its pairings every Wednesday in the Lab Report.", img: "/images/leads/meat-and-cheese-pairing-chart.webp", label: "Download the Meat & Cheese Pairing Chart (PDF)", pdf: "/downloads/meat-and-cheese-pairing-chart.pdf", weekly: "a star ingredient + pairings every Wednesday" },
    // DIY gift basket post (24 Nov 2026): the three lists, packing, tag and ship-by dates, made by scripts/gift-basket-pdf.py.
    giftbasket: { short: "Free: all three gift basket shopping lists", eyebrow: "Free 2-page printable", title: "DIY Gift Basket Shopping Lists", line: "The $25, $50 and $100 baskets as printable checklists, plus the packing order, a gift tag to fill in and the Christmas ship-by dates. Plus the weekly Lab Report.", img: "/images/leads/diy-gift-basket-lists.webp", label: "Download the gift basket shopping lists (PDF)", pdf: "/downloads/diy-gift-basket-shopping-lists.pdf" },
    pairing: { short: "Free pairing cheat sheet: what to pour", title: "The Pairing Cheat Sheet", line: "18 wines and beers, each with the cheeses and meats to put out and why the best one works. Plus the weekly Lab Report.", img: "/images/leads/pairing-cheat-sheet.webp", label: "Download the Pairing Cheat Sheet (PDF)", pdf: "/downloads/pairing-cheat-sheet.pdf", weekly: "a star ingredient + pairings every Wednesday" }
  };
  let DIST = "";
  function freebieFor(path, ctx = {}) {
    const bm = path.match(/^\/boards\/([^/]+)\/$/);
    // Every board offers its own shopping list as the matched magnet (15 Nov 2026).
    // The 18 Oct gate withheld it to protect $3 plan sales; the newsletter outranks
    // those (Chris, 12 Oct), and per-item amounts, prices and the placement map stay
    // in the paid plan, so the free list is a lead magnet and not the product.
    if (bm && DIST && existsSync(join(DIST, "downloads", "boards", `${bm[1]}-shopping-list.pdf`))) {
      const name = String(ctx.title || "this board").replace(/&amp;/g, "&").replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/^The /, "");
      return { short: "Free: this board's shopping list", title: `Free shopping list: ${name}`, line: "Everything on this board as a printable checklist, how much to buy for the guest count, and the timeline. Plus the weekly Lab Report.", img: "/images/leads/board-shopping-list.webp", label: `Download the ${name} shopping list (PDF)`, pdf: `/downloads/boards/${bm[1]}-shopping-list.pdf` };
    }
    if (path === "/blog/charcuterie-gift-basket/") return FREEBIES.giftbasket;
    if (/^\/ingredients\/$/.test(path) || (/^\/ingredients\//.test(path) && ctx.category === "Cheese") || /^\/ingredients\/cheese\//.test(path)) return FREEBIES.cheese;
    // Visitor review round 9 (28 Dec 2026): 759 pages offered the generic Cheat
    // Sheet. Matched PDFs that already exist now go where they fit.
    if (/^\/ingredients\/[^/]+\/$/.test(path) && ctx.category === "Cured Meat & Seafood") return FREEBIES.meatchart;
    if (/^\/ingredients\/[^/]+\/$/.test(path) && ctx.category) return FREEBIES.mcchart;
    if (/^\/gifts\//.test(path)) return FREEBIES.giftbasket;
    if (/^\/dietary\//.test(path)) return { short: "Free: diet label cards for your board", eyebrow: "Free 2-page printable", title: "Diet label cards for your board", line: "Fold-over tent cards for gluten-free, nut-free, vegetarian, vegan, dairy-free and more, plus blanks. Print, cut, fold. Plus the weekly Lab Report.", img: "/images/leads/board-shopping-list.webp", label: "Download the diet label cards (PDF)", pdf: "/downloads/dietary/diet-label-cards.pdf" };
    {
      const pm = path.match(/^\/party-planner\/charcuterie-board-for-(\d+)-people\/$/);
      if (pm && DIST && existsSync(join(DIST, "downloads", "party-planner", `charcuterie-shopping-list-${pm[1]}-people.pdf`))) return { short: `Free: the shopping list for ${pm[1]} people`, eyebrow: "Free printable", title: `Shopping list for ${pm[1]} people`, line: `How much meat, cheese, crackers and extras to buy for ${pm[1]} guests, as a printable checklist with a timeline. Plus the weekly Lab Report.`, img: "/images/leads/board-shopping-list.webp", label: `Download the ${pm[1]}-person shopping list (PDF)`, pdf: `/downloads/party-planner/charcuterie-shopping-list-${pm[1]}-people.pdf` };
    }
    {
      const HOL_BOARD = { "super-bowl": ["game-day-charcuterie-board", "Game Day Charcuterie Board"], "valentines-day": ["valentines-day-charcuterie-board", "Valentine's Day Charcuterie Board"], easter: ["easter-charcuterie-board", "Easter Charcuterie Board"], "st-patricks-day": ["st-patricks-day-charcuterie-board", "St. Patrick's Day Charcuterie Board"], "mothers-day": ["brunch-charcuterie-board", "Brunch Charcuterie Board"], "fourth-of-july": ["summer-backyard-board", "Summer Backyard Board"], "memorial-day": ["summer-backyard-board", "Summer Backyard Board"] };
      const hm = path.match(/^\/holidays\/([^/]+)\/$/);
      const hb = hm && HOL_BOARD[hm[1]];
      if (hb && DIST && existsSync(join(DIST, "downloads", "boards", `${hb[0]}-shopping-list.pdf`))) return { short: `Free: the ${hb[1]} shopping list`, title: `Free shopping list: ${hb[1]}`, line: "Everything on the board as a printable checklist, how much to buy for the guest count, and the timeline. Plus the weekly Lab Report.", img: "/images/leads/board-shopping-list.webp", label: `Download the ${hb[1]} shopping list (PDF)`, pdf: `/downloads/boards/${hb[0]}-shopping-list.pdf` };
    }
    if (path === "/blog/types-of-cheese/") return FREEBIES.cheesechart;
    if (path === "/blog/types-of-cured-meat/" || path === "/blog/italian-cured-meats/") return FREEBIES.meatchart;
    const sm = path.match(/^\/blog\/([^/]+)\/$/);
    const st = sm && STORE_LISTS.find((x) => x.guide === sm[1] || (x.pages || []).includes(sm[1]));
    if (st) return { short: `Free: the ${st.store} shopping list`, title: `Free ${st.store} shopping list`, line: `Our ranked ${st.store} picks as a printable checklist, with amounts for 8, 12 or 20 guests and a timeline. Plus the weekly Lab Report.`, img: `/images/leads/store-${st.key}.webp`, label: `Download the ${st.store} shopping list (PDF)`, pdf: `/downloads/stores/${st.key}-shopping-list.pdf` };
    // Buying guides get a freebie that matches the guide (8 Dec 2026, Best Buys re-audit):
    // Christmas guides the holiday countdown (Oct-Dec builds only), drink guides the
    // Pairing Cheat Sheet, cured-meat guides the Cured Meat Chart, cheese guides the
    // Cheese Counter Card. Gear and everything else keep the Top Picks list.
    if (/^\/blog\/best-/.test(path)) {
      const slug = path.slice(6, -1);
      const month = new Date().getMonth() + 1;
      if (month >= 10 && /^best-(spiral-ham|mulled-wine|panettone|eggnog|store-bought-christmas-cookies|hot-cocoa-mix|store-bought-cheese-balls|peppermint-bark|fruitcake|turron|marrons-glaces|shortbread|toffee|cranberry-sauce|cranberry-cheese)$/.test(slug)) return FREEBIES.holiday;
      if (/^best-(prosecco|champagne-under-30|cava-under-20|red-wine-under-20|rose-under-20|port-wine|wine-for-charcuterie-board|beer-for-cheese-board|non-alcoholic-wine|non-alcoholic-beer|sparkling-cider|wine-clubs)$/.test(slug)) return FREEBIES.pairing;
      if (/(knife|domes|paper|graters|slicers|storage|markers|making-kits|of-the-month|fondue-sets|raclette-grills|boards|trays|platters)/.test(slug)) return FREEBIES.best;
      if (MEAT.test(slug) || /^best-(beef-jerky|kielbasa|meat-sticks|deli-meat-brands|halal-salami|jamon-serrano|jamon-iberico|spiral-ham|smoked-salmon|smoked-oysters|tinned-fish|caviar)$/.test(slug)) return FREEBIES.meatchart;
      if (CHEESE.test(slug)) return FREEBIES.cheese;
      return FREEBIES.best;
    }
    if (path === "/holidays/" || /^\/holidays\/(thanksgiving|christmas|hanukkah|new-years-eve)\//.test(path) || /^\/blog\/[^/]*(thanksgiving|friendsgiving|christmas|hanukkah|new-years|holiday|seven-fishes)/.test(path)) return FREEBIES.holiday;
    // food guides, the Lab, the charts, the hub and the rules get the meat and cheese chart;
    // drink guides and drink posts keep the Pairing Cheat Sheet (what to pour)
    if (/^\/pairings\/(food\/|classics\/|meat-and-cheese-chart\/|how-pairing-works\/|$)/.test(path)) return FREEBIES.mcchart;
    if (/^\/pairings\//.test(path) || /^\/blog\/[^/]*(wine|pairing|beer|champagne|prosecco)/.test(path)) return FREEBIES.pairing;
    return null;
  }
  function emailHigh(campaign, fb = null) {
    return `<aside class="fx-hi" aria-label="${esc(fb ? fb.title : "Free Charcuterie Cheat Sheet")}" id="cheat">
  <img class="fx-hi-img" src="${esc(fb ? fb.img : thumb(CHEAT_IMG, "s"))}" alt="" width="64" height="83" loading="lazy" decoding="async">
  <div class="fx-hi-copy">
    <p class="fx-hi-eyebrow">${esc(fb && fb.eyebrow ? fb.eyebrow : "Free printable")}</p>
    <p class="fx-hi-title">${esc(fb ? fb.title : "The Charcuterie Cheat Sheet")}</p>
    <p class="fx-hi-line">${esc(fb ? fb.line : "How much to buy for 4 to 50 guests, the build order and four pairing rules, on two pages. Plus the weekly Lab Report.")}</p>
  </div>
  <div class="fx-bh-form fx-qf" id="lead-hi" data-campaign="${esc(campaign)}">
  ${qsForm({ id: "qs-hi", fb: fb || CHEAT, bookPrice: books.main && books.main.price, keep: true, button: "Send it free", note: `Free PDF now, then ${fb && fb.weekly ? fb.weekly : "our weekly newsletter"}. Leave any time.` })}
  </div>
</aside>
${QS_JS}`;
  }
  // One quiet line under the email box (8 Nov 2026): the page's matched
  // product, linked to its own page rather than straight to checkout.
  function productLine(ctx) {
    const o = pick(ctx);
    const page = o.type === "printable" ? `/printables/${o.slug}/` : o.type === "ebook" ? o.page : "";
    if (!page) return "";
    return `<p class="fx-line"><span>${esc(o.lead)}</span> <a href="${esc(page)}">${esc(o.title)}</a> <em>${esc(o.price)} &middot; ${o.type === "ebook" ? "ebook" : o.bundle ? "printable pack" : "printable PDF"}</em></p>`;
  }

  // Where the email box and paid card go: after the quick answer.
  //   blog          after the "Quick Answer" blockquote at the top of the post
  //   ingredients,  before the 2nd H2 (after "The short version" / the top
  //   boards,       pairings / "What's on the board")
  //   pairings/food
  //   holidays, dietary (after its intro), other pairing pages: before the 1st H2
  // A section that opens with the H2 is kept whole. Hubs and the Party Planner
  // (its email form is already in its first section) keep the old layout.
  // Visitor review round 9 (28 Dec 2026): the box under the quick answer sat
  // within 1.5 phone screens of the bar under the H1 on 258 pages, so it read
  // as the same ask twice. It now waits until at least SPACE_WORDS words of
  // the page have gone by, moving down to the next section start if needed.
  const SPACE_WORDS = 260;
  const wordsBetween = (html, a, b) => html.slice(a, b).replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length;
  function anchorFor(path, html, mainAt) {
    const at = anchorFor0(path, html, mainAt);
    if (at < 0) return at;
    const h1e = html.indexOf("</h1>", mainAt);
    // Buying guides lead with pick cards and a table (few words, many screens):
    // their box already sits after the picks, so they keep it.
    if (/^\/blog\/best-/.test(path)) return at;
    // Card-grid pages get their cards from a later pass, so word counts here undercount them.
    if (/^\/(blog\/charcuterie-board-ideas|pairings\/classics)\/$/.test(path)) return at;
    if (h1e < 0 || h1e > at || wordsBetween(html, h1e, at) >= SPACE_WORDS) return at;
    const endMain = html.indexOf("</main>", at);
    let steps = 0;
    let best = at;
    for (let i = html.indexOf("<h2", at + 1); i > 0 && (endMain < 0 || i < endMain) && steps < 2; i = html.indexOf("<h2", i + 3)) {
      // never inside a FAQ, a box or the closing blocks
      const pre = html.slice(Math.max(0, i - 400), i);
      if (/class="(faq|lab-news|related|book-shelf|bs-)/.test(pre)) break;
      // skip headings inside a box, fold, form or table (a book card's h2 is
      // removed later, and the email box would go with it)
      if (["aside", "details", "nav", "form", "table", "figure"].some((t) => html.lastIndexOf(`<${t}`, i) > html.lastIndexOf(`</${t}>`, i))) continue;
      let j = i;
      const sec = Math.max(html.lastIndexOf("<section", i), html.lastIndexOf('<div class="ing-section', i));
      if (sec > at) { const open = html.indexOf(">", sec); if (open < i && html.slice(open + 1, i).trim() === "") j = sec; }
      // a very long section in between would push the box out of reach: keep the closer spot
      if (wordsBetween(html, at, j) > 650 || j - at > 30000) return best;
      steps++;
      best = j;
      if (wordsBetween(html, h1e, j) >= SPACE_WORDS || steps === 2) return j;
    }
    return best;
  }
  function anchorFor0(path, html, mainAt) {
    const parts = path.split("/").filter(Boolean);
    if (parts.length < 2 || parts[0] === "party-planner") return -1;
    const h2s = [];
    for (let i = html.indexOf("<h2", mainAt); i >= 0 && h2s.length < 3; i = html.indexOf("<h2", i + 3)) h2s.push(i);
    const before = (i) => {
      if (i < 0) return -1;
      const sec = Math.max(html.lastIndexOf("<section", i), html.lastIndexOf("<div class=\"ing-section", i));
      if (sec > mainAt) {
        const open = html.indexOf(">", sec);
        if (open < i && html.slice(open + 1, i).trim() === "") return sec;
      }
      return i;
    };
    if (parts[0] === "blog") {
      // The buying-guides hub: the finder stays right under the quick answer.
      const fd = html.indexOf('<section class="best-finder"', mainAt);
      if (fd > 0) { const fe = html.indexOf("</section>", fd); if (fe > 0) return fe + "</section>".length; }
      const art = html.indexOf('<article class="post-body"', mainAt);
      // Scannable-format guides: the top picks card is the answer, so the email
      // box waits until after it and the intro, just before the first section.
      if (art >= 0 && html.indexOf('class="sk-jump"', art) > 0) return before(h2s[0] ?? -1);
      const bq = art >= 0 ? html.indexOf("<blockquote", art) : -1;
      if (bq >= 0 && (h2s[0] === undefined || bq < h2s[0])) {
        const end = html.indexOf("</blockquote>", bq);
        if (end > 0) return end + "</blockquote>".length;
      }
      return before(h2s[0] ?? -1);
    }
    const second = ["ingredients", "boards"].includes(parts[0]) || (parts[0] === "pairings" && parts[1] === "food");
    if (second && h2s.length >= 2) return before(h2s[1]);
    return before(h2s[0] ?? -1);
  }

  function sticky(ctx, campaign, formId, fb = null) {
    // Newsletter first (12 Oct 2026): the phone bar always offers the free
    // printable. It jumps to the page's email form, or to /newsletter/, and
    // hides while any email form is on screen.
    const what = fb ? fb.short : "Free cheat sheet: how much to buy";
    const link = formId
      ? `<a href="#${esc(formId)}" data-fx-free><strong>${esc(what)}</strong><span>Get it free</span></a>`
      : `<a href="/newsletter/" data-fx-free><strong>${esc(what)}</strong><span>Get it free</span></a>`;
    return `<div class="fx-sticky" data-fx-sticky hidden>
    ${link}
    <button type="button" aria-label="Close" data-fx-close>&times;</button>
  </div>
  <script>(function(){var b=document.querySelector("[data-fx-sticky]");if(!b)return;var k="fx-sticky-closed";try{if(sessionStorage.getItem(k))return}catch(e){}var mq=window.matchMedia("(max-width: 760px)");var vis=new Set();if(window.IntersectionObserver&&b.querySelector("[data-fx-free]")){var io=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?vis.add(e.target):vis.delete(e.target)});on()});document.querySelectorAll(".fx-bh-form").forEach(function(f){io.observe(f)})}function on(){var s=window.scrollY/(document.documentElement.scrollHeight-window.innerHeight||1);b.hidden=!(mq.matches&&s>0.2&&s<0.97&&!vis.size)}window.addEventListener("scroll",on,{passive:true});b.querySelector("[data-fx-close]").addEventListener("click",function(){b.remove();window.removeEventListener("scroll",on);try{sessionStorage.setItem(k,"1")}catch(e){}})})();</script>`;
  }

  // Slide-in signup (12 Oct 2026; once per visitor from 20 Oct). Shown at most
  // once a week per browser, at about
  // half way down the page (or when the mouse heads for the tab bar on
  // desktop), never while another email form is on screen, never for 7 days
  // after it's closed, and never again after a signup (the thank-you page
  // sets cl-sub). Small card bottom-right on desktop, bottom sheet on phones.
  // Slide-in, made rarer on 28 Dec 2026 (visitor review round 9): only from the
  // second page of a visit, after 30 s and 60% of the page, at most once every
  // 30 days (90 after a close), never for subscribers or beside another email
  // form, and no exit-intent trigger.
  function slideIn(campaign, fb) {
    const title = fb ? fb.title : "The Charcuterie Cheat Sheet";
    const line = fb ? fb.short.replace(/^Free:? /i, "") : "how much to buy for any party, on two printable pages";
    return `<aside class="fx-slide" data-fx-slide hidden aria-label="Free printable">
    <button type="button" class="fx-slide-x" aria-label="Close" data-fx-slide-close>&times;</button>
    <div class="fx-slide-head">
      <img src="${esc(fb ? fb.img : CHEAT_IMG)}" alt="" width="56" height="72" loading="lazy" decoding="async">
      <div><p class="fx-slide-k">Free printable</p><p class="fx-slide-t">${esc(title)}</p><p class="fx-slide-l">${esc(line.charAt(0).toUpperCase() + line.slice(1))}. Plus ${esc(fb && fb.weekly ? fb.weekly : "one board idea a week")}.</p></div>
    </div>
    ${bhForm("lead-slide", campaign, fb ? { label: fb.label, pdf: fb.pdf } : null)}
  </aside>
  <script>(function(){var s=document.querySelector("[data-fx-slide]");if(!s)return;try{var pv=(+sessionStorage.getItem("cl-pv")||0)+1;sessionStorage.setItem("cl-pv",String(pv));if(pv<2)return;if(localStorage.getItem("cl-sub"))return;var c=+localStorage.getItem("cl-slide-closed")||0;if(Date.now()-c<7776e6)return;var w=+localStorage.getItem("cl-slide-seen")||0;if(Date.now()-w<2592e6)return}catch(e){return}var shown=false,t0=Date.now(),vis=new Set();if(window.IntersectionObserver){var io=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?vis.add(e.target):vis.delete(e.target)})});document.querySelectorAll(".fx-bh-form").forEach(function(f){if(!s.contains(f))io.observe(f)})}function show(){if(shown||vis.size)return;shown=true;s.hidden=false;requestAnimationFrame(function(){s.classList.add("is-in")});document.body.classList.add("fx-slide-on");try{localStorage.setItem("cl-slide-seen",String(Date.now()))}catch(e){}off()}function close(){s.classList.remove("is-in");document.body.classList.remove("fx-slide-on");setTimeout(function(){s.hidden=true},250);try{localStorage.setItem("cl-slide-closed",String(Date.now()))}catch(e){}}function sc(){var p=scrollY/((document.documentElement.scrollHeight-innerHeight)||1);if(p>0.6&&Date.now()-t0>30000)show()}function off(){removeEventListener("scroll",sc)}addEventListener("scroll",sc,{passive:true});s.querySelector("[data-fx-slide-close]").addEventListener("click",close);document.addEventListener("keydown",function(e){if(e.key==="Escape"&&shown&&!s.hidden)close()})})();</script>`;
  }

  // Put the matched offer into every built page. A page can choose its spot
  // with <!--offer-top-->; otherwise it goes right after the page's first
  // <header> inside <main>, or after the paragraph that follows the H1.
  async function inject(dist, ctxFor) {
    DIST = dist;
    let n = 0;
    let hi = 0;
    let near = 0;
    const counts = {};
    async function walk(dir, rel) {
      for (const e of await readdir(dir, { withFileTypes: true })) {
        if (e.isDirectory()) {
          if (["assets", "images", "downloads"].includes(e.name) && !rel) continue;
          await walk(join(dir, e.name), `${rel}/${e.name}`);
        } else if (e.name === "index.html") {
          const path = `${rel}/`;
          if (SKIP.test(path)) continue;
          const file = join(dir, e.name);
          let html = await readFile(file, "utf8");
          if (/name="robots" content="noindex/.test(html)) continue;
          // Board pages are sales pages for the $3 plan and the book (26 Oct 2026): no email boxes, slide-ins or extra cards.
          if (html.includes("<!--no-offers-->")) continue;
          const h1 = ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || "").replace(/<[^>]+>/g, "").trim();
          const ctx = { path, title: h1, ...ctxFor(path) };
          const campaign = `top_${path.replace(/^\/|\/$/g, "").replace(/\//g, "_") || "home"}`;
          const card = top(ctx, campaign);
          const mainAt = html.indexOf("<main");
          let at = anchorFor(path, html, mainAt);
          if (at > mainAt) {
            // The page's own <!--offer-top--> spot is above the quick answer;
            // the email box and the card both move below the answer now.
            if (html.includes("<!--offer-top-->")) {
              const m = html.indexOf("<!--offer-top-->");
              html = html.replace("<!--offer-top-->", "");
              if (m < at) at -= "<!--offer-top-->".length;
            }
            const inCard = card.replace('<aside class="fx-top"', '<aside class="fx-top fx-in"');
            // Newsletter first (12 Oct 2026): only the email box goes high. The
            // paid card moves two sections further down; pages whose article
            // already ends with the same product (.fx-print) skip it.
            const line = !isPlan(path) && /^\/(blog|ingredients)\//.test(path) ? productLine(ctx) : "";
            const hiBox = emailHigh(`cheat_hi_${campaign.slice(4)}`, html.includes("cl-extra") ? null : freebieFor(path, ctx)) + (line ? "\n" + line : "");
            if (isPlan(path)) {
              // Party-planning page: the paid card goes straight under the email box.
              html = html.slice(0, at) + "\n" + hiBox + "\n" + inCard.replace('class="fx-top fx-in"', 'class="fx-top fx-in fx-near"') + "\n" + html.slice(at);
              near++;
            } else html = html.slice(0, at) + "\n" + hiBox + "\n" + html.slice(at);
            if (!isPlan(path) && !line && !/<aside class="fx-print/.test(html)) {
              const from = at + hiBox.length + 2;
              const h2a = html.indexOf("<h2", from);
              const h2b = h2a >= 0 ? html.indexOf("<h2", h2a + 3) : -1;
              const artEnd = html.indexOf("</article>", from);
              let cat = h2b >= 0 && (artEnd < 0 || h2b < artEnd) ? h2b : artEnd;
              if (cat > 0) {
                const sec = Math.max(html.lastIndexOf("<section", cat), html.lastIndexOf('<div class="ing-section', cat));
                if (sec > from) { const open = html.indexOf(">", sec); if (open < cat && html.slice(open + 1, cat).trim() === "") cat = sec; }
                html = html.slice(0, cat) + inCard + "\n" + html.slice(cat);
              }
            }
            // One email box mid-article is enough: drop the old mid-post lead box.
            html = html.replace(/<aside class="fx-lead"[\s\S]*?<\/aside>\s*/, "");
            hi++;
          } else if (html.includes("<!--offer-top-->")) html = html.replace("<!--offer-top-->", path === "/" ? "" : emailHigh(`cheat_hi_${campaign.slice(4)}`, freebieFor(path, ctx)));
          else {
            // Hubs (1 Nov 2026, visitor review): one email ask above the
            // content. The quick-subscribe bar under the H1 is that ask, so
            // hubs no longer get the high Cheat Sheet card as well; the
            // page-matched freebie still closes the page (lab-news panel).
            // The Party Planner's paid card waits until after the calculator.
            if (path.startsWith("/party-planner/")) {
              const h2a = html.indexOf("<h2", mainAt);
              const h2b = h2a >= 0 ? html.indexOf("<h2", h2a + 3) : -1;
              if (h2b > 0) {
                const sec = html.lastIndexOf("<section", h2b);
                const at = sec > h2a ? sec : h2b;
                html = html.slice(0, at) + card + "\n" + html.slice(at);
              }
            } else if (mainAt < 0 || html.indexOf("</h1>", mainAt) < 0) continue;
          }
          // One paid offer per page (12 Oct 2026): the matched card above (and
          // its repeat at the end of the article) is the only product pitch.
          // The generic book card, the book bar and the book half of the
          // closing "Keep going" block go. Board and holiday pages keep their
          // own "fully planned" section, which is that page's plan.
          html = html.replace(/<aside class="fx-book fx-book-general"[\s\S]*?<\/aside>\s*/g, "");
          // Blog posts: the "board N is in the book" card only stays when the
          // matched offer is the book itself.
          if (path.startsWith("/blog/") && pick(ctx).type === "printable") html = html.replace(/<aside class="fx-book[\s\S]*?<\/aside>\s*/g, "");
          // Exception (27 Oct 2026): ingredient pages keep the Ingredient Guide
          // bar (ebook + paperback), since the book is that page's own topic.
          html = html.replace(/<aside class="book-bar"[\s\S]*?<\/aside>\s*/g, (m) => (path.startsWith("/ingredients/") && m.includes('aria-label="The Ingredient Guide"') ? m : ""));
          html = html.replace(/<!--lnb-->[\s\S]*?<!--\/lnb-->\s*/g, "");
          {
            const fb = freebieFor(path, ctx);
            if (fb && html.includes('class="lab-news"')) {
              html = html.replace(/(<section class="lab-news"[\s\S]*?)<img src="[^"]*"([\s\S]*?)<h2>Get the Charcuterie Cheat Sheet<\/h2>\s*<p>[\s\S]*?<\/p>/, (all, a, b) => `${a}<img src="${esc(fb.img)}"${b}<h2>${esc(fb.h2 || `Get the free ${fb.title.replace(/^(?:The|Free) /, "")}`)}</h2>\n          <p>${esc(fb.line)}</p>`);
            }
          }
          // The mid-page printable card shows the same product as the top card.
          const chosen = pick(ctx);
          if (chosen.type === "printable" && h.printCard) {
            const mid = h.printCard(chosen.slug, `mid_${campaign.slice(4)}`);
            if (mid) html = html.replace(/<aside class="fx-print"[\s\S]*?<\/aside>/, mid);
          }
          // Phones: tables in the article stack into one card per row. Each cell
          // gets its column name as data-label (shown for 3+ columns).
          html = html.replace(/<div class="table-wrap"><table>([\s\S]*?)<\/table><\/div>/g, (all, inner) => {
            const heads = [...((inner.match(/<thead>([\s\S]*?)<\/thead>/) || [])[1] || "").matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").replace(/"/g, "&quot;").trim());
            if (heads.length < 2) return all;
            const body = inner.replace(/<tr>([\s\S]*?)<\/tr>/g, (row, cells) => {
              let k = 0;
              // Cell text goes in one span so links stay inline in the phone grid.
              return `<tr>${cells.replace(/<(td|th)(\s[^>]*)?>([\s\S]*?)<\/\1>/g, (t, tag, attrs = "", inner) => (k < heads.length && !/data-label=/.test(attrs) ? `<${tag}${attrs} data-label="${heads[k++]}"><span class="t-v">${inner}</span></${tag}>` : (k++, t)))}</tr>`;
            });
            return `<div class="table-wrap t-stack${heads.length >= 3 ? " t-stack-labels" : ""}"><table>${body}</table></div>`;
          });
          html = foldFaq(html);
          // One sticky bar per page, always the matched offer.
          html = html.replace(/<div class="fx-sticky"[\s\S]*?<\/script>/, "");
          const formId = (html.match(/class="fx-bh-form" id="([^"]+)"/) || [])[1];
          // One pop-up per page (20 Oct 2026): pages with the slide-in don't
          // also get the phone bar. The bar stays only where there's no
          // slide-in (homepage, Party Planner, Board Builder).
          const hasSlide = !/^\/(party-planner|board-builder)\//.test(path) && path !== "/";
          if (hasSlide) html = html.replace(/<\/main>/, `${slideIn(`slide_${campaign.slice(4)}`, html.includes("cl-extra") && !html.includes('id="lead-hi"') ? null : freebieFor(path, ctx))}\n</main>`);
          if (!hasSlide) html = html.replace(/<\/main>/, `${sticky(ctx, `sticky_${campaign.slice(4)}`, formId && (html.includes('id="lead-hi"') ? "cheat" : formId), html.includes("cl-extra") && !html.includes('id="lead-hi"') ? null : freebieFor(path, ctx))}\n</main>`);
          {
            const fb = freebieFor(path, ctx);
            if (fb && !html.includes('id="lead-hi"')) html = html.replace(/<\/main>/, `<!--qs-fb:${encodeURIComponent(JSON.stringify({ title: fb.title, short: fb.short, label: fb.label, pdf: fb.pdf, ...(fb.weekly ? { weekly: fb.weekly } : {}) }))}-->\n</main>`);
          }
          await writeFile(file, html);
          n++;
          const key = (card.match(/data-offer="([^"]*)"/) || [])[1] || "?";
          counts[key] = (counts[key] || 0) + 1;
        }
      }
    }
    await walk(dist, "");
    return { n, hi, near, counts };
  }

  return { pick, top, sticky, inject, live };
}
