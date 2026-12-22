// Links into the gift guides (10 Nov 2026, SEO review: gift pages).
// 9 of the 23 gift guides had no links at all from outside the gift section,
// and their average position was 15.4. Each page below is where a reader is
// already thinking about the thing the gift guide sells (a keto board, a
// luxury guide, the Christmas page), so it gets one short line pointing at
// the matching guides, just above its FAQ (or at the end of the main column).
// A page that already links a guide in its body skips that guide.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const G = {
  books: ["charcuterie-books", "the best charcuterie books to give"],
  u25: ["under-25", "gifts under $25"],
  u50: ["under-50", "gifts under $50"],
  hostess: ["hostess-gifts", "hostess gifts"],
  cheese: ["cheese-lovers", "gifts for cheese lovers"],
  stocking: ["stocking-stuffers", "stocking stuffers"],
  elephant: ["white-elephant", "white elephant gifts"],
  wine: ["wine-and-cheese-lovers", "gifts for wine and cheese lovers"],
  keto: ["keto-gifts", "gifts for keto friends"],
  vegan: ["vegan-foodie-gifts", "gifts for vegan foodies"],
  house: ["housewarming", "housewarming gifts"],
  him: ["for-him", "charcuterie gifts for men"],
  her: ["for-her", "charcuterie gifts for her"],
  client: ["client-gifts", "corporate gifts for clients"],
  luxury: ["luxury", "luxury charcuterie gifts"],
  ship: ["ship-well", "meat and cheese gifts that ship without ice"],
  teacher: ["teacher-coworker", "teacher and coworker gifts"],
  everything: ["has-everything", "gifts for someone who has everything"],
  santa: ["secret-santa", "Secret Santa gifts"],
  hanukkah: ["hanukkah", "Hanukkah gifts for foodies"],
  wineadvent: ["wine-advent-calendars", "wine advent calendars"],
  engraved: ["personalized-boards", "personalized charcuterie boards"],
  lastmin: ["last-minute", "last-minute charcuterie gifts"],
  u100: ["under-100", "gifts under $100"],
  couples: ["couples", "gifts for couples"],
  valentine: ["valentines-day", "Valentine's Day charcuterie gifts"],
  galentine: ["galentines-day", "Galentine's Day gifts"],
  birthday: ["birthday", "birthday gifts for charcuterie lovers"],
  wedding: ["wedding", "wedding gifts for food lovers"],
  thanks: ["thank-you", "thank-you food gifts"],
  mom: ["mothers-day", "Mother's Day charcuterie gifts"],
  dad: ["fathers-day", "Father's Day charcuterie gifts"],
  sympathy: ["sympathy", "sympathy food gifts"],
  getwell: ["get-well", "get-well food gifts"],
  inlaws: ["in-laws", "gifts for in-laws and parents"],
  clubs: ["subscription-gifts", "charcuterie and cheese club gifts"]
};

