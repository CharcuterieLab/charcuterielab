// "What you'll need" tools boxes (2 Nov 2026, Amazon audit). One small box per
// page, placed where the article already talks about the gear, so it reads as
// a shopping note, not an ad. Kitchen tools pay 4.5% on Amazon against 1% for
// food. Every link is an exact product (/dp/ASIN, checked on amazon.com on
// 2 Nov 2026: in stock, buy box live; prefer listings sold by Amazon or the brand); affiliate.mjs runs after this and adds the tag, rel=sponsored
// and the disclosure under the H1. Also links the "Board" spec tile on every
// board page to the board buying guide.
// Plan: claude/amazon-affiliate-audit-2026-11-02.md
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const amz = (asin) => `https://www.amazon.com/dp/${asin}`;

// name, why it's here, Amazon ASIN, optional [our guide url, label]
const T = {
  smallSet: ["RoyalHouse Bamboo Cheese Board and Knife Set", "A small board with knives in a slide-out drawer, right for 4 to 6.", "B08HFLNS6T", ["/blog/best-charcuterie-boards/", "All board picks"]],
  board: ["Picnic Time Artisan 18-inch Acacia Board", "Raw-edge acacia, the right size for 6 to 10 guests.", "B07HCYGVG2", ["/blog/amazon-charcuterie-board-sets-reviewed/", "How it compares"]],
  boardLarge: ["Picnic Time Artisan 24-inch Acacia Board", "Room for 12 to 15 guests, and light for its size.", "B06XRDD218", ["/blog/amazon-charcuterie-board-sets-reviewed/", "How it compares"]],
  boardStation: ["Picnic Time Artisan 24-inch Acacia Board", "Get one per station so every board holds the full spread.", "B06XRDD218", ["/blog/amazon-charcuterie-board-sets-reviewed/", "How it compares"]],
  knives: ["Boska Copenhagen Cheese Knife Set", "Three knives that cover soft, semi-hard and hard cheese.", "B07B5Q337D", ["/blog/best-cheese-knife-sets/", "All knife picks"]],
  plane: ["Wüsthof Gourmet Cheese Plane", "Thin, even slices of Gouda, Jarlsberg and Gruyère.", "B08XK14FNK", ["/blog/best-cheese-slicers/", "All slicers and planes"]],
  ramekins: ["DOWAN 4 oz Ramekins, set of 6", "Small bowls for honey, jam, mustard and olives.", "B081N5DSF4"],
  markers: ["Juvale Slate Cheese Labels", "Chalk labels so guests know what they're eating.", "B0922F73N1"],
  picks: ["Bamboo Knot Cocktail Picks, 200", "For olives, cubes and skewers; no sticky fingers.", "B08QCDZVCX"],
  trays: ["Charity Leaf Disposable Bamboo Trays, 14 × 10 in, 10 pack", "Several small stations instead of one giant board.", "B07YBSCRX5"],
  lidBoard: ["Farberware Build-a-Board with Locking Lid", "Build it in the compartments, lock the lid, carry it.", "B0CKBYP86C", ["/blog/amazon-charcuterie-board-sets-reviewed/", "All board sets"]],
  breadKnife: ["Mercer Millennia 10-inch Bread Knife", "A wavy edge cuts baguette without crushing it.", "B000PS1HS6"],
  adventBox: ["Wooden Advent Calendar with 24 Empty Drawers", "Fill it with cheese cubes, crackers and chocolate.", "B0D7CHXHHX"],
  // Fresh-cheese guides (2 Nov 2026): the cheese can't ship, the gear can.
  brieBaker: ["Staub 8-inch Round Covered Brie Baker", "Bake a whole wheel with honey and nuts, then serve it in the dish.", "B08VJL31S5"],
  keeper: ["ProKeeper Deli and Cheese Storage Container", "An airtight box that keeps a cut wedge from drying out or scenting the fridge.", "B016MZSSCI"],
  cheesePaper: ["Formaticum Cheese Storage Bags, 15 pack", "Lets a hard cheese breathe without drying out, so leftovers stay good for weeks.", "B00BEDW76W", ["/blog/best-cheese-paper/", "Cheese paper compared"]],
  softKnives: ["Boska Copenhagen Cheese Knife Set", "The holed blade cuts soft and creamy cheese without sticking.", "B07B5Q337D", ["/blog/best-cheese-knife-sets/", "All knife picks"]],
  grater: ["Microplane Hard Cheese Grater", "Fine, fluffy shreds over the board, figs or a salad.", "B001AEHDHI"],
  // Busy pages with nothing that paid (28 Dec 2026). New ASINs were read off
  // Amazon's own listing titles in search results, not opened: B0BC2KQZYZ,
  // B0BQ6934KD, B0045VWL98, B00FFAGFWW, B000KJLQCC, B00GTRK6N4.
  girolle: ["Boska Cheese Curler Amigo", "The girolle: turn the handle and it shaves the wheel into rosettes.", "B000KJLQCC", ["/blog/best-girolle-cheese-curlers/", "All girolle picks"]],
  girolleDome: ["Boska Cheese Curler Amigo With Dome", "The same curler with a cover, for keeping a whole wheel on the spike.", "B00GTRK6N4", ["/blog/best-girolle-cheese-curlers/", "How they compare"]],
  thinPlane: ["OXO Good Grips Cheese Plane", "No girolle? A plane shaves thin curls and works on other cheese too.", "B079DD92CQ", ["/blog/best-cheese-slicers/", "All slicers and planes"]],
  hamKnife: ["Victorinox Fibrox 12-Inch Slicing Knife", "America's Test Kitchen's longtime winner. Long enough for clean slices off the bone.", "B0000CFDB9", ["/blog/best-carving-knives/", "All carving knives"]],
  electricKnife: ["Black + Decker ComfortGrip Electric Knife", "The quick way through a big ham when there's a crowd waiting.", "B01K1JJAI2", ["/blog/best-carving-knives/", "How it compares"]],
  thermometer: ["ThermoPro TP19H Thermometer", "Takes the guesswork out of reheating, so the ham is hot but not dry.", "B07XXSYLL8", ["/blog/best-instant-read-thermometers/", "All thermometers"]],
  cannoli: ["Cannoli Tube Kit, 15 Steel Forms", "Fifteen forms and a dough cutter, for turning a tub of ricotta into cannoli.", "B0BQ6934KD"],
  ladyfingers: ["Balocco Savoiardi Ladyfingers, 17.6 oz", "The crisp Italian cookies tiramisu needs. They soak up coffee without falling apart.", "B0045VWL98"],
  shaver: ["Microplane Hard Cheese Grater", "Shaves dark chocolate over tiramisu or a bowl of mascarpone and berries.", "B001AEHDHI"],
  dessertBowls: ["DOWAN 4 oz Ramekins, set of 6", "Single servings of whipped ricotta or mascarpone with honey and fruit.", "B081N5DSF4", ["/blog/best-small-bowls-for-charcuterie/", "More small bowls"]],
  smallBrieBaker: ["Ceramic Brie Baker With Lid, 5-inch", "Fits the small wheel most stores sell. Bake it, then serve from the dish.", "B0BC2KQZYZ"],
  slicer: ["Elite Gourmet EMT-625B Meat Slicer", "The best-value home slicer in our guide, for buying whole and slicing it thin yourself.", "B07D7TFTVN", ["/blog/best-meat-slicer/", "All slicer picks"]],
  curingKit: ["UMAi Dry Salami Kit", "Breathable casings that let salami dry in a normal fridge.", "B00P71Z39A", ["/blog/best-home-curing-kits/", "Curing kits and safety rules"]],
  casings: ["LEM Natural Hog Casings, 32 to 35 mm", "Edible casings that stuff about 30 lb of sausage or thin salami.", "B00FFAGFWW"],
  cureScale: ["Smart Weigh Pocket Scale (0.1 g)", "Curing salt has to be weighed, never guessed. This reads to a tenth of a gram.", "B00GS8GJGW", ["/blog/best-kitchen-scales/", "All scales"]]
};

