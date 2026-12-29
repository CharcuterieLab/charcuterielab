// Gift guide section (11 Oct 2026). Plan: claude/gift-guide-plan-2026-10-11.md
//   /gifts/                         hub: top pick, book matcher, gift sets, guides
//   /gifts/charcuterie-books/       best charcuterie books to give
//   /gifts/under-25/                charcuterie gifts under $25
//   /gifts/hostess-gifts/           hostess gifts for the board-loving host
//   /gifts/cheese-lovers/           gifts for cheese lovers
//
// Sales rule for this section only: the PAPERBACK is the main button and the
// ebook is the secondary "instant digital gift". A gift buyer wants something
// to wrap. Books without a live paperback fall back to the ebook button and
// switch automatically once paperbackUrl is filled in boards.mjs.
//
// Third-party products link to an Amazon search (no invented ASINs). When an
// Associates account exists, set AMAZON_TAG and every Amazon link, including
// our own paperbacks, carries it.
//
// Prices for other people's products are typical ranges, not live prices.
// Recheck them in mid-November (PRICES_CHECKED below).

export { AMAZON_TAG } from "./affiliate.mjs";
import { AMAZON_TAG } from "./affiliate.mjs";
import { occasionGuides, SKIP_IF } from "./gift-occasions.mjs";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// 9 Nov 2026: a photo at the top of every gift guide. A guide-specific photo
// dropped at public/images/gifts/<slug>.(webp|jpg|png) wins; otherwise the
// guide's hub-card image is used.
const GIFT_IMG_DIR = fileURLToPath(new URL("../public/images/gifts/", import.meta.url));
function guidePhoto(g) {
  for (const ext of ["webp", "jpg", "png"]) if (existsSync(GIFT_IMG_DIR + `${g.slug}.${ext}`)) return `/images/gifts/${g.slug}.${ext}`;
  return g.image;
}
const PRICES_CHECKED = "October 2026";

export const GIFT_PATHS = ["/gifts/", "/gifts/charcuterie-books/", "/gifts/under-25/", "/gifts/hostess-gifts/", "/gifts/cheese-lovers/", "/gifts/stocking-stuffers/", "/gifts/white-elephant/", "/gifts/wine-and-cheese-lovers/", "/gifts/keto-gifts/", "/gifts/vegan-foodie-gifts/", "/gifts/housewarming/", "/gifts/for-him/", "/gifts/client-gifts/", "/gifts/luxury/", "/gifts/for-her/", "/gifts/ship-well/", "/gifts/under-50/", "/gifts/teacher-coworker/", "/gifts/has-everything/", "/gifts/secret-santa/", "/gifts/hanukkah/", "/gifts/wine-advent-calendars/", "/gifts/personalized-boards/", "/gifts/last-minute/", "/gifts/under-100/", "/gifts/couples/", "/gifts/in-laws/", "/gifts/subscription-gifts/", "/gifts/valentines-day/", "/gifts/galentines-day/", "/gifts/birthday/", "/gifts/wedding/", "/gifts/thank-you/", "/gifts/mothers-day/", "/gifts/fathers-day/", "/gifts/sympathy/", "/gifts/get-well/"];

// Seasonal: "Gifts" sits in the top menu from Nov 1 to Dec 25 (build date).
// 20 Dec 2026: the Gift Guide stays in the menu through Valentine's Day, so the
// Valentine's, Galentine's and birthday guides are one click away after Christmas.
export function giftsInNav(d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  return m === 10 || m === 11 || m === 0 || (m === 1 && day <= 14);
}

// Gift season by build date (20 Dec 2026). The Christmas blocks (order-by dates,
// shipping strips, deadline FAQs) are built only from Oct 1 to Dec 25. From Dec 26
// to Feb 14 the hub leads with Valentine's, Galentine's and birthday gifts; after
// that, with year-round guides. A small script on every gift page also hides the
// Christmas-only blocks from Dec 26 on the visitor's clock, so a page built before
// Christmas is still right until the next deploy.
// Preview another day: GIFT_TODAY=2026-12-26 node scripts/build.mjs
const GIFT_DAY = /^\d{4}-\d{2}-\d{2}$/.test(process.env.GIFT_TODAY || "") ? process.env.GIFT_TODAY : new Date().toISOString().slice(0, 10);
const GIFT_MD = GIFT_DAY.slice(5);
const XMAS_SEASON = GIFT_MD >= "10-01" && GIFT_MD <= "12-25";
const VDAY_SEASON = !XMAS_SEASON && (GIFT_MD >= "12-26" || GIFT_MD <= "02-14");
// 21 Dec 2026: Mother's Day leads from Feb 15 to May 9, Father's Day from May 10 to June 20.
const MOM_SEASON = GIFT_MD >= "02-15" && GIFT_MD <= "05-09";
const DAD_SEASON = GIFT_MD >= "05-10" && GIFT_MD <= "06-20";
const DEADLINE_Q = /Christmas 2026|\b(last day|when should I order|when is the last day)\b.*\bChristmas\b/i;
const seasonFaq = (faq) => (XMAS_SEASON ? faq : faq.filter(([q]) => !DEADLINE_Q.test(q)));
// Guides written for one holiday get a note pointing on once it has passed.
const HOLIDAY_ONLY = { "last-minute": "Christmas", "stocking-stuffers": "Christmas", "secret-santa": "Christmas", "white-elephant": "Christmas", "wine-advent-calendars": "Christmas", hanukkah: "Hanukkah" };
const NEXT_GIFTS = () => (VDAY_SEASON || XMAS_SEASON
  ? [["Valentine's Day gifts", "/gifts/valentines-day/"], ["Galentine's Day gifts", "/gifts/galentines-day/"], ["Birthday gifts", "/gifts/birthday/"]]
  : MOM_SEASON ? [["Mother's Day gifts", "/gifts/mothers-day/"], ["Wedding gifts", "/gifts/wedding/"], ["Birthday gifts", "/gifts/birthday/"]]
  : DAD_SEASON ? [["Father's Day gifts", "/gifts/fathers-day/"], ["Wedding gifts", "/gifts/wedding/"], ["Birthday gifts", "/gifts/birthday/"]]
  : [["Birthday gifts", "/gifts/birthday/"], ["Housewarming gifts", "/gifts/housewarming/"], ["Thank-you gifts", "/gifts/thank-you/"]]);
// Client side: data-xmas-only blocks hide and data-after-xmas blocks show from Dec 26 to Sep 30.
const SEASON_JS = `<script>(function(){try{var t=new Date(),m=t.getMonth(),d=t.getDate(),off=(m===11&&d>=26)||m<9;if(!off)return;document.querySelectorAll("[data-xmas-only]").forEach(function(e){e.hidden=true});document.querySelectorAll("[data-after-xmas]").forEach(function(e){e.hidden=false})}catch(x){}})();</script>`;

const amz = (u) => (AMAZON_TAG && /amazon\.com/.test(u) ? `${u}${u.includes("?") ? "&" : "?"}tag=${AMAZON_TAG}` : u);
const search = (q) => amz(`https://www.amazon.com/s?k=${encodeURIComponent(q).replace(/'/g, "%27")}`);
// Exact product page when the item has an ASIN (Associates only pays on the linked product).
const buyUrl = (it) => (it.asin ? amz(`https://www.amazon.com/dp/${it.asin}`) : search(it.q));

// ---------------------------------------------------------------- products
// Reusable third-party picks. price = typical range in USD.
const ITEMS = {
  knives3: { asin: "B07W6KG3ZV", name: "A 3-piece cheese knife set", price: [9, 15], q: "3 piece cheese knife set", note: "One soft-cheese knife, one spreader, one pointed knife for hard cheese. That covers every cheese on a board.", guide: ["Best cheese knife sets", "/blog/best-cheese-knife-sets/"] },
  boska: { asin: "B07B5JLMT8", name: "Boska Monaco+ cheese knife set", price: [50, 65], q: "Boska Monaco cheese knife set", note: "Dutch cheese-tool maker Boska's step-up set: a brie knife, a cheese knife and a Parmesan knife in satin-finish stainless steel.", guide: ["Best cheese knife sets", "/blog/best-cheese-knife-sets/"] },
  plane: { asin: "B0F38K8RS1", name: "A Norwegian cheese plane", price: [7, 18], q: "cheese plane slicer", note: "Shaves paper-thin slices of Gouda, Jarlsberg or Gruyère. Cheap, useful every day, and most people don't own one." },
  figSpread: { asin: "B00AOP0V82", name: "Dalmatia Original Fig Spread", price: [8, 12], q: "Dalmatia fig spread", note: "Our top-ranked fig jam: thick, seedy and not too sweet.", guide: ["Best fig jam, ranked", "/blog/best-fig-jam/"] },
  hotHoney: { asin: "B085B1YZ8Q", name: "A jar of hot honey", price: [9, 13], q: "hot honey", note: "Chili-infused honey for salami, pizza, fried chicken and sharp cheddar.", guide: ["Best hot honey, ranked", "/blog/best-hot-honey/"] },
  honeycomb: { asin: "B082XK9RQF", name: "A boxed honeycomb", price: [10, 20], q: "honeycomb comb honey", note: "The single prettiest thing you can put on a board. Pairs with blue cheese and aged cheddar.", guide: ["Best honey for cheese", "/blog/best-honey-for-cheese/"] },
  marcona: { asin: "B07VRZ8TK3", name: "Mitica Marcona almonds", price: [8, 12], q: "marcona almonds", note: "Spain's rounder, softer, butterier almond, fried in olive oil and salted.", guide: ["Best Marcona almonds", "/blog/best-marcona-almonds/"] },
  mustard: { asin: "B000SR5VOU", name: "A whole-grain mustard", price: [4, 9], q: "whole grain mustard", note: "The condiment hosts forget. It's what makes salami and cheddar taste finished.", guide: ["Best mustard for charcuterie", "/blog/best-mustard-for-charcuterie/"] },
  markers: { asin: "B0BGPRVXKX", name: "Slate cheese markers with slate pencils", price: [8, 12], q: "slate cheese markers chalk", note: "Little slate flags to label each cheese, so guests stop asking what everything is." },
  picks: { asin: "B08QCDZVCX", name: "Bamboo cocktail picks", price: [6, 10], q: "bamboo cocktail picks", note: "For olives, salami folds and cheese cubes. A host runs out of these at every party." },
  ramekins: { asin: "B0D53YPCWC", name: "A set of small dip cups", price: [8, 14], q: "small ramekins dip bowls set", note: "Jam, mustard, olives and nuts need small bowls, and most kitchens have two at most." },
  storage: { asin: "B00BEDW76W", name: "Formaticum cheese storage bags", price: [15, 20], q: "Formaticum cheese storage bags", note: "Two-ply cheese paper bags that let cheese breathe without drying out. Cheese shops use the same paper.", guide: ["How to store cheese", "/blog/cheese-storage/"] },
  acacia: { asin: "B09TW7151H", name: "An acacia wood serving board", price: [15, 25], q: "acacia wood charcuterie board", note: "Dense, affordable hardwood with a warm grain. Look for 16 inches or longer.", guide: ["Best charcuterie boards to buy", "/blog/best-charcuterie-boards/"] },
  slate: { asin: "B09D77M6SZ", name: "Two slate cheese boards with chalk", price: [25, 32], q: "slate cheese board with chalk", note: "Black slate makes every cheese and meat stand out, and you can write the names right on it.", guide: ["Best charcuterie boards to buy", "/blog/best-charcuterie-boards/"] },
  dome: { asin: "B0DCYL6893", name: "A glass cheese dome", price: [22, 30], q: "glass cheese dome with board", note: "Keeps a cut wedge covered on the counter while it comes to room temperature." },
  club: { name: "A cheese-of-the-month club", price: null, tier: "$$$$", href: "/blog/best-cheese-of-the-month-clubs/", hrefLabel: "See our ranked clubs", note: "Murray's Cheese and several other shops ship a monthly box of cheeses picked by a cheesemonger. Check each club's plans for current prices." },
  kit: { asin: "B07SC4LBZM", name: "A beginner mozzarella and ricotta kit", price: [25, 32], q: "mozzarella cheese making kit", note: "Fresh mozzarella in about an hour from a gallon of milk. A fun first step for a cheese lover who cooks." },
  veganCheese: { asin: "B0DS2VX15C", name: "Boursin Dairy-Free Garlic & Herbs", price: [15, 20], q: "Boursin dairy free garlic herbs", note: "Our top-ranked vegan cheese for a board: spreadable, garlicky and close to the original.", guide: ["Best vegan cheese, ranked", "/blog/best-vegan-cheese/"] },
  olives: { asin: "B07NV7D17M", name: "Mezzetta Castelvetrano olives", price: [12, 16], q: "Mezzetta Castelvetrano olives", note: "Our top-ranked olive: bright green, buttery and mild enough for people who say they don't like olives.", guide: ["Best olives, ranked", "/blog/best-olives-for-charcuterie/"] },
  chocolate: { asin: "B087K17C7Q", name: "Tony's Chocolonely Dark Chocolate 70%", price: [14, 18], q: "Tony's Chocolonely dark chocolate 70", note: "Our top-ranked dark chocolate for a board. Break it into shards next to the blue cheese.", guide: ["Best dark chocolate, ranked", "/blog/best-dark-chocolate/"] },
  cheeseCrisps: { asin: "B0D14Y8TWK", name: "Mrs. Cubbison's Parmesan cheese crisps (4-pack)", price: [10, 14], q: "parmesan cheese crisps", note: "Crunchy crisps made from nothing but baked cheese. The keto stand-in for crackers." },
  porkRinds: { asin: "B08WKZ3MLR", name: "A 6-pack of pork rinds", price: [10, 15], q: "pork rinds", note: "Zero-carb crunch for dips and soft cheese, and better than people expect." },
  salami: { asin: "B01MYXAWVD", name: "A whole dry salami", price: [12, 16], q: "whole dry salami", note: "Whole and unopened, a dry salami keeps about 6 weeks in the pantry (USDA). A gift that waits for the next party.", guide: ["Best salami, ranked", "/blog/best-salami-brands/"] },
  aerator: { asin: "B07DSX9RSP", name: "A handheld wine aerator", price: [12, 18], q: "handheld wine aerator pourer", note: "Pours young red wine through a stream of air, which softens harsh tannins in seconds." },
  glasses: { asin: "B08GKNR1QL", name: "A pair of all-purpose wine glasses", price: [12, 20], q: "all purpose wine glasses set of 2", note: "One good tulip-shaped glass works for red, white and sparkling. Most people own mismatched ones." },
  honeyDipper: { asin: "B0CN2TXGJ7", name: "Wooden honey dippers (set of 4)", price: [5, 8], q: "wooden honey dipper", note: "The tiny tool that keeps honey off the board and on the cheese." },
  coasters: { asin: "B08R84RPYY", name: "Slate coasters", price: [15, 20], q: "slate coasters set", note: "They match a slate board and take a sweating glass without a ring." },
  wineGuide: { name: "Wine & Cheese Pairing Guide (printable)", price: [4, 4], href: "/printables/wine-cheese-pairing-guide/", note: "Our printable chart of which cheeses go with which wines. Print it, fold it into the card, done." },
  styling: { name: "Board Styling Playbook (printable)", price: [4, 4], href: "/printables/board-styling-playbook/", note: "Our printable guide to salami roses, cheese cuts and layout. Prints in minutes for a last-minute add-on." },
  // Added 19 Oct 2026 for /gifts/for-him/ and /gifts/client-gifts/. Sources are on the linked guides.
  wusthofPlane: { asin: "B08XK14FNK", name: "Wüsthof Gourmet cheese plane", price: [40, 50], q: "Wusthof Gourmet cheese plane", note: "Won America's Test Kitchen's test of nine cheese planes for clean, even slices every time. A tool he'll use on every block of cheddar.", guide: ["Best cheese slicers and planes", "/blog/best-cheese-slicers/"] },
  laguiole: { asin: "B01N3P0S37", name: "Laguiole by Jean Dubost 3-piece cheese set", price: [55, 70], q: "Jean Dubost Laguiole 3 piece cheese set", note: "A French cleaver, a fork-tipped knife and a spreader, boxed and ready to give. The set people leave out on the counter.", guide: ["Best cheese knife sets", "/blog/best-cheese-knife-sets/"] },
  glencairn: { asin: "B0747LBSVT", name: "A pair of Glencairn whisky glasses", price: [20, 30], q: "Glencairn whisky glass set of 2", note: "The Scottish tulip-shaped tasting glass, made to concentrate a whisky's aroma. Give it with a block of aged cheddar and our pairing guide.", guide: ["Whiskey and cheese pairing", "/blog/whiskey-and-cheese-pairing/"] },
  giftBox: { name: "A meat and cheese gift box", price: [30, 190], href: "/blog/best-charcuterie-gift-boxes/", hrefLabel: "See our ranked gift boxes", note: "We ranked ten. Our top pick is Harry & David's Ultimate Meat and Cheese box, about 5.5 lb of sausage, salami, cheese and crackers for about $110." },
  ctft: { asin: "B08HFLNS6T", name: "RoyalHouse bamboo cheese board and knife set", price: [20, 30], q: "RoyalHouse bamboo cheese board knife set", note: "A bamboo board with a slide-out drawer of four cheese knives. The same design NBC Select picked from CTFT, whose set now costs about $80.", guide: ["Best charcuterie boards to buy", "/blog/best-charcuterie-boards/"] },
  engraved: { name: "Mark & Graham engraved wood and marble cheese board", price: [45, 70], buy: ["See it at Mark & Graham", "https://www.markandgraham.com/"], note: "Acacia and marble, in two sizes, and it can be engraved with initials or a company name. An NBC Select reviewer said it feels heavy and good quality.", guide: ["Best charcuterie boards to buy", "/blog/best-charcuterie-boards/"] },
  harryDavid: { name: "Harry & David Ultimate Meat and Cheese Gift Box", price: [100, 120], buy: ["See it at Harry & David", "https://www.harryanddavid.com/"], note: "About 5.5 lb of sausage, salami, cheese and crackers from a name clients recognize. Our top-ranked gift box.", guide: ["Best charcuterie gift boxes", "/blog/best-charcuterie-gift-boxes/"] },
  boarderie: { name: "Boarderie ready-to-serve board", price: [129, 139], buy: ["See it at Boarderie", "https://www.boarderie.com/"], note: "Arrives already arranged on a wooden board, with free overnight shipping. Nothing to slice or plate, so it can go straight onto a conference table.", guide: ["Best charcuterie gift boxes", "/blog/best-charcuterie-gift-boxes/"] },
  // Added 9 Nov 2026 for the gap guides: our own printables and the advent calendar roundup (no Amazon links).
  advent: { name: "A cheese advent calendar", price: [30, 90], href: "/blog/cheese-advent-calendars-2026/", hrefLabel: "See this year's calendars", note: "Twelve to twenty-four small cheeses to open one a day in December. The popular ones sell out, so check which are still in stock before you buy." },
  cheesePack: { name: "Cheese Lover's Pack (printables)", price: [10, 10], href: "/printables/cheese-lovers-pack/", note: "Two cheese field guides, a pairing card deck and an all-cheese board plan in one download. Print it and tuck it in a card." },
  cardDeck: { name: "Pairing Card Deck (printable)", price: [5, 5], href: "/printables/pairing-card-deck/", note: "Print it, cut it out, and pull the cards for whatever is in the fridge. A small gift for anyone who builds boards." },
  softGuide: { name: "Soft Cheese Field Guide (printable)", price: [5, 5], href: "/printables/soft-cheese-field-guide/", note: "The ten soft cheeses at the store, from brie to burrata: what to buy, how long to leave each out and what goes with it." },
  diyAdvent: { name: "DIY Cheese Advent Calendar Kit (printable)", price: [4, 4], href: "/printables/diy-cheese-advent-calendar-kit/", note: "A 12- or 24-night plan with the cheese for each night, the shopping list and printable door numbers. Build your own calendar from the cheese counter." },
  // Added 9 Nov 2026 for /gifts/wine-advent-calendars/. Prices from each retailer's 2026 page, checked 9 Nov 2026.
  igtFood: { name: "In Good Taste Food Pairing Wine Advent Calendar", price: [115, 115], buy: ["See it at In Good Taste", "https://ingoodtaste.com/products/wine-advent-calendar"], note: "24 single-glass (187ml) bottles, each with a food to pair it with, so every night becomes a small board. Free shipping; an adult 21+ signs for it, and it doesn't ship to AK, AR, DE, HI, MS, RI or UT." },
  igtMixed: { name: "In Good Taste Wine Advent Calendar (Mixed)", price: [140, 165], buy: ["See it at In Good Taste", "https://ingoodtaste.com/products/wine-advent-calendar"], note: "Taste of Home's best overall: 24 single-glass bottles of red, white and rosé, $134.99 on offer against a $154.99 list when we checked on Dec 8, or $164.99 for the all-red or white-and-rosé versions. It has sold out six years running, so the popular mixed box is the first to go. Free shipping, 21+ signature, same state limits as above." },
  totalWineAdvent: { name: "Total Wine Wine Advent Calendar 2026", price: [50, 90], buy: ["See it at Total Wine", "https://www.totalwine.com/wine/gift-baskets-sets/gift-baskets/wine-advent-calendar-2026/p/2126275579"], note: "24 single-glass (187ml) bottles. On Dec 7 Total Wine had it at $49.99, down from $89.99, as a limited-quantity special. Taste of Home's best value, and many stores offer same-day pickup, so check your store's stock." },
  wsjAdvent: { name: "WSJ Wine Advent Calendar 2026", price: [160, 160], buy: ["See it at WSJ Wine", "https://www.wsjwine.com/advent"], note: "24 single-glass (187ml) bottles with no repeats, $159.99 with free shipping, arriving in 1 to 7 business days depending on the state. It sells out most years; when we checked on Dec 8 it was back in stock in limited numbers. An adult 21+ has to receive it." },
  murraysCard: { name: "Murray's Cheese digital gift card", price: [50, 450], priceLabel: "$50 to $450", instant: 1, buy: ["See it at Murray's", "https://www.murrayscheese.com/"], note: "Emailed in minutes, in steps of $50 from $50 to $450, so they pick their own cheeses, a club or a class. The fastest gift from a real cheese shop.", guide: ["Best cheese clubs, ranked", "/blog/best-cheese-of-the-month-clubs/"] },
  vinebox: { name: "Vinebox 12 Nights wine advent calendar", price: [139, 229], buy: ["See it at Vinebox", "https://vinebox.com/"], note: "Twelve 100ml glass vials of European wine for $139, or 24 for $229, with $5 shipping. Small pours, so it suits someone who wants to taste, not drink a glass a night." },
  laithwaites: { name: "Laithwaites 2026 wine advent calendar", price: [160, 160], buy: ["See it at Laithwaites", "https://www.laithwaites.com/advent"], note: "24 single-glass bottles in real glass, $159.99 with free shipping. An adult 21+ has to sign for it." },
  // Added 9 Nov 2026 for /gifts/personalized-boards/. Prices as listed 9 Nov 2026.
  mgSleigh: { name: "Mark & Graham wood sleigh cheese board", price: [46, 61], buy: ["See it at Mark & Graham", "https://www.markandgraham.com/shop/personalized-bar-entertaining/personalized-cheeseboards/"], note: "A wood board on little sleigh runners, about $46 plus $15 to laser-engrave a monogram or a short phrase." },
  mgOak: { name: "Mark & Graham oak cheese board and wine decanter set", price: [55, 68], buy: ["See it at Mark & Graham", "https://www.markandgraham.com/shop/personalized-bar-entertaining/personalized-cheeseboards/"], note: "An FSC-certified oak board with a glass decanter, about $43 on sale ($55 regular), plus $12.50 to engrave a monogram on the board." },
  ugRecipe: { name: "Uncommon Goods personalized family recipe board", price: [100, 100], buy: ["See it at Uncommon Goods", "https://www.uncommongoods.com/sets/personalized-charcuterie-board"], note: "A family recipe, in the original handwriting, engraved into the board. Rated 4.7 from 230 reviews. Use it for serving; keep it off cutting duty so the engraving lasts." },
  ugMap: { name: "Uncommon Goods custom map board", price: [55, 75], buy: ["See it at Uncommon Goods", "https://www.uncommongoods.com/sets/personalized-charcuterie-board"], note: "The street map around an address that matters (a first home, a wedding venue) engraved into the wood. Rated 4.9 from 107 reviews." },
  ugSwivel: { name: "Uncommon Goods personalized swivel cheese board", price: [55, 85], buy: ["See it at Uncommon Goods", "https://www.uncommongoods.com/sets/personalized-charcuterie-board"], note: "A compact board whose top swings aside to show a drawer of cheese knives underneath, engraved with a name or date." },
  ugMonogram: { name: "Uncommon Goods monogram cheese and crackers board", price: [43, 85], buy: ["See it at Uncommon Goods", "https://www.uncommongoods.com/sets/personalized-charcuterie-board"], note: "Their initial is carved into the board as a well, and the crackers nest inside it. On sale for $42.99 when we checked ($85 regular)." },
  swissColony: { asin: "B0CT2FX47Z", name: "Farmers Market meat and cheese gift box", price: [20, 25], q: "Swiss Colony sausage and cheese gift", note: "Beef summer sausage, Vermont sharp cheddar, crackers and mustard in one shelf-stable box, about $22: under the $25 limit, so it works for a long client list.", guide: ["Best charcuterie gift boxes", "/blog/best-charcuterie-gift-boxes/"] },
  // Added 29 Nov 2026 for /gifts/under-100/, /gifts/couples/, /gifts/in-laws/ and
  // /gifts/subscription-gifts/. Prices from each seller's own page or our ranked
  // guides, checked 29 Nov 2026.
  manCave: { asin: "B01KF7KFUW", name: "Wisconsin Cheese Company Ultimate Man Cave box", price: [80, 80], q: "Wisconsin Cheese Company Ultimate Man Cave", note: "A pound each of cheddar and pepper Jack, 3 lb of summer sausage and crackers, about $80. Real Wisconsin quantities for a big family or a hungry office.", guide: ["Best charcuterie gift boxes", "/blog/best-charcuterie-gift-boxes/"] },
  diBrunoAbb: { name: "Di Bruno Bros. Abbondanza gift box", price: [100, 100], buy: ["See it at Di Bruno Bros.", "https://dibruno.com/"], note: "A Philadelphia institution's mix of aged cheddar, salami, prosciutto-stuffed peppers, crostini, jam, candied nuts and dark chocolate, about $100.", guide: ["Best charcuterie gift boxes", "/blog/best-charcuterie-gift-boxes/"] },
  murraysClub: { name: "Murray's Cheese Explorer's Club", price: [70, 70], priceLabel: "About $70 a month", instant: 1, buy: ["See it at Murray's", "https://www.murrayscheese.com/cheese-clubs"], note: "Our top-ranked cheese club: cheeses picked by Murray's cheesemongers in New York, shipped free every month. Bought as a gift, the welcome letter carries your gift message, and you can print it or forward it on Christmas morning.", guide: ["Best cheese clubs, ranked", "/blog/best-cheese-of-the-month-clubs/"] },
  gourmetClub: { name: "The Gourmet Cheese of the Month Club", price: [46, 46], priceLabel: "From $45.95 a month", instant: 1, href: "/blog/best-cheese-of-the-month-clubs/", hrefLabel: "See our club ranking", note: "Our best-value cheese club: three farmhouse cheeses, about 1½ lb, every month.", guide: ["Best cheese clubs, ranked", "/blog/best-cheese-of-the-month-clubs/"] },
  zingCheese: { name: "Zingerman's Artisan Cheese Club (3 months)", price: [250, 250], priceLabel: "$250 for 3 months", instant: 1, buy: ["See it at Zingerman's", "https://zingermans.com/Product/artisan-cheese-club/G-CHE-3"], note: "A prepaid three-month cheese club from the Ann Arbor deli: one clear price, nothing to cancel later.", guide: ["Best cheese clubs, ranked", "/blog/best-cheese-of-the-month-clubs/"] },
  opSalami: { name: "Olympia Provisions Salami of the Month Club (6-month gift)", price: [105, 185], priceLabel: "$105 for 6 months, $185 for 12", instant: 1, buy: ["See it at Olympia Provisions", "https://www.olympiaprovisions.com/collections/gift-subscriptions"], note: "One salami a month, rotating through Oregon's first USDA-approved salumeria's European-style flavors, with a club-only salami every quarter. Comes with a printable gift note." },
  opCharcClub: { name: "Olympia Provisions Charcuterie Club (6-month gift)", price: [495, 495], priceLabel: "$495 for 6 months", instant: 1, buy: ["See it at Olympia Provisions", "https://www.olympiaprovisions.com/collections/gift-subscriptions"], note: "Every month: two salamis, a sausage and a jar of pickles, plus a curated cheese each quarter. The club for a household that entertains." },
  formaggioClub: { name: "Formaggio Kitchen Charcuterie Club", price: [85, 85], priceLabel: "$85 a month", instant: 1, buy: ["See it at Formaggio Kitchen", "https://www.formaggiokitchen.com/charcuterie-clublanding/"], note: "A monthly box of cured meats from the Cambridge, Massachusetts cheese shop, with free shipping. Give it month to month or prepay 3, 6 or 12 months." },
  igourmetClub: { name: "igourmet Butcher Block charcuterie subscription", price: [83, 89], priceLabel: "$83 to $89 a month", instant: 1, buy: ["See it at igourmet", "https://igourmet.com/pages/butcher-block-subscription"], note: "Regional cured meats with a tasting guide in every box and free shipping. Prepay 3, 6 or 12 months to give it as a gift; the longer plans cost less a month." },
  zingBacon: { name: "Zingerman's Bacon Club (3 months)", price: [130, 250], priceLabel: "$130 for 3 months, $250 for 6", instant: 1, buy: ["See it at Zingerman's", "https://www.zingermans.com/Product/bacon-club/G-BAC-3"], note: "A different small-batch bacon every month, starting with Nueske's Applewood Smoked and a pocket book of bacon, with free 2-day shipping." },
  zingExplorer: { name: "Zingerman's Food Explorer's Club", price: [140, 275], priceLabel: "$140 for 3 months, $275 for 6", instant: 1, buy: ["See it at Zingerman's", "https://zingermans.com/Product/the-food-explorers-club/G-EXP-6"], note: "A different pantry discovery every month from Zingerman's, for the food lover who'd rather taste something new than own another board." },
  diBrunoBig: { name: "Di Bruno Bros. Big Board Club (gift)", price: [450, 450], priceLabel: "About $450 prepaid", instant: 1, buy: ["See it at Di Bruno Bros.", "https://dibruno.com/products/monthly-big-board-club-welcome-gift"], note: "A ready-to-assemble board spread shipped month after month: the gift for the host who has everything." }
};