// source page -> [lead-in, gift keys]
const MAP = {
  "/holidays/christmas/": ["Christmas shopping too? See our", ["cheese", "inlaws", "couples", "u25", "u50", "u100", "stocking", "santa", "elephant", "lastmin"]],
  "/holidays/thanksgiving/": ["Going as a guest? Bring one of our", ["hostess", "u25"]],
  "/holidays/hanukkah/": ["Shopping for the holiday? See our", ["hanukkah"]],
  "/holidays/valentines-day/": ["Giving a gift too? See our", ["her", "him"]],
  "/holidays/mothers-day/": ["For the gift itself, see our", ["mom", "her"]],
  "/boards/keto-low-carb/": ["Shopping for a keto friend? See our", ["keto"]],
  "/boards/keto-charcuterie-board/": ["Shopping for a keto friend? See our", ["keto"]],
  "/blog/best-cheese-crisps/": ["Giving them as a gift? See our", ["keto", "teacher"]],
  "/blog/best-vegan-cheese/": ["Giving it as a gift? See our", ["vegan"]],
  "/dietary/vegan/": ["Shopping for a vegan friend? See our", ["vegan"]],
  "/boards/plant-based/": ["Shopping for a plant-based friend? See our", ["vegan"]],
  "/blog/best-wine-for-charcuterie-board/": ["Giving a bottle? See our", ["wine", "wineadvent"]],
  "/blog/wine-and-charcuterie-board/": ["Giving it as a gift? See our", ["wine"]],
  "/pairings/wine/": ["Shopping for a wine lover? See our", ["wine", "wineadvent"]],
  "/blog/best-port-wine/": ["Giving port as a gift? See our", ["wine", "luxury"]],
  "/blog/cheese-advent-calendar-australia-canada/": ["Want the wine version? See our", ["wineadvent"]],
  "/printables/diy-cheese-advent-calendar-kit/": ["Want the wine version? See our", ["wineadvent"]],
  "/blog/best-caviar/": ["Giving caviar? See our", ["luxury", "everything"]],
  "/blog/best-truffle-honey/": ["Giving it as a gift? See our", ["luxury", "hostess"]],
  "/blog/best-chocolate-gift-boxes/": ["More gift ideas:", ["luxury", "her", "everything"]],
  "/blog/best-tinned-fish/": ["Giving tins as a gift? See our", ["luxury"]],
  "/blog/best-marrons-glaces/": ["More gift ideas:", ["luxury", "everything"]],
  "/boards/luxury-charcuterie-board/": ["Giving it as a gift? See our", ["luxury"]],
  "/blog/best-meat-sticks/": ["Giving them as a gift? See our", ["him"]],
  "/blog/best-beef-jerky/": ["Giving it as a gift? See our", ["him"]],
  "/blog/best-summer-sausage/": ["Mailing it as a gift? See our", ["ship", "him", "inlaws"]],
  "/blog/whiskey-and-cheese-pairing/": ["Giving it as a gift? See our", ["him"]],
  "/boards/meat-lovers-charcuterie-board/": ["Shopping for a meat lover? See our", ["him"]],
  "/blog/best-meat-slicer/": ["Giving a slicer? See our", ["him", "u50"]],
  "/blog/best-hot-honey/": ["Giving it as a gift? See our", ["her", "teacher"]],
  "/blog/best-peppermint-bark/": ["More small gifts:", ["stocking", "teacher"]],
  "/blog/best-toffee/": ["More small gifts:", ["stocking", "teacher"]],
  "/blog/best-shortbread/": ["More small gifts:", ["teacher", "stocking"]],
  "/blog/best-store-bought-christmas-cookies/": ["More small gifts:", ["teacher", "santa"]],
  "/blog/best-hot-cocoa-mix/": ["More small gifts:", ["stocking", "teacher"]],
  "/boards/office-party-charcuterie-board/": ["Office gift exchange too? See our", ["santa", "elephant", "client"]],
  "/blog/best-charcuterie-gift-boxes/": ["Sending to clients? See our", ["client", "ship"]],
  "/printables/charcuterie-business-starter-kit/": ["Selling to companies? See what they buy:", ["client"]],
  "/blog/best-charcuterie-boards/": ["Giving a board? See our", ["house", "engraved", "u50"]],
  "/blog/best-charcuterie-board-accessories/": ["Giving it as a gift? See our", ["house", "elephant", "u50"]],
  "/blog/amazon-charcuterie-board-sets-reviewed/": ["Giving a set? See our", ["house", "u50"]],
  "/blog/best-cheese-knife-sets/": ["Giving a set? See our", ["u50", "elephant", "house"]],
  "/blog/charcuterie-board-sizes/": ["Buying a board as a gift? See our", ["engraved", "house"]],
  "/blog/how-to-transport-charcuterie-board/": ["Mailing food as a gift? See our", ["ship"]],
  "/blog/charcuterie-gift-basket/": ["Mailing it? See our", ["ship", "lastmin"]],
  "/blog/unique-charcuterie-books/": ["Giving a book? See", ["books"]],
  // 14 Nov 2026. /gifts/charcuterie-books/ and /blog/unique-charcuterie-books/
  // were splitting "charcuterie books" (30 impressions, positions 12.6 and 10.9,
  // neither on page 1). The gift guide is the better answer for that query --
  // 10 books including three by other authors, against the post's 7, all ours --
  // but it had 3 links in from outside /gifts/ against the post's 9. These four
  // book pages are where a reader is already holding a book, so they point at it.
  "/books/boards-for-two/": ["Giving it as a gift? See", ["books", "couples"]],
  "/books/keto-charcuterie-boards/": ["Giving it as a gift? See", ["books", "keto"]],
  "/books/plant-based-charcuterie-boards/": ["Giving it as a gift? See", ["books", "vegan"]],
  "/blog/how-to-make-charcuterie-board/": ["Giving a book of boards? See", ["books"]],
  "/blog/charcuterie-board-ideas/": ["Giving a book of boards? See", ["books"]],
  "/blog/best-cheese-of-the-month-clubs/": ["Giving a club? See our", ["clubs", "luxury", "her"]],
  // 29 Nov 2026: the Christmas push. The pages with the most clicks in the
  // Nov 21-27 rankings check, where a reader could be shopping for someone.
  "/blog/best-brie-brands/": ["Giving cheese this Christmas? See our", ["cheese", "u25", "inlaws"]],
  "/blog/best-fig-jam/": ["Giving a jar? See our", ["stocking", "teacher", "u25"]],
  "/blog/best-salami-brands/": ["Giving salami? See our", ["clubs", "him", "ship"]],
  "/blog/best-prosciutto-brands/": ["Shopping for a food lover? See our", ["cheese", "u50", "couples"]],
  "/blog/best-mulled-wine/": ["Bringing a bottle? See our", ["hostess", "wine", "inlaws"]],
  "/blog/cheese-advent-calendars-2026/": ["Calendar sold out? See our", ["clubs", "cheese", "lastmin"]],
  "/blog/cheese-advent-calendar-uk/": ["More cheese gift ideas:", ["cheese", "clubs"]],
  "/blog/baked-brie-recipe/": ["Bringing it as a host gift? See our", ["hostess", "u25"]],
  "/blog/how-much-charcuterie-per-person/": ["Giving a board this Christmas? See our", ["u50", "u100", "couples"]],
  "/blog/make-charcuterie-board-night-before/": ["Hosting the family? See our", ["inlaws", "hostess"]],
  "/blog/how-to-cut-cheese-charcuterie-board/": ["Giving cheese tools? See our", ["u50", "cheese"]],
  "/blog/best-honey-for-cheese/": ["Giving honey? See our", ["stocking", "teacher", "couples"]],
  "/blog/best-marcona-almonds/": ["Giving a small gift? See our", ["stocking", "teacher"]],
  "/blog/best-olives-for-charcuterie/": ["Giving a small gift? See our", ["stocking", "u25"]],
  "/blog/best-dark-chocolate/": ["Giving chocolate? See our", ["couples", "her", "stocking"]],
  "/boards/date-night-board-for-two/": ["Giving a night in? See our", ["couples"]]
};