// Blog posts: slug → { before: text of the h2 the box goes in front of, items, title }
const POSTS = {
  "how-to-make-charcuterie-board": { before: "Step 2", items: ["board", "knives", "ramekins", "markers"] },
  "what-bread-for-charcuterie-board": { before: "Timing", items: ["breadKnife", "board"] },
  "how-to-cut-cheese-charcuterie-board": { before: "Cut cold", items: ["knives", "plane"] },
  "make-charcuterie-board-night-before": { before: "Keeping it fresh", items: ["lidBoard", "ramekins"] },
  "how-to-transport-charcuterie-board": { before: "Keeping it cold", items: ["lidBoard"] },
  "charcuterie-board-sizes": { before: "Shape", items: ["board", "boardLarge"] },
  "easy-charcuterie-board": { before: "Tips That Actually Matter", items: ["board", "knives", "ramekins"] },
  "charcuterie-board-beginners": { before: "Quantities for Beginners", items: ["board", "knives", "ramekins"] },
  "what-goes-on-charcuterie-board": { before: "Quick Board Formula", items: ["ramekins", "markers", "picks"] },
  "charcuterie-board-presentation": { before: "Color Distribution", items: ["ramekins", "markers"] },
  "charcuterie-board-for-large-group": { before: "Timing and Replenishment", items: ["trays", "picks", "markers"] },
  "grazing-table": { before: "The Charcuterie Lab Takeaway", items: ["trays", "markers", "picks"] },
  "charcuterie-skewers": { before: "How to build them", items: ["picks"] },
  "best-spiral-ham": { before: "Spiral ham on a charcuterie board", items: ["hamKnife", "electricKnife", "thermometer"], title: "To heat and carve it" },
  "best-ricotta-brands": { before: "How to pick ricotta", items: ["cannoli", "dessertBowls"], title: "Turn it into dessert" },
  "best-mascarpone": { before: "How to serve mascarpone on a board", items: ["ladyfingers", "shaver", "dessertBowls"], title: "For tiramisu and berries" },
  "baked-brie-recipe": { before: "12 toppings that work", items: ["smallBrieBaker", "brieBaker"], title: "The dish to bake it in" },
  "can-you-eat-brie-rind": { before: "How to serve brie with the rind on a board", items: ["softKnives", "smallBrieBaker"], title: "To cut and serve it" },
  "should-you-peel-salami-casing": { before: "Is it harmful if you eat it?", items: ["curingKit", "casings", "cureScale"], title: "Making your own salami?" },
  "best-prosciutto-brands": { before: "What to look for", items: ["slicer", "hamKnife"], title: "To slice it at home" },
  "best-salami-brands": { before: "What to look for", items: ["slicer", "hamKnife"], title: "To slice it at home" },
  "best-soppressata-brands": { before: "What to look for", items: ["slicer", "hamKnife"], title: "To slice it at home" },
  "best-capicola-coppa": { before: "What to look for", items: ["slicer", "hamKnife"], title: "To slice it at home" },
  "best-bresaola": { before: "How to serve bresaola", items: ["slicer", "hamKnife"], title: "To slice it at home" },
  "best-mortadella-brands": { before: "What to look for", items: ["slicer", "hamKnife"], title: "To slice it at home" },
  "best-speck": { before: "How to buy and serve speck", items: ["slicer", "hamKnife"], title: "To slice it at home" },
  "best-pepperoni-brands": { before: "What to look for", items: ["slicer", "hamKnife"], title: "To slice it at home" },
  "cheese-advent-calendars-2026": { before: "Finish with a board", items: ["adventBox"], title: "To build your own" }
};