// Other authors' books (no affiliation). Honest one-liners.
const OTHER_BOOKS = {
  mullen: { asin: "0593157591", name: "That Cheese Plate Will Change Your Life", by: "Marissa Mullen", price: [14, 20], q: "That Cheese Plate Will Change Your Life Marissa Mullen", note: "A colorful, step-by-step styling book built on Mullen's \"Cheese by Numbers\" method. Great for someone who loves how boards look." },
  balslev: { asin: "1524878049", name: "Little Book of Charcuterie and Cheese", by: "Lynda Balslev", price: [7, 16], q: "Little Book of Charcuterie and Cheese Balslev", note: "A small hardback with pairing basics and simple board ideas. Fits in a stocking." },
  ruhlman: { asin: "0393240053", name: "Charcuterie: The Craft of Salting, Smoking, and Curing", by: "Michael Ruhlman and Brian Polcyn", price: [22, 30], q: "Charcuterie Craft of Salting Smoking Curing Ruhlman", note: "The classic on making your own bacon, sausage and cured meats. For the person who wants to cure, not just serve." }
};

// ---------------------------------------------------------------- guides
// pick: { book: key, best, why } | { item: key, best, why? } | { other: key, best }
const GUIDES = [
  {
    slug: "charcuterie-books",
    card: "The best charcuterie books to give",
    cardLine: "11 books, from a $10 stocking stuffer to the full reference",
    image: "/images/book-3d-mockup.webp",
    seoTitle: "Best Charcuterie Books 2026: 11 Gift Picks for Board Lovers",
    h1: "The best charcuterie books to give as a gift",
    kicker: "Gift guide · Books",
    description: "11 charcuterie and cheese board books to give, matched to the person: the host, the beginner, the cheese nerd, the vegan, the keto friend and the home curer, from a $10 stocking stuffer up.",
    quick: "Best overall: <strong>50 Boards, Built by Science</strong> ($25.99), 50 boards with shopping lists. Adventurous eater: <strong>Around the World in 16 Boards</strong> ($16.99). Wants to cure meat: <em>Charcuterie</em> by Ruhlman and Polcyn.",
    intro: "A board book is a gift that keeps paying off: the person gets the book, and you get invited to the boards. The best ones tell the reader exactly what to buy and how much, not just what a board looks like in a photo. We wrote eight of the books below, and we've put them where they genuinely fit. The other three are the outside books we'd point a friend to.",
    method: "We wrote the Charcuterie Lab books, so take our ranking of them with that in mind. The other books are researched picks; we have no connection to their authors or publishers.",
    picks: [
      { book: "main", best: "Best overall · the host or the beginner", why: "Fifty complete boards for every occasion, from a $25 budget board to a 30-person showstopper. Every board has the shopping list with amounts, the order to build it and a swap for every ingredient, so the person can make a board the night they open it." },
      { book: "impossible", best: "Best for the host who loves a showpiece", why: "Twenty-five shaped boards built to make guests ask \"How?\": a salami dragon, a giant octopus, a fondue volcano and a cake made of cheese. Each one has the trick that makes it work, a full shopping list for 12 to 15 and eight build steps. The paperback is the showiest book here to unwrap." },
      { book: "world", best: "Best for the adventurous eater", why: "Sixteen international boards, from a Bavarian beer-hall spread to a Korean BBQ board, each with a shopping list and a prep countdown. Under $17, which makes it the easiest add-on to a bottle of wine." },
      { book: "guide", best: "Best for the cheese nerd", why: "325 ingredients in one book: what each tastes like, what it pairs with and why, and how much to buy. The reference a serious board builder reaches for before a party." },
      { book: "plant", best: "Best for the vegan or vegetarian", why: "Fifteen boards with no meat and no dairy that still look like a full charcuterie spread, with the pairing science behind each one." },
      { book: "keto", best: "Best for the keto friend", why: "Twenty boards at 4 to 9 g net carbs per serving, with full macros from USDA data. Good timing for someone starting a January diet." },
      { book: "budget", best: "Best for the practical host", why: "Twenty-four boards built to a set price, from a $15 snack board for four to a $250 caviar board for ten, plus grazing tables for 20 to 100. Every board has a shopping list printed like a store receipt, so the person knows the total before they shop." },
      { book: "two", best: "Best for a couple", why: "Twenty-five boards sized for two, from a first date to New Year's Eve, each with a drink to pour. Lands well as a Valentine's gift too." },
      { other: "mullen", best: "Best for styling" },
      { other: "ruhlman", best: "Best for curing your own meat" },
      { other: "balslev", best: "Best stocking stuffer" }
    ],
    set: "starter",
    faq: [
      ["What is the best charcuterie book for a beginner?", "Pick a book that gives exact shopping lists and amounts, not just photos. 50 Boards, Built by Science gives every board a shopping list with quantities, a build order and swaps, which is what a beginner needs to make a first board without guessing."],
      ["Is a charcuterie book a good gift?", "Yes, for anyone who hosts, loves cheese or keeps saving board photos. Pair it with one small item, like a cheese knife set or a jar of fig spread, so they can start the first board right away."],
      ["Paperback or ebook as a gift?", "The paperback, if it can arrive in time: it wraps, it lies open on the counter, and it feels like a present. The ebook is the instant option when you're out of time, since the download link arrives by email in minutes."],
      ["What book should I get someone who wants to make their own salami?", "Charcuterie: The Craft of Salting, Smoking, and Curing by Michael Ruhlman and Brian Polcyn. It covers curing, smoking and sausage-making at home. Board books like ours are about buying and serving, not curing."],
      ["Do you have a charcuterie book for vegans?", "Yes: 15 Show-Stopping Plant-Based Boards has fifteen boards with no meat and no dairy, each with a shopping list and a step-by-step build."]
    ],
    related: [["Gifts for cheese lovers", "/gifts/cheese-lovers/"], ["Charcuterie gifts under $25", "/gifts/under-25/"], ["All our books", "/shop/#ebooks"]]
  },
  {
    slug: "under-25",
    card: "Charcuterie gifts under $25",
    cardLine: "11 gifts that look like you spent more",
    image: "/images/charcuterie-gift-box-25.jpg",
    seoTitle: "Charcuterie Gifts Under $25: 11 Ideas for 2026",
    h1: "Charcuterie gifts under $25 that look like you spent more",
    kicker: "Gift guide · Under $25",
    description: "11 charcuterie and cheese gifts under $25: a cheese knife set, honeycomb, fig spread, hot honey, Marcona almonds, slate markers, cheese storage bags and two board books.",
    quick: "Best under $25: <strong>Around the World in 16 Boards</strong> ($16.99) plus a jar of <strong>Dalmatia fig spread</strong>, about $25 total. Also good: a cheese knife set, honeycomb or Marcona almonds.",
    intro: "Under $25, the trick is to give one useful thing and one edible thing. A board lover will use a good knife set or a book for years, and a jar of something special gets opened at the next party. Here's what we'd give at this price, and what each piece is actually for.",
    method: "Prices are typical ranges for each kind of product, checked " + PRICES_CHECKED + ". They move around in November, so check the price at checkout. We have no paid relationship with any brand below.",
    picks: [
      { book: "world", best: "Best book under $25", why: "Sixteen international boards with shopping lists and prep countdowns. At $16.99 it leaves room for a jar of fig spread and still comes in around $25." },
      { book: "plant", best: "Best for a vegan friend", why: "Fifteen boards with no meat and no dairy, each with a shopping list. A thoughtful gift for the friend who usually gets left out of the cheese board." },
      { item: "knives3", best: "Best overall under $25" },
      { item: "honeycomb", best: "Best wow factor" },
      { item: "figSpread", best: "Best add-on under $10" },
      { item: "hotHoney", best: "Best for spice lovers" },
      { item: "marcona", best: "Best edible stocking stuffer" },
      { item: "markers", best: "Best for the party host" },
      { item: "storage", best: "Best for cheese lovers" },
      { item: "plane", best: "Best everyday tool" },
      { other: "balslev", best: "Best small book" }
    ],
    stretch: "Worth stretching a dollar: <a href=\"/ebook/\">50 Boards, Built by Science</a> is $25.99 in paperback, with 50 complete boards.",
    set: "starter",
    faq: [
      ["What is a good charcuterie gift under $25?", "A board book like Around the World in 16 Boards ($16.99) plus a jar of fig spread, or a 3-piece cheese knife set with a box of Marcona almonds. One useful thing plus one edible thing works best at this price."],
      ["What can I put in a small charcuterie gift basket?", "A whole dry salami, crackers, a jar of fig spread, a small bag of nuts and one cheese added right before you hand it over. Everything except the cheese is shelf-stable. Our DIY gift basket guide has full $25, $50 and $100 lists."],
      ["Is honeycomb a good gift?", "Yes. It looks special, keeps for months in the pantry, and it's the easiest way to make a board look expensive. It pairs best with blue cheese and aged cheddar."],
      ["What should I get a cheese lover for under $25?", "Formaticum cheese storage bags, a Norwegian cheese plane or a 3-piece cheese knife set. All three get used constantly and most cheese lovers don't own them."],
      ["Can I give an ebook as a gift?", "Yes. Buy the PDF and forward the download email, or print our free gift card and write the book's name on it. It's the best option if you've missed the shipping deadline."]
    ],
    related: [["DIY charcuterie gift basket ($25, $50, $100)", "/blog/charcuterie-gift-basket/"], ["Best beef jerky, ranked", "/blog/best-beef-jerky/"], ["Hostess gifts", "/gifts/hostess-gifts/"], ["Best charcuterie books", "/gifts/charcuterie-books/"]]
  },
  {
    slug: "hostess-gifts",
    card: "Hostess gifts for a board-loving host",
    cardLine: "21 gifts that won't give the host a job",
    image: "/images/charcuterie-gift-basket.jpg",
    seoTitle: "Hostess Gifts for Foodies: 21 Charcuterie Ideas (2026)",
    h1: "Hostess gifts for foodies: 21 charcuterie ideas the host will actually use",
    kicker: "Gift guide · Hostess gifts",
    description: "21 hostess gifts for a host who loves charcuterie: honeycomb, Marcona almonds, a fig, hot honey and mustard trio, cheese knives, a serving board and a board book. Plus what not to bring.",
    quick: "Best gift: something for <strong>after</strong> the party, like <strong>honeycomb</strong> ($10–20) or a jar trio of <strong>fig spread, hot honey and grainy mustard</strong> (about $21–34). For a host who reads: <strong>50 Boards, Built by Science</strong> ($25.99).",
    intro: "The rule for hostess gifts is simple: don't give the host a job. Flowers need a vase, and a dish you expect to see served changes their menu. The best gifts keep. A book, a jar of something good or a tool for their next board can all be set aside tonight and enjoyed next week.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below.",
    picks: [
      { group: "Something good to eat later", item: "honeycomb", best: "Best overall under $20" },
      { group: "Something good to eat later", item: "marcona", best: "Best edible gift" },
      { group: "Something good to eat later", item: "figSpread", best: "Best jar, part 1", why: "Start a condiment trio with the jar every board needs. Our top-ranked fig jam." },
      { group: "Something good to eat later", item: "hotHoney", best: "Best jar, part 2" },
      { group: "Something good to eat later", item: "mustard", best: "Best jar, part 3" },
      { group: "Something good to eat later", item: "olives", best: "Best jar for a cocktail crowd" },
      { group: "Something good to eat later", item: "chocolate", best: "Best sweet" },
      { group: "Something good to eat later", item: "salami", best: "Best gift that keeps" },
      { group: "Tools for their next board", item: "knives3", best: "Best tool" },
      { group: "Tools for their next board", item: "picks", best: "Best tiny add-on" },
      { group: "Tools for their next board", item: "honeyDipper", best: "Best under $10" },
      { group: "Tools for their next board", item: "ramekins", best: "Best practical" },
      { group: "Tools for their next board", item: "acacia", best: "Best splurge" },
      { group: "Tools for their next board", item: "coasters", best: "Best for the bar cart" },
      { group: "Tools for their next board", item: "dome", best: "Best splurge" },
      { group: "Tools for their next board", item: "glasses", best: "Best pair to give" },
      { group: "Books and printables", book: "main", best: "Best book for the next party", why: "Fifty complete boards for the next party they throw. Tie a jar of fig spread to it with ribbon and you have a $33 gift that looks planned." },
      { group: "Books and printables", book: "impossible", best: "Best for a host who goes all out", why: "Twenty-five showpiece boards, from a pirate ship to Santa's sleigh, each with the one trick that makes it work and a shopping list for 12 to 15. For the friend whose parties everyone photographs." },
      { group: "Books and printables", book: "world", best: "Best for a host who travels", why: "Sixteen international boards, from Spain to Korea. Under $17, and a natural pairing with a bottle from the same country." },
      { group: "Books and printables", item: "cardDeck", best: "Best printable" },
      { group: "Books and printables", item: "wineGuide", best: "Best card insert" }
    ],
    extra: {
      title: "What not to bring",
      body: "<ul><li><strong>Cut flowers without a vase.</strong> The host has to stop greeting guests to find one.</li><li><strong>A dish you expect to be served.</strong> Bring food only if the host asked for it.</li><li><strong>Soft cheese that needs the fridge.</strong> Brie and burrata need cold storage the host may not have room for. Honey, nuts and jars keep on the counter.</li></ul>"
    },
    set: "host",
    faq: [
      ["What is a good hostess gift for someone who loves charcuterie?", "Something they can enjoy after the party: a board book with a jar of fig spread, a boxed honeycomb, Marcona almonds or a trio of condiments. Avoid anything that needs a vase, the fridge or a place on tonight's menu."],
      ["How much should I spend on a hostess gift?", "Most people spend $15 to $30. A jar trio or honeycomb sits around $20, and a board book with a jar of jam is about $30 to $35."],
      ["Should I bring a charcuterie board as a hostess gift?", "Only if the host asked you to bring food. Otherwise a ready-made board competes with their menu. Bring the makings of a future board instead: a book, a jar of jam or a knife set."],
      ["What jars make a good charcuterie gift set?", "Fig spread, hot honey and a whole-grain mustard. Together they cover sweet, spicy and sharp, which is what most boards are missing."],
      ["Is a book a good hostess gift?", "Yes, if it fits the person. A host who loves boards gets a full year of party ideas from a board book, and it costs about the same as a bottle of wine."]
    ],
    related: [["Charcuterie gifts under $25", "/gifts/under-25/"], ["DIY charcuterie gift basket", "/blog/charcuterie-gift-basket/"], ["How much charcuterie per person", "/party-planner/"]]
  },
  {
    slug: "cheese-lovers",
    card: "Gifts for cheese lovers",
    cardLine: "22 gifts, from a $10 cheese plane to a monthly club",
    image: "/images/50-boards-06-holiday-entertaining.webp",
    seoTitle: "Gifts for Cheese Lovers: 22 Ideas They'll Use (2026)",
    h1: "Gifts for cheese lovers: 22 ideas they'll actually use",
    kicker: "Gift guide · Cheese lovers",
    description: "22 gifts for cheese lovers in 2026: Formaticum storage bags, a Boska knife set, a cheese plane, a slate board, a glass cheese dome, a mozzarella kit, a cheese-of-the-month club and more.",
    quick: "Makes their cheese better: <strong>Formaticum storage bags</strong> ($15–20) or a <strong>Boska knife set</strong> ($50–65). Under $20: a <strong>Norwegian cheese plane</strong>. Splurge: a <strong>cheese-of-the-month club</strong>.",
    intro: "Cheese lovers usually own a board and a knife. What they don't have is the stuff that makes cheese last longer, taste better and look better: proper storage paper, the right blade for each texture, a way to label a board. Here's what we'd give, from small to splurge.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books.",
    picks: [
      { group: "Tools that make cheese better", item: "storage", best: "Best small gift" },
      { group: "Tools that make cheese better", item: "boska", best: "Best knife set" },
      { group: "Tools that make cheese better", item: "plane", best: "Best under $20" },
      { group: "Tools that make cheese better", item: "wusthofPlane", best: "Best plane, tested", why: "Won America's Test Kitchen's test of nine cheese planes for clean, even slices. The upgrade for someone who already owns a cheap plane." },
      { group: "Tools that make cheese better", item: "laguiole", best: "Best knife set to leave out" },
      { group: "Tools that make cheese better", item: "slate", best: "Best board" },
      { group: "Tools that make cheese better", item: "dome", best: "Best for the counter" },
      { group: "Tools that make cheese better", item: "markers", best: "Best add-on" },
      { group: "Things to eat with it", item: "honeycomb", best: "Best edible pairing" },
      { group: "Things to eat with it", item: "figSpread", best: "Best jar for blue cheese" },
      { group: "Things to eat with it", item: "chocolate", best: "Best sweet pairing" },
      { group: "Things to eat with it", item: "marcona", best: "Best salty pairing" },
      { group: "Things to eat with it", item: "advent", best: "Best for December" },
      { group: "Clubs and kits", item: "club", best: "Best splurge" },
      { group: "Clubs and kits", item: "murraysClub", best: "Best monthly cheese club" },
      { group: "Clubs and kits", item: "zingCheese", best: "Best 3-month club" },
      { group: "Clubs and kits", item: "kit", best: "Best hands-on gift" },
      { group: "Books and printables", book: "guide", best: "Best for the cheese nerd", why: "76 cheeses and 249 other board ingredients in one book: how each tastes, what pairs with it and why, and how much to buy per person." },
      { group: "Books and printables", book: "main", best: "Best for turning cheese into boards", why: "Fifty complete boards, including an all-cheese connoisseur board and a wine and cheese pairing board, each with a shopping list and build order." },
      { group: "Books and printables", other: "mullen", best: "Best styling book" },
      { group: "Books and printables", item: "cheesePack", best: "Best printable" },
      { group: "Books and printables", item: "softGuide", best: "Best for the brie fan" }
    ],
    set: "cheese",
    faq: [
      ["What do you get someone who loves cheese?", "Something that makes their cheese better: cheese storage paper or bags, a knife set with a blade for each texture, a cheese plane, a slate board with chalk markers, or a cheese-of-the-month club."],
      ["What is the best cheese storage for a gift?", "Two-ply cheese paper or bags, like Formaticum's. They let the cheese breathe while holding in moisture, so a wedge lasts longer than in plastic wrap."],
      ["Which cheese knives are worth buying?", "A set with three shapes: a holed or thin blade for soft cheese, a spreader, and a pointed knife for hard cheese. Boska's Monaco+ set is a well-known option."],
      ["Is a cheese-of-the-month club a good gift?", "Yes, for a serious cheese lover. It arrives every month and introduces cheeses they wouldn't pick themselves. Check how many months the gift covers and whether it ships to their state."],
      ["What book should I buy a cheese lover?", "The Ingredient Guide for the reference side (what each cheese tastes like and pairs with), or That Cheese Plate Will Change Your Life for styling. 50 Boards, Built by Science if they host."]
    ],
    related: [["Cheese advent calendars 2026", "/blog/cheese-advent-calendars-2026/"], ["Best charcuterie books", "/gifts/charcuterie-books/"], ["How to store cheese", "/blog/cheese-storage/"], ["Cheese ingredient library", "/ingredients/"], ["Hanukkah gifts for a cheese lover", "/gifts/hanukkah/"]]
  },
  {
    slug: "stocking-stuffers",
    card: "Charcuterie stocking stuffers",
    cardLine: "12 small gifts, most under $15",
    image: "/images/christmas-charcuterie-board.png",
    seoTitle: "Charcuterie Stocking Stuffers 2026: 12 Gifts Under $20",
    h1: "Charcuterie stocking stuffers: 12 small gifts for board lovers",
    kicker: "Gift guide · Stocking stuffers",
    description: "12 charcuterie stocking stuffers, most under $15: a cheese plane, fig spread, hot honey, Marcona almonds, slate cheese markers, a small board book and more.",
    quick: "Small, useful and edible: a <strong>cheese plane</strong> ($10–18), <strong>fig spread</strong>, <strong>hot honey</strong> or <strong>Marcona almonds</strong>. A book that fits: <strong>Around the World in 16 Boards</strong> ($16.99).",
    intro: "A good stocking stuffer for a board lover is either a small tool they'll use every week or something good to eat that they wouldn't buy for themselves. Everything below fits in a stocking, and most of it costs less than $15. For Christmas delivery, order Amazon picks by Fri, Dec 18 with Prime standard shipping or Mon, Dec 21 with Prime two-day. Later than that? The jars, honey and almonds are on most grocery shelves.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books.",
    picks: [
      { item: "plane", best: "Best overall" },
      { item: "figSpread", best: "Best jar" },
      { item: "hotHoney", best: "Best for spice lovers" },
      { item: "marcona", best: "Best snack" },
      { item: "markers", best: "Best for the host" },
      { book: "world", best: "Best book that fits", why: "Sixteen international boards with shopping lists. At 8.5 by 11 inches it fits a big stocking, or tuck the free gift card in instead and wrap the book separately." },
      { other: "balslev", best: "Best small book" },
      { item: "chocolate", best: "Best sweet" },
      { item: "honeyDipper", best: "Best under $10" },
      { item: "picks", best: "Best tiny add-on" },
      { item: "storage", best: "Best for cheese lovers" },
      { item: "mustard", best: "Best jar under $10" }
    ],
    set: "stocking",
    faq: [
      ["What is a good charcuterie stocking stuffer?", "A cheese plane, a jar of fig spread or hot honey, Marcona almonds or slate cheese markers. Small, useful and edible gifts work best."],
      ["Can you put food in a stocking?", "Yes, if it's shelf-stable: sealed jars, nuts, chocolate and a whole unopened dry salami all keep at room temperature. Leave cheese out of the stocking and give it from the fridge."],
      ["What is a cheese plane?", "A flat server with a slot blade that shaves thin, even slices off semi-hard cheese like Gouda, Jarlsberg and Gruyère. It's the most-used cheese tool in Norway, where it was invented."],
      ["What small book makes a good stocking stuffer?", "Little Book of Charcuterie and Cheese by Lynda Balslev is pocket-sized. Around the World in 16 Boards ($16.99) is larger but fits a big stocking."],
      ["When should I order stocking stuffers to arrive by Christmas?", "With Amazon Prime, by Friday, Dec 18 for standard shipping or Monday, Dec 21 for two-day. Without Prime, free shipping ended Dec 11. After that, buy the edible ones at a grocery store."],
      ["What fits in a stocking?", "A cheese plane, a jar of hot honey or fig spread, Marcona almonds, slate cheese markers and a chocolate bar all fit, and none of them need the fridge."]
    ],
    related: [["Charcuterie gifts under $25", "/gifts/under-25/"], ["Best beef jerky, ranked (a stocking favorite)", "/blog/best-beef-jerky/"], ["White elephant gifts", "/gifts/white-elephant/"], ["Best charcuterie books", "/gifts/charcuterie-books/"], ["Secret Santa gifts by budget", "/gifts/secret-santa/"]]
  },
  {
    slug: "white-elephant",
    card: "Charcuterie white elephant gifts",
    cardLine: "10 gifts people will actually steal",
    image: "/images/christmas-wreath-charcuterie-board.jpg",
    seoTitle: "White Elephant Gifts 2026: 10 Charcuterie Ideas People Steal",
    h1: "Charcuterie white elephant gifts people will actually steal",
    kicker: "Gift guide · White elephant",
    description: "10 charcuterie white elephant gifts for a $25 to $40 limit: a slate board with chalk, cheese knives, a salami and jam kit, honeycomb, a mozzarella kit and a board book.",
    quick: "The one that gets stolen: <strong>50 Boards, Built by Science</strong> ($25.99) plus a <strong>cheese knife set</strong>, about $38–46. Under $25: a <strong>slate board with chalk</strong> or a salami, fig spread and almond kit.",
    intro: "White elephant gifts live or die on one test: would half the room want it? Charcuterie gifts pass, because almost everyone eats cheese and nobody minds a party upgrade. Here's what works at the usual $25 to $40 limit.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books.",
    picks: [
      { book: "main", best: "Best book", why: "Fifty complete boards, each with a shopping list and build order. Add a cheese knife set and it's the gift people steal twice." },
      { item: "slate", best: "Best overall" },
      { item: "knives3", best: "Best add-on" },
      { item: "salami", best: "Best edible kit, part 1", why: "Build a kit: a whole dry salami, a jar of fig spread and a bag of Marcona almonds, about $25 together. Everything keeps at room temperature." },
      { item: "honeycomb", best: "Best looking" },
      { item: "acacia", best: "Best board" },
      { book: "world", best: "Best under $20", why: "Sixteen international boards for $16.99. Pair it with a jar of fig spread to hit a $25 limit." },
      { item: "ramekins", best: "Best practical" },
      { item: "kit", best: "Best fun one" },
      { item: "dome", best: "Best splurge" }
    ],
    set: "elephant",
    faq: [
      ["Is charcuterie a good white elephant gift?", "Yes. Almost everyone eats cheese, and boards, knives and board books are useful to anyone who hosts. Edible kits also get traded happily."],
      ["What is a good charcuterie gift for a $25 limit?", "Around the World in 16 Boards ($16.99) with a jar of fig spread, a slate cheese board with chalk, or a kit of a whole dry salami, fig spread and Marcona almonds."],
      ["Can I put cheese in a white elephant gift?", "Only if the gift goes straight into a fridge. Gifts sit under a tree for hours, so stick to shelf-stable items: whole dry salami, jars, nuts, crackers and chocolate."],
      ["What white elephant gifts get stolen most?", "Useful, good-looking things everyone wants: a board with knives, a book with a knife set or a well-packed food kit. Gag gifts get laughs but rarely get stolen."],
      ["How do I wrap a charcuterie kit?", "Use a small wooden crate or a box lined with crinkle paper, stand the jars upright and put the salami on top. A board book underneath doubles as the base."]
    ],
    related: [["Stocking stuffers", "/gifts/stocking-stuffers/"], ["DIY charcuterie gift basket", "/blog/charcuterie-gift-basket/"], ["Best beef jerky, ranked", "/blog/best-beef-jerky/"], ["Charcuterie gifts under $25", "/gifts/under-25/"], ["Secret Santa gifts by budget", "/gifts/secret-santa/"]]
  },
  {
    slug: "wine-and-cheese-lovers",
    card: "Gifts for wine and cheese lovers",
    cardLine: "21 gifts for the person who pairs everything",
    image: "/images/wine-cheese-board.png",
    seoTitle: "Gifts for Wine and Cheese Lovers: 21 Ideas (2026)",
    h1: "Gifts for wine and cheese lovers: 21 ideas for the person who pairs everything",
    kicker: "Gift guide · Wine and cheese",
    description: "21 gifts for wine and cheese lovers: a glass cheese dome, a slate board, Boska knives, wine glasses, an aerator, slate markers for tastings, honeycomb and a board book.",
    quick: "To help them pair: <strong>50 Boards, Built by Science</strong> ($25.99) or a <strong>glass cheese dome</strong> ($22–30). For the table: a <strong>slate board</strong> or a <strong>Boska knife set</strong>.",
    intro: "People who love wine and cheese usually have the wine covered. What helps is everything around the glass: knowing which cheese goes with which bottle, something to serve it on, and the small tools that make an evening of it.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books.",
    picks: [
      { group: "For the cheese", item: "dome", best: "Best overall" },
      { group: "For the cheese", item: "slate", best: "Best board" },
      { group: "For the cheese", item: "boska", best: "Best knife set" },
      { group: "For the cheese", item: "laguiole", best: "Best knife set to give" },
      { group: "For the cheese", item: "ctft", best: "Best board and knives under $30" },
      { group: "For the cheese", item: "storage", best: "Best for leftover cheese" },
      { group: "For the cheese", item: "markers", best: "Best for tastings" },
      { group: "For the wine", item: "glasses", best: "Best for the glass" },
      { group: "For the wine", item: "aerator", best: "Best for red wine fans" },
      { group: "For the wine", item: "coasters", best: "Best small gift" },
      { group: "For the wine", item: "igtFood", best: "Best wine advent calendar" },
      { group: "Pairings to eat", item: "honeycomb", best: "Best edible" },
      { group: "Pairings to eat", item: "chocolate", best: "Best for dessert wine" },
      { group: "Pairings to eat", item: "figSpread", best: "Best with blue cheese and port" },
      { group: "Pairings to eat", item: "olives", best: "Best with white wine" },
      { group: "Clubs and calendars", item: "murraysClub", best: "Best cheese club" },
      { group: "Clubs and calendars", item: "advent", best: "Best cheese advent calendar" },
      { group: "Books and printables", book: "main", best: "Best book", why: "Fifty complete boards, including a wine and cheese pairing board and a beer and charcuterie board, each with a shopping list and the pairing logic behind it." },
      { group: "Books and printables", book: "world", best: "Best for wine travelers", why: "Sixteen international boards, from Spain to France to Greece. Pair it with a bottle from one of the countries." },
      { group: "Books and printables", item: "wineGuide", best: "Best pairing chart" },
      { group: "Books and printables", item: "cardDeck", best: "Best printable" }
    ],
    set: "wine",
    faq: [
      ["What do you get a wine and cheese lover?", "Something that helps them pair and serve: a board book with pairing boards, a wine and cheese pairing chart, a slate board, a good knife set or a pair of all-purpose wine glasses."],
      ["What cheese goes with red wine?", "Aged, firm cheeses like aged cheddar, Manchego, Gouda and Parmigiano-Reggiano stand up to tannic reds. Soft, creamy cheeses usually do better with white or sparkling wine."],
      ["Is a wine aerator worth it?", "For young, tannic red wines, yes: it softens them in seconds instead of an hour in a decanter. It does little for white wine or older reds."],
      ["What should I put in a wine and cheese gift basket?", "Two or three cheeses of different textures, crackers, fig spread, Marcona almonds, dark chocolate and a bottle. Add the cheese last, right before you hand it over, and tell them to refrigerate it."],
      ["What is a good wine and cheese book?", "50 Boards, Built by Science has a full wine and cheese pairing board and pairing logic on every board. For styling, That Cheese Plate Will Change Your Life is popular."]
    ],
    related: [["Gifts for cheese lovers", "/gifts/cheese-lovers/"], ["Cheese and wine advent calendars 2026", "/blog/cheese-advent-calendars-2026/"], ["Wine pairings for charcuterie", "/pairings/"], ["Hostess gifts", "/gifts/hostess-gifts/"], ["Wine advent calendars 2026", "/gifts/wine-advent-calendars/"]]
  },
  {
    slug: "keto-gifts",
    card: "Gifts for keto friends",
    cardLine: "20 low-carb gifts that aren't diet food",
    image: "/images/books/keto/board-01.webp",
    seoTitle: "Keto Gift Ideas 2026: 20 Gifts for Keto People + Baskets",
    h1: "Gifts for keto friends: 20 low-carb ideas that aren't diet food",
    kicker: "Gift guide · Keto",
    description: "Keto gift ideas for people who eat low-carb: 20 picks from Parmesan crisps, salami and olives to a cheese plane and meat clubs, plus a DIY keto gift basket.",
    quick: "Best gift: <strong>Keto & Low-Carb Boards</strong> (ebook $9.99), 20 boards at 4–9 g net carbs each. Add-ons: a <strong>cheese plane</strong>, <strong>Parmesan crisps</strong> and <strong>Castelvetrano olives</strong>.",
    intro: "Most holiday gifts are sugar. A keto friend gets a lot of things they can't eat. Charcuterie is the exception: cheese, cured meat, olives and nuts are naturally low in carbs. Here are gifts that celebrate what they can have.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Nothing here is medical advice.",
    picks: [
      { group: "Low-carb things to eat", item: "cheeseCrisps", best: "Best overall" },
      { group: "Low-carb things to eat", item: "salami", best: "Best protein" },
      { group: "Low-carb things to eat", item: "olives", best: "Best jar" },
      { group: "Low-carb things to eat", item: "marcona", best: "Best snack" },
      { group: "Low-carb things to eat", item: "porkRinds", best: "Best crunch" },
      { group: "Low-carb things to eat", item: "mustard", best: "Best zero-sugar condiment", why: "Most whole-grain mustards have little or no sugar, unlike jams and honey. It's the condiment a keto board can keep." },
      { group: "Tools for cheese and meat", item: "plane", best: "Best tool" },
      { group: "Tools for cheese and meat", item: "wusthofPlane", best: "Best plane, tested" },
      { group: "Tools for cheese and meat", item: "boska", best: "Best splurge tool" },
      { group: "Tools for cheese and meat", item: "laguiole", best: "Best knife set to give" },
      { group: "Tools for cheese and meat", item: "ctft", best: "Best board and knives under $30" },
      { group: "Tools for cheese and meat", item: "slate", best: "Best board" },
      { group: "Tools for cheese and meat", item: "dome", best: "Best for the counter" },
      { group: "Tools for cheese and meat", item: "storage", best: "Best for keeping cheese longer" },
      { group: "Clubs and kits", item: "opSalami", best: "Best salami club", why: "One salami a month from Oregon's first USDA-approved salumeria. Cured meat is close to zero carbs, so every box is fair game." },
      { group: "Clubs and kits", item: "zingBacon", best: "Best bacon club", why: "A different small-batch bacon every month, starting with Nueske's Applewood Smoked. Bacon is a keto staple with almost no carbs." },
      { group: "Clubs and kits", item: "murraysClub", best: "Best cheese club", why: "Cheeses picked by Murray's cheesemongers, shipped free every month. Most aged cheeses have under 1 g of carbs per ounce." },
      { group: "Clubs and kits", item: "kit", best: "Best hands-on gift", why: "Make fresh mozzarella and ricotta at home in about 30 minutes. Fresh mozzarella has under 1 g of carbs per ounce." },
      { group: "For the drink, and the book", item: "glencairn", best: "Best for a whisky drinker", why: "A pair of the glasses whisky tasters use. Straight spirits like whisky have no carbs, which makes this one of the few drink gifts that fits keto." },
      { group: "For the drink, and the book", book: "keto", best: "Best keto book", why: "Twenty charcuterie boards at 4 to 9 g net carbs per serving, each with calories, fat, protein and net carbs from USDA data, and a shopping list with the net carbs of every item." }
    ],
    extra: {
      title: "How to build a keto gift basket",
      body: "<p>A keto basket is easier to put together than a normal one, because the things that keep on a shelf \u2014 hard cheese, cured meat, olives, nuts \u2014 are the low-carb things. What to leave out is the board's usual sweet half: honey, jam, dried fruit and crackers. Two boxes that work, at the prices we checked in " + PRICES_CHECKED + ":</p><ul><li><strong>About $24 to $33.</strong> The <a href=\"/books/keto-charcuterie-boards/\">Keto &amp; Low-Carb Boards</a> ebook ($9.99), a 4-pack of <a href=\"/blog/best-cheese-crisps/\">Parmesan crisps</a> ($10 to $14) and a jar of <a href=\"/blog/best-mustard-for-charcuterie/\">whole-grain mustard</a> ($4 to $9). All of it keeps in a cupboard.</li><li><strong>About $49 to $61.</strong> The paperback ($16.99), a <a href=\"/blog/best-salami-brands/\">whole dry salami</a> ($12 to $16), <a href=\"/blog/best-olives-for-charcuterie/\">Castelvetrano olives</a> ($12 to $16) and <a href=\"/blog/best-marcona-almonds/\">Marcona almonds</a> ($8 to $12). That is a full board night in a box, and the salami keeps about 6 weeks unopened.</li></ul><p><strong>Mailing it?</strong> Everything above is shelf-stable, so a keto box ships without ice, which a soft-cheese box can't. Our <a href=\"/blog/charcuterie-gift-basket/\">DIY charcuterie gift basket guide</a> has the packing method and boxes at $25, $50 and $100, and <a href=\"/gifts/ship-well/\">meat and cheese gifts that ship without ice</a> covers what survives the trip.</p>"
    },
    set: "keto",
    faq: [
      ["What do you get someone on keto for Christmas?", "Food they can eat, done well: a keto charcuterie book, good salami, Castelvetrano olives, Marcona almonds, Parmesan crisps or a cheese plane. Skip chocolate boxes and baked goods."],
      ["Is charcuterie keto?", "Mostly. Cured meats, aged cheeses, olives and nuts are low in carbs. The carbs on a normal board come from crackers, bread, honey, jam and dried fruit, so a keto board swaps those out."],
      ["Are Marcona almonds keto?", "In moderation. Almonds have about 2 to 3 g net carbs per ounce, which fits most keto plans."],
      ["What crackers are keto-friendly?", "Crisps made from baked cheese, like Parmesan crisps, have almost no carbs. Pork rinds and cucumber rounds also work."],
      ["Is the keto board book a paperback?", "Yes, Keto & Low-Carb Boards is a full-color paperback on Amazon at $16.99. The ebook is also available as an instant PDF download, which works as a last-minute gift."],
      ["What do you put in a keto gift basket?", "Hard cheese, cured meat, olives and nuts, and none of the board's sweet half. A box at about $25 is the keto board ebook, a pack of Parmesan crisps and a jar of whole-grain mustard; about $50 adds a whole dry salami, Castelvetrano olives and Marcona almonds. Leave out honey, jam, dried fruit and crackers, which is where a normal board's carbs come from."],
      ["What are good keto stocking stuffers?", "Small, low-carb and useful: a Norwegian cheese plane ($7 to $18), a jar of whole-grain mustard, a bag of Marcona almonds, Parmesan crisps or pork rinds. The keto board ebook is $9.99 and arrives instantly, so it still works on the 24th."]
    ],
    related: [["Keto & Low-Carb Boards", "/books/keto-charcuterie-boards/"], ["Keto charcuterie board", "/blog/keto-charcuterie-board/"], ["Gifts for cheese lovers", "/gifts/cheese-lovers/"]]
  },
  {
    slug: "vegan-foodie-gifts",
    card: "Gifts for vegan foodies",
    cardLine: "10 plant-based gifts for the board lover",
    image: "/images/books/plant/board-01.webp",
    seoTitle: "Vegan Gift Basket Ideas: 10 Plant-Based Foodie Gifts (2026)",
    h1: "Gifts for vegan foodies: 10 plant-based ideas for the board lover",
    kicker: "Gift guide · Vegan",
    description: "Build a vegan gift basket a foodie will love: dairy-free Boursin, Castelvetrano olives, fig spread, Marcona almonds, 70% dark chocolate, a serving board and a plant-based board book.",
    quick: "Best vegan gift basket: <strong>Boursin Dairy-Free</strong> ($15–20), <strong>Castelvetrano olives</strong>, <strong>fig spread</strong> and <strong>Marcona almonds</strong>, about $43–60. For a reader: <strong>15 Show-Stopping Plant-Based Boards</strong> ($18.99).",
    intro: "Vegans spend a lot of parties eating the grapes off someone else's cheese board. A plant-based board gift says you thought about them specifically. Everything below is vegan; we've left honey off the list on purpose.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Always check labels; recipes change.",
    picks: [
      { item: "veganCheese", best: "Best overall" },
      { item: "olives", best: "Best jar" },
      { item: "figSpread", best: "Best spread" },
      { item: "marcona", best: "Best snack" },
      { book: "plant", best: "Best book", why: "Fifteen boards with no meat and no dairy, each with a shopping list, a step-by-step build and the pairing science, so the board looks as full as any other." },
      { item: "chocolate", best: "Best sweet" },
      { item: "markers", best: "Best for the host" },
      { item: "acacia", best: "Best board" },
      { item: "knives3", best: "Best tool" },
      { item: "ramekins", best: "Best practical" }
    ],
    set: "vegan",
    faq: [
      ["What do you get a vegan foodie?", "A plant-based board book, a vegan cheese worth serving, good olives, fig spread, Marcona almonds or dark chocolate. Check labels, since some chocolate and spreads contain milk or honey."],
      ["What is the best vegan cheese for a board?", "In our ranking, Boursin Dairy-Free Garlic & Herbs. Violife Mature Cheddar is the best value, and Rebel Cheese Brie is the splurge."],
      ["Is fig jam vegan?", "Usually. Dalmatia Original Fig Spread is figs, sugar and pectin. Some jams use gelatin or honey, so check the label."],
      ["Is dark chocolate vegan?", "Many dark chocolates are, but not all. Some contain milk fat or are made on shared lines, so check the label before you give it."],
      ["Is there a vegan charcuterie board book?", "Yes: 15 Show-Stopping Plant-Based Boards has fifteen boards with no meat and no dairy, available as a paperback and an instant ebook."]
    ],
    related: [["15 Plant-Based Boards", "/books/plant-based-charcuterie-boards/"], ["Best vegan cheese", "/blog/best-vegan-cheese/"], ["Dietary hub: vegan", "/dietary/"]]
  },
  {
    slug: "housewarming",
    card: "Housewarming gifts for foodies",
    cardLine: "10 gifts for a first party in a new home",
    image: "/images/50-boards-29-book-club-afternoon.webp",
    seoTitle: "Housewarming Gifts for Foodies: 10 Ideas, $8 to $65 (2026)",
    h1: "Housewarming gifts for foodies: 10 charcuterie ideas for a new kitchen",
    kicker: "Gift guide · Housewarming",
    description: "10 housewarming gifts for a foodie's new kitchen: an acacia serving board, dip cups, a Boska knife set, a slate board, a glass cheese dome, slate coasters and a board book for their first party.",
    quick: "For their first party: an <strong>acacia serving board</strong> ($15–25) with <strong>small dip cups</strong> ($8–14). Bigger: a <strong>Boska knife set</strong> ($50–65) or a <strong>glass cheese dome</strong> ($22–30).",
    intro: "A new home means a first party, and most people move with whatever serving pieces survived the last apartment. A board, the small bowls that go with it and a book of boards to make is a gift that gets used the first month.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books.",
    picks: [
      { item: "acacia", best: "Best overall" },
      { item: "ramekins", best: "Best practical" },
      { item: "boska", best: "Best knife set" },
      { item: "slate", best: "Best for photos" },
      { item: "dome", best: "Best for the counter" },
      { book: "main", best: "Best book for their first party", why: "Fifty complete boards, from a $25 budget board to a 30-person showstopper. Give it with a serving board and their first party is planned." },
      { item: "coasters", best: "Best small gift" },
      { item: "plane", best: "Best under $20" },
      { book: "two", best: "Best for a couple's first place", why: "Twenty-five boards sized for two, each with a drink to pour. Lands well for a couple moving in together." },
      { item: "honeycomb", best: "Best edible" }
    ],
    set: "home",
    faq: [
      ["What is a good housewarming gift for a foodie?", "The kit for a first party: a serving board, small bowls, a cheese knife set and a book of boards to make. 50 Boards, Built by Science with an acacia board is about $46 to $61."],
      ["What size charcuterie board should I give?", "16 inches or longer works for 4 to 8 people. For someone who hosts big groups, go 20 inches or more."],
      ["Wood or slate for a housewarming gift?", "Wood is the safer pick: it's warmer looking, knife-friendly and lasts decades with oiling. Slate photographs beautifully but chips if dropped."],
      ["How much should I spend on a housewarming gift?", "Most people spend $25 to $60. A board book alone is $25.99; with a serving board it's about $50."],
      ["Is food a good housewarming gift?", "Shelf-stable food is: honeycomb, jars, nuts and a whole dry salami keep for weeks. Avoid fresh cheese, since a new fridge may be empty or not yet set up."]
    ],
    related: [["Hostess gifts", "/gifts/hostess-gifts/"], ["Which serving board to buy", "/blog/best-charcuterie-boards/"], ["Gifts for cheese lovers", "/gifts/cheese-lovers/"], ["Personalized and engraved boards", "/gifts/personalized-boards/"]]
  },
  {
    slug: "for-him",
    card: "Charcuterie gifts for him",
    cardLine: "20 gifts for the meat lover, griller or whiskey drinker",
    image: "/images/gifts-for-him.jpg",
    seoTitle: "Charcuterie Gifts for Men: 20 Ideas for Meat Lovers (2026)",
    h1: "Charcuterie gifts for men: 20 ideas for the meat lover in your life",
    kicker: "Gift guide · For him",
    description: "20 charcuterie gifts for men: dry salami, a Wisconsin meat and cheese box, Boska and Laguiole knives, Glencairn glasses, and salami and bacon clubs.",
    quick: "Best gift: a <strong>whole dry salami</strong> with grainy mustard, about $16–25. Best tool: a <strong>Boska knife set</strong> ($50–65) or the <strong>Wüsthof cheese plane</strong> ($40–50). Whiskey drinker: <strong>Glencairn glasses</strong> ($20–30).",
    intro: "Men who love charcuterie are usually in it for the meat: the salami, the summer sausage, the sharp cheddar and the drink that goes with it. The best gifts lean into that. Something to eat now, a tool he'll use every time he builds a board, or, for the hands-on type, a book that teaches him to cure his own.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { group: "Meat and cheese to eat", item: "salami", best: "Best overall" },
      { group: "Meat and cheese to eat", item: "swissColony", best: "Best under $25", why: "Beef summer sausage, Vermont sharp cheddar, crackers and mustard in one shelf-stable box, about $22. Small enough to add to a bigger gift." },
      { group: "Meat and cheese to eat", item: "manCave", best: "Best for a big appetite" },
      { group: "Meat and cheese to eat", item: "giftBox", best: "Best ready-made gift" },
      { group: "Meat and cheese to eat", item: "mustard", best: "Best cheap add-on" },
      { group: "Meat and cheese to eat", item: "hotHoney", best: "Best stocking stuffer" },
      { group: "Meat and cheese to eat", item: "marcona", best: "Best snack" },
      { group: "Tools for every board he builds", item: "boska", best: "Best knife set" },
      { group: "Tools for every board he builds", item: "wusthofPlane", best: "Best tool" },
      { group: "Tools for every board he builds", item: "laguiole", best: "Best knife set to give" },
      { group: "Tools for every board he builds", item: "ctft", best: "Best board and knives under $30" },
      { group: "Tools for every board he builds", item: "acacia", best: "Best for the guy who hosts" },
      { group: "For the drink", item: "glencairn", best: "Best for a whiskey drinker" },
      { group: "For the drink", item: "aerator", best: "Best for red wine drinkers" },
      { group: "Clubs that keep arriving", item: "club", best: "Best splurge" },
      { group: "Clubs that keep arriving", item: "opSalami", best: "Best salami club" },
      { group: "Clubs that keep arriving", item: "zingBacon", best: "Best bacon club" },
      { group: "Books", book: "main", best: "Best board book", why: "Fifty complete boards, including a meat lover's carnivore board, a game day board and a beer and charcuterie board, each with the shopping list and amounts. Tie a whole salami to it and the first board is already started." },
      { group: "Books", book: "world", best: "Best for the adventurous eater", why: "Sixteen international boards, from a Bavarian beer-hall spread to a Korean BBQ board. Under $17, so it pairs easily with a six-pack from the same country." },
      { group: "Books", other: "ruhlman", best: "Best for the DIY type" }
    ],
    extra: {
      title: "Build him a meat lover's gift box",
      body: "<p>Shelf-stable meat and cheese travels well and keeps until he's ready. Pack a <strong>whole dry salami</strong> (unopened, it keeps about 6 weeks in the pantry), a <strong>waxed or vacuum-packed aged cheddar</strong>, a sleeve of crackers, a jar of <strong>whole-grain mustard</strong> and a small knife. Add the book, and it's a full board night in a box. Our <a href=\"/blog/charcuterie-gift-basket/\">DIY gift basket guide</a> has packing lists at $25, $50 and $100, and the <a href=\"/blog/best-salami-brands/\">best salami, ranked</a> tells you which one to buy.</p>"
    },
    set: "him",
    faq: [
      ["What is a good charcuterie gift for a man?", "A board book with a whole dry salami and a jar of whole-grain mustard, about $38 to $50. Or a tool he'll use every time: a good cheese knife set or the Wüsthof cheese plane."],
      ["What do you get a man who loves meat and cheese?", "Something to eat now and something to build with: a whole salami, aged cheddar and mustard, plus a cheese knife set or a board book. A ready-made meat and cheese box from Harry & David is the no-effort option."],
      ["What is a good gift for someone who wants to make their own salami?", "Charcuterie: The Craft of Salting, Smoking, and Curing by Michael Ruhlman and Brian Polcyn. It covers curing, smoking and sausage-making at home."],
      ["What goes well with whiskey on a charcuterie board?", "Aged cheddar, smoked Gouda, blue cheese, salami, dark chocolate and candied pecans. Our whiskey and cheese pairing guide has the full list, by whiskey style."],
      ["Does salami need to be refrigerated as a gift?", "A whole, unopened dry salami doesn't: it keeps about 6 weeks in the pantry. Once sliced, wrap it and refrigerate it."]
    ],
    related: [["Gifts for cheese lovers", "/gifts/cheese-lovers/"], ["Best charcuterie gift boxes", "/blog/best-charcuterie-gift-boxes/"], ["Best beef jerky, ranked", "/blog/best-beef-jerky/"], ["Whiskey and cheese pairing", "/blog/whiskey-and-cheese-pairing/"]]
  },
  {
    slug: "client-gifts",
    card: "Client and corporate charcuterie gifts",
    cardLine: "20 gifts for clients, teams and the office",
    image: "/images/client-charcuterie-gifts.jpg",
    seoTitle: "Client Gift Ideas 2026: 20 Meat and Cheese Gifts That Impress",
    h1: "Charcuterie gifts for clients and employees: 20 corporate ideas",
    kicker: "Gift guide · Client gifts",
    description: "20 corporate charcuterie gifts: Harry & David and Di Bruno boxes, a Boarderie board, $20 boxes for long lists, engraved boards and the $25 tax rule.",
    quick: "Top client: a <strong>Boarderie board</strong> ($129–139) or a <strong>Harry & David box</strong> (about $110). Long list: <strong>Around the World in 16 Boards</strong> ($16.99). Tax note: businesses can deduct only $25 per client per year.",
    intro: "A food gift is the safest client gift there is: almost everyone eats it, nobody has to find a shelf for it, and it lands well at an office where it can be shared. The trick is matching the gift to the relationship. A ready-to-serve board for the client who signs the big contract, something shelf-stable and cheap for the long list, and something with your name on it for the people you'll see all year.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links. This isn't tax advice; ask your accountant.",
    picks: [
      { group: "Boxes that impress a client", item: "harryDavid", best: "Best overall client gift" },
      { group: "Boxes that impress a client", item: "boarderie", best: "Best for a top client" },
      { group: "Boxes that impress a client", item: "diBrunoAbb", best: "Best Italian-style box" },
      { group: "Boxes that impress a client", item: "manCave", best: "Best for a whole office", why: "A pound each of cheddar and pepper Jack, 3 lb of summer sausage and crackers for about $80: enough for a team to share at the next meeting." },
      { group: "Boxes that impress a client", item: "giftBox", best: "Best ranked boxes, compared" },
      { group: "Small thank-yous for a long list", item: "swissColony", best: "Best for a long list" },
      { group: "Small thank-yous for a long list", item: "knives3", best: "Best under $15", why: "A 3-piece cheese knife set for $9 to $15. Easy to order in bulk for a team, and it stays under the $25 business-gift deduction limit." },
      { group: "Small thank-yous for a long list", book: "world", best: "Best under $25", why: "Sixteen international boards, from Spain to Korea, for $16.99: a gift that's personal, keeps for years and comes in under the $25 deduction limit. Easy to mail to a home office." },
      { group: "Small thank-yous for a long list", book: "main", best: "Best book for a team", why: "Fifty complete boards for every occasion, including an office party board. A thank-you that turns into the next team potluck." },
      { group: "Keepsakes with your name on them", item: "engraved", best: "Best keepsake with your name" },
      { group: "Keepsakes with your name on them", item: "ugMonogram", best: "Best with a company initial" },
      { group: "Keepsakes with your name on them", item: "mgOak", best: "Best for a wine-drinking client" },
      { group: "Tools for the office kitchen", item: "ctft", best: "Best board and knives" },
      { group: "Tools for the office kitchen", item: "laguiole", best: "Best premium tool" },
      { group: "Tools for the office kitchen", item: "boska", best: "Best everyday knives" },
      { group: "Gifts that keep arriving", item: "club", best: "Best for a key account" },
      { group: "Gifts that keep arriving", item: "murraysClub", best: "Best monthly cheese club" },
      { group: "Gifts that keep arriving", item: "gourmetClub", best: "Best club under $50 a month" },
      { group: "Gifts that keep arriving", item: "opSalami", best: "Best six-month gift" },
      { group: "Gifts that keep arriving", item: "igtFood", best: "Best for a wine-drinking client", why: "24 single-glass bottles, each with a food to pair it with. Check the client's policy on alcohol gifts first; an adult 21+ has to sign for it." }
    ],
    extra: {
      title: "How to send charcuterie to a client list",
      body: "<ul><li><strong>Order early.</strong> For Christmas, order in the first week of December. Holiday cut-offs come early, and perishable boxes often ship only Monday to Wednesday so they don't sit in a warehouse over a weekend.</li><li><strong>Ship to where someone will be.</strong> A box with soft cheese needs a person to put it in the fridge. Offices close for the holidays; check before sending perishables there.</li><li><strong>Shelf-stable for long lists.</strong> Whole summer sausage, waxed cheese, crackers, nuts and books can sit in a mailroom. Save the perishable boxes for clients you can call first.</li><li><strong>The $25 rule.</strong> A business can deduct no more than $25 of gifts given to each person in a tax year. Engraving, packing and shipping don't count toward the $25 if they don't add real value (<a href=\"https://www.irs.gov/node/17597\" target=\"_blank\" rel=\"noopener\">IRS</a>). You can spend more; only $25 per person is deductible.</li><li><strong>Add a note that says why.</strong> \"Thanks for a great year\" beats a logo card. For a book, write which board you'd make first.</li></ul><p>Run a charcuterie business? Corporate boxes are one of the biggest orders of the year. See <a href=\"/blog/how-to-start-a-charcuterie-business/\">how to start a charcuterie business</a> for pricing.</p>"
    },
    set: "client",
    faq: [
      ["What is a good charcuterie gift for clients?", "For a top client, a ready-to-serve Boarderie board or a Harry & David meat and cheese box. For a long list, something shelf-stable under $25: a board book, Swiss Colony sausage and cheese, or a jar of fig spread with Marcona almonds."],
      ["How much can a business deduct for client gifts?", "No more than $25 per person per year, according to the IRS. Incidental costs such as engraving, packing and shipping don't count toward the $25 if they don't add substantial value. Ask your accountant about your situation."],
      ["Can I send a charcuterie box to an office?", "Yes, but check that someone will be there. Boxes with soft cheese or sliced meat need refrigerating on arrival, and many offices close over the holidays. Shelf-stable boxes are safer for offices."],
      ["When should I order corporate food gifts for Christmas?", "In the first week of December, and earlier for large orders. Perishable boxes often ship only early in the week, and carriers are slowest in the last two weeks before Christmas."],
      ["What is a good charcuterie gift for employees?", "A board book they can use at home, or a ready-to-serve board for the team to share in the office. For remote teams, a book or a shelf-stable sausage and cheese set mails easily."]
    ],
    related: [["Best charcuterie gift boxes, ranked", "/blog/best-charcuterie-gift-boxes/"], ["Office party charcuterie board", "/boards/office-party-charcuterie-board/"], ["Charcuterie gifts under $25", "/gifts/under-25/"]]
  },
  {
    slug: "luxury",
    card: "Luxury charcuterie gifts",
    cardLine: "20 splurges, from $50 knives to a $495 charcuterie club",
    image: "/images/50-boards-44-truffle-and-luxury.webp",
    seoTitle: "Luxury Charcuterie Gifts: 20 Splurges Worth It (2026)",
    h1: "Luxury charcuterie gifts: 20 splurges that are worth the money",
    kicker: "Gift guide · Luxury",
    description: "20 luxury charcuterie gifts: Harry & David and Di Bruno boxes, a Boarderie board, Murray's, Zingerman's and Olympia Provisions clubs, and Laguiole knives.",
    quick: "Best splurge: a <strong>Harry & David meat and cheese box</strong> (about $110) or a <strong>Boarderie board</strong> ($129–139). Best keepsake: an <strong>engraved board</strong> ($45–70) or the <strong>Laguiole cheese set</strong> ($55–70).",
    intro: "A splurge gift should be something the person would never buy for themselves. For a charcuterie lover that means one of three things: a board that arrives finished, a tool good enough to leave out on the counter, or a club that keeps arriving after the holidays. Everything here is chosen for one of those reasons, not just for the price tag.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { group: "Boxes and boards that arrive ready", item: "harryDavid", best: "Best overall splurge" },
      { group: "Boxes and boards that arrive ready", item: "boarderie", best: "Best ready-to-serve board" },
      { group: "Boxes and boards that arrive ready", item: "diBrunoAbb", best: "Best Italian-style box" },
      { group: "Boxes and boards that arrive ready", item: "giftBox", best: "Best if you want to compare boxes" },
      { group: "Clubs that keep arriving", item: "club", best: "Best gift that keeps arriving" },
      { group: "Clubs that keep arriving", item: "murraysClub", best: "Best monthly cheese club", why: "Our top-ranked cheese club: cheeses picked by Murray's cheesemongers in New York, shipped free every month. Give three months or more for a splurge." },
      { group: "Clubs that keep arriving", item: "zingCheese", best: "Best prepaid cheese club" },
      { group: "Clubs that keep arriving", item: "opSalami", best: "Best salami club" },
      { group: "Clubs that keep arriving", item: "opCharcClub", best: "Best all-out charcuterie club" },
      { group: "Clubs that keep arriving", item: "zingExplorer", best: "Best for a curious cook" },
      { group: "Clubs that keep arriving", item: "zingBacon", best: "Best bacon club" },
      { group: "Wine", item: "igtMixed", best: "Best wine advent calendar" },
      { group: "Wine", item: "laithwaites", best: "Best wine calendar in real glass" },
      { group: "Keepsake tools and boards", item: "laguiole", best: "Best knife set to give" },
      { group: "Keepsake tools and boards", item: "boska", best: "Best modern knife set" },
      { group: "Keepsake tools and boards", item: "wusthofPlane", best: "Best single tool" },
      { group: "Keepsake tools and boards", item: "engraved", best: "Best keepsake" },
      { group: "Keepsake tools and boards", item: "ugRecipe", best: "Best family keepsake" },
      { group: "Books", book: "impossible", best: "Best for the host who has everything", why: "Twenty-five showpiece boards, from a salami dragon to a cheese cake, each with the trick that makes it work and a shopping list for 12 to 15. Pair it with the Laguiole set and it's a showpiece gift too." },
      { group: "Books", book: "main", best: "Best book to tuck in", why: "Fifty complete boards with shopping lists and amounts. Slip it into a gift box so the board they love tonight becomes the board they make next month." }
    ],
    extra: {
      title: "Build a grand board kit (about $150–200)",
      body: "<p>For the biggest gift under the tree, put the pieces of a full board in one box:</p><ol><li><strong>The board:</strong> an engraved wood and marble board with their initials.</li><li><strong>The knives:</strong> the Laguiole 3-piece set.</li><li><strong>The jars:</strong> honeycomb, fig spread and Marcona almonds, all shelf-stable.</li><li><strong>The meat:</strong> a whole dry salami, which keeps about 6 weeks unopened.</li><li><strong>The plan:</strong> 50 Boards, Built by Science, so the first board has a shopping list.</li></ol><p>Add the cheese the day you hand it over, and tell them to refrigerate it. Our <a href=\"/blog/charcuterie-gift-basket/\">DIY gift basket guide</a> has packing tips, and <a href=\"/blog/best-cheese-of-the-month-clubs/\">our ranked cheese clubs</a> compares plans if you'd rather give months of cheese.</p>"
    },
    set: "luxury",
    faq: [
      ["What is a luxury gift for a charcuterie lover?", "A ready-to-serve board from Boarderie, Harry & David's Ultimate Meat and Cheese box, a cheese-of-the-month club, or a boxed knife set like the Laguiole 3-piece set. Pick something they'd never buy for themselves."],
      ["How much should I spend on a luxury charcuterie gift?", "Most splurge gifts run $50 to $150. Knife sets and engraved boards sit around $50 to $70; ready-made boards and boxes run about $110 to $140; clubs vary by plan length."],
      ["Is a cheese club a good gift?", "Yes, for a cheese lover who likes to try new things. A 3-month plan is the sweet spot: enough boxes to find a favorite without committing them to a year."],
      ["What is the best ready-made charcuterie board to send?", "Boarderie's boards arrive already arranged on a wooden board with free overnight shipping, so nothing needs slicing or plating. Harry & David's box is the better pick if you want more food for the money."],
      ["Can I engrave a charcuterie board as a gift?", "Yes. Mark & Graham engraves its acacia and marble board with initials or a name. Order early in December, since personalized items take longer to ship."]
    ],
    related: [["Best charcuterie gift boxes, ranked", "/blog/best-charcuterie-gift-boxes/"], ["Best cheese-of-the-month clubs", "/blog/best-cheese-of-the-month-clubs/"], ["Gifts for cheese lovers", "/gifts/cheese-lovers/"], ["Personalized and engraved boards", "/gifts/personalized-boards/"]]
  },
  // ---- Added 9 Nov 2026: five gap guides (for her, ships well, under $50,
  // teacher and coworker, has everything). Same items and books as the
  // other guides; no new Amazon links.
  {
    slug: "for-her",
    card: "Charcuterie gifts for her",
    cardLine: "20 gifts for her, mom or the friend who hosts",
    image: "/images/mothers-day.webp",
    seoTitle: "Charcuterie Gifts for Her 2026: 20 Ideas for Women and Mom",
    h1: "Charcuterie gifts for her: 20 ideas for the cheese-loving woman in your life",
    kicker: "Gift guide · For her",
    description: "20 charcuterie gifts for her: a glass cheese dome, slate boards, Laguiole knives, honeycomb, hot honey, a cheese advent calendar and Murray's cheese club.",
    quick: "For the cheese lover: a <strong>cheese advent calendar</strong> or a <strong>glass cheese dome</strong> ($22–30). For a night in: <strong>Boards for Two</strong> with a <strong>boxed honeycomb</strong>. For the host: a <strong>slate board with chalk</strong> ($25–32). Splurge: a <strong>cheese-of-the-month club</strong>.",
    intro: "The best charcuterie gift for her depends less on her and more on how she uses a board. Some people build one every Friday for two, some host the whole family, and some just want something lovely on the counter. We've grouped the picks that way, from a few dollars to a club that arrives all year.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { group: "For the counter and table", item: "dome", best: "Best for the counter" },
      { group: "For the counter and table", item: "slate", best: "Best for the host" },
      { group: "For the counter and table", item: "boska", best: "Best knife set" },
      { group: "For the counter and table", item: "laguiole", best: "Best knife set to give" },
      { group: "For the counter and table", item: "glasses", best: "Best for wine nights" },
      { group: "For the counter and table", item: "markers", best: "Best add-on" },
      { group: "For the counter and table", item: "storage", best: "Best for leftover cheese" },
      { group: "Treats", item: "honeycomb", best: "Best edible gift" },
      { group: "Treats", item: "hotHoney", best: "Best jar" },
      { group: "Treats", item: "chocolate", best: "Best small treat" },
      { group: "Treats", item: "figSpread", best: "Best jar" },
      { group: "Treats", item: "marcona", best: "Best salty snack" },
      { group: "Something that keeps arriving", item: "advent", best: "Best for December" },
      { group: "Something that keeps arriving", item: "club", best: "Best splurge" },
      { group: "Something that keeps arriving", item: "murraysClub", best: "Best monthly cheese club" },
      { group: "Something that keeps arriving", item: "igtFood", best: "Best wine advent calendar" },
      { group: "Books and printables", book: "two", best: "Best for a night in", why: "25 boards sized for two, from a first date to New Year's Eve, each with a shopping list, a prep countdown and a drink to pour. The gift that comes with a plan for Friday night." },
      { group: "Books and printables", book: "main", best: "Best for the board builder", why: "Fifty complete boards, from a book club afternoon to a bridal shower, each with the shopping list, amounts and build order." },
      { group: "Books and printables", item: "cheesePack", best: "Best printable" },
      { group: "Books and printables", item: "softGuide", best: "Best for the brie lover" }
    ],
    set: "her",
    faq: [
      ["What is a good charcuterie gift for a woman?", "Something that makes her board nicer to use or to look at: a glass cheese dome, a slate board with chalk, a Boska knife set, or a boxed honeycomb. In December, a cheese advent calendar is the gift people talk about."],
      ["What do you get a mom who loves charcuterie?", "A cheese-of-the-month club if she likes to try new cheeses, a board book if she hosts the family, or a slate board and knives if she builds boards often. Add a jar of fig spread or honeycomb so there's something to open and eat."],
      ["What is a romantic charcuterie gift?", "Boards for Two with a bottle of wine and a boxed honeycomb. Every board in the book is sized for two and comes with a drink to pour."],
      ["What charcuterie gift can I give her today?", "Buy a gift that starts later, like a cheese club or a cheese advent calendar, then print our free gift card, write the gift inside and give it in person."]
    ],
    related: [["Cheese advent calendars 2026", "/blog/cheese-advent-calendars-2026/"], ["Gifts for cheese lovers", "/gifts/cheese-lovers/"], ["Charcuterie gifts for him", "/gifts/for-him/"], ["Date night board for two", "/boards/date-night-board-for-two/"], ["Wine advent calendars 2026", "/gifts/wine-advent-calendars/"]]
  },
  {
    slug: "ship-well",
    card: "Charcuterie gifts that ship well",
    cardLine: "11 gifts that need no ice, even in warm weather",
    image: "/images/charcuterie-gift-basket-packing.jpg",
    seoTitle: "Meat and Cheese Gifts That Ship Without Ice (2026)",
    h1: "Charcuterie gifts that ship well: 11 meat and cheese gifts that need no ice",
    kicker: "Gift guide · Ships well",
    description: "11 charcuterie gifts that ship without ice: a whole dry salami, a shelf-stable sausage and cheese box, Marcona almonds, fig spread, honeycomb, cheese crisps, books and tools, plus the USDA rules for mailing food.",
    quick: "Ships without ice: a <strong>whole dry salami</strong> ($12–16), <strong>hard aged cheese</strong>, crackers, nuts and jars (USDA). Ready-made: a <strong>shelf-stable sausage and cheese box</strong> ($20–25). Add-on: a <strong>board book</strong>, so the box turns into a board.",
    intro: "Mailing a food gift goes wrong in one way: something that needed to stay cold sat in a warm truck. The fix is choosing food that never needed the cold in the first place. Whole dry salami, hard aged cheese, crackers, nuts, jars and chocolate all travel for days, which matters if the gift is going somewhere warm or sitting on a porch. Sending one now? Order perishable boxes by Dec 11. Shelf-stable gifts like these can still go USPS Priority Mail until Dec 18, or two-day UPS and FedEx until Dec 22.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". Food safety guidance is from the USDA's advice on mail-order food. We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { item: "salami", best: "Best meat to mail" },
      { item: "swissColony", best: "Best ready-made box" },
      { item: "marcona", best: "Best nuts" },
      { item: "figSpread", best: "Best jar" },
      { item: "honeycomb", best: "Best for a cheese lover" },
      { item: "cheeseCrisps", best: "Best crunchy add-on" },
      { item: "mustard", best: "Best cheap add-on" },
      { book: "main", best: "Best book to send with it", why: "Fifty complete boards with shopping lists. A salami and a jar are a snack; with the book they're the start of a board." },
      { item: "knives3", best: "Best tool to add" },
      { item: "hotHoney", best: "Best for spice lovers" },
      { item: "giftBox", best: "Best if you want a full box" }
    ],
    extra: {
      title: "What ships without ice, and what doesn't",
      body: "<ul><li><strong>No ice needed:</strong> whole, unopened hard salami and summer sausage, hard aged cheese such as aged cheddar or Parmigiano-Reggiano, country ham, crackers, nuts, honey, jams and chocolate. The USDA names hard salami, hard cheese and country ham as good choices to mail for this reason.</li><li><strong>Needs a cold pack:</strong> soft cheese (brie, burrata, fresh goat cheese), sliced deli meat, and anything labeled \"Keep Refrigerated\", even if it's smoked or vacuum-packed.</li><li><strong>Warm weather:</strong> chocolate can melt and soft cheese spoils. Send salami, hard cheese, nuts and jars, and ship early in the week so the box doesn't sit over a weekend.</li><li><strong>When it arrives:</strong> anything perishable should be below 40°F. If it isn't, don't eat it; ask the company for a replacement.</li></ul><p>Full rules and the USDA hotline are on our <a href=\"/gifts/#food-safety\">gift guide</a>. Packing it yourself? See <a href=\"/blog/charcuterie-gift-basket/\">how to pack a DIY gift basket</a>.</p>"
    },
    set: "ship",
    faq: [
      ["What meat and cheese gifts ship well in warm weather?", "Whole, unopened dry salami or summer sausage, hard aged cheese such as aged cheddar or Parmesan, crackers, nuts and jars. Skip soft cheese and sliced meat, and ship early in the week."],
      ["Does salami need to be refrigerated when shipped?", "A whole, unopened dry salami doesn't. It keeps about 6 weeks in the pantry. Once it's sliced, it needs the fridge."],
      ["Can you mail cheese without ice?", "Hard aged cheese, yes: aged cheddar, Parmigiano-Reggiano, aged Gouda. Soft cheese like brie or fresh goat cheese needs frozen gel packs or dry ice and a Keep Refrigerated label."],
      ["What is the last day to mail a food gift for Christmas 2026?", "For delivery by Christmas in the lower 48: USPS Ground Advantage Dec 17, Priority Mail Dec 18, Priority Mail Express Dec 19; UPS 2nd Day Air and FedEx 2Day Dec 22; overnight Dec 23. Ship perishables early in the week so they don't sit in a depot."],
      ["What should I do if a food gift arrives warm?", "Check it with a food thermometer. Perishable food should be below 40°F. If it's warmer, don't eat it or taste it; contact the company for a replacement."]
    ],
    related: [["Best charcuterie gift boxes, ranked", "/blog/best-charcuterie-gift-boxes/"], ["DIY charcuterie gift basket", "/blog/charcuterie-gift-basket/"], ["Why cured meat doesn't spoil", "/blog/why-cured-meat-doesnt-spoil/"], ["Last-minute charcuterie gifts", "/gifts/last-minute/"]]
  },
  {
    slug: "under-50",
    card: "Charcuterie gifts under $50",
    cardLine: "20 gifts up to $50, from $10 snacks to tools",
    image: "/images/charcuterie-gift-box-50.jpg",
    seoTitle: "Charcuterie Gifts Under $50: 20 Ideas for 2026",
    h1: "Charcuterie gifts under $50: 20 ideas that look like you spent more",
    kicker: "Gift guide · Under $50",
    description: "20 charcuterie gifts under $50: the Wüsthof cheese plane, a slate board with chalk, a cheese dome, Glencairn glasses and a meat and cheese box.",
    quick: "Best under $50: the <strong>Wüsthof cheese plane</strong> ($40–50) or a <strong>bamboo board with a knife drawer</strong> ($20–30) plus a jar of fig spread. Book lover: <strong>50 Boards, Built by Science</strong> ($25.99) with a <strong>slate board</strong>.",
    intro: "Up to $50 is where a charcuterie gift stops being a stocking stuffer and starts being something they keep for years. That's enough for a real tool, a good board, or a book with something to eat beside it.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { group: "Tools and boards", item: "wusthofPlane", best: "Best tool" },
      { group: "Tools and boards", item: "ctft", best: "Best board and knives" },
      { group: "Tools and boards", item: "slate", best: "Best board" },
      { group: "Tools and boards", item: "acacia", best: "Best wood board" },
      { group: "Tools and boards", item: "knives3", best: "Best under $15" },
      { group: "Tools and boards", item: "dome", best: "Best for the counter" },
      { group: "Tools and boards", item: "storage", best: "Best for the cheese lover" },
      { group: "For the drink", item: "glencairn", best: "Best for a whiskey drinker" },
      { group: "For the drink", item: "glasses", best: "Best pair of glasses" },
      { group: "For the drink", item: "aerator", best: "Best for red wine" },
      { group: "For the drink", item: "coasters", best: "Best for the home bar" },
      { group: "To eat", item: "swissColony", best: "Best meat and cheese box", why: "Beef summer sausage, Vermont sharp cheddar, crackers and mustard in one shelf-stable box, about $22. Small enough to add to a bigger gift." },
      { group: "To eat", item: "salami", best: "Best edible gift that keeps" },
      { group: "To eat", item: "honeycomb", best: "Best edible add-on" },
      { group: "To eat", item: "marcona", best: "Best snack" },
      { group: "To eat", item: "chocolate", best: "Best sweet" },
      { group: "Kits, books and printables", item: "kit", best: "Best hands-on gift" },
      { group: "Kits, books and printables", book: "main", best: "Best book", why: "Fifty complete boards with the shopping list, amounts and build order for each. At $25.99 it leaves room for a jar of fig spread or a slate board." },
      { group: "Kits, books and printables", book: "guide", best: "Best for the cheese nerd", why: "76 cheeses and 249 other board ingredients in one book: how each tastes, what pairs with it and why, and how much to buy per person." },
      { group: "Kits, books and printables", item: "cheesePack", best: "Best printable" }
    ],
    set: "u50",
    faq: [
      ["What is a good charcuterie gift under $50?", "A tool they'll use every time, like the Wüsthof cheese plane, or a board with knives, like a bamboo board with a knife drawer. A board book with a slate board also comes in under $50."],
      ["What can I put in a $50 charcuterie gift basket?", "A whole dry salami, an aged cheddar, crackers, a jar of fig spread, Marcona almonds and a small knife. Our DIY gift basket guide has a full $50 list."],
      ["Is a cheese knife set a good gift under $50?", "Yes. A bamboo board with a drawer of four knives runs about $20 to $30, so there's room to add a jar. Boska's Monaco+ set is a step up at about $50 to $65."],
      ["What charcuterie gift looks expensive but isn't?", "A slate board with chalk and a boxed honeycomb. Both look like they came from a cheese shop, and together they run about $35 to $50."]
    ],
    related: [["Charcuterie gifts under $25", "/gifts/under-25/"], ["Luxury charcuterie gifts", "/gifts/luxury/"], ["DIY charcuterie gift basket", "/blog/charcuterie-gift-basket/"]]
  },
  {
    slug: "teacher-coworker",
    card: "Teacher and coworker gifts",
    cardLine: "12 charcuterie gifts under $15",
    image: "/images/charcuterie-gift-box-25.jpg",
    seoTitle: "Teacher and Coworker Gifts Under $15: 12 Ideas (2026)",
    h1: "Teacher and coworker gifts under $15: 12 small charcuterie gifts",
    kicker: "Gift guide · Teacher and coworker",
    description: "12 charcuterie gifts under $15 for teachers, coworkers and Secret Santa: hot honey, fig spread, Marcona almonds, a cheese plane, honey dippers, slate cheese markers and Parmesan crisps.",
    quick: "Under $15 and easy to wrap: a jar of <strong>hot honey</strong> or <strong>fig spread</strong>, <strong>Marcona almonds</strong>, or a <strong>cheese plane</strong> ($7–18). Under $10: a jar of <strong>whole-grain mustard</strong> with a <strong>honey dipper</strong>.",
    intro: "A good small gift is something useful the person wouldn't buy for themselves, that doesn't need a shelf, and that's easy to tuck into a bag. Food does that best. Every pick here costs about $15 or less, and most of them are shelf-stable, so they can sit on a desk until the break. Ordering for the last day before break? Give Amazon Prime two days (two-day Prime runs until Dec 21), or pick up the jars and chocolate at a grocery store the night before.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { item: "hotHoney", best: "Best overall" },
      { item: "figSpread", best: "Best jar" },
      { item: "marcona", best: "Best snack" },
      { item: "plane", best: "Best tool" },
      { item: "knives3", best: "Best for the board builder" },
      { item: "markers", best: "Best for the host" },
      { item: "honeyDipper", best: "Best tiny add-on" },
      { item: "mustard", best: "Best under $10" },
      { item: "picks", best: "Best party add-on" },
      { item: "cheeseCrisps", best: "Best snack" },
      { item: "olives", best: "Best for the cheese lover" },
      { item: "chocolate", best: "Best sweet" }
    ],
    extra: {
      title: "Make it look like more",
      body: "<p>Pair one jar with one tool, like hot honey and a honey dipper, or fig spread and a cheese plane. Tie them together with twine and a tag that says what goes with what (\"hot honey + sharp cheddar\"). Two small things with a reason to go together look like a planned gift. Need a dozen? A jar of hot honey or Marcona almonds per person keeps the cost under $15 each.</p>"
    },
    set: "stocking",
    faq: [
      ["What is a good food gift for a teacher under $15?", "A jar of hot honey or fig spread, Marcona almonds, or a dark chocolate bar. They're shelf-stable, so they can wait on a desk until the break."],
      ["What is a good Secret Santa gift under $15 for a foodie?", "A cheese plane, a jar of hot honey with a honey dipper, or a set of slate cheese markers. All are useful, small and easy to wrap."],
      ["What is a good group gift for coworkers?", "Buy one jar per person (hot honey, fig spread or whole-grain mustard) and tie a honey dipper to each. It looks like more than it costs."],
      ["What if I need a dozen gifts by Friday?", "Buy the jars at a grocery store or warehouse club: hot honey, fig spread, mustard or a bag of Marcona almonds per person. Add a ribbon and a tag that says what to pair it with, and it costs well under $15 each."],
      ["Are food gifts OK for teachers?", "Usually, but check for allergies and school rules first. Nut-free picks here are hot honey, fig spread, mustard, the cheese plane, the honey dippers and the cheese markers."]
    ],
    related: [["Charcuterie stocking stuffers", "/gifts/stocking-stuffers/"], ["Charcuterie gifts under $25", "/gifts/under-25/"], ["White elephant gifts", "/gifts/white-elephant/"], ["Secret Santa gifts by budget", "/gifts/secret-santa/"]]
  },
  {
    slug: "has-everything",
    card: "For the person who has everything",
    cardLine: "10 gifts they won't already own",
    image: "/images/50-boards-49-showstopper-grand.webp",
    seoTitle: "Gifts for Someone Who Has Everything: 10 Ideas (2026)",
    h1: "Charcuterie gifts for someone who has everything: 10 they won't already own",
    kicker: "Gift guide · Has everything",
    description: "10 charcuterie gifts for the person who has everything: a cheese-of-the-month club, a cheese advent calendar, a mozzarella-making kit, Impossible Boards, a Laguiole set, an engraved board and a Boarderie board.",
    quick: "An experience: a <strong>cheese-of-the-month club</strong>, a <strong>cheese advent calendar</strong> or a <strong>mozzarella-making kit</strong> ($25–32). Has seen every board: <strong>Impossible Boards</strong>, 25 showpiece boards.",
    intro: "The person who has everything already owns a board, a knife set and a cheese plane. What they don't have is something that keeps arriving, something they make themselves, or a board nobody at their party has seen before. That's where these picks come from.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { item: "club", best: "Best gift that keeps arriving" },
      { item: "advent", best: "Best for December" },
      { item: "kit", best: "Best hands-on gift" },
      { item: "boarderie", best: "Best ready-to-serve board" },
      { item: "laguiole", best: "Best knife set" },
      { item: "engraved", best: "Best keepsake" },
      { book: "impossible", best: "Best for the host who has seen it all", why: "Twenty-five showpiece boards, from a salami dragon to a cheese cake, each with the trick that makes it work and a shopping list for 12 to 15." },
      { other: "ruhlman", best: "Best for learning to cure meat" },
      { item: "honeycomb", best: "Best small surprise" },
      { book: "world", best: "Best for the traveler", why: "Sixteen international boards, from Spain to Korea, with the shopping list for each. A trip they can take from the kitchen." }
    ],
    set: "luxury",
    faq: [
      ["What do you get a foodie who has everything?", "Something that keeps arriving, like a cheese-of-the-month club, or something they make themselves, like a mozzarella-making kit. A cheese advent calendar works for December."],
      ["What is a unique charcuterie gift?", "A book of showpiece boards like Impossible Boards, a home cheese-making kit, or a curing book like Ruhlman and Polcyn's Charcuterie for someone who wants to make their own salami."],
      ["Is an experience gift better than a thing?", "For someone who has everything, usually yes. A club or a kit gives them something new to try instead of something to store."]
    ],
    related: [["Luxury charcuterie gifts", "/gifts/luxury/"], ["Best cheese-of-the-month clubs", "/blog/best-cheese-of-the-month-clubs/"], ["Impossible boards", "/books/impossible-boards/"]]
  },
  // ---- Added 9 Nov 2026: four more gap guides (Secret Santa, Hanukkah,
  // wine advent calendars, personalized boards). Retailer links only, no
  // Amazon search links.
  {
    slug: "secret-santa",
    card: "Secret Santa charcuterie gifts",
    cardLine: "10 gifts at $10, $15, $20, $25 and $30",
    image: "/images/charcuterie-gift-box-25.jpg",
    seoTitle: "Secret Santa Gifts for Foodies 2026: 10 Ideas, $5 to $30",
    h1: "Secret Santa gifts for a foodie: 10 charcuterie gifts that fit the budget",
    kicker: "Gift guide · Secret Santa",
    description: "10 Secret Santa gifts for someone who loves cheese and charcuterie, sorted by budget: a cheese plane, hot honey, slate cheese markers, a 3-piece knife set, a board book and a bamboo board with knives.",
    quick: "<strong>$10:</strong> a <strong>cheese plane</strong> or a jar of <strong>hot honey</strong>. <strong>$15:</strong> a <strong>3-piece cheese knife set</strong> with a jar of fig spread. <strong>$20 to $25:</strong> <strong>Around the World in 16 Boards</strong>. <strong>$30:</strong> a <strong>bamboo board with a drawer of knives</strong>.",
    intro: "Secret Santa isn't white elephant. You drew one name, you know who it is, and there's a price everyone agreed to. So the goal is a gift that looks like you thought about them and lands right at the limit, not under it and not over it. Everything here is sorted by what it costs, with combinations that hit $10, $15, $20, $25 and $30. Exchange this week? The Amazon picks arrive in time with Prime if you order by Dec 18 for standard shipping or Dec 21 for two-day, and every budget below has a grocery-store version for tonight.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { item: "plane", best: "Best at $10" },
      { item: "hotHoney", best: "Best jar at $10" },
      { item: "knives3", best: "Best at $15" },
      { item: "markers", best: "Best for the office host" },
      { item: "figSpread", best: "Best add-on to hit the limit" },
      { book: "world", best: "Best at $20 to $25", why: "Sixteen international boards, from Spain to Korea, each with a shopping list and a prep countdown. A gift that turns into a party they throw later." },
      { item: "slate", best: "Best at $25 to $30" },
      { item: "ctft", best: "Best at $30" },
      { item: "chocolate", best: "Best sweet" },
      { item: "honeyDipper", best: "Best add-on to tie on" }
    ],
    extra: {
      title: "Hit the budget exactly",
      body: "<ul><li><strong>$10:</strong> a cheese plane, or a jar of hot honey with a wooden honey dipper.</li><li><strong>$15:</strong> a 3-piece cheese knife set and a jar of whole-grain mustard.</li><li><strong>$20:</strong> a cheese plane, a jar of fig spread and a bar of dark chocolate.</li><li><strong>$25:</strong> the Boards Around the World paperback, or a 3-piece knife set with fig spread and slate cheese markers.</li><li><strong>$30:</strong> a bamboo board with a drawer of knives, or two slate boards with chalk.</li></ul><p><strong>Secret Santa or white elephant?</strong> In Secret Santa you know who's opening it, so pick for them. In <a href=\"/gifts/white-elephant/\">white elephant</a> anyone can end up with it, so pick something everyone wants to steal.</p>"
    },
    set: "stocking",
    faq: [
      ["What is a good Secret Santa gift for someone who loves charcuterie?", "At $10, a cheese plane or a jar of hot honey. At $15, a 3-piece cheese knife set. At $25, a board book with shopping lists, like Boards Around the World. At $30, a bamboo board with a drawer of knives."],
      ["What is the difference between Secret Santa and white elephant?", "In Secret Santa you draw one person's name and buy for them. In white elephant, gifts are anonymous and can be stolen, so the gift has to appeal to everyone."],
      ["What is a good $10 Secret Santa gift for a foodie?", "A cheese plane, a jar of hot honey, slate cheese markers, or a whole-grain mustard with a honey dipper. All are useful and easy to wrap."],
      ["Will a Secret Santa gift ordered now arrive in time?", "With Amazon Prime, order by Friday, Dec 18 for standard shipping or Monday, Dec 21 for two-day. If the exchange is sooner, check the Arrives by date, or put together a grocery-store gift the night before."],
      ["What can I give for Secret Santa if I forgot?", "A grocery-store gift: a jar of hot honey or fig spread, a bar of good dark chocolate and a wedge of aged cheddar, tied together with ribbon."]
    ],
    related: [["White elephant gifts", "/gifts/white-elephant/"], ["Teacher and coworker gifts", "/gifts/teacher-coworker/"], ["Charcuterie gifts under $25", "/gifts/under-25/"], ["Stocking stuffers", "/gifts/stocking-stuffers/"], ["DIY charcuterie gift basket ($25, $50, $100)", "/blog/charcuterie-gift-basket/"]]
  },
  {
    slug: "hanukkah",
    card: "Hanukkah gifts for a charcuterie lover",
    cardLine: "10 gifts for eight nights, kosher kitchens included",
    image: "/images/hanukkah-charcuterie-board.jpg",
    shipNote: "Hanukkah 2026 starts the evening of Friday, Dec 4. Order by about Nov 30 so gifts arrive before the first night.",
    seoTitle: "Hanukkah Gifts 2026 for Foodies: 10 Cheese and Board Ideas",
    h1: "Hanukkah gifts for a cheese and board lover: 10 ideas for eight nights",
    kicker: "Gift guide · Hanukkah",
    description: "10 Hanukkah gifts for someone who loves cheese and boards, with kosher kitchens in mind: a plant-based board book, a separate dairy knife set, a glass cheese dome, a latke-bar board, dip cups and cheese storage bags. Hanukkah 2026 starts Dec 4.",
    quick: "For a dairy Hanukkah: a <strong>glass cheese dome</strong> or <strong>cheese storage bags</strong>. For a kosher kitchen: a <strong>new knife set kept for dairy</strong>, or <strong>Plant-Based Boards</strong>, whose boards have no meat or dairy. For the latke party: a <strong>wood board</strong> and <strong>small dip cups</strong> for applesauce and sour cream.",
    intro: "Hanukkah 2026 runs eight nights, from the evening of Friday, Dec 4 to Saturday, Dec 12. Cheese has a real place in it: many families eat dairy on Hanukkah, from cheese latkes to blintzes, in memory of Judith. If the person you're shopping for keeps kosher, two things matter. Meat and dairy aren't served together, so a board is either a dairy board or a meat board, with its own knives. And food gifts need a kosher symbol (a hechsher) on the package. Tools, boards and books avoid that question entirely, which is why most picks here aren't food.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We haven't checked any food below for kosher certification; if they keep kosher, look for a hechsher on the package or choose a tool or book. We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { book: "plant", best: "Best for a kosher kitchen", why: "Fifteen boards with no meat and no dairy, so with certified ingredients they're pareve and can be served alongside either kind of meal. Each comes with a shopping list and a build order." },
      { item: "knives3", best: "Best dairy knife set", why: "In a kosher kitchen, dairy and meat each get their own utensils. A new set of three cheese knives, kept for the dairy board, is a practical gift they'll use every night of Hanukkah." },
      { item: "dome", best: "Best for the dairy board" },
      { item: "acacia", best: "Best board for a latke bar", why: "A long acacia board holds a row of latkes with applesauce, sour cream and smoked salmon down the middle. Give it new, so they can set it aside for dairy or for meat." },
      { item: "ramekins", best: "Best for latke toppings", why: "Applesauce, sour cream, chives and caviar each need a small bowl. Most kitchens own two at most." },
      { item: "storage", best: "Best for the cheese lover" },
      { item: "slate", best: "Best for labeling dairy and meat", why: "Two black slate boards with chalk: write \"dairy\" on one and \"meat\" on the other, or the name of each cheese. Easy to keep apart." },
      { item: "glasses", best: "Best for the last night" },
      { item: "kit", best: "Best hands-on gift", why: "Fresh mozzarella in about an hour, a fun project for a cheese-lover's night of Hanukkah. For a kosher kitchen, use kosher-certified milk and rennet." },
      { book: "main", best: "Best for the family host", why: "Fifty complete boards with shopping lists, amounts and build order, including dairy-only boards like the all-cheese board. Pick the boards that fit their kitchen." }
    ],
    extra: {
      title: "Giving a cheese gift to someone who keeps kosher",
      body: "<ul><li><strong>Look for a hechsher.</strong> Cheese needs kosher certification because of how it's made, so a cheese without the symbol won't work, however good it is.</li><li><strong>Keep dairy and meat apart.</strong> Don't mix cheese and salami in one gift box. Send a dairy gift or a meat gift, not a charcuterie mix.</li><li><strong>New tools are always fine.</strong> A new board or knife set hasn't been used for meat or dairy yet, so they can decide which side of the kitchen it joins.</li><li><strong>When in doubt, give a book or a tool.</strong> No certification needed.</li></ul><p>Building the board yourself? See our <a href=\"/holidays/hanukkah/\">7 kosher-style Hanukkah boards</a>, from a latke and lox board to a dairy dessert board.</p>"
    },
    set: "cheese",
    faq: [
      ["When is Hanukkah 2026?", "Hanukkah 2026 begins at sundown on Friday, Dec 4 and ends at nightfall on Saturday, Dec 12. Order gifts that ship by about Nov 30 so they arrive before the first night."],
      ["What is a good Hanukkah gift for someone who loves cheese?", "A glass cheese dome, a new set of cheese knives for the dairy board, or cheese storage bags. If they keep kosher, give tools or books, or a cheese with a kosher symbol on the package."],
      ["Can I give a charcuterie gift box for Hanukkah?", "Only if they don't keep kosher. Most charcuterie boxes mix meat and cheese and aren't kosher-certified. For a kosher home, send a dairy gift or a meat gift, each with a hechsher, or choose a tool or a book."],
      ["Why do people eat cheese on Hanukkah?", "Many families eat dairy foods on Hanukkah, like cheese latkes and blintzes, to remember Judith, who in the traditional story fed salty cheese to an enemy general."]
    ],
    related: [["Hanukkah charcuterie board ideas", "/holidays/hanukkah/"], ["Gifts for cheese lovers", "/gifts/cheese-lovers/"], ["Vegan foodie gifts", "/gifts/vegan-foodie-gifts/"], ["Charcuterie gifts that ship well", "/gifts/ship-well/"]]
  },
  {
    slug: "wine-advent-calendars",
    card: "Wine advent calendars 2026",
    cardLine: "7 calendars from $50 to $230, what's still in stock",
    image: "/images/wine-cheese-board.png",
    seoTitle: "Best Wine Advent Calendars 2026: WSJ, Wine & Cheese Picks",
    h1: "The best wine advent calendars for 2026, and the cheese to pair with them",
    kicker: "Gift guide · Wine advent calendars",
    description: "2026 wine advent calendars, rechecked in December: WSJ Wine, In Good Taste, Total Wine at $49.99, Vinebox and Laithwaites, plus the cheese to pair.",
    quick: "Cheapest now: <strong>Total Wine's 2026 calendar</strong> ($49.99 special on Dec 7, often same-day pickup). Back in stock on Dec 8: <strong>WSJ Wine's calendar</strong> ($159.99, 24 bottles, no repeats). For a charcuterie lover: <strong>In Good Taste's Food Pairing calendar</strong> (about $115). Wine and cheese: add a <strong>cheese advent calendar</strong>.",
    intro: "A wine advent calendar holds 24 single-glass bottles (or 12 small vials) to open one a day through December. For someone who builds boards, it's the easy half of a pair: one glass of wine and one small cheese a night. It's December, so the real questions are what's still in stock and what still arrives. When we checked on Dec 7 and 8, WSJ Wine's calendar was back in stock in limited numbers, Total Wine's was on a $49.99 special, and In Good Taste, which has sold out six years running, showed mixed stock. A calendar that arrives late still works: start the day it lands and open two a night, or save it for the 12 nights before Christmas. Every calendar needs an adult 21 or over to sign for it, and some can't ship to every state.",
    method: "Prices and stock are from each retailer's 2026 page. WSJ Wine, In Good Taste, Total Wine and Vinebox were rechecked on 7 and 8 December 2026; Laithwaites was checked 9 November 2026. Calendars sell out and discounts come and go, so check the seller's page before you count on a price. We have no paid relationship with any retailer below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { item: "igtFood", best: "Best for a charcuterie lover" },
      { item: "totalWineAdvent", best: "Best value" },
      { item: "wsjAdvent", best: "Best no-repeat lineup" },
      { item: "igtMixed", best: "Best overall" },
      { item: "vinebox", best: "Best for tasting" },
      { item: "laithwaites", best: "Best in real glass bottles" },
      { item: "advent", best: "Best cheese calendar to pair" },
      { item: "slate", best: "Best board for a nightly pour" },
      { item: "glasses", best: "Best add-on" },
      { item: "aerator", best: "Best for the red nights" },
      { book: "main", best: "Best for January", why: "Fifty complete boards, including a wine and cheese board, for when the calendar is empty and they want to keep going. Each has a shopping list and build order." }
    ],
    extra: {
      title: "Before you order a wine advent calendar",
      body: "<ul><li><strong>Check the state.</strong> Wine can't ship everywhere. In Good Taste doesn't ship to AK, AR, DE, HI, MS, RI or UT. Check at checkout for any calendar.</li><li><strong>Someone 21+ has to sign.</strong> If nobody's home, the box goes back to the depot, so ship it to a work address or to yourself and hand it over.</li><li><strong>Bottles or vials?</strong> Most calendars hold 187ml bottles, one glass each. Vinebox uses 100ml vials, closer to a tasting pour.</li><li><strong>Others worth knowing:</strong> Costco sells a Wine Advent-ure calendar for about $100 in stores only.</li><li><strong>Want wine and cheese?</strong> Most wine calendars hold only wine, because cheese needs the fridge and wine doesn't. Give two calendars, a wine one and a cheese one, or pair any wine calendar with our DIY cheese advent plan.</li><li><strong>Make it a board a night.</strong> Pair it with a <a href=\"/blog/cheese-advent-calendars-2026/\">cheese advent calendar</a>. Our <a href=\"/blog/best-wine-for-charcuterie-board/\">best wines for a charcuterie board</a> covers what goes with what.</li></ul>"
    },
    set: "wine",
    faq: [
      ["What is the best wine advent calendar for 2026?", "Taste of Home picks In Good Taste's calendar as best overall (about $135 on offer for 24 bottles) and Total Wine's as best value ($49.99 on a special on Dec 7). For someone who loves charcuterie, In Good Taste's Food Pairing calendar (about $115) matches each wine with a food."],
      ["Is the WSJ wine advent calendar still available?", "It sells out most years. On Dec 8, 2026 WSJ Wine listed it as back in stock in limited numbers: 24 bottles of 187ml with no repeats, $159.99 with free shipping, arriving in 1 to 7 business days. Check the page before you count on it."],
      ["Is there a wine and cheese advent calendar?", "Most wine advent calendars hold only wine, because cheese needs the fridge and wine doesn't. The easy version is two calendars: a wine calendar plus a cheese advent calendar, or our DIY Cheese Advent Calendar Kit."],
      ["How much wine is in a wine advent calendar?", "Most hold 24 bottles of 187ml, one glass each, about six standard bottles in total. Vinebox uses 100ml vials instead."],
      ["Can wine advent calendars ship to every state?", "No. Wine shipping depends on state law. In Good Taste doesn't ship to Alaska, Arkansas, Delaware, Hawaii, Mississippi, Rhode Island or Utah, and every calendar needs an adult 21+ to sign for it."],
      ["What cheese goes with a wine advent calendar?", "One small piece a night: a cheese advent calendar does it for you, or our DIY Cheese Advent Calendar Kit plans 12 or 24 nights of cheese from the store."],
      ["Is it too late to buy a wine advent calendar in December?", "No. Start it the day it arrives and open two a night, or use it for the 12 nights before Christmas starting Dec 13. Some sellers ship in 1 to 7 business days, and Total Wine stores often have them for same-day pickup."]
    ],
    related: [["Cheese advent calendars 2026", "/blog/cheese-advent-calendars-2026/"], ["Gifts for wine and cheese lovers", "/gifts/wine-and-cheese-lovers/"], ["Best wine for a charcuterie board", "/blog/best-wine-for-charcuterie-board/"]]
  },
  {
    slug: "personalized-boards",
    card: "Personalized and engraved boards",
    cardLine: "8 boards worth engraving, and when to order",
    image: "/images/best-charcuterie-boards.jpg",
    seoTitle: "Personalized Charcuterie Boards: 8 Engraved Gifts (2026)",
    h1: "Personalized charcuterie boards: 8 engraved boards worth giving",
    kicker: "Gift guide · Personalized",
    description: "8 personalized and engraved charcuterie boards for 2026: a Mark & Graham wood and marble board, a sleigh board, an oak board and decanter set, and Uncommon Goods' family recipe, map and swivel boards, plus how to order one in time.",
    quick: "For a monogram: a <strong>Mark & Graham engraved board</strong> ($45–70). For a story: a <strong>family recipe board</strong> ($100) or a <strong>custom map board</strong> ($55–75) from Uncommon Goods. Order by: <strong>Thanksgiving</strong>, because engraving takes extra days.",
    intro: "A personalized board is the one charcuterie gift that can't be regifted, which is why it works for weddings, a first home and the parent who has everything. It's also the slowest gift to get: every board is made to order, so engraving adds days before it even ships. Order before Thanksgiving for Christmas, check the spelling twice, and choose a board you'll serve on rather than cut on, so the engraving lasts.",
    method: "Prices are as listed by each retailer on 9 November 2026, including engraving where shown. Making and shipping times change in December, so check the delivery date at checkout. We have no paid relationship with any retailer below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { item: "engraved", best: "Best overall" },
      { item: "ugRecipe", best: "Best keepsake" },
      { item: "ugMap", best: "Best for a first home or a wedding" },
      { item: "mgSleigh", best: "Best for Christmas" },
      { item: "ugSwivel", best: "Best with knives built in" },
      { item: "mgOak", best: "Best for a wine lover" },
      { item: "ugMonogram", best: "Best for a cheese-and-crackers person" },
      { item: "markers", best: "Best if you're out of time", why: "Not engraved, but personal: slate cheese markers you can write their name or their favorite cheeses on in chalk. Ships fast, so it works after the engraving deadline." },
      { book: "main", best: "Best to give with it", why: "Fifty complete boards with shopping lists and build order, so the new board gets used at the next party, not just admired on the counter." }
    ],
    extra: {
      title: "How to order a personalized board",
      body: "<ul><li><strong>Order before Thanksgiving.</strong> Engraved boards are made to order. In December, making time and shipping both slow down.</li><li><strong>Check the spelling, then check it again.</strong> Personalized items usually can't be returned. Ask for a proof if the shop offers one.</li><li><strong>Monograms:</strong> a traditional three-letter monogram puts the last-name initial in the middle, larger (first, LAST, middle). For a couple, use their first initials either side of the shared last initial.</li><li><strong>Serve, don't cut.</strong> Knife marks wear down engraving. Engrave the handle or one edge if they'll cut on it, and oil wood boards with food-safe mineral oil.</li><li><strong>Etsy and local makers</strong> often engrave for less. Check the processing time on the listing before you order: it's usually listed separately from shipping.</li></ul>"
    },
    set: "home",
    faq: [
      ["When should I order a personalized charcuterie board for Christmas?", "Before Thanksgiving (Nov 26, 2026). Engraving adds making time before the board ships, and December shipping is slower."],
      ["Can you cut on an engraved charcuterie board?", "You can, but knife marks wear the engraving down. Use the engraved board for serving, or choose one engraved on the handle or edge."],
      ["What should I engrave on a charcuterie board?", "A monogram, a family name and the year, a wedding date, or something only they'd recognize, like a family recipe or the map around their first home."],
      ["How do you write a monogram on a cheese board?", "For one person, a traditional monogram is first initial, LAST initial (larger, in the middle), middle initial. For a couple, put their two first initials either side of the shared last initial."],
      ["Is a personalized board a good wedding gift?", "Yes. It's one gift they won't get twice, and a board with their names and wedding date gets used at every party they host."]
    ],
    related: [["Housewarming gifts", "/gifts/housewarming/"], ["The best charcuterie boards to buy", "/blog/best-charcuterie-boards/"], ["Luxury charcuterie gifts", "/gifts/luxury/"], ["For the person who has everything", "/gifts/has-everything/"]]
  },
  {
    slug: "last-minute",
    calendar: true,
    card: "Last-minute charcuterie gifts",
    cardLine: "Still ships, pick up today, or instant",
    image: "/images/charcuterie-gift-basket-packing.jpg",
    seoTitle: "Last-Minute Charcuterie Gifts 2026: 11 That Still Make It",
    h1: "Last-minute charcuterie gifts: 11 that still make it for Christmas",
    kicker: "Gift guide · Last minute",
    description: "11 last-minute charcuterie gifts: what still ships by Dec 24 (Amazon Prime, Harry & David overnight), what to pick up today, and instant gifts.",
    quick: "<strong>Still ships:</strong> Harry & David's meat and cheese box (standard until Dec 18, overnight until Dec 23) or Amazon Prime picks (two-day until Dec 21). <strong>Pick up today:</strong> Total Wine's advent calendar or a grocery-store board kit. <strong>Instant:</strong> our ebook, a Murray's digital gift card or a cheese club gift.",
    intro: "A last-minute gift only works if it doesn't look last-minute. There are three ways to get there: order something that still ships in time, pick something up today, or give something with nothing to ship at all, like a download, a gift card or a club that starts in January. The picks below are sorted in that order, with the real cutoff dates for each.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". The Total Wine price, Murray's gift options and every shipping cutoff here were checked on Dec 7 and 8, 2026, from Amazon, Harry & David, Murray's, USPS, UPS and FedEx. Cutoffs are recommendations, not guarantees, so check the delivery date at checkout. We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { group: "Order today, still arrives", item: "harryDavid", best: "Best box that still ships", why: "Harry & David's standard shipping runs until Fri, Dec 18 and overnight until Wed, Dec 23 (order express by 10am Pacific). About 5.5 lb of sausage, salami, cheese and crackers: our top-ranked gift box." },
      { group: "Order today, still arrives", item: "knives3", best: "Best Prime add-on", why: "Cheap, light and Prime-eligible in most areas: order by Dec 18 for Prime standard shipping or Dec 21 for Prime two-day. Tie it to a jar and it's a gift." },
      { group: "Order today, still arrives", item: "honeycomb", best: "Best jar to ship" },
      { group: "Order today, still arrives", item: "hotHoney", best: "Best stocking add-on" },
      { group: "Pick it up today", item: "totalWineAdvent", best: "Best wine gift to pick up", why: "Many Total Wine stores offer same-day pickup, and on Dec 7 it was a $49.99 special, down from $89.99. It's late for a 24-day calendar, so give it as 24 small bottles for the holidays, or open two a night." },
      { group: "Pick it up today", item: "salami", best: "Best for a DIY kit", why: "Unopened, a whole dry salami keeps about 6 weeks in the pantry (USDA), so it can sit under the tree. Most grocery stores stock one in the deli case." },
      { group: "Pick it up today", item: "mustard", best: "Best grocery-store add-on" },
      { group: "Nothing to ship", book: "main", best: "Best instant gift", why: "Buy the ebook and the download link arrives by email in minutes. Forward it, or print our free \"Your first board is on me\" gift card and write the book's name inside. Fifty boards with shopping lists means the gift turns into a party." },
      { group: "Nothing to ship", book: "world", best: "Best instant gift under $20", why: "Sixteen international boards with shopping lists and prep countdowns. The ebook is the easy add-on to a bottle of wine you're bringing anyway." },
      { group: "Nothing to ship", item: "murraysCard", best: "Best instant gift from a cheese shop" },
      { group: "Nothing to ship", item: "murraysClub", best: "Best gift that starts later" }
    ],
    extra: {
      xmas: true,
      title: "How much time do you have?",
      body: "<ul><li><strong>Until Fri, Dec 11:</strong> anything, including perishable meat and cheese boxes. Amazon's free shipping without Prime ends today too.</li><li><strong>Until Fri, Dec 18:</strong> USPS Priority Mail, Amazon Prime standard shipping and Harry &amp; David standard shipping.</li><li><strong>Until Mon, Dec 21 or Tue, Dec 22:</strong> Amazon Prime two-day (Dec 21), UPS 3 Day Select and FedEx Express Saver (Dec 21), and two-day UPS, FedEx and Harry &amp; David (Dec 22).</li><li><strong>Until Wed, Dec 23:</strong> overnight. Amazon One-Day on eligible items, UPS Next Day Air, FedEx Overnight, and Harry &amp; David overnight by 10am Pacific.</li><li><strong>Christmas Eve:</strong> Amazon Same-Day in some areas, anything a store will hold for pickup, or a gift with nothing to ship.</li></ul><p class=\"gf-fine\">Dates from Amazon, Harry &amp; David, USPS, UPS and FedEx holiday pages, checked Dec 8, 2026. They're recommendations, not guarantees.</p><h3>The one-trip DIY board kit (about $40–60)</h3><p>One grocery run covers it: a wood board, two travel-friendly cheeses such as aged Gouda and Parmigiano-Reggiano, a whole dry salami, one jar of jam or honey, crackers, a bag of nuts and a small cheese knife. Wrap it in cellophane, add a ribbon, and tuck in a printed board plan. Full lists at $25, $50 and $100 are in our <a href=\"/blog/charcuterie-gift-basket/\">DIY gift basket guide</a>.</p>"
    },
    set: "starter",
    faq: [
      ["What is a good last-minute charcuterie gift?", "An ebook. Buy 50 Boards, Built by Science as a PDF, then forward the download email or print our free gift card and write the book's name on it. It arrives in minutes and looks planned."],
      ["What charcuterie gifts can I get the same day?", "An ebook or a Murray's digital gift card (both arrive by email), a cheese club gift with a printed welcome letter, a wine advent calendar from a Total Wine store, or a DIY board kit from the grocery store."],
      ["When is the last day to order on Amazon for Christmas 2026?", "Free shipping without Prime: Dec 11. Prime standard: Dec 18. Prime two-day: Dec 21. One-Day: Dec 23 on eligible items. Same-Day: Dec 24 in some areas. Check the Arrives by date for your ZIP code."],
      ["What's the last day to order a meat and cheese gift box for Christmas?", "Harry & David's cutoffs for Christmas are Dec 18 for standard shipping, Dec 21 for 3-day, Dec 22 for 2-day and Dec 23 for overnight (express by 10am Pacific). Other brands differ, so check at checkout."],
      ["How do I give a digital gift in person?", "Print our free \"Your first board is on me\" gift card, write the book's name inside, and put it in an envelope or tie it to a jar of fig spread."],
      ["Is a gift subscription a good last-minute gift?", "Yes. A cheese club needs nothing to ship by the holiday. Murray's puts your gift message on the club's welcome letter, which you can print or forward, and the first box arrives later."]
    ],
    related: [["Cheese and charcuterie club gifts", "/gifts/subscription-gifts/"], ["DIY charcuterie gift basket ($25, $50, $100)", "/blog/charcuterie-gift-basket/"], ["Stocking stuffers", "/gifts/stocking-stuffers/"], ["Charcuterie gifts under $25", "/gifts/under-25/"]]
  },
  {
    slug: "under-100",
    card: "Charcuterie gifts under $100",
    cardLine: "20 gifts from $50 to $100",
    image: "/images/charcuterie-gift-basket.jpg",
    seoTitle: "Charcuterie Gifts Under $100: 20 Ideas for 2026",
    h1: "Charcuterie gifts under $100: 20 gifts that feel like a splurge",
    kicker: "Gift guide · Under $100",
    description: "20 charcuterie gifts from $50 to $100: a Laguiole knife set, engraved and map boards, Wisconsin and Di Bruno boxes, cheese clubs and a wine advent calendar.",
    quick: "Best under $100: the <strong>Laguiole cheese knife set</strong> ($55–70). Food they'll share: the <strong>Wisconsin Cheese Company Man Cave box</strong> (about $80). Most personal: a <strong>custom map board</strong> ($55–75).",
    intro: "Between $50 and $100 is the sweet spot for a gift to a parent, a close friend or a host who has fed you all year. It buys a tool good enough to keep for decades, a personalized board, or a box of food big enough for the whole family.",
    method: "Prices are typical ranges, checked November 2026. We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { group: "Knives and tools to keep", item: "laguiole", best: "Best overall" },
      { group: "Knives and tools to keep", item: "boska", best: "Best everyday knives" },
      { group: "Boards and keepsakes", item: "ugMap", best: "Best personalized board" },
      { group: "Boards and keepsakes", item: "engraved", best: "Best engraved board" },
      { group: "Boards and keepsakes", item: "ugSwivel", best: "Best compact board" },
      { group: "Boards and keepsakes", item: "ugMonogram", best: "Best monogram board" },
      { group: "Boards and keepsakes", item: "mgSleigh", best: "Best holiday board" },
      { group: "Boards and keepsakes", item: "mgOak", best: "Best board and wine set" },
      { group: "Boards and keepsakes", item: "ugRecipe", best: "Best family keepsake", why: "A family recipe, in the original handwriting, engraved into the board, for about $100. Order it early: engraving adds one to two weeks." },
      { group: "Food boxes", item: "manCave", best: "Best meat and cheese box" },
      { group: "Food boxes", item: "diBrunoAbb", best: "Best gourmet box" },
      { group: "Food boxes", item: "harryDavid", best: "Best right at $100", why: "About 6 lb of sausage, salami, cheese and crackers for about $100 to $120: the classic box, at the top of this budget." },
      { group: "Clubs and calendars", item: "murraysClub", best: "Best gift that keeps coming", why: "A month of Murray's Cheese Explorer's Club is about $70 with free shipping: cheeses picked by a Murray's cheesemonger, arriving after the holidays when everyone's tired of leftovers." },
      { group: "Clubs and calendars", item: "formaggioClub", best: "Best charcuterie club month" },
      { group: "Clubs and calendars", item: "igourmetClub", best: "Best butcher-block subscription month" },
      { group: "Clubs and calendars", item: "gourmetClub", best: "Best two months of cheese", why: "From $45.95 a month, so two months fits under $100 and gives them a second box to look forward to." },
      { group: "Clubs and calendars", item: "advent", best: "Best for December" },
      { group: "Clubs and calendars", item: "totalWineAdvent", best: "Best wine advent calendar under $100" },
      { group: "Books", book: "main", best: "Best book", why: "Fifty complete boards with the shopping list, amounts and build order for each. Pair the $25.99 paperback with a board or knife set and you're still under $100." },
      { group: "Books", book: "guide", best: "Best for the cheese nerd", why: "76 cheeses and 249 other board ingredients in one book: how each tastes, what pairs with it and why. Give it with a cheese plane or a slate board." }
    ],
    set: "cheese",
    faq: [
      ["What is a good charcuterie gift under $100?", "A French cheese knife set like Laguiole's 3-piece set, a personalized board, or a box of meat and cheese like Wisconsin Cheese Company's Man Cave, which is about $80."],
      ["Is a cheese club a good gift under $100?", "Yes. One month of Murray's Cheese Explorer's Club is about $70 with free shipping, and nothing has to arrive by the holiday: print the confirmation and give it."],
      ["What meat and cheese gift box is under $100?", "Wisconsin Cheese Company's Ultimate Man Cave (about $80) and Di Bruno Bros.' Abbondanza (about $100). Harry & David's Ultimate box runs a little over, at about $110."],
      ["How long does an engraved board take to arrive?", "Allow one to two weeks for engraving and shipping in December. If you're short on time, give a knife set or a box instead."]
    ],
    related: [["Charcuterie gifts under $50", "/gifts/under-50/"], ["Luxury charcuterie gifts", "/gifts/luxury/"], ["Personalized charcuterie boards", "/gifts/personalized-boards/"], ["Best charcuterie gift boxes", "/blog/best-charcuterie-gift-boxes/"]]
  },
  {
    slug: "couples",
    card: "Gifts for couples",
    cardLine: "10 gifts for two people who love a board",
    image: "/images/50-boards-18-date-night-board-for-two.webp",
    seoTitle: "Gifts for Couples Who Love Food: 10 Charcuterie Ideas (2026)",
    h1: "Gifts for couples: 10 charcuterie gifts for a night in",
    kicker: "Gift guide · For couples",
    description: "10 gifts for couples who love food: a board and decanter set, a custom map board, a salami club, wine glasses, honeycomb, dark chocolate and Boards for Two for a night in.",
    quick: "Best for couples: <strong>Boards for Two</strong> with a pair of <strong>wine glasses</strong>. Most personal: a <strong>custom map board</strong> of their first home ($55–75). A gift for the whole year: the <strong>Olympia Provisions salami club</strong> ($105 for 6 months).",
    intro: "A couple is easy to shop for if you give them a plan instead of a thing: one evening in, a board built for two, and something to pour. Every pick here is about sharing, and most of them come with the next date night already planned.",
    method: "Prices are typical ranges, checked November 2026. We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { book: "two", best: "Best book for a night in", why: "Twenty-five boards sized for two people, each with a short shopping list, so nothing goes to waste. It turns a gift into a standing date night." },
      { item: "mgOak", best: "Best overall" },
      { item: "glasses", best: "Best under $20" },
      { item: "ugMap", best: "Best personalized gift" },
      { item: "opSalami", best: "Best gift for the whole year" },
      { item: "honeycomb", best: "Best edible add-on" },
      { item: "chocolate", best: "Best sweet" },
      { item: "aerator", best: "Best for red wine drinkers" },
      { item: "cardDeck", best: "Best small add-on" },
      { item: "knives3", best: "Best starter tools" }
    ],
    extra: {
      title: "A board for two in 15 minutes",
      body: "<p>For two people, think small and generous: 3 to 4 oz of cheese in two styles (one soft, one aged), 2 to 3 oz of one cured meat, a handful of crackers, one jar (honey or fig spread) and something fresh, like grapes or apple slices. Build it on a small board or a dinner plate so it looks full. Our <a href=\"/books/boards-for-two/\">Boards for Two</a> book has 25 of these with exact shopping lists.</p>"
    },
    set: "her",
    faq: [
      ["What is a good gift for a couple who loves food?", "A board book for two with a pair of wine glasses, a personalized board, or a food club like a salami of the month that arrives every month for both of them."],
      ["What is a good Christmas gift for a couple?", "Something they share: Boards for Two with glasses and a honeycomb, or a board-and-decanter set. A 6-month salami club ($105) is easy to give on Christmas morning."],
      ["How much charcuterie for two people?", "About 3 to 4 oz of cheese and 2 to 3 oz of meat for a board as a snack, or double that if it's dinner."],
      ["Is a personalized board a good couples gift?", "Yes, especially a map of a place that matters to them. Order early: engraving adds one to two weeks in December."]
    ],
    related: [["Charcuterie gifts for her", "/gifts/for-her/"], ["Charcuterie gifts for men", "/gifts/for-him/"], ["Gifts for wine and cheese lovers", "/gifts/wine-and-cheese-lovers/"], ["Personalized charcuterie boards", "/gifts/personalized-boards/"]]
  },
  {
    slug: "in-laws",
    card: "Gifts for in-laws and parents",
    cardLine: "10 safe, generous gifts for the family",
    image: "/images/50-boards-06-holiday-entertaining.webp",
    seoTitle: "Gifts for In-Laws and Parents: 10 Food Gifts (2026)",
    h1: "Gifts for in-laws and parents: 10 food gifts the whole family shares",
    kicker: "Gift guide · In-laws and parents",
    description: "10 food gifts for in-laws and parents: a Harry & David meat and cheese box, an engraved family recipe board, a Laguiole knife set, a salami club, a cheese dome and our board book.",
    quick: "Safest pick: the <strong>Harry & David Ultimate Meat and Cheese box</strong> (about $110). Most meaningful: a <strong>family recipe board</strong> engraved in a parent's handwriting (about $100). Under $50: a <strong>glass cheese dome</strong> with a <strong>honeycomb</strong>.",
    intro: "In-laws and parents are hard to shop for because they already own what they need and you don't want to guess wrong. Food solves both problems: it gets used, it gets shared at the next family meal, and nobody has to find a shelf for it. These are the gifts that feel generous without being personal in a risky way.",
    method: "Prices are typical ranges, checked November 2026. We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { item: "harryDavid", best: "Best overall" },
      { item: "ugRecipe", best: "Most meaningful" },
      { book: "main", best: "Best for the family host", why: "Fifty complete boards, including holiday and family boards, each with a shopping list and amounts. For the parent who always hosts." },
      { item: "laguiole", best: "Best keepsake" },
      { item: "opSalami", best: "Best gift that keeps coming" },
      { item: "diBrunoAbb", best: "Best gourmet box" },
      { item: "mgOak", best: "Best for wine drinkers" },
      { item: "dome", best: "Best under $50" },
      { item: "honeycomb", best: "Best edible add-on" },
      { item: "chocolate", best: "Best sweet" }
    ],
    extra: {
      title: "How to pick a safe gift for in-laws",
      body: "<ul><li><strong>Ask about diets first.</strong> Check with your partner for allergies, low-sodium or low-sugar diets before sending cured meat or sweets.</li><li><strong>Pick something to share.</strong> A box that feeds the whole family at the next gathering beats a personal item.</li><li><strong>Mind the fridge.</strong> If they travel over the holidays, choose shelf-stable food like summer sausage and hard cheese, or a club that starts in January.</li><li><strong>Keep it easy to use.</strong> A board that's ready to serve beats a kit that needs assembly.</li></ul>"
    },
    set: "host",
    faq: [
      ["What is a good food gift for in-laws?", "A meat and cheese box they can share at the next family meal, like Harry & David's Ultimate box, or a family recipe board engraved in a parent's handwriting."],
      ["What should I get my parents for Christmas who have everything?", "Something they'll use up or that marks a memory: a food club that arrives monthly, a family recipe board, or a gourmet box for the holiday table."],
      ["Is a charcuterie gift box a good gift for parents?", "Yes. It's easy to share, nothing needs a shelf, and the shelf-stable boxes keep for weeks if they're traveling."],
      ["How much should I spend on a gift for in-laws?", "Most people spend between $50 and $100. Every pick here except the luxury box fits that range."]
    ],
    related: [["Gifts for someone who has everything", "/gifts/has-everything/"], ["Charcuterie gifts under $100", "/gifts/under-100/"], ["Best charcuterie gift boxes", "/blog/best-charcuterie-gift-boxes/"], ["Hostess gifts", "/gifts/hostess-gifts/"]]
  },
  {
    slug: "subscription-gifts",
    card: "Charcuterie and cheese club gifts",
    cardLine: "10 food clubs you can still give on Christmas morning",
    image: "/images/charcuterie-gift-basket-packing.jpg",
    seoTitle: "Charcuterie and Cheese Club Gifts: 10 Subscriptions (2026)",
    h1: "Charcuterie and cheese club gifts: 10 food subscriptions to give",
    kicker: "Gift guide · Subscriptions",
    description: "10 charcuterie, cheese and food subscription gifts: Olympia Provisions salami club, Formaggio Kitchen and igourmet charcuterie clubs, Murray's cheese club, Zingerman's bacon and food clubs, with prices.",
    quick: "Best value: <strong>Olympia Provisions Salami of the Month</strong> ($105 for 6 months). Best charcuterie club: <strong>Formaggio Kitchen</strong> ($85 a month). Best cheese club: <strong>Murray's</strong> (about $70 a month). All of them can be given on Christmas morning.",
    intro: "A food club is the one gift that's never late. You order it today, print or forward the gift note, and the first box arrives after the holidays, when everyone's done with leftovers. It's also the gift that keeps reminding them who sent it. These are the charcuterie, cheese and pantry clubs worth giving, with what's inside and what each costs.",
    method: "Prices are from each club's own page, checked November 29, 2026; plans and prices change, so check at checkout. Cheese club details come from our ranked guide to cheese clubs. We have no paid relationship with any club below.",
    shipNote: "Nothing has to arrive by Christmas: order the club, then print or forward the gift note. Most clubs let you pick the month the first box ships.",
    picks: [
      { item: "opSalami", best: "Best value" },
      { item: "formaggioClub", best: "Best charcuterie club" },
      { item: "murraysClub", best: "Best cheese club" },
      { item: "igourmetClub", best: "Best with tasting notes" },
      { item: "zingBacon", best: "Best for a bacon lover" },
      { item: "gourmetClub", best: "Best cheese club on a budget" },
      { item: "zingExplorer", best: "Best for the curious cook" },
      { item: "zingCheese", best: "Best prepaid cheese club" },
      { item: "opCharcClub", best: "Best splurge" },
      { item: "diBrunoBig", best: "Best for the host who has everything" }
    ],
    extra: {
      title: "How to give a food club on Christmas morning",
      body: "<ol><li><strong>Pick a prepaid plan</strong> (3, 6 or 12 months) so they're never billed and nothing renews by surprise.</li><li><strong>Choose the first ship month.</strong> January is ideal: no holiday shipping delays and nobody's fridge is full.</li><li><strong>Print the gift note.</strong> Olympia Provisions and Zingerman's offer printable cards, and Murray's puts your gift message on the club's welcome letter, which you can print or forward. Or use our <a href=\"/gifts/#gift-card\">free printable gift card</a>.</li><li><strong>Add something to unwrap,</strong> like a cheese knife or a jar of fig spread, so there's a box under the tree.</li></ol>"
    },
    faq: [
      ["What is the best charcuterie subscription gift?", "Olympia Provisions' Salami of the Month Club is the best value at $105 for 6 months. Formaggio Kitchen's Charcuterie Club ($85 a month) is the best full charcuterie box."],
      ["Can I give a food subscription for Christmas if it's too late to ship?", "Yes. That's the best thing about a club: buy it, print the gift note and choose a January start. Nothing has to arrive by Christmas."],
      ["What is the best cheese of the month club to give?", "Murray's Cheese Explorer's Club, about $70 a month with free shipping. For a set price, Zingerman's sells a 3-month Artisan Cheese Club for $250. Our full ranking compares seven clubs."],
      ["What if I'd rather let them choose?", "Give a gift card. Murray's sells digital gift cards from $50 to $450 in steps of $50, emailed in minutes, so they can pick a club, cheeses or a class themselves."],
      ["Do food subscriptions renew automatically?", "Monthly plans usually do until canceled. Prepaid gift plans (3, 6 or 12 months) don't, which is why they're better as gifts."],
      ["How much does a salami of the month club cost?", "Olympia Provisions charges $105 for a 6-month gift and $185 for 12 months. Charcuterie clubs with several items run about $85 to $89 a month."]
    ],
    related: [["Best cheese-of-the-month clubs, ranked", "/blog/best-cheese-of-the-month-clubs/"], ["Last-minute charcuterie gifts", "/gifts/last-minute/"], ["Gifts for someone who has everything", "/gifts/has-everything/"], ["Luxury charcuterie gifts", "/gifts/luxury/"]]
  }
  ,
  // Added 1 Dec 2026 (gift hub audit v2, down-the-road #1): the first guides past
  // Christmas. Valentine's Day 2027 is Sunday, Feb 14; Galentine's Day is Sat, Feb 13.
  {
    slug: "valentines-day",
    card: "Valentine's Day charcuterie gifts",
    cardLine: "16 gifts for a night in for two",
    image: "/images/50-boards-21-valentines-day.webp",
    seoTitle: "Valentine's Day Charcuterie Gifts 2027: 16 Ideas for Two",
    h1: "Valentine's Day charcuterie gifts: 16 ideas for a night in",
    kicker: "Gift guide · Valentine's Day",
    description: "16 Valentine's Day charcuterie gifts for 2027: a board and decanter set, a custom map board, honeycomb, dark chocolate, a salami club and Boards for Two.",
    quick: "Best Valentine's gift: the <strong>Mark & Graham oak board and wine decanter set</strong> ($55–68). Most personal: a <strong>custom map board</strong> of where you met ($55–75; order by about Feb 1 for engraving). For the night itself: <strong>Boards for Two</strong> with <strong>wine glasses</strong> and <strong>dark chocolate</strong>.",
    intro: "Valentine's Day 2027 falls on a Sunday, which makes it a night in more than a night out. The best charcuterie gift turns that evening into a plan: a board built for two, something to pour and something sweet. Everything here is sized for two people, and the keepsakes stay on the counter long after February 14.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { group: "Keepsakes for two", item: "mgOak", best: "Best overall" },
      { group: "Keepsakes for two", item: "ugMap", best: "Best personalized board", why: "A map of where you met, got engaged or first lived, engraved into the board. Engraving adds one to two weeks, so order by about February 1." },
      { group: "Keepsakes for two", item: "ugMonogram", best: "Best monogram board" },
      { group: "Keepsakes for two", item: "dome", best: "Best keepsake under $30" },
      { group: "Keepsakes for two", item: "laguiole", best: "Best splurge" },
      { group: "For the night itself", item: "glasses", best: "Best under $20" },
      { group: "For the night itself", item: "chocolate", best: "Best sweet" },
      { group: "For the night itself", item: "honeycomb", best: "Best with cheese" },
      { group: "For the night itself", item: "hotHoney", best: "Best for a spicy-sweet board" },
      { group: "For the night itself", item: "marcona", best: "Best salty bite" },
      { group: "A gift for the whole year", item: "opSalami", best: "Best gift that keeps arriving" },
      { group: "A gift for the whole year", item: "murraysClub", best: "Best cheese club" },
      { group: "The plan and small add-ons", book: "two", best: "Best book for a night in", why: "Twenty-five boards sized for two people, each with a short shopping list, so nothing goes to waste. It turns one Valentine's night into a standing date." },
      { group: "The plan and small add-ons", item: "cardDeck", best: "Best printable" },
      { group: "The plan and small add-ons", item: "aerator", best: "Best for red wine" },
      { group: "The plan and small add-ons", item: "figSpread", best: "Best jar" }
    ],
    extra: {
      title: "A Valentine's board for two in 15 minutes",
      body: "<p>Shopping for chocolate, bubbly or a fondue set? See <a href=\"/blog/best-valentines-day-treats/\">the best Valentine's Day treats</a>.</p><p>For two people, think small and generous: 3 to 4 oz of cheese in two styles (one soft, like brie, and one aged), 2 to 3 oz of one cured meat, a handful of crackers, strawberries or raspberries, a few squares of dark chocolate and a spoon of honey. Build it on a small board or a dinner plate so it looks full. For the full plan, see our <a href=\"/boards/valentines-day-board-for-two/\">Valentine's board for two</a>, the bigger <a href=\"/boards/valentines-day-charcuterie-board/\">Valentine's Day charcuterie board</a> and our <a href=\"/holidays/valentines-day/\">Valentine's Day hub</a>.</p>"
    },
    set: "her",
    faq: [
      ["What is a good Valentine's Day gift for someone who loves charcuterie?", "A night in they don't have to plan: a board-and-decanter set, a board book for two with wine glasses and dark chocolate, or a salami club that keeps arriving all year."],
      ["When should I order a personalized board for Valentine's Day?", "By about February 1. Engraving usually adds one to two weeks, and Valentine's Day 2027 is a Sunday, so aim for delivery by Friday, February 12."],
      ["How much charcuterie for two on Valentine's Day?", "About 3 to 4 oz of cheese and 2 to 3 oz of cured meat for a board as a snack, or double that if the board is dinner."],
      ["What day is Valentine's Day 2027?", "Sunday, February 14, 2027. Galentine's Day is the day before, Saturday, February 13."]
    ],
    related: [["Gifts for couples", "/gifts/couples/"], ["Galentine's Day gifts", "/gifts/galentines-day/"], ["Charcuterie gifts for her", "/gifts/for-her/"], ["Charcuterie gifts for men", "/gifts/for-him/"]]
  },
  {
    slug: "galentines-day",
    card: "Galentine's Day gifts",
    cardLine: "17 small gifts and party picks for your friends",
    image: "/images/50-boards-33-cocktail-party.webp",
    seoTitle: "Galentine's Day Gift Ideas 2027: 17 Charcuterie Picks",
    h1: "Galentine's Day gifts: 17 charcuterie picks for your best friends",
    kicker: "Gift guide · Galentine's Day",
    description: "17 Galentine's Day gift ideas for 2027: small gifts for each friend, a slate board and cheese markers for the party, honeycomb, hot honey and dark chocolate.",
    quick: "For each friend: a <strong>boxed honeycomb</strong> ($10–20) or a jar of <strong>hot honey</strong> ($9–13), with a printable <strong>pairing card deck</strong>. For the party: <strong>two slate boards with chalk</strong> ($25–32) and <strong>slate cheese markers</strong>. For the host: a <strong>glass cheese dome</strong> ($22–30).",
    intro: "Galentine's Day is February 13, the day before Valentine's Day, and in 2027 it lands on a Saturday: brunch, a board and your best friends. These gifts work two ways. There are small things to hand each friend, and there are the pieces that make the board the star of the party.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { group: "Small gifts for each friend", item: "honeycomb", best: "Best overall" },
      { group: "Small gifts for each friend", item: "hotHoney", best: "Best under $15" },
      { group: "Small gifts for each friend", item: "chocolate", best: "Best sweet" },
      { group: "Small gifts for each friend", item: "figSpread", best: "Best jar" },
      { group: "Small gifts for each friend", item: "marcona", best: "Best salty snack" },
      { group: "Small gifts for each friend", item: "honeyDipper", best: "Best under $10" },
      { group: "Small gifts for each friend", item: "cardDeck", best: "Best printable" },
      { group: "For the Galentine's board", item: "slate", best: "Best board for the party" },
      { group: "For the Galentine's board", item: "markers", best: "Best for labeling cheeses" },
      { group: "For the Galentine's board", item: "picks", best: "Best for strawberries and salami" },
      { group: "For the Galentine's board", item: "ramekins", best: "Best for dips and jam" },
      { group: "For the Galentine's board", item: "knives3", best: "Best starter knives" },
      { group: "For the Galentine's board", item: "acacia", best: "Best serving board" },
      { group: "For the host", item: "dome", best: "Best thank-you for the host" },
      { group: "For the host", item: "glasses", best: "Best for a toast" },
      { group: "For the host", item: "styling", best: "Best for a board that photographs well" },
      { group: "For the host", book: "main", best: "Best book for the host", why: "Fifty complete boards, including a brunch board and a cocktail party board, each with its shopping list. A thank-you that plans her next party too." }
    ],
    extra: {
      title: "A Galentine's board for six",
      body: "<p>Plan about 2 oz of cheese and 2 oz of cured meat per person if there's other food: for six friends, 12 oz of cheese in three styles (a soft brie, an aged cheddar or Gouda, and a blue or goat cheese) and 12 oz of cured meat. Add crackers, a baguette, strawberries and red grapes, a jar of honey or fig spread and a bar of dark chocolate. Pink and red fruit does most of the theming for you. Label each cheese with a slate marker so nobody has to ask. More on amounts in <a href=\"/blog/how-much-charcuterie-per-person/\">how much charcuterie per person</a>, and more ideas on our <a href=\"/holidays/valentines-day/\">Valentine's Day hub</a>.</p>"
    },
    set: "her",
    faq: [
      ["When is Galentine's Day 2027?", "Saturday, February 13, 2027, the day before Valentine's Day."],
      ["What is a good Galentine's Day gift?", "Something small for each friend, under about $15: a honeycomb, a jar of hot honey, a bar of dark chocolate or a printable pairing card deck. If you're hosting, put the budget into the board instead."],
      ["How much charcuterie for a Galentine's party?", "About 2 oz of cheese and 2 oz of cured meat per person if there's other food, so 12 oz of each for six friends."],
      ["What do you put on a Galentine's board?", "Three cheeses, one or two cured meats, strawberries, red grapes, dark chocolate, a honey or fig spread and crackers."]
    ],
    related: [["Valentine's Day charcuterie gifts", "/gifts/valentines-day/"], ["Charcuterie gifts for her", "/gifts/for-her/"], ["Charcuterie gifts under $25", "/gifts/under-25/"], ["Hostess gifts", "/gifts/hostess-gifts/"]]
  },
  {
    slug: "birthday",
    card: "Birthday gifts for charcuterie lovers",
    cardLine: "20 birthday gifts, by budget",
    image: "/images/charcuterie-board-birthday.webp",
    seoTitle: "Birthday Gifts for Charcuterie Lovers: 20 Ideas by Budget",
    h1: "Birthday gifts for charcuterie lovers: 20 ideas by budget",
    kicker: "Gift guide · Birthdays",
    description: "20 birthday gifts for charcuterie and cheese lovers, by budget: honeycomb and hot honey, cheese knives and boards, engraved keepsakes and food clubs.",
    quick: "Under $20: a <strong>boxed honeycomb</strong> or a jar of <strong>hot honey</strong>. Under $75: a <strong>Boska knife set</strong> ($50–65) or a <strong>glass cheese dome</strong> with a <strong>slate board</strong>. A big birthday: a <strong>family recipe board</strong> (about $100) or a <strong>cheese club</strong> that arrives every month.",
    intro: "A birthday gift for a charcuterie lover is easy once you pick a budget. Something to eat is never wrong, a good tool gets used for years, and a club turns one birthday into a gift every month. Here are 20, from $10 to a year-long splurge.",
    method: "Prices are typical ranges, checked " + PRICES_CHECKED + ". We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.",
    picks: [
      { group: "Under $25", item: "honeycomb", best: "Best under $20" },
      { group: "Under $25", item: "hotHoney", best: "Best for a spicy-sweet fan" },
      { group: "Under $25", item: "chocolate", best: "Best sweet" },
      { group: "Under $25", item: "knives3", best: "Best first knife set" },
      { group: "Under $25", item: "plane", best: "Best small tool" },
      { group: "Under $25", item: "glasses", best: "Best pair of glasses" },
      { group: "$25 to $75", item: "boska", best: "Best overall" },
      { group: "$25 to $75", item: "slate", best: "Best board" },
      { group: "$25 to $75", item: "dome", best: "Best for the counter" },
      { group: "$25 to $75", item: "kit", best: "Best hands-on gift" },
      { group: "$25 to $75", item: "laguiole", best: "Best knife set to give" },
      { group: "$25 to $75", item: "ugMap", best: "Best personalized board" },
      { group: "$75 and up", item: "ugRecipe", best: "Best for a milestone birthday" },
      { group: "$75 and up", item: "harryDavid", best: "Best meat and cheese box" },
      { group: "$75 and up", item: "boarderie", best: "Best ready-to-serve board" },
      { group: "Clubs for a gift every month", item: "murraysClub", best: "Best cheese club" },
      { group: "Clubs for a gift every month", item: "opSalami", best: "Best salami club" },
      { group: "Clubs for a gift every month", item: "zingExplorer", best: "Best for a curious cook" },
      { group: "Books", book: "main", best: "Best book", why: "Fifty complete boards with the shopping list, amounts and build order for each, including a 50th celebration board. Pair it with a honeycomb for an under-$45 gift." },
      { group: "Books", book: "impossible", best: "Best for a showpiece birthday board" }
    ],
    extra: {
      title: "A birthday board in 20 minutes",
      body: "<p>Build it the morning of: three cheeses, two cured meats, crackers, fruit, one jar and something sweet. Start with the birthday person's favorites, then fill the gaps. Our <a href=\"/blog/charcuterie-board-birthday/\">birthday charcuterie board</a> guide has a full shopping list, and there's a <a href=\"/boards/50th-birthday-charcuterie-board/\">50th birthday board</a> for a crowd and a <a href=\"/boards/birthday-board-for-two/\">birthday board for two</a>.</p>"
    },
    set: "host",
    faq: [
      ["What is a good birthday gift for someone who loves charcuterie?", "Under $20, a honeycomb or hot honey they'd never buy for themselves. Around $50, a good cheese knife set or a glass cheese dome. For a milestone birthday, an engraved family recipe board or a cheese club."],
      ["Is a charcuterie club a good birthday gift?", "Yes. A salami or cheese club turns one birthday into a box every month; Olympia Provisions' salami club is $105 for six months."],
      ["What can I add to a birthday charcuterie board?", "Their favorite cheese and meat first, then fruit, a jar of honey or fig spread, and something sweet like dark chocolate."]
    ],
    related: [["Charcuterie gifts under $25", "/gifts/under-25/"], ["Charcuterie gifts under $50", "/gifts/under-50/"], ["Charcuterie gifts under $100", "/gifts/under-100/"], ["Gifts for someone who has everything", "/gifts/has-everything/"]]
  }
];