// Sprint 1 of the gift hub audit (30 Nov 2026): Hanukkah, under $100, client
// gifts and keto had only 3 to 5 links from outside the gift section. These
// lines add 8 to 10 more each. A source already in MAP gets the keys appended.
const EXTRA = {
  "/holidays/": ["Shopping for a holiday? See our", ["hanukkah"]],
  "/blog/holiday-board/": ["Bringing a gift too? See our", ["hanukkah"]],
  "/blog/winter-charcuterie-board/": ["Giving a winter gift? See our", ["hanukkah"]],
  "/boards/seasonal-holiday/": ["Shopping for the holidays? See our", ["hanukkah"]],
  "/boards/holiday-entertaining-board/": ["Shopping for the holidays? See our", ["hanukkah"]],
  "/boards/plant-based-holiday-board/": ["Shopping for the holidays? See our", ["hanukkah"]],
  "/printables/holiday-hosting-pack/": ["Shopping for the holidays? See our", ["hanukkah"]],
  "/blog/costco-holiday-charcuterie/": ["Shopping for gifts too? See our", ["hanukkah"]],
  "/blog/trader-joes-holiday-charcuterie-items/": ["Shopping for gifts too? See our", ["hanukkah"]],
  "/boards/keto-christmas-charcuterie-board/": ["Shopping for a keto friend? See our", ["keto"]],
  "/boards/keto-starter-board/": ["Shopping for a keto friend? See our", ["keto"]],
  "/boards/budget-keto-charcuterie-board/": ["Shopping for a keto friend? See our", ["keto"]],
  "/boards/keto-thanksgiving-charcuterie-board/": ["Shopping for a keto friend? See our", ["keto"]],
  "/boards/keto-date-night-board/": ["Shopping for a keto friend? See our", ["keto"]],
  "/boards/keto-wine-night-board/": ["Shopping for a keto friend? See our", ["keto"]],
  "/boards/dairy-free-keto-board/": ["Shopping for a keto friend? See our", ["keto"]],
  "/boards/keto-snack-plate-for-two/": ["Shopping for a keto friend? See our", ["keto"]],
  "/boards/15-minute-keto-board/": ["Shopping for a keto friend? See our", ["keto"]],
  "/blog/how-to-start-a-charcuterie-business/": ["Selling to companies? See what they buy:", ["client"]],
  "/blog/grazing-table/": ["Catering a work event? See our", ["client"]],
  "/printables/grazing-table-planner/": ["Catering a work event? See our", ["client"]],
  "/blog/best-charcuterie-gift-baskets-amazon/": ["Shopping by budget? See our", ["u100", "client"]],
  "/boards/classic-budget-luxury/": ["Giving a gift instead? See our", ["u100"]],
  "/blog/charcuterie-gift-basket/": ["", ["u100", "client"]],
  "/blog/best-chocolate-gift-boxes/": ["", ["u100", "client"]],
  "/blog/best-cheese-of-the-month-clubs/": ["", ["u100", "client"]],
  "/blog/best-summer-sausage/": ["", ["client"]],
  "/blog/best-cheese-knife-sets/": ["", ["u100"]],
  "/blog/best-charcuterie-boards/": ["", ["u100"]],
  "/boards/luxury-charcuterie-board/": ["", ["u100"]],
  "/blog/best-charcuterie-board-accessories/": ["", ["u100"]],
  "/blog/best-salami-brands/": ["", ["u100"]]
};
// 1 Dec 2026: lines for the Valentine's, Galentine's and birthday guides.
Object.assign(EXTRA, {
  "/holidays/valentines-day/": ["Giving a gift too? See our", ["valentine", "galentine", "couples"]],
  "/boards/valentines-day-charcuterie-board/": ["Giving a gift too? See our", ["valentine", "galentine"]],
  "/boards/valentines-day-board-for-two/": ["Giving a gift too? See our", ["valentine", "couples"]],
  "/boards/birthday-board-for-two/": ["Giving a birthday gift? See our", ["birthday"]],
  "/boards/50th-birthday-charcuterie-board/": ["Giving a birthday gift? See our", ["birthday"]],
  "/blog/charcuterie-board-birthday/": ["Giving a birthday gift? See our", ["birthday"]],
  "/books/boards-for-two/": ["", ["valentine"]]
});
// 21 Dec 2026: lines for the wedding, thank-you, Mother's Day, Father's Day, sympathy and get-well guides.
const add = (src, lead, keys) => { if (EXTRA[src]) EXTRA[src][1].push(...keys); else EXTRA[src] = [lead, keys]; };
add("/blog/wedding-charcuterie-grazing-table/", "Giving a wedding gift? See our", ["wedding"]);
add("/boards/wedding-shower-charcuterie-board/", "Giving a wedding gift? See our", ["wedding", "couples"]);
add("/boards/anniversary-charcuterie-board/", "Giving a gift too? See our", ["couples", "wedding"]);
add("/boards/brunch-charcuterie-board/", "Making it for Mom? See our", ["mom"]);
add("/boards/meat-lovers-charcuterie-board/", "", ["dad"]);
add("/blog/best-meat-sticks/", "", ["dad"]);
add("/blog/best-beef-jerky/", "", ["dad"]);
add("/blog/best-summer-sausage/", "", ["dad", "thanks"]);
add("/blog/whiskey-and-cheese-pairing/", "", ["dad"]);
add("/blog/best-honey-for-cheese/", "", ["mom", "thanks"]);
add("/blog/best-fig-jam/", "", ["thanks"]);
add("/blog/best-dark-chocolate/", "", ["getwell"]);
add("/blog/best-charcuterie-gift-boxes/", "", ["thanks", "sympathy"]);
add("/blog/pregnancy-safe-charcuterie-board/", "Sending food to someone who's unwell? See our", ["getwell"]);
add("/blog/charcuterie-gift-basket/", "", ["thanks", "getwell"]);
for (const [src, [lead, keys]] of Object.entries(EXTRA)) {
  if (MAP[src]) MAP[src][1] = [...MAP[src][1], ...keys.filter((k) => !MAP[src][1].includes(k))];
  else if (lead) MAP[src] = [lead, keys];
  else MAP[src] = ["Shopping for a gift? See our", keys];
}