// Fresh-cheese buying guides: a "Serve it right" strip before the questions.
const SOFT = ["smallBrieBaker", "brieBaker", "softKnives", "keeper"], SLICE = ["plane", "cheesePaper", "knives"], HARD = ["knives", "grater", "cheesePaper"], BLUE = ["softKnives", "cheesePaper", "keeper"];
const CHEESE = {
  "best-brie-brands": SOFT, "best-camembert-brands": SOFT,
  "best-cheddar-brands": SLICE, "best-gouda-brands": SLICE, "best-gruyere-brands": SLICE, "best-swiss-cheese": SLICE,
  "best-havarti-brands": SLICE, "best-provolone-brands": SLICE, "best-pepper-jack": SLICE, "best-fontina-brands": SLICE,
  "best-parmesan-brands": HARD, "best-manchego-brands": ["knives", "cheesePaper"],
  "best-blue-cheese-brands": BLUE, "best-stilton": BLUE, "best-gorgonzola": BLUE,
  "best-goat-cheese-brands": ["softKnives", "keeper"], "best-feta-brands": ["keeper"]
};

// Pages outside /blog/: path -> the section or heading the box goes in front of.
const PAGES = {
  "pairings/food/tete-de-moine": { at: /<section class="bl-section"[^>]*aria-labelledby="bite-h"/, items: ["girolle", "girolleDome", "thinPlane"], title: "To shave the rosettes" },
  "ingredients/tete-de-moine": { at: /<h2[^>]*>What to buy/, items: ["girolle", "girolleDome", "thinPlane"], title: "To shave the rosettes" }
};