// 21 Dec 2026: year-round occasions (wedding, thank-you, Mother's and Father's Day,
// sympathy, get-well) live in gift-occasions.mjs.
GUIDES.push(...occasionGuides(PRICES_CHECKED));
const skipIf = (p) => p.skip || (p.book ? SKIP_IF.book[p.book] : p.item ? SKIP_IF.item[p.item] : SKIP_IF.other[p.other]) || "";
{ // Every pick needs a "Skip it if" line; the build stops if a new gift has none.
  const none = GUIDES.flatMap((g) => g.picks.filter((p) => !skipIf(p)).map((p) => `${g.slug}: ${p.item || p.book || p.other}`));
  if (none.length) throw new Error(`Gift picks without a SKIP_IF line (gift-occasions.mjs): ${none.join(", ")}`);
}

// 9 Nov 2026: other brands lead every guide, the same mix as the gift finder:
// two non-book picks, then one of our books, repeated (from 30 Nov: five first). The books guide and
// last-minute (whose first pick is the instant ebook) keep their order.
// Done once here so the #pick-N anchors, the finder and the compare table agree.
for (const g of GUIDES) {
  if (g.slug === "charcuterie-books" || g.slug === "last-minute" || g.picks.some((p) => p.group)) continue; // grouped guides (Dec 1) keep their order: books sit in the last group
  const nb = g.picks.filter((p) => !p.book), bk = g.picks.filter((p) => p.book), mix = [];
  // 30 Nov 2026 (gift hub audit): five gifts lead before the first book, so a
  // guide's top picks and its search snippet read as gifts, not a bookshop.
  for (let i = 0; i < 5 && nb.length; i++) mix.push(nb.shift());
  while (nb.length || bk.length) { if (bk.length) mix.push(bk.shift()); if (nb.length) mix.push(nb.shift()); if (nb.length) mix.push(nb.shift()); }
  g.picks = mix;
}