// 1 Dec 2026 (gift hub audit v2, step 4): the four blog gift posts own the
// broad gift searches (gift basket, gift boxes, Amazon baskets, cheese clubs).
// Each gets a "Gift guides for this" box pointing down to the narrower guides,
// and each guide points back up to its post (gifts.mjs GIFT_OWNER).
const POST_BOX = {
  "/blog/charcuterie-gift-basket/": [["hostess", "a basket to bring to a party"], ["inlaws", "a safe, classic basket"], ["keto", "a low-carb basket"], ["vegan", "a plant-based basket"], ["wine", "a wine-night basket"], ["u50", "basket fillers under $50"], ["u100", "a $50 to $100 basket"], ["ship", "what survives the mail"], ["thanks", "small thank-you gifts"]],
  "/blog/best-charcuterie-gift-boxes/": [["luxury", "boxes over $100"], ["client", "boxes for clients and teams"], ["inlaws", "a box for the in-laws"], ["him", "a meat lover's box"], ["u100", "boxes from $50 to $100"], ["ship", "boxes that ship without ice"], ["lastmin", "if it's too late to ship"], ["clubs", "a box every month"], ["thanks", "a thank-you box"], ["sympathy", "a box for a grieving family"]],
  "/blog/best-charcuterie-gift-baskets-amazon/": [["u25", "under $25"], ["u50", "under $50"], ["u100", "$50 to $100"], ["him", "for him"], ["her", "for her"], ["keto", "for a keto friend"], ["ship", "baskets that ship well"], ["lastmin", "last-minute options"]],
  "/blog/best-cheese-of-the-month-clubs/": [["clubs", "every meat, cheese and food club"], ["cheese", "one-time gifts for cheese lovers"], ["her", "for her"], ["everything", "for someone who has everything"], ["luxury", "a bigger splurge"], ["wine", "for a wine and cheese lover"], ["lastmin", "how to give a club on Christmas morning"]]
};