// Party Planner: gear sized to the guest count, in front of the Timeline.
const partyItems = (n) => (n <= 6 ? ["smallSet", "ramekins"] : n <= 10 ? ["board", "knives", "ramekins"] : n <= 15 ? ["boardLarge", "knives", "ramekins"] : n <= 30 ? ["boardStation", "ramekins", "markers", "picks"] : ["trays", "markers", "picks"]);
const PARTY = [4, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function toolsBox(keys, title = "What you'll need") {
  const rows = keys.map((k) => {
    const [name, why, asin, guide] = T[k];
    return `<li><a class="tb-name" href="${amz(asin)}" target="_blank">${esc(name)}</a><span class="tb-why">${esc(why)}</span><span class="tb-links"><a href="${amz(asin)}" target="_blank">Check price on Amazon</a>${guide ? ` · <a href="${guide[0]}">${esc(guide[1])}</a>` : ""}</span></li>`;
  }).join("");
  return `<aside class="tools-box" aria-label="${esc(title)}"><p class="tb-title">${esc(title)}</p><ul>${rows}</ul></aside>\n`;
}

function insertBefore(html, headingText, box) {
  // null = in front of the "... questions" heading (the guide's FAQ).
  const re = headingText === null ? /<h2\b[^>]*>[^<]*questions/ : new RegExp(`<h2\\b[^>]*>\\s*${headingText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
  const m = re.exec(html);
  if (!m) return null;
  return html.slice(0, m.index) + box + html.slice(m.index);
}

export async function injectTools(dist) {
  let boxes = 0, tiles = 0;
  const missed = [];
  const put = async (rel, before, items, title) => {
    const f = join(dist, rel, "index.html");
    if (!existsSync(f)) return missed.push(rel + " (no page)");
    const html = await readFile(f, "utf8");
    if (html.includes('class="tools-box"')) return;
    const out = insertBefore(html, before, toolsBox(items, title));
    if (!out) return missed.push(`${rel} (no h2 "${before}")`);
    await writeFile(f, out);
    boxes++;
  };
  for (const [slug, p] of Object.entries(POSTS)) await put(join("blog", slug), p.before, p.items, p.title);
  for (const [rel, p] of Object.entries(PAGES)) {
    const f = join(dist, rel, "index.html");
    if (!existsSync(f)) { missed.push(`${rel} (no page)`); continue; }
    const html = await readFile(f, "utf8");
    if (html.includes('class="tools-box"')) continue;
    const i = html.search(p.at);
    if (i < 0) { missed.push(`${rel} (no spot)`); continue; }
    await writeFile(f, html.slice(0, i) + toolsBox(p.items, p.title) + html.slice(i));
    boxes++;
  }
  for (const [slug, items] of Object.entries(CHEESE)) await put(join("blog", slug), null, items, "Serve it right");
  for (const n of PARTY) await put(join("party-planner", `charcuterie-board-for-${n}-people`), "Timeline", partyItems(n));
  // Board pages: the "Board" spec tile links to the board buying guide.
  const { readdir } = await import("node:fs/promises");
  for (const e of await readdir(join(dist, "boards"), { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const f = join(dist, "boards", e.name, "index.html");
    if (!existsSync(f)) continue;
    const html = await readFile(f, "utf8");
    const out = html.replace(/<dt>Board<\/dt><dd>([^<]+)<\/dd>/, (_, v) => `<dt>Board</dt><dd><a href="/blog/best-charcuterie-boards/" title="Which board to buy">${v}</a></dd>`);
    if (out !== html) { await writeFile(f, out); tiles++; }
  }
  return { boxes, tiles, missed };
}