// 9 Nov 2026: quick answers read as a short list (no longer rendered: the quick
// answer box was removed from the hub and guides later the same day; kept for reuse).
// Original note: one line per kind of person
// or budget, instead of one paragraph. "Label: text." becomes a labeled row;
// a sentence with no short label stays a plain row.
function quickList(html) {
  const parts = html.split(/(?<=[.!?])\s+(?=[A-Z<"])/).map((x) => x.trim()).filter(Boolean);
  const rows = parts.map((t) => {
    const m = t.match(/^(?:<strong>)?([^<:()]{2,48}?)(?:<\/strong>)?:\s*(?:<\/strong>)?\s*(.+)$/);
    const label = m && m[1].trim().split(/\s+/).length <= 6 ? m[1].trim() : "";
    if (!label) return `<li class="gf-q-plain">${t}</li>`;
    let rest = m[2].trim();
    if (rest.charAt(0) !== "<") rest = rest.charAt(0).toUpperCase() + rest.slice(1);
    return `<li><span class="gf-qk">${label}</span><span class="gf-qv">${rest}</span></li>`;
  });
  return `<div class="quick-answer gf-quick gf-quick-list"><p class="gf-qh"><strong>Quick answer</strong></p><ul>${rows.join("")}</ul></div>`;
}

// Ready-made gift sets, each anchored by a paperback.
const SETS = {
  starter: { name: "The starter gift", book: "world", items: ["knives3", "figSpread"], line: "A first set of tools, a jar for the first board and sixteen boards to make with them." },
  host: { name: "The host gift", book: "main", items: ["acacia", "figSpread", "hotHoney"], line: "A board, two jars and fifty boards to put on it." },
  cheese: { name: "The cheese lover's gift", book: "main", book2: "world", items: ["slate", "knives3"], line: "Two books, a slate board and the knives to serve from it." },
  stocking: { name: "The stocking", book: "world", items: ["plane", "marcona", "figSpread"], line: "A small book, a cheese plane and two things to eat, all of which fit in a stocking." },
  elephant: { name: "The white elephant winner", book: "main", items: ["knives3"], line: "The gift people steal: fifty boards and the knives to make them." },
  wine: { name: "The wine and cheese gift", book: "main", items: ["slate", "markers", "aerator"], line: "A slate board, cheese labels and a wine aerator, with fifty boards including a wine and cheese board." },
  keto: { name: "The keto gift", book: "keto", items: ["plane", "marcona", "olives"], line: "Twenty keto boards and three things that belong on every one of them." },
  vegan: { name: "The plant-based gift", book: "plant", items: ["acacia", "veganCheese", "olives"], line: "A board, a vegan cheese worth serving and fifteen boards to build around it." },
  home: { name: "The housewarming gift", book: "main", items: ["acacia", "ramekins"], line: "A first board for the new kitchen, the little bowls it needs and fifty boards to fill it." },
  him: { name: "The meat lover's gift", book: "main", items: ["salami", "boska", "mustard"], line: "Fifty boards, a whole salami to start the first one, the knives to cut it and the mustard that finishes it." },
  client: { name: "The client thank-you", book: "world", items: ["marcona", "figSpread"], line: "A book that keeps, plus two shelf-stable jars that can sit in a mailroom. Easy to send down a list." },
  her: { name: "The night-in gift", book: "two", items: ["honeycomb", "chocolate", "glasses"], line: "Twenty-five boards for two, a honeycomb, a bar of dark chocolate and two glasses to pour into." },
  ship: { name: "The no-ice gift box", book: "main", items: ["salami", "figSpread", "marcona"], line: "Fifty boards and three things that ship anywhere without a cold pack." },
  u50: { name: "The under-$50 board kit", book: "world", items: ["ctft"], line: "A bamboo board with a drawer of knives and sixteen boards to build on it." },
  luxury: { name: "The grand board kit", book: "main", items: ["laguiole", "engraved", "honeycomb"], line: "An engraved board, a French knife set, a honeycomb and fifty boards to build on it." }
};

// ---------------------------------------------------------------- render
// Byline and dates (10 Nov 2026, SEO review: gift pages had no author or
// dateModified). Published = the day each guide first went live; UPDATED is
// the last full pass over every guide. Bump it when the guides are rechecked.
const GIFTS_UPDATED = "2026-11-10";
const GIFT_PUBLISHED = { "charcuterie-books": "2026-10-11", "under-25": "2026-10-11", "hostess-gifts": "2026-10-11", "cheese-lovers": "2026-10-11", "stocking-stuffers": "2026-10-11", "white-elephant": "2026-10-11", "wine-and-cheese-lovers": "2026-10-11", "keto-gifts": "2026-10-11", "vegan-foodie-gifts": "2026-10-11", "housewarming": "2026-10-11", "for-him": "2026-10-19", "client-gifts": "2026-10-19", "luxury": "2026-11-08", "last-minute": "2026-11-08", "for-her": "2026-11-09", "ship-well": "2026-11-09", "under-50": "2026-11-09", "teacher-coworker": "2026-11-09", "has-everything": "2026-11-09", "secret-santa": "2026-11-09", "hanukkah": "2026-11-09", "wine-advent-calendars": "2026-11-09", "personalized-boards": "2026-11-09", "under-100": "2026-11-29", "couples": "2026-11-29", "in-laws": "2026-11-29", "subscription-gifts": "2026-11-29" , "valentines-day": "2026-12-01", "galentines-day": "2026-12-01", "birthday": "2026-12-01", "wedding": "2026-12-21", "thank-you": "2026-12-21", "mothers-day": "2026-12-21", "fathers-day": "2026-12-21", "sympathy": "2026-12-21", "get-well": "2026-12-21" };
const GIFT_AUTHOR = { "@type": "Person", "@id": "https://charcuterielab.com/about/#jimmy-wilson", name: "Jimmy Wilson", url: "https://charcuterielab.com/about/" };
const giftLongDate = (d) => new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
// A guide first published after the last full pass shows its own date (29 Nov 2026).
const GIFT_REFRESHED = { "cheese-lovers": "2026-12-01", "hostess-gifts": "2026-12-01", "for-him": "2026-12-01", "for-her": "2026-12-01", "has-everything": "2026-11-30", "housewarming": "2026-11-30", "client-gifts": "2026-12-01", "vegan-foodie-gifts": "2026-11-30", "charcuterie-books": "2026-11-30", "under-25": "2026-12-01", "white-elephant": "2026-12-01", "wine-and-cheese-lovers": "2026-12-01", "keto-gifts": "2026-12-01", "couples": "2026-12-01" , "under-50": "2026-12-01", "luxury": "2026-12-01", "under-100": "2026-12-01", "last-minute": "2026-12-08", "stocking-stuffers": "2026-12-08", "secret-santa": "2026-12-08", "teacher-coworker": "2026-12-08", "ship-well": "2026-12-08", "wine-advent-calendars": "2026-12-08", "keto-gifts": "2026-12-08", "subscription-gifts": "2026-12-08", hub: "2026-12-21"};
const giftUpdated = (slug) => [GIFTS_UPDATED, slug && GIFT_PUBLISHED[slug], GIFT_REFRESHED[slug || "hub"]].filter(Boolean).sort().at(-1);
const giftByline = (slug) => `<p class="gf-byline"><span class="byline">By <a href="/about/">Jimmy Wilson</a> · Updated ${giftLongDate(giftUpdated(slug))}</span></p>`;

// 1 Dec 2026 (audit v2, step 4): each guide points up to the blog post that owns
// the broad search, so the post and the guides support each other instead of competing.
const OWNER_POSTS = {
  basket: ["our DIY gift baskets for $25, $50 and $100", "/blog/charcuterie-gift-basket/"],
  boxes: ["our ranked meat and cheese gift boxes", "/blog/best-charcuterie-gift-boxes/"],
  amazon: ["the best gift baskets on Amazon", "/blog/best-charcuterie-gift-baskets-amazon/"],
  clubs: ["our ranked cheese-of-the-month clubs", "/blog/best-cheese-of-the-month-clubs/"]
};
const GIFT_OWNER = {
  "hostess-gifts": ["basket"], "in-laws": ["basket", "boxes"], "keto-gifts": ["basket"], "vegan-foodie-gifts": ["basket"], "wine-and-cheese-lovers": ["basket", "clubs"], "under-50": ["basket", "amazon"], "under-100": ["basket", "boxes"], "housewarming": ["basket"], "couples": ["basket"],
  "luxury": ["boxes", "clubs"], "client-gifts": ["boxes"], "for-him": ["boxes", "amazon"], "ship-well": ["boxes", "basket"], "last-minute": ["boxes", "clubs"],
  "under-25": ["amazon"], "secret-santa": ["amazon"], "teacher-coworker": ["amazon"], "white-elephant": ["amazon"], "for-her": ["amazon", "clubs"], "stocking-stuffers": ["amazon"],
  "cheese-lovers": ["clubs", "boxes"], "subscription-gifts": ["clubs"], "has-everything": ["clubs"], "valentines-day": ["clubs", "basket"], "galentines-day": ["basket"], "birthday": ["boxes", "clubs"],
  "wedding": ["clubs"], "thank-you": ["basket", "boxes"], "mothers-day": ["basket", "clubs"], "fathers-day": ["boxes", "clubs"], "sympathy": ["boxes"]
};
const ownerLine = (slug) => {
  const posts = (GIFT_OWNER[slug] || []).map((k) => OWNER_POSTS[k]).filter(Boolean);
  if (!posts.length) return "";
  const links = posts.map(([t, u]) => `<a href="${u}">${t}</a>`);
  return `<p class="gf-owner">Prefer a ready-made basket, box or club? See ${links.join(", or ")}.</p>`;
};

// Every Amazon product on a gift page, for the Creators API image step (amazon-images.mjs).
export const GIFT_ASINS = Object.values(ITEMS).map((i) => i.asin).filter(Boolean);

export function giftPages(h, books) {
  const esc = h.escapeHtml;
  const T = (u, c) => h.withTracking(u, c);
  const B = books; // key -> { title, short, path, cover, ebookUrl, ebookPrice, paperbackUrl, paperbackPrice, who }
  const num = (p) => Number(String(p).replace(/[^0-9.]/g, ""));
  const range = (r) => (r ? (r[0] === r[1] ? `$${r[0]}` : `$${r[0]}–${r[1]}`) : "");

  function bookButtons(b, campaign, compact = false) {
    const paper = b.paperbackUrl
      ? `<a class="button primary gf-btn-print" href="${esc(amz(b.paperbackUrl))}" target="_blank" rel="noopener">Paperback · ${esc(b.paperbackPrice)}</a>`
      : "";
    const ebook = `<a class="button${b.paperbackUrl ? " gf-btn-ebook" : " primary"}" href="${esc(T(b.ebookUrl, campaign))}" target="_blank" rel="noopener">${b.paperbackUrl ? "Instant ebook" : "Ebook"} · ${esc(b.ebookPrice)}</a>`;
    const soon = !b.paperbackUrl && !compact ? `<span class="gf-soon">Paperback coming soon</span>` : "";
    return `<div class="gf-buy">${paper}${ebook}${soon}</div>`;
  }

  // shipStrip (the "order now" line under each quick answer) is defined after ORDER_BY below.

  function matcher(campaign, compact = false) {
    const order = ["main", "impossible", "budget", "world", "guide", "plant", "keto", "two"].filter((k) => B[k]);
    if (compact) {
      // 1 Dec 2026: the site-wide book shelf (book-shelf.mjs) is placed inside this
      // section, so it no longer repeats its own "which book" grid: shelf, then card.
      return `<section class="gf-matcher gf-matcher-compact" aria-label="Charcuterie Lab books">
    <div class="gf-card-slim" id="gift-card">
      <img src="/images/gifts/gift-card-preview.webp" alt="The printable Charcuterie Lab gift card: Your first board is on me" width="560" height="362" loading="lazy" decoding="async">
      <div>
        <p><strong>Free printable gift card to tuck inside:</strong> "Your first board is on me", with space to write which board you'll make together. Two cards per page.</p>
        ${h.bhForm(`gift-card-form-${campaign}`, "gifts_card", { label: "Download the gift card (PDF)", pdf: "/downloads/charcuterie-gift-card.pdf" })}
        <p class="gf-fine">The download appears on the next page. You'll also get the Lab Report newsletter; unsubscribe any time.</p>
      </div>
    </div>
  </section>`;
    }
    return `<section class="gf-matcher" id="matcher" aria-labelledby="gf-m-h">
    <p class="section-kicker">Match the book to the person</p>
    <h2 id="gf-m-h">Which Charcuterie Lab book should you give?</h2>
    <div class="gf-match-grid">${order.map((k) => { const b = B[k]; return `<article class="gf-match">
      <p class="gf-who">${esc(b.who)}</p>
      <a class="gf-match-cover" href="${b.path}"><img src="${esc(h.thumb(b.cover, "m"))}" alt="${esc(b.short)} cover" width="200" height="262" loading="lazy" decoding="async"></a>
      <h3><a href="${b.path}">${esc(b.short)}</a></h3>
      <p>${esc(b.line)}</p>
      ${bookButtons(b, `${campaign}_${k}`)}
    </article>`; }).join("\n    ")}</div>
  </section>`;
  }

  function setCard(key, campaign) {
    const s = SETS[key];
    const bks = [B[s.book], s.book2 ? B[s.book2] : null].filter(Boolean);
    const its = s.items.map((i) => ITEMS[i]);
    const bookPrice = (b) => num(b.paperbackUrl ? b.paperbackPrice : b.ebookPrice);
    const lo = Math.round(bks.reduce((a, b) => a + bookPrice(b), 0) + its.reduce((a, i) => a + i.price[0], 0));
    const hi = Math.round(bks.reduce((a, b) => a + bookPrice(b), 0) + its.reduce((a, i) => a + i.price[1], 0));
    return `<article class="gf-set">
      <p class="gf-set-price">About $${lo}–${hi}</p>
      <h3>${esc(s.name)}</h3>
      <p>${esc(s.line)}</p>
      <ul>
        ${bks.map((b) => `<li><a href="${esc(b.paperbackUrl ? amz(b.paperbackUrl) : T(b.ebookUrl, campaign))}" target="_blank" rel="noopener"><strong>${esc(b.short)}</strong></a>, ${b.paperbackUrl ? "paperback" : "ebook"} ${esc(b.paperbackUrl ? b.paperbackPrice : b.ebookPrice)}</li>`).join("\n        ")}
        ${its.map((i) => `<li><a href="${esc(i.buy ? i.buy[1] : i.href || buyUrl(i))}"${i.href && !i.buy ? "" : ' target="_blank" rel="noopener nofollow"'}>${esc(i.name)}</a>, ${range(i.price)}</li>`).join("\n        ")}
      </ul>
    </article>`;
  }

  // 1 Dec 2026 (gift hub audit, Sprint 2): the hub opens with a budget ladder,
  // so a shopper picks a price first and sees real gifts, not our books.
  function budgetLadder() {
    const rungs = [["under-25", "Under $25"], ["under-50", "Under $50"], ["under-100", "$50 to $100"], ["luxury", "$100 and up"]];
    const cards = rungs.map(([slug, label]) => {
      const g = GUIDES.find((x) => x.slug === slug);
      if (!g) return "";
      const top = g.picks.filter((p) => !p.book).slice(0, 3).map(pickName);
      return `<a class="gf-rung" href="/gifts/${slug}/"><span class="gf-rung-price">${esc(label)}</span><strong>${g.picks.length} gifts</strong><span class="gf-rung-picks">${top.map(esc).join(" · ")}</span></a>`;
    }).join("");
    return `<section class="gf-ladder" aria-labelledby="gf-ladder-h"><div class="gf-inner"><h2 id="gf-ladder-h">Shop by budget</h2><div class="gf-rungs">${cards}</div></div></section>`;
  }

  const skipLine = (p) => `<p class="gf-skip"><strong>Skip it if</strong> ${esc(skipIf(p))}</p>`;

  function pickCard(p, i, campaign) {
    const n = i + 1;
    if (p.book) {
      const b = B[p.book];
      if (!b) return "";
      return `<article class="gf-pick gf-pick-book" id="pick-${n}">
      <img class="gf-pick-cover" src="${esc(h.thumb(b.cover, "m"))}" alt="${esc(b.short)} cover" width="150" height="197" loading="lazy" decoding="async">
      <div>
        <p class="gf-tag">${esc(p.best)}</p>
        <h3>${n}. ${esc(b.title.replace(/^Charcuterie Lab: /, ""))}</h3>
        <dl class="sk-facts sk-facts-2"><div><dt>Price</dt><dd>${b.paperbackUrl ? `Paperback ${esc(b.paperbackPrice)} · ebook ${esc(b.ebookPrice)}` : `Ebook ${esc(b.ebookPrice)}`}</dd></div><div><dt>Get it</dt><dd>${esc(pickWhere(p))}</dd></div></dl>
        <p>${esc(p.why)} <a href="${b.path}">More about the book</a></p>
        ${skipLine(p)}
        ${bookButtons(b, `${campaign}_pick${n}`, true)}
      </div>
    </article>`;
    }
    const it = p.item ? ITEMS[p.item] : OTHER_BOOKS[p.other];
    const photo = it.asin && h.amazonImages && h.amazonImages[it.asin];
    const price = it.priceLabel ? it.priceLabel : it.price ? `Typically ${range(it.price)}` : `${it.tier}: price varies by plan`;
    return `<article class="gf-pick${photo ? " gf-pick-photo" : ""}" id="pick-${n}">
      ${photo ? `<a class="gf-photo-link" href="${esc(buyUrl(it))}" target="_blank" rel="noopener sponsored nofollow"><img class="gf-photo" src="${esc(photo.url)}" alt="${esc(it.name)}" width="${photo.w}" height="${photo.h}" loading="lazy" decoding="async"></a>` : ""}
      <div>
        <p class="gf-tag">${esc(p.best)}</p>
        <h3>${n}. ${esc(it.name)}${it.by ? ` <span class="gf-by">by ${esc(it.by)}</span>` : ""}</h3>
        <dl class="sk-facts sk-facts-2"><div><dt>Price</dt><dd>${esc(price)}</dd></div><div><dt>Get it</dt><dd>${esc(pickWhere(p))}</dd></div></dl>
        <p>${esc(p.why || it.note)}${it.guide ? ` <a href="${it.guide[1]}">${esc(it.guide[0])}</a>` : ""}</p>
        ${skipLine(p)}
        ${it.buy ? `<a class="button gf-btn-shop" href="${esc(it.buy[1])}" target="_blank" rel="noopener">${esc(it.buy[0])}</a>` : it.href ? `<a class="button gf-btn-shop" href="${it.href}">${esc(it.hrefLabel || "See the printable")}</a>` : `<a class="button gf-btn-shop" href="${esc(buyUrl(it))}" target="_blank" rel="noopener nofollow">See it on Amazon</a>`}
      </div>
    </article>`;
  }

  function pickName(p) {
    if (p.book) return B[p.book].title.replace(/^Charcuterie Lab: /, "");
    return (p.item ? ITEMS[p.item] : OTHER_BOOKS[p.other]).name;
  }
  // Scannable format (Oct 20 2026): the first sentence of a pick's copy, its
  // buy link and where it's sold, for the top-picks card and the fact strips.
  const firstSentence = (t = "") => (String(t).match(/^.*?[.!?](?=\s|$)/) || [String(t)])[0];
  function pickLine(p) {
    if (p.book) return firstSentence(p.why);
    const it = p.item ? ITEMS[p.item] : OTHER_BOOKS[p.other];
    return firstSentence(p.why || it.note);
  }
  function pickBuy(p, campaign, cls) {
    if (p.book) {
      const b = B[p.book];
      return b.paperbackUrl
        ? `<a class="${cls}" href="${esc(amz(b.paperbackUrl))}" target="_blank" rel="noopener">Paperback · ${esc(b.paperbackPrice)}</a>`
        : `<a class="${cls}" href="${esc(T(b.ebookUrl, campaign))}" target="_blank" rel="noopener">Ebook · ${esc(b.ebookPrice)}</a>`;
    }
    const it = p.item ? ITEMS[p.item] : OTHER_BOOKS[p.other];
    if (it.buy) return `<a class="${cls}" href="${esc(it.buy[1])}" target="_blank" rel="noopener">${esc(it.buy[0].replace(/^See it at /, "At "))}</a>`;
    if (it.href) return `<a class="${cls}" href="${it.href}">${esc(it.hrefLabel || "See it")}</a>`;
    return `<a class="${cls}" href="${esc(buyUrl(it))}" target="_blank" rel="noopener nofollow">On Amazon</a>`;
  }
  function pickWhere(p) {
    if (p.book) return B[p.book].paperbackUrl ? "Amazon (paperback), instant ebook" : "Instant ebook";
    const it = p.item ? ITEMS[p.item] : OTHER_BOOKS[p.other];
    if (it.buy) return it.buy[0].replace(/^See it at /, "");
    if (it.href) return it.href.startsWith("/printables/") ? "Our shop (instant download)" : "Our guide";
    return "Amazon";
  }
  function topCard(picks, campaign) {
    return `<div class="sk-top"><p class="sk-top-label">Our top gift picks</p>${picks.slice(0, 3).map((p, i) => `<div class="sk-top-row"><div class="sk-top-text"><p class="sk-pill">${esc(p.best)}</p><a class="sk-top-name" href="#pick-${i + 1}">${esc(pickName(p))}</a><p class="sk-top-line">${esc(pickLine(p))}</p></div><div class="sk-top-buy"><span class="sk-price">${esc(pickPrice(p))}</span>${pickBuy(p, `${campaign}_top${i + 1}`, "button sk-buy-sm")}</div></div>`).join("")}</div>`;
  }

  function pickPrice(p) {
    if (p.book) { const b = B[p.book]; return b.paperbackUrl ? b.paperbackPrice : `${b.ebookPrice} ebook`; }
    const it = p.item ? ITEMS[p.item] : OTHER_BOOKS[p.other];
    return it.priceLabel || (it.price ? range(it.price) : it.tier);
  }

  // 1 Dec 2026: no longer placed on pages; the gift card sits inside the compact
  // book box (matcher) so the hub and guides end with one book section, not two.
  const giftCard = `<section class="gf-card" id="gift-card" aria-labelledby="gf-card-h">
    <div class="gf-card-inner">
      <img src="/images/gifts/gift-card-preview.webp" alt="The printable Charcuterie Lab gift card: Your first board is on me" width="560" height="362" loading="lazy" decoding="async">
      <div>
        <p class="section-kicker">Free printable</p>
        <h2 id="gf-card-h">\"Your first board is on me\" gift card</h2>
        <p>Tuck it inside the book. There's a space to write which board you'll make together, so the gift comes with a date on the calendar. Two cards per page, prints on plain paper or card stock.</p>
        ${h.bhForm("gift-card-form", "gifts_card", { label: "Download the gift card (PDF)", pdf: "/downloads/charcuterie-gift-card.pdf" })}
        <p class="gf-fine">Enter your email and the download appears on the next page. You'll also get the Lab Report newsletter; unsubscribe any time.</p>
      </div>
    </div>
  </section>`;

  function schema(list, crumbs, faq, art = null) {
    const s = [
      ...(art ? [{ "@context": "https://schema.org", "@type": "Article", headline: art.headline, description: art.description, url: h.absoluteUrl(art.url), ...(art.image ? { image: h.absoluteUrl(art.image) } : {}), author: GIFT_AUTHOR, publisher: { "@type": "Organization", name: "Charcuterie Lab", url: "https://charcuterielab.com/" }, datePublished: art.published, dateModified: art.modified || GIFTS_UPDATED }] : []),
      { "@context": "https://schema.org", "@type": "ItemList", itemListOrder: "https://schema.org/ItemListOrderAscending", numberOfItems: list.length, itemListElement: list.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, url: url.startsWith("http") ? url : h.absoluteUrl(url) })) },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: h.absoluteUrl(url) })) }
    ];
    if (faq) s.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })) });
    return s.map((x) => `  <script type="application/ld+json">${h.jsonForScript(x)}</script>`).join("\n");
  }

  const faqBlock = (faq, title) => `<section class="ebook-section ebook-faq" id="gift-faq">
    <div class="ebook-section-inner">
      <h2>${esc(title)}</h2>
      <div class="ebook-faq-list">
        ${faq.map(([q, a], i) => `<details${i === 0 ? " open" : ""}><summary>${esc(q)}</summary><p>${a}</p></details>`).join("\n        ")}
      </div>
    </div>
  </section>`;


  // ------------------------------------------------------------ hub tools
  // Added 8 Nov 2026: gift finder, every-gift comparison, order-by calendar,
  // food-gift shipping safety. Plan: claude/gift-hub-upgrades-2026-11-08.md

  // Who the finder can shop for -> the guide it draws picks from.
  const FINDER_PEOPLE = [
    ["cheese", "Cheese lover", "cheese-lovers"],
    ["wine", "Wine lover", "wine-and-cheese-lovers"],
    ["host", "The host", "hostess-gifts"],
    ["him", "Meat lover / for him", "for-him"],
    ["her", "For her", "for-her"],
    ["beginner", "Beginner", "charcuterie-books"],
    ["mom", "Mom", "mothers-day"],
    ["dad", "Dad", "fathers-day"],
    ["wedding", "Wedding couple", "wedding"],
    ["thanks", "Thank-you", "thank-you"],
    ["home", "New home", "housewarming"],
    ["keto", "Keto", "keto-gifts"],
    ["vegan", "Vegan", "vegan-foodie-gifts"],
    ["client", "Client or team", "client-gifts"],
    ["everything", "Has everything", "has-everything"],
    ["teacher", "Teacher or coworker", "teacher-coworker"],
    ["santa", "Secret Santa", "secret-santa"],
    ["hanukkah", "Hanukkah", "hanukkah"],
    ["elephant", "White elephant", "white-elephant"],
    ["stocking", "Stocking", "stocking-stuffers"]
  ];
  // Personalized items need extra making time.
  const SLOW = new Set(["engraved", "mgSleigh", "mgOak", "ugRecipe", "ugMap", "ugSwivel", "ugMonogram"]);

  function pickData(p, guide, n) {
    const href = `/gifts/${guide.slug}/#pick-${n}`;
    if (p.book) {
      const b = B[p.book];
      const pp = num(b.paperbackUrl ? b.paperbackPrice : b.ebookPrice);
      return {
        key: `book:${p.book}`, name: pickName(p), best: p.best, line: pickLine(p), href,
        lo: pp, hi: pp, price: b.paperbackUrl ? `${b.paperbackPrice} paperback · ${b.ebookPrice} ebook` : `${b.ebookPrice} ebook`,
        buy: b.paperbackUrl ? [amz(b.paperbackUrl), "Paperback on Amazon", 1] : [T(b.ebookUrl, "gift_finder"), "Get the ebook", 0],
        ibuy: [T(b.ebookUrl, "gift_finder_instant"), `Instant ebook · ${b.ebookPrice}`, 0],
        ilo: num(b.ebookPrice), instant: 1, slow: 0, where: pickWhere(p)
      };
    }
    const key = p.item || p.other;
    const it = p.item ? ITEMS[p.item] : OTHER_BOOKS[p.other];
    const lo = it.price ? it.price[0] : 40, hi = it.price ? it.price[1] : 400;
    const instant = it.href && it.href.startsWith("/printables/") ? 1 : key === "club" || it.instant ? 1 : 0;
    const buy = it.buy ? [it.buy[1], it.buy[0], 1] : it.href ? [it.href, it.hrefLabel || "See it", 0] : [buyUrl(it), "See it on Amazon", 1];
    return {
      key: `${p.item ? "item" : "other"}:${key}`, name: it.name + (it.by ? ` by ${it.by}` : ""), best: p.best, line: pickLine(p), href,
      lo, hi, price: it.priceLabel || (it.price ? range(it.price) : "Varies by plan"), buy, instant, slow: SLOW.has(key) ? 1 : 0, where: pickWhere(p)
    };
  }

  function finderSection() {
    const bySlug = Object.fromEntries(GUIDES.map((g) => [g.slug, g]));
    const data = { people: {}, instant: [] };
    for (const [k, label, slug] of FINDER_PEOPLE) {
      const g = bySlug[slug];
      if (!g) continue;
      const picks = g.picks.filter((p) => !p.book || B[p.book]);
      data.people[k] = { label, guide: `/gifts/${slug}/`, card: g.card, picks: picks.map((p, i) => pickData(p, g, i + 1)) };
    }
    const lm = bySlug["last-minute"];
    if (lm) data.instant = lm.picks.filter((p) => !p.book || B[p.book]).map((p, i) => pickData(p, lm, i + 1)).filter((d) => d.instant);
    const btns = (name, opts, sel) => opts.map(([v, t]) => `<button type="button" class="gf-fd-opt" data-q="${name}" data-v="${v}" aria-pressed="${v === sel ? "true" : "false"}">${esc(t)}</button>`).join("");
    return `<section class="gf-finder" id="finder" aria-labelledby="gf-fd-h">
    <div class="gf-inner">
      <p class="section-kicker">Gift finder</p>
      <h2 id="gf-fd-h">Find the right gift in three taps</h2>
      <div class="gf-fd-q"><p class="gf-fd-label">1. Who is it for?</p><div class="gf-fd-opts" role="group" aria-label="Who is it for">${btns("who", FINDER_PEOPLE.filter(([k]) => data.people[k]).map(([k, t]) => [k, t]), "cheese")}</div></div>
      <div class="gf-fd-q"><p class="gf-fd-label">2. What's your budget?</p><div class="gf-fd-opts" role="group" aria-label="Budget">${btns("budget", [["any", "Any budget"], ["u25", "Under $25"], ["mid", "$25 to $75"], ["high", "$75 and up"]], "any")}</div></div>
      <div class="gf-fd-q"><p class="gf-fd-label">3. When do you need it?</p><div class="gf-fd-opts" role="group" aria-label="When do you need it">${btns("when", [["time", "Two weeks or more"], ["week", "Within a week"], ["today", "Today"]], "time")}</div></div>
      <div class="gf-fd-out" aria-live="polite">
        <p class="gf-fd-head" data-fd-head>Top gifts for a cheese lover</p>
        <div class="gf-fd-results" data-fd-results><p class="gf-fine">Loading the picks. If nothing appears, see <a href="/gifts/cheese-lovers/">gifts for cheese lovers</a>.</p></div>
        <p class="gf-fd-more" data-fd-more></p>
      </div>
    </div>
    <script type="application/json" id="gf-fd-data">${h.jsonForScript(data)}</script>
    <script>(function(){try{
var D=JSON.parse(document.getElementById("gf-fd-data").textContent),S={who:"cheese",budget:"any",when:"time"};
var R=document.querySelector("[data-fd-results]"),H=document.querySelector("[data-fd-head]"),M=document.querySelector("[data-fd-more]");
function e(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function mid(p){var lo=S.when==="today"&&p.ilo?p.ilo:p.lo;return S.when==="today"&&p.ilo?lo:(lo+p.hi)/2}
function fits(p){var m=mid(p);if(S.budget==="u25")return m<=25;if(S.budget==="mid")return m>25&&m<=75;if(S.budget==="high")return m>75;return true}
function a(b,cls){return '<a class="'+cls+'" href="'+e(b[0])+'"'+(b[2]?' target="_blank" rel="sponsored nofollow noopener"':"")+'>'+e(b[1])+"</a>"}
function card(p){var b=S.when==="today"&&p.ibuy?p.ibuy:p.buy;return '<article class="gf-fd-card"><p class="gf-tag">'+e(p.best)+'</p><h3><a href="'+e(p.href)+'">'+e(p.name)+'</a></h3><p class="gf-fd-price">'+e(S.when==="today"&&p.ibuy?p.ibuy[1]:p.price)+'</p><p>'+e(p.line)+'</p><div class="gf-fd-buy">'+a(b,"button sk-buy-sm")+'<a class="gf-fd-why" href="'+e(p.href)+'">Why we picked it</a></div></article>'}
function run(){var P=D.people[S.who];if(!P)return;var list=P.picks.slice(),note="";
if(S.when==="week")list=list.filter(function(p){return!p.slow});
if(S.when==="today")list=list.filter(function(p){return p.instant});
var f=list.filter(fits);if(S.when==="today"&&f.length<3){D.instant.forEach(function(p){if(f.length<4&&fits(p)&&!f.some(function(q){return q.key===p.key}))f.push(p)})}if(!f.length){f=list.slice(0,3);note='Nothing in this guide fits that budget exactly, so here are its top picks.'}
if(S.who!=="beginner"){var nb=f.filter(function(p){return p.key.indexOf("book:")!==0}),bk=f.filter(function(p){return p.key.indexOf("book:")===0}),mix=[];while(nb.length||bk.length){if(nb.length)mix.push(nb.shift());if(nb.length)mix.push(nb.shift());if(bk.length)mix.push(bk.shift())}f=mix}
f=f.slice(0,4);H.textContent=(S.when==="today"?"Gifts you can give today":"Top gifts")+" for: "+(/^(Hanukkah|Secret Santa)$/.test(P.label)?P.label:P.label.toLowerCase());
R.innerHTML=f.map(card).join("")+(note?'<p class="gf-fine">'+note+"</p>":"");
M.innerHTML='See all '+P.picks.length+' picks in <a href="'+e(P.guide)+'">'+e(P.card)+"</a>"+(S.when==="today"?' or <a href="/gifts/last-minute/">every last-minute gift</a>.':".")}
document.querySelectorAll(".gf-fd-opt").forEach(function(b){b.addEventListener("click",function(){S[b.dataset.q]=b.dataset.v;document.querySelectorAll('.gf-fd-opt[data-q="'+b.dataset.q+'"]').forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});run()})});run();
}catch(x){}})();</script>
  </section>`;
  }

  function compareSection() {
    // Every gift across every guide, once, with the guides it appears in.
    const rows = new Map();
    for (const g of GUIDES) {
      g.picks.filter((p) => !p.book || B[p.book]).forEach((p, i) => {
        const d = pickData(p, g, i + 1);
        if (!rows.has(d.key)) rows.set(d.key, { ...d, guides: [] });
        rows.get(d.key).guides.push([g.kicker.replace(/^Gift guide · /, ""), `/gifts/${g.slug}/#pick-${i + 1}`]);
      });
    }
    const list = [...rows.values()].sort((a, b) => (a.lo + a.hi) / 2 - (b.lo + b.hi) / 2);
    const band = (d) => { const m = (d.lo + d.hi) / 2; return m <= 25 ? "u25" : m <= 75 ? "mid" : "high"; };
    // Gift hub, 8 Nov 2026 (visitor review): the cheapest 12 show, the rest wait behind "Show all".
    const SHOW = 12;
    const tr = (d, i) => `<tr data-band="${band(d)}" data-instant="${d.instant}"${i >= SHOW ? " data-more hidden" : ""}>
          <th scope="row"><a href="${d.guides[0][1]}">${esc(d.name)}</a>${d.instant ? ' <span class="gf-cmp-flag">Instant</span>' : ""}${d.slow ? ' <span class="gf-cmp-flag gf-cmp-slow">Order early</span>' : ""}</th>
          <td>${esc(d.price)}</td>
          <td>${d.guides.slice(0, 3).map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join(", ")}${d.guides.length > 3 ? ` +${d.guides.length - 3} more` : ""}</td>
          <td><a href="${esc(d.buy[0])}"${d.buy[2] ? ' target="_blank" rel="sponsored nofollow noopener"' : ""}>${esc(d.where)}</a></td>
        </tr>`;
    return `<section class="gf-compare" id="compare" aria-labelledby="gf-cmp-h">
      <p class="section-kicker">Every gift, side by side</p>
      <h2 id="gf-cmp-h">All ${list.length} gifts from our guides, compared by price</h2>
      <p>Every gift we recommend across all ${GUIDES.length} guides, cheapest first, with the guides it appears in. Tap a gift for our full write-up.</p>
      <div class="gf-cmp-filter" role="group" aria-label="Filter gifts">
        <button type="button" data-f="all" aria-pressed="true">All</button><button type="button" data-f="u25" aria-pressed="false">Under $25</button><button type="button" data-f="mid" aria-pressed="false">$25 to $75</button><button type="button" data-f="high" aria-pressed="false">$75 and up</button><button type="button" data-f="instant" aria-pressed="false">Instant (no shipping)</button>
      </div>
      <div class="gf-cmp-wrap"><table class="gf-cmp">
        <thead><tr><th scope="col">Gift</th><th scope="col">Typical price</th><th scope="col">Best in</th><th scope="col">Where to get it</th></tr></thead>
        <tbody>
        ${list.map(tr).join("\n        ")}
        </tbody>
      </table></div>
      ${list.length > SHOW ? `<p class="gf-cmp-all"><button type="button" class="button" data-cmp-all>Show all ${list.length} gifts</button></p>` : ""}
      <p class="gf-fine">Book prices are our list prices. Other prices are typical ranges, checked ${PRICES_CHECKED}; check the price at checkout. "Instant" means a download or a gift plan with nothing to ship.</p>
      <script>(function(){try{var bs=document.querySelectorAll(".gf-cmp-filter button"),rs=document.querySelectorAll(".gf-cmp tbody tr");bs.forEach(function(b){b.addEventListener("click",function(){var f=b.dataset.f;bs.forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});var all=document.querySelector("[data-cmp-all]");rs.forEach(function(r){r.hidden=!(f==="all"||(f==="instant"?r.dataset.instant==="1":r.dataset.band===f))});if(all)all.parentNode.hidden=true})});var all=document.querySelector("[data-cmp-all]");if(all)all.addEventListener("click",function(){rs.forEach(function(r){r.hidden=false});all.parentNode.hidden=true})}catch(x){}})();</script>
    </section>`;
  }

  // Christmas 2026. USPS dates: usps.com holiday shipping page, checked 8 Nov 2026.
  // Amazon, UPS, FedEx and Harry & David dates added 8 Dec 2026 (gift hub audit v3).
  const ORDER_BY = [
    ["2026-11-25", "Now through Thanksgiving", "Engraved and personalized boards", "Makers need extra time to engrave, so these go first."],
    ["2026-11-30", "Black Friday (Nov 27) to Cyber Monday (Nov 30)", "Gear: knives, boards, serveware and books", "The biggest sales of the season, with weeks of shipping time left."],
    ["2026-12-11", "By Friday, Dec 11", "Perishable gift boxes, and Amazon's free shipping without Prime", "Perishable boxes often ship only Monday to Wednesday, so the last safe shipping week is Dec 14. Amazon's free standard shipping (no Prime) also ends Dec 11."],
    ["2026-12-17", "Thursday, Dec 17", "Last day for USPS Ground Advantage and First-Class Mail", "If you're mailing a gift yourself the cheap way, this is the cutoff."],
    ["2026-12-18", "Friday, Dec 18", "USPS Priority Mail, Amazon Prime standard and Harry & David standard", "The last cheap way to send almost anything."],
    ["2026-12-19", "Saturday, Dec 19", "Last day for USPS Priority Mail Express", "The final USPS option."],
    ["2026-12-21", "Monday, Dec 21", "Amazon Prime two-day, UPS 3 Day Select, FedEx Express Saver", "Harry & David 3 Day Express closes the same day."],
    ["2026-12-22", "Tuesday, Dec 22", "UPS 2nd Day Air and FedEx 2Day", "Harry & David 2 Day Express too, by 10am Pacific."],
    ["2026-12-23", "Wednesday, Dec 23", "Overnight: Amazon One-Day, UPS Next Day Air, FedEx Overnight", "Harry & David overnight orders close at 10am Pacific. After this, pick it up or give it instantly."],
    ["2026-12-25", "Christmas Eve and morning", "Pick up today, or give it instantly", "Amazon Same-Day in some areas, store pickup, a club gift, a digital gift card or an ebook, plus our free printable gift card."]
  ];
  // "Order now" line under every gift page's quick answer (9 Nov 2026): the
  // current step of ORDER_BY, worked out on the visitor's clock, so it moves
  // on without a rebuild. After the last shipping day it switches to the
  // instant gifts, and after Christmas it hides.
  const SHIP_LINES = [
    ["2026-11-25", "Engraved and personalized boards need ordering before Thanksgiving."],
    ["2026-11-30", "Black Friday to Cyber Monday (Nov 27 to 30) is the time to buy knives, boards and books."],
    ["2026-12-11", "Order perishable gift boxes by Friday, Dec 11. Amazon's free shipping without Prime ends the same day."],
    ["2026-12-17", "USPS Ground Advantage ships until Thursday, Dec 17. Amazon Prime standard shipping runs until Friday, Dec 18."],
    ["2026-12-18", "Last day for USPS Priority Mail and Amazon Prime standard shipping: Friday, Dec 18."],
    ["2026-12-21", "Amazon Prime two-day and UPS 3 Day Select: order by Monday, Dec 21."],
    ["2026-12-22", "Two-day shipping (UPS, FedEx, Harry & David) closes Tuesday, Dec 22."],
    ["2026-12-23", "Last overnight day: Amazon One-Day, UPS Next Day Air and FedEx Overnight, Wednesday, Dec 23."]
  ];
  const shipStripAll = `<p class="gf-ship" data-gf-ship data-steps="${esc(JSON.stringify(SHIP_LINES))}"><strong>Christmas 2026:</strong> ${esc((SHIP_LINES.find(([by]) => by >= new Date().toISOString().slice(0, 10)) || SHIP_LINES[SHIP_LINES.length - 1])[1])} <a href="/gifts/#order-by">Every deadline</a></p>
  <script>(function(){try{var e=document.querySelector("[data-gf-ship]");if(!e)return;var S=JSON.parse(e.dataset.steps),t=new Date(),d=new Date(t.getFullYear(),t.getMonth(),t.getDate());if(t.getMonth()===11&&t.getDate()>=26||t.getMonth()===0){e.hidden=true;return}var a=' <a href="/gifts/#order-by">Every deadline</a>';for(var i=0;i<S.length;i++){var p=S[i][0].split("-"),b=new Date(+p[0],+p[1]-1,+p[2]);if(d<=b){e.innerHTML="<strong>Christmas 2026:</strong> "+S[i][1]+a;return}}e.classList.add("gf-ship-late");e.innerHTML='<strong>Too late to ship?</strong> Pick it up today or give something instant: an ebook, a <a href="/gifts/subscription-gifts/">cheese club gift</a> or a digital gift card, with our <a href="/gifts/#gift-card">free printable gift card</a>. <a href="/gifts/last-minute/">Last-minute gifts</a>'}catch(x){}})();</script>`;

  const shipStrip = XMAS_SEASON ? shipStripAll : "";
  // Guides for another day of the year skip the Christmas deadline line.
  const NO_SHIP_STRIP = new Set(["hanukkah", "wedding", "mothers-day", "fathers-day", "sympathy", "get-well"]);

  // "Right now" block at the top of the hub (8 Dec 2026, gift hub audit v3 #1):
  // the guides that still work for today's date, switched on the visitor's
  // clock like the ship strip. Each step runs through its date; after
  // Christmas it hides. The build-day step is in the HTML for search engines.
  const NOW_STEPS = [
    ["2026-12-11", "Through Friday, Dec 11", "Last call for food that ships", "Perishable meat and cheese boxes need ordering by Friday. Everything else still has a week or more.", [["Luxury boxes and clubs", "/gifts/luxury/"], ["Ships without ice", "/gifts/ship-well/"], ["For him", "/gifts/for-him/"], ["For cheese lovers", "/gifts/cheese-lovers/"]]],
    ["2026-12-18", "Through Friday, Dec 18", "Still arrives with Amazon Prime", "Prime standard shipping and USPS Priority Mail run until Friday. Small gifts are the safe bet now.", [["Under $25", "/gifts/under-25/"], ["Stocking stuffers", "/gifts/stocking-stuffers/"], ["Secret Santa", "/gifts/secret-santa/"], ["Teacher and coworker", "/gifts/teacher-coworker/"], ["White elephant", "/gifts/white-elephant/"]]],
    ["2026-12-23", "Through Wednesday, Dec 23", "Fast shipping, or pick it up", "Prime two-day runs to Dec 21 and overnight to Dec 23. After that, it's pickup or instant.", [["Last-minute gifts", "/gifts/last-minute/"], ["Club gifts", "/gifts/subscription-gifts/"], ["Stocking stuffers", "/gifts/stocking-stuffers/"], ["Under $25", "/gifts/under-25/"]]],
    ["2026-12-25", "Christmas Eve and morning", "Pick it up, or give it instantly", "An ebook, a club or a digital gift card, with our free printable gift card to hand over.", [["Last-minute gifts", "/gifts/last-minute/"], ["Club gifts", "/gifts/subscription-gifts/"], ["The ebook", "/ebook/"], ["Free gift card", "/gifts/#gift-card"]]]
  ];
  const nowHtml = ([, when, title, line, links]) => `<p class="gf-now-k">Right now · ${esc(when)}</p><p class="gf-now-t">${esc(title)}</p><p class="gf-now-l">${esc(line)}</p><p class="gf-now-links">${links.map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join("")}</p>`;
  const nowBuild = NOW_STEPS.find(([by]) => by >= new Date().toISOString().slice(0, 10));
  const nowBlock = `<aside class="gf-now" data-gf-now="${esc(JSON.stringify(NOW_STEPS.map((st) => [st[0], nowHtml(st)])))}" aria-label="Gift guides for today's date"${nowBuild ? "" : " hidden"}>${nowBuild ? nowHtml(nowBuild) : ""}</aside>
  <script>(function(){try{var e=document.querySelector("[data-gf-now]");if(!e)return;var S=JSON.parse(e.getAttribute("data-gf-now")),t=new Date(),d=t.getFullYear()+"-"+("0"+(t.getMonth()+1)).slice(-2)+"-"+("0"+t.getDate()).slice(-2);for(var i=0;i<S.length;i++){if(S[i][0]>=d){e.innerHTML=S[i][1];e.hidden=false;return}}e.hidden=true}catch(x){}})();</script>`;

  function calendarSection(id = "order-by") {
    return `<section class="gf-cal" id="${id}" aria-labelledby="${id}-h" data-xmas-only>
      <p class="section-kicker">Holiday timeline</p>
      <h2 id="${id}-h">When to order charcuterie gifts for Christmas 2026</h2>
      <p class="gf-cal-count" data-cal-count></p>
      <ol class="gf-cal-list">
        ${ORDER_BY.map(([by, when, what, why]) => `<li data-by="${by}"><p class="gf-cal-when">${esc(when)}</p><p class="gf-cal-what">${esc(what)}</p><p class="gf-cal-why">${esc(why)}</p></li>`).join("\n        ")}
      </ol>
      <p class="gf-fine">USPS dates are its recommended send-by dates for delivery in the lower 48 states by Dec 25 (<a href="https://www.usps.com/holiday/holiday-shipping-dates.htm" target="_blank" rel="noopener">USPS</a>, checked Nov 8, 2026). UPS and FedEx dates are for delivery by Dec 24, from their published holiday schedules; Amazon and Harry &amp; David dates are from their holiday pages, checked Dec 8, 2026. They're recommendations, not guarantees, so check the delivery date at checkout. Gift box brands set their own cutoffs: see <a href="/blog/best-charcuterie-gift-boxes/#send">every brand&rsquo;s Christmas order-by date</a>, or <a href="/blog/charcuterie-gift-basket/">make a DIY basket</a> with our free printable lists.</p>
      <script>(function(){try{var t=new Date(),d=new Date(t.getFullYear(),t.getMonth(),t.getDate()),x=new Date(2026,11,25),n=Math.round((x-d)/864e5),c=document.querySelector("#${id} [data-cal-count]");if(c){c.textContent=n>1?n+" days until Christmas. The highlighted step is what to order now.":n===1?"Christmas is tomorrow: instant gifts only.":n===0?"Merry Christmas! Instant gifts still work today.":""}var done=false;document.querySelectorAll("#${id} li[data-by]").forEach(function(li){var p=li.dataset.by.split("-"),b=new Date(+p[0],+p[1]-1,+p[2]);if(d>b){li.classList.add("gf-cal-past")}else if(!done){li.classList.add("gf-cal-now");done=true}})}catch(e){}})();</script>
    </section>`;
  }

  const safetySection = `<section class="gf-safe" id="food-safety" aria-labelledby="gf-safe-h">
      <p class="section-kicker">Sending food as a gift</p>
      <h2 id="gf-safe-h">How to ship and receive cheese and cured meat safely</h2>
      <p>Food gifts are the easiest to get right and the easiest to get wrong. The difference is whether the box needs to stay cold. These rules come from the USDA's guidance on mail-order food.</p>
      <div class="gf-safe-grid">
        <div class="gf-safe-col gf-safe-ok">
          <h3>Ships without ice</h3>
          <ul><li>Whole hard salami and summer sausage (unopened)</li><li>Hard, aged cheese such as aged cheddar or Parmigiano-Reggiano</li><li>Country ham</li><li>Crackers, nuts, honey, honeycomb and jams</li><li>Books, knives and boards</li></ul>
          <p>The USDA names hard salami, hard cheese and country ham as good choices to send, because they don't need a cold source.</p>
        </div>
        <div class="gf-safe-col gf-safe-cold">
          <h3>Needs a cold pack</h3>
          <ul><li>Soft cheese: brie, burrata, fresh goat cheese</li><li>Sliced or pre-cut deli meat</li><li>Anything marked "Keep Refrigerated", even if it's smoked, cured or vacuum-packed</li></ul>
          <p>Pack with frozen gel packs or dry ice, label the box "Keep Refrigerated", and ship early in the week so it doesn't sit over a weekend.</p>
        </div>
      </div>
      <h3>When a food gift arrives</h3>
      <ol class="gf-safe-steps">
        <li><strong>Open it right away</strong> if it says "Keep Refrigerated".</li>
        <li><strong>Check the temperature.</strong> It should arrive frozen, partly frozen with ice crystals, or below 40°F on a food thermometer.</li>
        <li><strong>Above 40°F? Don't eat it or even taste it.</strong> Contact the company and ask for a replacement shipped with a proper cold source.</li>
        <li><strong>Refrigerate it</strong> as soon as it's checked.</li>
      </ol>
      <p class="gf-fine">Source: <a href="https://www.usda.gov/node/17662" target="_blank" rel="noopener">USDA guidance on mail-order and gift food</a>. Questions: USDA Meat and Poultry Hotline, 1-888-674-6854. Also: don't send perishables to an office that may be closed for the holidays.</p>
    </section>`;

  // A long reference section folded on the hub: the heading and a one-line
  // answer stay visible, the detail opens on tap (or from a #link).
  function fold(id, title, line, inner) {
    const body = inner.replace(/<p class="section-kicker">[^<]*<\/p>\s*<h2[^>]*>[\s\S]*?<\/h2>/, "").replace(` id="${id}"`, ` id="${id}-body"`).replace(/ aria-labelledby="[^"]*"/, "");
    return `<details class="gf-fold" id="${id}">
      <summary><h2>${esc(title)}</h2><span>${esc(line)}</span></summary>
      ${body}
    </details>`;
  }

  const pages = [];

  // --------------------------------------------------------------- spokes
  for (const g of GUIDES) {
    const path = `/gifts/${g.slug}/`;
    const campaign = `gift_${g.slug.replace(/-/g, "_")}`;
    const picks = g.picks.filter((p) => !p.book || B[p.book]);
    const top3 = picks.slice(0, 3);
    pages.push({
      path,
      html: h.layout({
        title: g.seoTitle,
        canonical: path,
        image: g.image,
        description: g.description,
        type: "article",
        published: GIFT_PUBLISHED[g.slug] || "2026-10-11",
        modified: giftUpdated(g.slug),
        head: schema(picks.map((p, i) => [pickName(p), `${path}#pick-${i + 1}`]), [["Home", "/"], ["Gift guide", "/gifts/"], [g.card, path]], seasonFaq(g.faq), { headline: g.seoTitle, description: g.description, url: path, image: g.image, published: GIFT_PUBLISHED[g.slug] || "2026-10-11", modified: giftUpdated(g.slug) }),
        body: `<main class="gf-page gf-spoke">
  <section class="gf-hero">
    <div class="gf-inner">
      <p class="ing-crumb"><a href="/gifts/">Gift guide</a> <span aria-hidden="true">/</span> ${esc(g.card)}</p>
      <p class="section-kicker">${esc(g.kicker)}</p>
      <h1>${esc(g.h1)}</h1>
      ${giftByline(g.slug)}
      ${g.shipNote && XMAS_SEASON ? `<p class="gf-ship" data-xmas-only><strong>Order by:</strong> ${esc(g.shipNote)}</p>` : ""}${NO_SHIP_STRIP.has(g.slug) ? "" : shipStrip}
      ${HOLIDAY_ONLY[g.slug] ? `<p class="gf-ship gf-season-note" data-after-xmas${XMAS_SEASON ? " hidden" : ""}><strong>Written for ${esc(HOLIDAY_ONLY[g.slug])} 2026:</strong> its shipping dates are from then, so check prices and delivery before you order. Shopping for what's next? ${NEXT_GIFTS().map(([t2, u]) => `<a href="${u}">${esc(t2)}</a>`).join(" · ")}</p>` : ""}
      <figure class="gf-spoke-fig"><img class="gf-hero-img" src="${esc(h.thumb ? h.thumb(guidePhoto(g), "m") : guidePhoto(g))}" alt="${esc(g.card)}" width="1024" height="683" fetchpriority="high" decoding="async"><figcaption>${esc(g.cardLine)}</figcaption></figure>
    </div>
  </section>
  <div class="gf-inner gf-body gf-skim">
    ${topCard(picks, campaign)}
    <nav class="sk-jump" aria-label="On this page"><a href="#gifts">All ${picks.length} gifts</a>${g.extra && (XMAS_SEASON || !g.extra.xmas) ? `<a href="#gift-extra">${esc(g.extra.title)}</a>` : ""}${g.set ? `<a href="#gf-set-h">Gift set</a>` : ""}<a href="#gift-faq">FAQ</a></nav>
    <p class="gf-intro">${esc(g.intro)}</p>
    ${ownerLine(g.slug)}
    <h2 id="gifts">All ${picks.length} gifts</h2>
    <p class="sk-lede">${esc(g.method)}</p>
    <div class="gf-picks">
    ${picks.map((p, i) => `${p.group && p.group !== (picks[i - 1] || {}).group ? `<h3 class="gf-group-head" id="${p.group.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}">${esc(p.group)}</h3>` : ""}${pickCard(p, i, campaign)}`).join("\n    ")}
    </div>
    ${g.stretch ? `<p class="gf-stretch">${g.stretch}</p>` : ""}
    ${g.extra && (XMAS_SEASON || !g.extra.xmas) ? `<section class="gf-extra" id="gift-extra"${g.extra.xmas ? " data-xmas-only" : ""}><h2>${esc(g.extra.title)}</h2>${g.extra.body}</section>` : ""}
    ${g.calendar && XMAS_SEASON ? calendarSection("order-by") : ""}
    ${g.quiet ? "" : matcher(campaign, true)}
    ${g.set ? `<section class="gf-sets gf-sets-one" aria-labelledby="gf-set-h">
      <h2 id="gf-set-h">Or give it as a set</h2>
      <div class="gf-set-grid">${setCard(g.set, campaign)}</div>
    </section>` : ""}
  </div>
  ${faqBlock(seasonFaq(g.faq), `${g.card}: questions`)}
  <div class="gf-inner gf-body">
    <section class="gf-related">
      <h2>More gift guides</h2>
      <ul>${[...g.related, ["All gift ideas", "/gifts/"]].map(([t, u]) => `<li><a href="${u}">${esc(t)}</a></li>`).join("")}</ul>
    </section>
  </div>
</main>
${SEASON_JS}`
      })
    });
  }

  // --------------------------------------------------------------- hub
  {
    const path = "/gifts/";
    const main = B.main;
    // 9 Nov 2026: the eight most-shopped guides first, the rest behind "Show all".
    // 20 Dec 2026: the order follows the season of the build (see XMAS_SEASON).
    const FIRST = XMAS_SEASON ? ["cheese-lovers", "under-25", "hostess-gifts", "stocking-stuffers", "secret-santa", "white-elephant", "for-her", "for-him"]
      : VDAY_SEASON ? ["valentines-day", "galentines-day", "birthday", "couples", "for-her", "for-him", "cheese-lovers", "under-25"]
      : MOM_SEASON ? ["mothers-day", "wedding", "birthday", "for-her", "hostess-gifts", "housewarming", "cheese-lovers", "under-25"]
      : DAD_SEASON ? ["fathers-day", "wedding", "for-him", "birthday", "hostess-gifts", "housewarming", "thank-you", "under-25"]
      : ["birthday", "housewarming", "wedding", "thank-you", "cheese-lovers", "hostess-gifts", "under-25", "couples"];
    const rank = (g) => { const i = FIRST.indexOf(g.slug); return i < 0 ? 99 : i; };
    const personCards = [...GUIDES].sort((a, b) => rank(a) - rank(b)).map((g) => [g.card, `/gifts/${g.slug}/`, g.cardLine, g.image]);
    const GSHOW = 8;
    // 9 Nov 2026: the ranked gift posts (where most gift searches land) sit
    // beside the guides by person, so both halves of the gift content meet here.
    const giftCards = [
      ["Cheese advent calendars 2026", "/blog/cheese-advent-calendars-2026/", "Every calendar out this year, and which sell out first", "/images/cheese-advent-calendars-2026.jpg"],
      ["Meat and cheese gift boxes, ranked", "/blog/best-charcuterie-gift-boxes/", "Ten boxes from $25 to $190, with the one we'd send", "/images/charcuterie-gift-basket.jpg"],
      ["Charcuterie gift baskets on Amazon", "/blog/best-charcuterie-gift-baskets-amazon/", "The ones worth it, compared", "/images/best-charcuterie-gift-baskets-amazon.jpg"],
      ["Cheese-of-the-month clubs", "/blog/best-cheese-of-the-month-clubs/", "A gift that arrives all year", "/images/charcuterie-gift-basket-packing.jpg"],
      ["DIY charcuterie gift basket", "/blog/charcuterie-gift-basket/", "What to pack at $25, $50 and $100, plus a no-fridge basket", "/images/charcuterie-gift-box-50.jpg"],
      ["Homemade food gifts", "/blog/homemade-food-gifts/", "Jam, candied nuts and hot honey, and which need a fridge", "/images/homemade-food-gifts.jpg"],
      ["The best charcuterie boards to buy", "/blog/best-charcuterie-boards/", "8 picks from $20 bamboo to a marble splurge", "/images/best-charcuterie-boards.jpg"],
      ["The best cheese knife sets", "/blog/best-cheese-knife-sets/", "Which knives you need, from $15 to $100", "/images/best-cheese-knife-sets.jpg"],
      ["The best panettone", "/blog/best-panettone/", "The Italian Christmas cake people actually want", "/images/dessert-board.webp"]
    ];
    // After Christmas the advent calendar and panettone cards make way for the next season's gifts.
    if (!XMAS_SEASON) {
      const swap = VDAY_SEASON
        ? [["The best chocolate truffles", "/blog/best-chocolate-truffles/", "7 boxes, ranked, for Valentine's Day", "/images/pairings/pairings-bite-dark-chocolate.webp"],
          ["Chocolate-covered strawberries", "/blog/best-chocolate-covered-strawberries/", "Delivery and grocery picks for Feb 14", "/images/ingredients/chocolate-covered-strawberries.jpg"]]
        : [["The best wine clubs", "/blog/best-wine-clubs/", "A gift that arrives all year", "/images/50-boards-09-wine-and-cheese-pairing.webp"],
          ["Salami of the month clubs", "/blog/best-salami-of-the-month-clubs/", "Cured meat by mail, ranked", "/images/salami-river.png"]];
      giftCards.splice(giftCards.findIndex(([, u]) => u === "/blog/cheese-advent-calendars-2026/"), 1);
      giftCards.splice(giftCards.findIndex(([, u]) => u === "/blog/best-panettone/"), 1, ...swap);
    }
    const guideCards = [...personCards, ...giftCards];
    const chips = [
      ["Budget", [["Under $25", "/gifts/under-25/"], ["Under $50", "/gifts/under-50/"], ["Stocking stuffers", "/gifts/stocking-stuffers/"], ["Gift sets $35 to $95", "#sets"], ["DIY basket", "/blog/charcuterie-gift-basket/"], ["Homemade", "/blog/homemade-food-gifts/"], ["Splurge ($50+)", "/gifts/luxury/"]]],
      ["Person", [["Cheese lover", "/gifts/cheese-lovers/"], ["Wine lover", "/gifts/wine-and-cheese-lovers/"], ["Host", "/gifts/hostess-gifts/"], ["For him", "/gifts/for-him/"], ["For her", "/gifts/for-her/"], ["Has everything", "/gifts/has-everything/"], ["Book lover", "/gifts/charcuterie-books/"], ["Keto", "/gifts/keto-gifts/"], ["Vegan", "/gifts/vegan-foodie-gifts/"]]],
      ["Occasion", [["Hostess gift", "/gifts/hostess-gifts/"], ["Wedding", "/gifts/wedding/"], ["Thank-you", "/gifts/thank-you/"], ["Birthday", "/gifts/birthday/"], ["Mother's Day", "/gifts/mothers-day/"], ["Father's Day", "/gifts/fathers-day/"], ["Sympathy", "/gifts/sympathy/"], ["Get well", "/gifts/get-well/"], ["Secret Santa", "/gifts/secret-santa/"], ["White elephant", "/gifts/white-elephant/"], ["Hanukkah", "/gifts/hanukkah/"], ["Stocking stuffer", "/gifts/stocking-stuffers/"], ["Housewarming", "/gifts/housewarming/"], ["Client gifts", "/gifts/client-gifts/"], ["Teacher & coworker", "/gifts/teacher-coworker/"], ["Ships well", "/gifts/ship-well/"], ["Last minute", "/gifts/last-minute/"]]],
      ["Popular", [["Cheese advent calendars", "/blog/cheese-advent-calendars-2026/"], ["Wine advent calendars", "/gifts/wine-advent-calendars/"], ["Personalized boards", "/gifts/personalized-boards/"], ["Gift boxes, ranked", "/blog/best-charcuterie-gift-boxes/"], ["Cheese clubs", "/blog/best-cheese-of-the-month-clubs/"], ["Knife sets", "/blog/best-cheese-knife-sets/"]]],
      ["Tools", [["Gift finder", "#finder"], ["Compare every gift", "#compare"], ["When to order", "#order-by"], ["Shipping food safely", "#food-safety"]]]
    ];
    if (!XMAS_SEASON) {
      const XMAS_LINK = /\/(secret-santa|white-elephant|hanukkah|stocking-stuffers|wine-advent-calendars|last-minute)\/|advent|#order-by/;
      for (const row of chips) row[1] = row[1].filter(([, u]) => !XMAS_LINK.test(u));
      const occRow = chips.find(([label]) => label === "Occasion");
      const lead = NEXT_GIFTS().map(([t2, u]) => [t2.replace(/ gifts$/, ""), u]);
      occRow[1] = [...lead, ...occRow[1].filter(([, u]) => !lead.some(([, v]) => v === u))];
    }
    const faq = [
      ["What do you get someone who loves charcuterie?", "A board book that tells them exactly what to buy and how much, paired with one tool or one jar: a cheese knife set, fig spread, hot honey or honeycomb. Our top pick is 50 Boards, Built by Science ($25.99 paperback) with a jar of fig spread."],
      ["What goes in a charcuterie gift basket?", "A whole dry salami, crackers, a jar of fig spread, nuts, a small knife and one or two cheeses. The salami, crackers, jam and nuts are shelf-stable; add the cheese right before you hand it over and tell them to refrigerate it. Our DIY gift basket guide has full lists at $25, $50 and $100."],
      ["What is the best charcuterie book for a beginner?", "50 Boards, Built by Science. Every board comes with a shopping list with amounts, a build order and swaps, so a beginner can make a full board without guessing."],
      ["What's a good last-minute charcuterie gift?", "An ebook. Buy the PDF, then forward the download email or print our free \"Your first board is on me\" gift card and write the book's name on it."],
      ["How much should I spend on a charcuterie gift?", "$15 to $35 covers most gifts: a book, a knife set or a jar trio. Our ready-made gift sets run from about $35 to $95."],
      ["When should I order charcuterie gifts for Christmas 2026?", "Order perishable cheese or meat boxes by Dec 11. USPS's last recommended send-by dates for Christmas delivery in the lower 48 are Dec 17 for Ground Advantage, Dec 18 for Priority Mail and Dec 19 for Priority Mail Express. Amazon Prime standard runs to Dec 18, Prime two-day to Dec 21 and One-Day to Dec 23. After that, pick something up in a store or give an ebook, a club gift or a digital gift card."],
      ["Can you mail cheese and salami as a gift?", "Yes. Whole hard salami and hard aged cheese ship without ice; the USDA suggests them for that reason. Soft cheese and sliced meat need frozen gel packs or dry ice, a Keep Refrigerated label and shipping early in the week. If a perishable gift arrives above 40°F, don't eat it."],
      ["What is a good charcuterie gift for a man?", "A board book with a whole dry salami and a jar of whole-grain mustard, or a tool he'll use every time, like a cheese knife set or the Wüsthof cheese plane. Our gifts for him guide has 12 ideas."]
    ];
    if (!XMAS_SEASON) {
      const i = faq.findIndex(([q]) => DEADLINE_Q.test(q));
      const next = VDAY_SEASON
        ? ["What's a good Valentine's Day gift for a charcuterie lover?", "A night in they don't have to plan. Our top pick is the Mark & Graham oak board and wine decanter set ($55 to $68). For something personal, a custom map board of where you met ($55 to $75; order by about Feb 1 for engraving). Valentine's Day 2027 is Sunday, Feb 14."]
        : ["What's a good birthday gift for a charcuterie lover?", "Under $20, a boxed honeycomb or a jar of hot honey. Under $75, a Boska cheese knife set or a glass cheese dome with a slate board. Our birthday guide has 20 ideas by budget."];
      if (i >= 0) faq.splice(i, 1, next);
    }
    pages.push({
      path,
      html: h.layout({
        title: `Charcuterie Gift Ideas 2026: ${GUIDES.length} Guides by Budget and Person`,
        canonical: path,
        image: "/images/charcuterie-gift-basket.jpg",
        description: `Charcuterie gift ideas for 2026, sorted by budget ($25, $50, $100, luxury) and by person: cheese lovers, hosts, him, her, keto, vegan and clients. ${XMAS_SEASON ? "With order-by dates for Christmas." : VDAY_SEASON ? "Plus Valentine's Day and Galentine's Day gifts." : "Plus birthday and housewarming gifts."}`,
        type: "article",
        published: "2026-10-11",
        modified: giftUpdated(),
        head: schema(guideCards.map(([t, u]) => [t, u]), [["Home", "/"], ["Gift guide", path]], faq, { headline: `Charcuterie Gift Ideas 2026: ${GUIDES.length} Guides by Budget and Person`, description: "Charcuterie gift ideas for 2026 for every board lover and every budget.", url: path, image: "/images/charcuterie-gift-basket.jpg", published: "2026-10-11", modified: giftUpdated() }),
        body: `<main class="gf-page gf-hub">
  <section class="gf-hero">
    <div class="gf-inner">
      <p class="section-kicker">Gift guide 2026</p>
      <h1>Charcuterie gift ideas for every board lover and every budget</h1>
      ${giftByline()}
      ${shipStrip}
      ${nowBlock}
      <img class="gf-hero-img" src="${esc(h.thumb("/images/charcuterie-gift-basket.jpg", "m"))}" alt="A charcuterie gift basket with cheese, salami, crackers and a jar of fig spread" width="1200" height="800" fetchpriority="high" decoding="async">
      <nav class="gf-chips" aria-label="Shop gifts by">
        ${chips.map(([label, list]) => `<div class="gf-chip-row"><span>${esc(label)}</span>${list.map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join("")}</div>`).join("\n        ")}
      </nav>
    </div>
  </section>

  ${budgetLadder()}

  ${finderSection()}

  <section class="gf-top" aria-labelledby="gf-top-h">
    <div class="gf-inner gf-top-inner">
      <img src="${esc(h.thumb(main.cover, "m"))}" alt="50 Boards, Built by Science cover" width="260" height="341" loading="lazy" decoding="async">
      <div>
        <p class="section-kicker">Our top book pick</p>
        <h2 id="gf-top-h">50 Boards, Built by Science</h2>
        <ul>
          <li>50 complete boards, from a $25 budget board to a 30-person showstopper</li>
          <li>Every board has the shopping list with amounts, a build order and a swap for every ingredient</li>
          <li>259 full-color pages that lie open on the counter while they build</li>
        </ul>
        ${bookButtons(main, "gift_hub_top")}
        <p class="gf-fine"><a href="/ebook/">Look inside the book</a></p>
      </div>
    </div>
  </section>

  <div class="gf-inner gf-body">
    <section class="gf-guides gf-guides-top" aria-labelledby="gf-guides-h">
      <h2 id="gf-guides-h">Every gift guide</h2>
      <h3 class="gf-guides-sub">By person and occasion</h3>
      <div class="gf-guide-grid">${personCards.map(([t, u, line, img], i) => `<a class="gf-guide" href="${u}"${i >= GSHOW ? " data-gmore hidden" : ""}><img src="${esc(h.thumb(img, "m"))}" alt="" width="400" height="268" loading="lazy" decoding="async"><strong>${esc(t)}</strong><span>${esc(line)}</span></a>`).join("\n      ")}</div>
      ${personCards.length > GSHOW ? `<p class="gf-cmp-all"><button type="button" class="button" data-gall>Show all ${personCards.length} guides</button></p><script>(function(){var b=document.querySelector("[data-gall]");if(b)b.addEventListener("click",function(){b.parentNode.hidden=true;document.querySelectorAll("[data-gmore]").forEach(function(a){a.hidden=false})})})();</script>` : ""}
      <h3 class="gf-guides-sub">Ranked gifts and how-tos</h3>
      <div class="gf-guide-grid">${giftCards.map(([t, u, line, img]) => `<a class="gf-guide" href="${u}"><img src="${esc(h.thumb(img, "m"))}" alt="" width="400" height="268" loading="lazy" decoding="async"><strong>${esc(t)}</strong><span>${esc(line)}</span></a>`).join("\n      ")}</div>
    </section>

    ${matcher("gift_hub", true)}

    ${fold("sets", "Ready-made gift sets, about $35 to $90", "Three sets, each a book with the board, knives or jars to go with it.", `<section class="gf-sets" id="sets" aria-labelledby="gf-sets-h">
      <p class="section-kicker">Ready-made gift sets</p>
      <h2 id="gf-sets-h">Build the gift: three sets, each with a book at the center</h2>
      <p>A board and knives are a nice gift. A board, knives and a book that tells them exactly what to put on it is a better one.</p>
      <div class="gf-set-grid">${["starter", "host", "cheese"].map((k) => setCard(k, "gift_hub_set")).join("\n      ")}</div>
      <p class="gf-fine">Book prices are our list prices. Other items are typical ranges, checked ${PRICES_CHECKED}; check the price at checkout.</p>
    </section>`)}

    ${fold("compare", "Compare every gift by price", "Every gift from our guides in one table, cheapest first, with a budget filter.", compareSection())}

    ${!XMAS_SEASON ? "" : fold("order-by", "When to order charcuterie gifts for Christmas 2026", "Perishable boxes by Dec 11, Priority Mail and Amazon Prime by Dec 18, overnight until Dec 23, then pickup and instant gifts.", calendarSection("order-by-cal")).replace('<details class="gf-fold" id="order-by">', '<details class="gf-fold" id="order-by" data-xmas-only>')}

    ${fold("food-safety", "How to ship and receive cheese and cured meat safely", "Hard salami and aged cheese ship without ice; soft cheese and sliced meat need cold packs.", safetySection)}
    <script>(function(){function o(){var h=location.hash.slice(1);if(!h)return;var d=document.getElementById(h);if(d&&d.tagName==="DETAILS")d.open=true}o();addEventListener("hashchange",o);document.querySelectorAll('a[href^="#"]').forEach(function(a){a.addEventListener("click",function(){var d=document.getElementById(a.getAttribute("href").slice(1));if(d&&d.tagName==="DETAILS")d.open=true})})})();</script>
  </div>
  ${faqBlock(faq, "Charcuterie gift questions")}
</main>
${SEASON_JS}`
      })
    });
  }
  return pages;
}

export const giftCardPdf = "/downloads/charcuterie-gift-card.pdf";