async function injectPostBoxes(dist) {
  let n = 0;
  for (const [src, rows] of Object.entries(POST_BOX)) {
    const file = join(dist, src, "index.html");
    if (!existsSync(file)) continue;
    let html = await readFile(file, "utf8");
    if (html.includes('class="gift-box"')) continue;
    const start = html.indexOf("<main"), end = html.lastIndexOf("</main>");
    if (start < 0 || end < 0) continue;
    const main = html.slice(start, end);
    const items = rows.filter(([k]) => G[k] && existsSync(join(dist, "gifts", G[k][0], "index.html")))
      .map(([k, why]) => `<li><a href="/gifts/${G[k][0]}/">${G[k][1].charAt(0).toUpperCase() + G[k][1].slice(1)}</a>: ${why}</li>`);
    if (!items.length) continue;
    const block = `<aside class="gift-box" aria-label="Gift guides for this"><h2>Gift guides for this</h2><p>Narrower guides with ranked picks, prices and order-by dates:</p><ul>${items.join("")}</ul><p><a href="/gifts/">All gift guides</a></p></aside>\n`;
    const faq = main.search(/<h2[^>]*(id="[^"]*(faq|questions)[^"]*"|>[^<]*(FAQ|[Qq]uestions))/);
    const at = faq >= 0 ? start + faq : end;
    html = html.slice(0, at) + block + html.slice(at);
    await writeFile(file, html);
    n++;
  }
  return n;
}

export async function injectGiftLinks(dist) {
  let lines = 0;
  const missing = [];
  for (const [src, [lead, keys]] of Object.entries(MAP)) {
    const file = join(dist, src, "index.html");
    if (!existsSync(file)) { missing.push(src); continue; }
    let html = await readFile(file, "utf8");
    const start = html.indexOf("<main"), end = html.lastIndexOf("</main>");
    if (start < 0 || end < 0) { missing.push(src); continue; }
    const main = html.slice(start, end);
    const picks = keys.map((k) => G[k]).filter(([slug]) => !main.includes(`href="/gifts/${slug}/"`) && existsSync(join(dist, "gifts", slug, "index.html")));
    if (!picks.length) continue;
    const links = picks.map(([slug, text]) => `<a href="/gifts/${slug}/">${text}</a>`);
    const list = links.length > 1 ? `${links.slice(0, -1).join(", ")} and ${links[links.length - 1]}` : links[0];
    const line = `<p class="gift-line">${lead} ${list}.</p>\n`;
    // above the FAQ heading if there is one, else at the end of the main column
    const faq = main.search(/<h2[^>]*(id="[^"]*(faq|questions)[^"]*"|>[^<]*(FAQ|[Qq]uestions))/);
    const at = faq >= 0 ? start + faq : end;
    html = html.slice(0, at) + line + html.slice(at);
    await writeFile(file, html);
    lines++;
  }
  const boxes = await injectPostBoxes(dist);
  return { lines, missing, boxes };
}
