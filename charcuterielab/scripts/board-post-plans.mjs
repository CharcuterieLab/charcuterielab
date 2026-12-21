// Board-idea posts get the $3 plan of the board they're about (21 Dec 2026).
// Part of the 60-day board-card test (to Feb 21, 2027): one card per post, no
// sticky bar, no top card. The top of the post stays the email ask, the
// Amazon boxes stay where they are. Runs after gumroad-off, so the card isn't
// stripped. Only hand-matched posts: a card for a board the post isn't about
// would read as an ad.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

// post slug -> board slug (the board the post is about)
export const POST_BOARD = {
  "bagel-board": "brunch-charcuterie-board",
  "brie-charcuterie-board": "french-brasserie-board",
  "budget-charcuterie-board": "25-dollar-budget-charcuterie-board",
  "20-dollar-charcuterie-board-challenge": "25-dollar-budget-charcuterie-board",
  "candy-charcuterie-board": "dessert-charcuterie-board",
  "charcuterie-board-chocolate": "sweet-and-savory-dessert-board",
  "charcuterie-board-baby-shower": "baby-shower-charcuterie-board",
  "charcuterie-board-birthday": "50th-birthday-charcuterie-board",
  "charcuterie-board-for-kids": "kid-friendly-charcuterie-board",
  "charcuterie-board-for-large-group": "grand-charcuterie-board",
  "grazing-table": "grand-charcuterie-board",
  "charcuterie-skewers": "antipasto-skewer-board",
  "holiday-board": "holiday-entertaining-board",
  "christmas-morning-charcuterie-board": "breakfast-in-bed-board",
  "cocktail-party-board": "cocktail-party-charcuterie-board",
  "dairy-free-charcuterie-board": "plant-based-starter-board",
  "easy-charcuterie-board": "classic-american-starter-board",
  "charcuterie-board-beginners": "classic-american-starter-board",
  "how-to-make-charcuterie-board": "classic-american-starter-board",
  "expensive-board": "luxury-charcuterie-board",
  "fall-charcuterie-board": "fall-harvest-charcuterie-board",
  "jack-o-lantern-charcuterie-board": "giant-jack-o-lantern-board",
  "friendsgiving-charcuterie-board": "thanksgiving-charcuterie-board",
  "turkey-charcuterie-board": "thanksgiving-turkey-board",
  "super-bowl-snack-board": "game-day-charcuterie-board",
  "valentines-dessert-board": "valentines-day-charcuterie-board",
  "galentines-charcuterie-board": "valentines-day-charcuterie-board",
  "wedding-charcuterie-grazing-table": "wedding-shower-charcuterie-board",
  "wine-and-charcuterie-board": "wine-and-cheese-pairing-board",
  "wine-cheese-board": "wine-and-cheese-pairing-board",
  "winter-charcuterie-board": "cozy-night-in-charcuterie-board",
  "best-cheese-charcuterie-board": "all-cheese-board",
  "best-meats-charcuterie-board": "meat-lovers-charcuterie-board"
};

const esc = (s) => String(s).replace(/&(?!(?:[a-z]+|#\d+);)/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

// What the plan adds, read from the board page's own card.
function fromBoard(html) {
  const i = html.indexOf('<section class="bl-section bl-plan"');
  if (i < 0) return null;
  const box = html.slice(i, html.indexOf("</section>", i));
  const url = (/href="([^"]*gumroad\.com[^"]*)"/.exec(box) || [])[1];
  if (!url) return null;
  const price = (/Get the full plan · ([^<]+)<\/a>/.exec(box) || [])[1] || "$3";
  const look = (/class="bl-plan-look" src="([^"]+)"/.exec(box) || [])[1] || "";
  const book = (/Or get <a href="([^"]+)">([^<]+)<\/a>/.exec(box) || []).slice(1);
  const h1 = ((/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html) || [])[1] || "").replace(/<[^>]+>/g, "").trim();
  return { url: url.replace(/&amp;/g, "&"), price, look, book, h1 };
}

function card(post, board, p) {
  const href = p.url.replace(/utm_campaign=[^&]*/, `utm_campaign=board_card_post_${post}`);
  return `<aside class="bp-post" data-bp-post="1">
  ${p.look ? `<img src="${esc(p.look)}" alt="" width="800" height="600" loading="lazy" decoding="async">` : ""}
  <div>
    <p class="bp-post-k">Printable plan · ${esc(p.price)}</p>
    <p class="bp-post-h"><a href="/boards/${board}/">${esc(p.h1)}</a></p>
    <p class="bp-post-t">The board from this post, ready to print: a price for every item, where each one goes, and swaps.</p>
    <p class="bl-cta-row"><a class="button primary" href="${esc(href)}" target="_blank" rel="noopener">Get the plan · ${esc(p.price)}</a>${p.book.length ? `<span>Or get <a href="${esc(p.book[0])}">${esc(p.book[1])}</a></span>` : ""}</p>
  </div>
</aside>`;
}

const CSS = `<style>
.bp-post { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 16px; align-items: center; margin: 28px 0; padding: 16px; border-radius: 14px; background: #f7f2e6; border: 1px solid rgba(169, 87, 43, 0.14); font-family: var(--sans); }
.bp-post img { width: 120px; height: 90px; object-fit: cover; object-position: top; border-radius: 8px; }
.bp-post p { margin: 0; }
.bp-post .bp-post-k { font-size: 12px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gold-dark, #8a6a1f); }
.bp-post .bp-post-h { margin: 2px 0 4px; font: 700 19px/1.25 var(--serif); }
.bp-post .bp-post-h a { color: inherit; text-decoration: none; }
.bp-post .bp-post-t { font-size: 15px; line-height: 1.45; color: #5a4636; }
.bp-post .bl-cta-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin-top: 10px; font-size: 14px; color: #5a4636; }
@media (max-width: 560px) { .bp-post { grid-template-columns: 1fr; gap: 10px; } .bp-post img { display: none; } }
</style>`;

// Before the third h2 of the post body (after the first idea sections), below
// the first Amazon pick, never right next to another box, never between steps.
function insertAt(html) {
  const body = html.indexOf('class="post-body');
  if (body < 0) return -1;
  // Amazon first: never above the post's first Amazon pick.
  const amz = html.indexOf("amazon.com/dp/", body);
  const re = /<h2\b/g;
  re.lastIndex = body;
  let k = 0, m;
  while ((m = re.exec(html))) {
    k++;
    const head = html.slice(m.index, m.index + 200);
    // Stop at the end matter: the card never goes in or after the FAQ.
    if (/Related Reading|FAQ|Questions|What to pour and what to build/i.test(head)) return -1;
    if (k < 3) continue;
    // Not next to a section that already sells a printable.
    if (/\/printables\/|gumroad\.com/.test(html.slice(m.index, m.index + 1500))) continue;
    if (amz > 0 && m.index < amz) continue;
        // Not right under another box: some text must sit between them.
    const gap = html.slice(Math.max(0, m.index - 900), m.index);
    if (/amazon\.com\/dp\/|<\/aside>\s*$/.test(gap)) continue;
    if (/^<h2[^>]*>\s*Step\s*\d/i.test(html.slice(m.index, m.index + 120))) continue;
    return m.index;
  }
  return -1;
}

export async function injectBoardPostPlans(dist) {
  const done = [], missed = [];
  for (const [post, board] of Object.entries(POST_BOARD)) {
    const pf = join(dist, "blog", post, "index.html"), bf = join(dist, "boards", board, "index.html");
    if (!existsSync(pf) || !existsSync(bf)) { missed.push(`${post} (no page)`); continue; }
    let html = await readFile(pf, "utf8");
    if (html.includes('data-bp-post="1"')) continue;
    const p = fromBoard(await readFile(bf, "utf8"));
    if (!p) { missed.push(`${post} (board has no plan)`); continue; }
    const at = insertAt(html);
    if (at < 0) { missed.push(`${post} (no spot)`); continue; }
    html = html.slice(0, at) + card(post, board, p) + "\n" + html.slice(at);
    html = html.replace("</head>", `${CSS}\n</head>`);
    await writeFile(pf, html);
    done.push(post);
  }
  return { done, missed };
}
