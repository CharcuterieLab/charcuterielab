import { injectOzBars } from "./charts.mjs";
import { existsSync, readFileSync, readdirSync as require_readdir } from "node:fs";
import { injectAffiliate, DISCLOSURE, AMAZON_TAG } from "./affiliate.mjs";
import { fetchAmazonImages } from "./amazon-images.mjs";
import { outboundLinks } from "./outbound.mjs";
import { injectBookLines } from "./book-lines.mjs";
import { injectExplainerBuys } from "./explainer-buys.mjs";
import { injectPartyBuys } from "./party-buys.mjs";
import { injectIngredientBuys } from "./ing-buys.mjs";
import { injectDietBuys } from "./diet-buys.mjs";
import { injectPairingBuys } from "./pairing-buys.mjs";
import { injectBookShelf, centerShelves } from "./book-shelf.mjs";
import { fixSchemas } from "./schema-fix.mjs";
import { injectTools } from "./tools-box.mjs";
import { injectGuideLinks } from "./guide-links.mjs";
import { pushLinks } from "./push-links.mjs";
import { injectGiftLinks } from "./gift-links.mjs";
import { injectTableLinks } from "./table-links.mjs";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { boardBuilderData, boardBuilderPage } from "./board-builder.mjs";
import { countdownJs, holidayBanner, holidayPage, holidaysHub, loadHolidays, upcomingHolidayLinks } from "./holidays.mjs";

// Set once holidays are loaded, read by the footer in layout(). Falls back to
// the holiday hub alone if anything goes wrong, never to a stale holiday.
let FOOTER_HOLIDAYS = [];
import { seasonBoards, seasonHero, seasonRow, seasonTitle, upcomingWithBoards } from "./season.mjs";
import { injectBands } from "./hub-bands.mjs";
import { injectDietaryBooks } from "./dietary-books.mjs";
import { injectBoardExtras } from "./board-extras.mjs";
import { parseHub as bestParse, hubHtml as bestHubHtml, guideHtml as bestGuideHtml, siblingsHtml as bestSiblings, crumbFor as bestCrumb } from "./best-buys.mjs";
import { holidayPourBlock, ingredientPairingBlock, loadPairings, pairingPages, pairingsClientData, pairingsIndex, pairingUrls, postPairingLinks } from "./pairings.mjs";
import { dietaryClientData, dietaryIndex, dietaryPages, dietaryUrls, ingredientDietBlock, loadDietary } from "./dietary.mjs";
import { COUNTS as PARTY_COUNTS, partyHub, partyPage, urlFor as partyUrl } from "./party.mjs";
import { CHEAT_PDF, CHEAT_THANKS, SAMPLE_PDF, bookBoardFor, ebookSections, loadBookBoards, makeFunnel, makePrintables, printableFor } from "./funnel.mjs";
import { makeOffers } from "./offers.mjs";
import { boardIdeasHtml, IDEAS_PATH } from "./board-ideas.mjs";
import { injectQuickSubscribe } from "./quick-subscribe.mjs";
import { calmHubs } from "./hub-calm.mjs";
import { injectBestTables } from "./best-table.mjs";
import { injectCloseups } from "./vs-closeup.mjs";
import { injectGlossaryLinks } from "./glossary-links.mjs";
import { bookLandingPages } from "./bookpages.mjs";
import { giftPages, giftsInNav, GIFT_ASINS } from "./gifts.mjs";
import { bhForm } from "./funnel.mjs";
import { HOLIDAY_BOOK_BOARD } from "./holidays.mjs";
import { loadBudget, writeByPriceHub, injectBudgetBoxes } from "./budget-book.mjs";
import { BUDGET_BOOK, GUIDE_BOOK, IMPOSSIBLE_BOOK, KETO_BOOK, PLANT_BOOK, TWO_BOOK, WORLD_BOOK, worldIsLive, BOARD_CATEGORIES, builderLink, boardCategoryPage, boardPage, boardSlugsFor, boardsHub, boardsStrip, loadBoards, placeholderSvg, plantBookBox, seriesHubBox, worldBanner, worldBookPage, worldOffer, pickFits } from "./boards.mjs";
import { injectGumroadOff } from "./gumroad-off.mjs";
import { injectBoardPostPlans } from "./board-post-plans.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, "dist");
const siteUrl = "https://charcuterielab.com";
const publishTimeZone = "America/Chicago";
// Today in Chicago; the sitemap's lastmod for pages with no content date
// (hubs, tools, category pages), which are rebuilt from live data each deploy.
// Italian Cured Meats guide (22 Nov 2026): the Italian meat ingredient pages link it.
const ITALIAN_SALUMI = new Set(["speck", "prosciutto-san-daniele", "bresaola", "prosciutto-di-parma", "culatello", "mortadella", "coppa", "pancetta", "finocchiona", "lardo", "guanciale", "nduja", "soppressata", "genoa-salami", "prosciutto-cotto"]);
const BUILD_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
// The book is sold in two editions and every book CTA on the site offers both:
// the ebook (PDF) on Gumroad and the paperback on Amazon. Prices are shown on
// the buttons, so update them here if either listing changes.
// Checked against the live listings 23 Sep 2026.
const bookTitle = "Charcuterie Lab: 50 Boards Built by Science";
const ebookUrl = "https://charcuterieflavor.gumroad.com/l/tabajj";
const ebookPrice = "$14";
const paperbackUrl = "https://www.amazon.com/dp/B0HLHVXRXK"; // live 50 Boards paperback (ISBN 9798176660968). B0H2Y39R41 was the unpublished short-title duplicate, "Out of Print" on Amazon (fixed 2 Nov 2026)
const paperbackPrice = "$25.99";
const ebookPageUrl = "/ebook/";
const newsletterUrl = "https://charcuterie-lab-report.beehiiv.com/subscribe";
// Author of the site and the books. Every post, ingredient page and board
// names him (visible byline + Person schema); /about/ is his page.
const AUTHOR_NAME = "Jimmy Wilson";
const authorRef = { "@type": "Person", "@id": "https://charcuterielab.com/about/#jimmy-wilson", name: "Jimmy Wilson", url: "https://charcuterielab.com/about/" };
const byline = (extra = "") => `<span class="byline">By <a href="/about/">${AUTHOR_NAME}</a>${extra}</span>`;

// Statcounter. Both values come from your project's Install Code page. They
// are not secrets - they appear in the page source of every site that uses
// Statcounter - so they belong in the repo. Leave them blank and no tracking
// code is emitted at all, which keeps local builds and previews clean.
const statcounterProject = "13352476";
const statcounterSecurity = "37c3f389";

const paths = {
  blog: join(root, "content", "blog"),
  ingredients: [join(root, "content", "ingredients"), join(dirname(root), "content", "ingredients")],
  products: join(root, "src", "data", "products.json"),
  public: join(root, "public"),
  styles: join(root, "src", "styles", "site.css")
};
// Number of ingredient pages, for copy that used to say "375" (29 Nov 2026: 450).
const INGREDIENT_COUNT = new Set(paths.ingredients.flatMap((d) => { try { return require_readdir(d).filter((f) => f.endsWith(".md")); } catch { return []; } })).size;

// Small copies of every image, made by scripts/make-thumbs.py. Cards and
// related-post tiles show images at 60-400 px, so they get the 640 px (or
// 240 px) WebP instead of the 150-350 KB original; the hero photo gets a
// srcset so phones download the 1100 px copy. An image with no thumbnail yet
// falls back to the original and is listed at the end of the build.
const imageManifest = await readFile(join(paths.public, "images", "thumbs", "manifest.json"), "utf8")
  .then((t) => JSON.parse(t))
  .catch(() => ({ size: {}, thumbs: {} }));
const missingThumbs = new Set();
function thumb(src = "", size = "m") {
  if (!src || !src.startsWith("/images/") || src.endsWith(".svg")) return src;
  const t = imageManifest.thumbs[src];
  if (!t) {
    const [w] = imageManifest.size[src] || [];
    if (!w || w > 760) missingThumbs.add(src);
    return src;
  }
  return t[size] || t.m || t.s || src;
}
function imageSize(src = "") {
  const d = imageManifest.size[src];
  return d ? ` width="${d[0]}" height="${d[1]}"` : "";
}
function heroImg(src, alt, cls) {
  const t = imageManifest.thumbs[src] || {};
  const [w] = imageManifest.size[src] || [];
  const set = [t.m && `${t.m} 640w`, t.l && `${t.l} 1100w`, w && (t.m || t.l) && `${src} ${w}w`].filter(Boolean);
  const srcset = set.length > 1 ? ` srcset="${set.join(", ")}" sizes="(max-width: 792px) calc(100vw - 32px), 760px"` : "";
  if (!t.m && w > 760) missingThumbs.add(src);
  return `<img class="${cls}" src="${src}"${srcset} alt="${alt}"${imageSize(src)} fetchpriority="high" decoding="async">`;
}

// Cache-buster for the stylesheet. Netlify serves /assets/site.css with a
// one-year immutable cache header, so this query string is the ONLY thing that
// tells a returning browser to fetch a new stylesheet. It used to be a
// hand-edited constant, which meant a redesign could ship to a browser that
// kept using the old CSS. Hashing the file means it can never go stale again.
// site.css plus any src/styles/parts/*.css (8 Nov 2026), appended in name order.
const STYLE_PARTS_DIR = join(root, "src", "styles", "parts");
const styleText = [await readFile(paths.styles, "utf8"), ...await Promise.all((existsSync(STYLE_PARTS_DIR) ? (await readdir(STYLE_PARTS_DIR)).filter((f) => f.endsWith(".css")).sort() : []).map((f) => readFile(join(STYLE_PARTS_DIR, f), "utf8")))].join("\n");
const assetVersion = createHash("sha1")
  .update(styleText)
  .digest("hex")
  .slice(0, 12);

// Site search engine, loaded on every page for the header search panel.
const searchSrc = join(root, "src", "search", "search.js");
const searchVersion = createHash("sha1").update(await readFile(searchSrc)).digest("hex").slice(0, 12);

const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const slugFromFile = (file) => file.replace(/\.md$/i, "");

const absoluteUrl = (path = "/") =>
  /^https?:\/\//.test(path) ? path : `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;

const stripMarkdown = (value = "") =>
  String(value)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>#|]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// cut at the last whole word, never mid-word (30 Nov 2026)
const clampText = (value, limit) => {
  if (value.length <= limit) return value;
  const head = value.slice(0, limit - 1);
  const space = head.lastIndexOf(" ");
  return `${(space > limit * 0.6 ? head.slice(0, space) : head).replace(/[\s,;:.\u2014-]+$/, "")}\u2026`;
};

// Search engines and social cards both read this. Priority: the description
// the author actually wrote, then the excerpt (but only when it is not just a
// copy of the title), then the first real paragraph of the post.
function metaDescription(post) {
  const seo = stripMarkdown(post.metaDescription);
  if (seo) return clampText(seo, 300);

  const written = stripMarkdown(post.description);
  if (written) return clampText(written, 300);

  const excerpt = stripMarkdown(post.excerpt);
  if (excerpt && excerpt.toLowerCase() !== String(post.title).trim().toLowerCase()) {
    return clampText(excerpt, 300);
  }

  for (const block of String(post.body ?? "").split(/\n\s*\n/)) {
    const clean = stripMarkdown(block.replace(/^#+\s*/, "").replace(/^Quick Answer:\s*/i, ""));
    if (clean.length > 60) return clampText(clean, 300);
  }
  return "Pairing science, board building, and ingredient guides from Charcuterie Lab.";
}

function withTracking(url, campaign) {
  if (!url.startsWith("http")) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}utm_source=charcuterielab&utm_medium=site&utm_campaign=${campaign}`;
}

const stopWords = new Set([
  "about", "after", "also", "and", "are", "because", "been", "best", "board", "boards", "build",
  "charcuterie", "cheese", "for", "from", "guide", "have", "into", "that", "the", "this", "what",
  "when", "where", "which", "with", "your"
]);

function todayInPublishZone() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: publishTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function isPublishedPost(post, today = todayInPublishZone()) {
  return /^\d{4}-\d{2}-\d{2}$/.test(post.date) && post.date <= today;
}

function parseMarkdown(source) {
  const normalized = source.replace(/^\uFEFF/, "");
  const match = normalized.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const data = {};
  let body = normalized;

  if (match) {
    body = match[2];
    for (const line of match[1].split(/\r?\n/)) {
      const pair = line.trim().match(/^([A-Za-z0-9_-]+):\s*"?(.+?)"?$/);
      if (pair) data[pair[1]] = pair[2];
    }
  }

  return { data, body };
}

function parseListField(value = "") {
  const cleaned = String(value)
    .trim()
    .replace(/^['"]|['"]$/g, "");

  if (!cleaned) return [];

  if (cleaned.startsWith("[") && cleaned.endsWith("]")) {
    try {
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed)) return parsed.map(String).map((item) => item.trim()).filter(Boolean);
    } catch {
      // Fall through to the forgiving splitter for publisher-generated frontmatter.
    }
  }

  return cleaned
    .replace(/^\[|\]$/g, "")
    .split(/[,|]/)
    .map((item) => item.trim().replace(/^['"]|['"]$/g, ""))
    .filter(Boolean);
}

function parseFaqField(value = "") {
  const cleaned = String(value).trim().replace(/^['"]|['"]$/g, "");
  if (!cleaned) return [];

  if (cleaned.startsWith("[") && cleaned.endsWith("]")) {
    try {
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed)) {
        return parsed
          .map((item) => ({
            question: String(item.question ?? "").trim(),
            answer: String(item.answer ?? "").trim()
          }))
          .filter((item) => item.question && item.answer);
      }
    } catch {
      // Fall through to the compact "Question => Answer | Question => Answer" format.
    }
  }

  return cleaned
    .split("|")
    .map((item) => item.split(/\s*=>\s*/))
    .map(([question, answer]) => ({
      question: String(question ?? "").trim(),
      answer: String(answer ?? "").trim()
    }))
    .filter((item) => item.question && item.answer);
}

function jsonForScript(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

function articleSchema(post, description) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description,
    image: [imageObject(post.image, post.title)],
    datePublished: post.date,
    dateModified: post.updated || post.date,
    author: authorRef,
    publisher: {
      "@type": "Organization",
      name: "Charcuterie Lab",
      url: siteUrl,
      logo: { "@type": "ImageObject", url: absoluteUrl("/images/book-cover.jpg") }
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(`/blog/${post.slug}/`) },
    keywords: post.tags.join(", ")
  };

  return `  <script type="application/ld+json">${jsonForScript(schema)}</script>`;
}

// Homepage schema (10 Nov 2026, SEO review: the homepage had Organization
// only). WebSite with the site search as a SearchAction, and the Organization
// with a square logo, a description and Jimmy as founder, all tied by @id so
// Google reads them as one entity.
// Homepage season row (10 Nov 2026): the board cards link board pages only,
// so the row also links each upcoming holiday's ideas page, and the gift
// guide from November through December, in plain text the reader can scan.
function homeSeasonLinks(strip, up) {
  const m = new Date().getMonth();
  const links = up.slice(0, 3).map((o) => `<a href="/holidays/${o.x.slug}/">${escapeHtml(o.x.name)} charcuterie board ideas</a>`);
  if (m === 10 || m === 11) links.push(`<a href="/gifts/">Charcuterie gift ideas</a>`);
  if (!links.length) return strip;
  const more = `<p class="home-season-links">${links.join(" · ")}</p>\n      <div class="section-link">`;
  return strip.replace('<div class="section-link">', more);
}

function siteSchema() {
  const orgId = `${siteUrl}/#organization`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "Charcuterie Lab",
        url: `${siteUrl}/`,
        description: "Charcuterie board ideas, pairings, buying guides and party planning, worked out with pairing science.",
        inLanguage: "en-US",
        publisher: { "@id": orgId },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${siteUrl}/search/?q={search_term_string}` },
          "query-input": "required name=search_term_string"
        }
      },
      {
        "@type": "Organization",
        "@id": orgId,
        name: "Charcuterie Lab",
        url: `${siteUrl}/`,
        logo: { "@type": "ImageObject", url: absoluteUrl("/apple-touch-icon.png"), width: 180, height: 180 },
        image: absoluteUrl("/images/book-cover.jpg"),
        description: "Charcuterie Lab publishes charcuterie board plans, pairing guides, ranked buying guides and the Charcuterie Lab books, written by Jimmy Wilson.",
        founder: authorRef,
        sameAs: [
          "https://www.facebook.com/profile.php?id=61586809154604",
          "https://www.instagram.com/charcuterielabflavor/",
          "https://www.pinterest.com/charcuterielabflavor/"
        ]
      }
    ]
  };

  return `  <script type="application/ld+json">${jsonForScript(schema)}</script>`;
}

// BreadcrumbList for search results: [[name, path], ...] from Home down.
function breadcrumbSchema(items) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absoluteUrl(path) }))
  };
  return `  <script type="application/ld+json">${jsonForScript(schema)}</script>`;
}

const longDate = (d) => {
  const t = new Date(`${String(d).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(t.getTime()) ? "" : new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(t);
};

// Ingredient pages were FAQ-only in structured data. This gives them an
// author, publish and update dates, like the blog posts.
// Article image as an ImageObject: URL plus pixel size and a caption, so
// Google has the dimensions and a description, not just a link.
function imageObject(src, caption = "") {
  const [width, height] = imageManifest.size[src] || [];
  return {
    "@type": "ImageObject",
    url: absoluteUrl(src),
    ...(width ? { width, height } : {}),
    ...(caption ? { caption } : {})
  };
}

function ingredientArticleSchema(item) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: ingredientSeoTitle(item),
    description: item.excerpt,
    ...(item.image ? { image: [imageObject(item.image, item.imageAlt || item.title)] } : {}),
    ...(item.date ? { datePublished: String(item.date).slice(0, 10) } : {}),
    ...(item.updated || item.date ? { dateModified: String(item.updated || item.date).slice(0, 10) } : {}),
    author: authorRef,
    publisher: { "@type": "Organization", name: "Charcuterie Lab", url: siteUrl, logo: { "@type": "ImageObject", url: absoluteUrl("/images/book-cover.jpg") } },
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(`/ingredients/${item.slug}/`) }
  };
  return `  <script type="application/ld+json">${jsonForScript(schema)}</script>`;
}

// Blog posts keep their FAQs in frontmatter. Until Nov 29 they only went into
// the FAQPage schema, so on 28 posts readers never saw them (and Google wants
// schema content visible). Show any question the body doesn't already ask.
function visibleFaqHtml(post) {
  if (!post.faq?.length) return "";
  const norm = (s) => String(s).toLowerCase().replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  const body = norm(post.html || "");
  const missing = post.faq.filter((q) => q.question && q.answer && !body.includes(norm(q.question).slice(0, 60)));
  if (!missing.length) return "";
  const inline = (s) => escapeHtml(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, url) => `<a href="${url}">${txt}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  const head = missing.length === post.faq.length ? "Common questions" : "More questions";
  return `\n<h2>${head}</h2>\n<div class="post-faq">\n${missing.map((q) => `<h3>${inline(q.question)}</h3>\n<p>${inline(q.answer)}</p>`).join("\n")}\n</div>\n`;
}

function faqSchema(post) {
  if (!post.faq?.length) return "";

  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: post.faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer
      }
    }))
  };

  return `  <script type="application/ld+json">${jsonForScript(schema)}</script>`;
}

// Blog posts that are recipes (Oct 14, 2026: baked brie) carry a `recipe:`
// frontmatter object. No aggregateRating: there are no real reader ratings.
function parseRecipeField(value = "") {
  const cleaned = String(value).trim().replace(/^['"]|['"]$/g, "");
  if (!cleaned.startsWith("{")) return null;
  try {
    const r = JSON.parse(cleaned);
    return r && Array.isArray(r.ingredients) && Array.isArray(r.steps) ? r : null;
  } catch {
    return null;
  }
}

function recipeSchema(post, description) {
  const r = post.recipe;
  if (!r) return "";
  const url = absoluteUrl(`/blog/${post.slug}/`);
  const schema = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: r.name || post.title,
    description,
    image: [imageObject(post.image, post.title)],
    author: authorRef,
    datePublished: post.date,
    ...(r.prep_time ? { prepTime: r.prep_time } : {}),
    ...(r.cook_time ? { cookTime: r.cook_time } : {}),
    ...(r.total_time ? { totalTime: r.total_time } : {}),
    ...(r.yield ? { recipeYield: r.yield } : {}),
    ...(r.category ? { recipeCategory: r.category } : {}),
    ...(r.cuisine ? { recipeCuisine: r.cuisine } : {}),
    keywords: post.tags.join(", "),
    recipeIngredient: r.ingredients.map(String),
    recipeInstructions: r.steps.map((text, i) => ({ "@type": "HowToStep", position: i + 1, text: String(text), url: `${url}#${r.anchor || "recipe"}` }))
  };
  return `  <script type="application/ld+json">${jsonForScript(schema)}</script>`;
}

function tokenize(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((word) => word.length > 3 && !stopWords.has(word));
}

function topicTerms(post) {
  return new Set([
    ...tokenize(post.slug),
    ...tokenize(post.title),
    ...tokenize(post.excerpt),
    ...post.tags.flatMap((tag) => tokenize(tag))
  ]);
}

// Every post ends with a hand-written "## Related Reading" list. The build
// removes that section and shows generated cards instead, so the author's own
// choices were being thrown away. Read them here and feed them to
// selectRelatedPosts, which already prefers explicit slugs and silently skips
// any that aren't published yet - so a link to a queued post costs nothing
// today and starts working by itself the day that post goes live.
function relatedFromBody(body = "") {
  // JavaScript has no \Z, so "(?![\s\S])" marks the end of the post. With \Z, a list
  // that was the last section of a post was never read (41 posts, fixed Nov 8).
  const section = body.match(/^##\s*Related Reading\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/mi);
  if (!section) return [];

  const slugs = [];
  for (const line of section[1].split(/\r?\n/)) {
    if (!line.trim().startsWith("- ")) continue;
    const href = line.match(/\]\(\s*([^)\s]+)/);
    if (!href) continue;
    const path = href[1]
      .replace(/^https?:\/\/charcuterielab\.com/i, "")
      .split(/[#?]/)[0]
      .replace(/^\/?blog\//, "")
      .replace(/^\/+|\/+$/g, "");
    if (path && !slugs.includes(path)) slugs.push(path);
  }
  return slugs;
}

function selectRelatedPosts(post, posts, limit = 3) {
  const related = [];
  const used = new Set([post.slug]);

  for (const slug of post.relatedSlugs) {
    const match = posts.find((candidate) => candidate.slug === slug && !used.has(candidate.slug));
    if (match) {
      related.push(match);
      used.add(match.slug);
    }
    if (related.length >= limit) return related;
  }

  const currentTerms = topicTerms(post);
  const scored = posts
    .filter((candidate) => !used.has(candidate.slug))
    .map((candidate) => {
      const candidateTerms = topicTerms(candidate);
      let score = 0;
      for (const term of currentTerms) {
        if (candidateTerms.has(term)) score += 1;
      }
      const tagOverlap = post.tags.filter((tag) => candidate.tags.includes(tag)).length;
      score += tagOverlap * 5;
      return { candidate, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.candidate.date.localeCompare(a.candidate.date));

  for (const { candidate } of scored) {
    related.push(candidate);
    used.add(candidate.slug);
    if (related.length >= limit) break;
  }

  for (const candidate of posts) {
    if (related.length >= limit) break;
    if (!used.has(candidate.slug)) {
      related.push(candidate);
      used.add(candidate.slug);
    }
  }

  return related;
}

// Internal links in post bodies. Posts are written weeks ahead and link to
// each other by bare slug (/rind-science, charcuterielab.com/brie/) or by
// /blog/<slug>/. Resolve those against the posts that are live today: a live
// post gets its /blog/ URL, an old slug with a Netlify redirect keeps it, and
// anything else renders as plain text so readers never hit a 404. The link
// switches on by itself the day its post publishes.
const SITE_SECTIONS = /^(search|thanks|about|ebook|images|ingredients|board-builder|privacy|advertise|assets|pairings|dietary|holidays|boards|shop|books|gifts|around-the-world|party-planner|printables|newsletter|downloads|blog-feed\.txt|sitemap\.xml|robots\.txt)(\/|$|[?#])/;
const linkIndex = { live: null, redirects: new Set(), held: new Map(), merged: {} };

function resolveSiteLink(href = "") {
  const m = href.match(/^(?:https?:\/\/(?:www\.)?charcuterielab\.com)?(\/[^?#]*)?([?#].*)?$/i);
  if (!m || (!href.startsWith("/") && !/^https?:\/\/(www\.)?charcuterielab\.com/i.test(href))) return "";
  const pathname = m[1] || "/";
  const tail = m[2] || "";
  const path = pathname.replace(/^\/+|\/+$/g, "");
  if (!path) return "/" + tail;
  if (SITE_SECTIONS.test(path)) return pathname + tail;
  const slug = path.replace(/^blog\//, "");
  // Posts merged into another post (content/merged/redirects.json): link straight to the survivor.
  // A survivor can also be a full path, e.g. a holiday page (2 Nov 2026).
  if (linkIndex.merged[slug]) return (linkIndex.merged[slug].startsWith("/") ? linkIndex.merged[slug] : `/blog/${linkIndex.merged[slug]}/`) + tail;
  if (path === "blog" ) return "/blog/" + tail;
  if (!linkIndex.live) return `/blog/${slug}/` + tail; // index not ready (ingredient pages): old behavior
  if (linkIndex.live.has(slug)) return `/blog/${slug}/` + tail;
  const bare = "/" + path;
  if (linkIndex.redirects.has(bare) || linkIndex.redirects.has(bare + "/")) return bare + tail;
  linkIndex.held.set(slug, (linkIndex.held.get(slug) || 0) + 1);
  return null;
}

function markdownToHtml(markdown) {
  const lines = markdown.trim().split(/\r?\n/);
  const html = [];
  let i = 0;

  const inline = (value = "") =>
    escapeHtml(value)
      .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+|\/[^\s)]*|#[\w-]+)\)/g, (_, text, href) => {
        // Same-page jump links, e.g. [Tillamook](#tillamook) in a Quick Answer.
        if (href.startsWith("#")) return `<a href="${href}">${text}</a>`;
        const local = resolveSiteLink(href);
        if (local === null) return text; // a post that isn't live yet: plain text until it is
        if (local) return `<a href="${local}">${text}</a>`;
        // Only other sites open in a new tab.
        return `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
      })
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>");

  const orderedItem = /^(\d+)\.\s+(.*)$/;

  const isBlockStart = (line = "") =>
    /^(#{1,3}\s|-\s|>\s|\|.+\||---+$)/.test(line.trim()) ||
    orderedItem.test(line.trim()) ||
    /^!\[.*?\]\(.+?\)$/.test(line.trim());

  const isTableSeparator = (row = "") => {
    const cells = row.slice(1, -1).split("|").map((cell) => cell.trim());
    return cells.length > 1 && cells.every((cell) => /^:?-{1,}:?$/.test(cell));
  };

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Hand-built components (scannable guide format, Oct 2026): everything
    // between ":::html" and ":::" goes out as-is. The comments tell the
    // ingredient autolinker to leave it alone (no links inside product names).
    if (line === ":::html") {
      const raw = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== ":::") { raw.push(lines[i]); i += 1; }
      i += 1;
      html.push(`<!--nolink-->${raw.join("\n")}<!--/nolink-->`);
      continue;
    }

    if (/^---+$/.test(line)) {
      html.push("<hr>");
      i += 1;
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      if (level === 2 && /^related reading$/i.test(heading[2].trim())) {
        i += 1;
        while (i < lines.length && !lines[i].trim()) i += 1;
        while (i < lines.length && lines[i].trim().startsWith("- ")) {
          i += 1;
        }
        continue;
      }
      html.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // Small photo floated beside a list entry: ![alt](/images/x.jpg "thumb").
    // Put it on its own line straight after the heading it belongs to.
    const thumbImage = line.match(/^!\[(.*?)\]\((\S+?)\s+"thumb"\)$/);
    if (thumbImage) {
      html.push(`<img class="post-thumb" src="${escapeHtml(thumb(thumbImage[2], "s"))}" alt="${escapeHtml(thumbImage[1])}"${imageSize(thumb(thumbImage[2], "s"))} loading="lazy" decoding="async">`);
      i += 1;
      continue;
    }

    const image = line.match(/^!\[(.*?)\]\((.+?)\)$/);
    if (image) {
      html.push(`<img class="post-inline-image" src="${escapeHtml(thumb(image[2], "l"))}" alt="${escapeHtml(image[1])}"${imageSize(thumb(image[2], "l"))} loading="lazy" decoding="async">`);
      i += 1;
      continue;
    }

    if (line.startsWith("- ")) {
      const items = [];
      while (i < lines.length && lines[i].trim().startsWith("- ")) {
        let text = lines[i].trim().slice(2);
        i += 1;
        while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
          text += ` ${lines[i].trim()}`;
          i += 1;
        }
        items.push(`<li>${inline(text)}</li>`);
      }
      html.push(`<ul>\n${items.join("\n")}\n</ul>`);
      continue;
    }

    if (orderedItem.test(line)) {
      // Numbered steps, with wrapped continuation lines folded back into their
      // own step. Without this the whole list collapses into one paragraph with
      // literal "1." "2." runs through it.
      const items = [];
      while (i < lines.length && orderedItem.test(lines[i].trim())) {
        let text = lines[i].trim().match(orderedItem)[2];
        i += 1;
        while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
          text += ` ${lines[i].trim()}`;
          i += 1;
        }
        items.push(`<li>${inline(text)}</li>`);
        // Several posts put a blank line between numbered items. That is still
        // one list - splitting it would restart the numbering at 1 each time.
        let next = i;
        while (next < lines.length && !lines[next].trim()) next += 1;
        if (next < lines.length && orderedItem.test(lines[next].trim())) i = next;
      }
      html.push(`<ol>\n${items.join("\n")}\n</ol>`);
      continue;
    }

    if (line.startsWith("> ")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      const quote = quoteLines.join(" ");
      // Strips hand-written ebook promos that would duplicate the templated
      // CTAs. Newsletter mentions are deliberately NOT stripped - the site has
      // no other beehiiv link, so removing them cost real subscribers.
      const isFooterPromo = /charcuterie lab book|50 boards built by science/i.test(quote) && /https?:\/\//i.test(quote);
      if (!isFooterPromo) {
        html.push(`<blockquote><p>${inline(quote)}</p></blockquote>`);
      }
      continue;
    }

    if (line.startsWith("|") && line.endsWith("|")) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
        tableLines.push(lines[i].trim());
        i += 1;
      }

      if (tableLines.length >= 2 && isTableSeparator(tableLines[1])) {
        const cells = (row) => row.slice(1, -1).split("|").map((cell) => inline(cell.trim()));
        const header = cells(tableLines[0]).map((cell) => `<th>${cell}</th>`).join("");
        const rows = tableLines.slice(2).map((row) => `<tr>${cells(row).map((cell) => `<td>${cell}</td>`).join("")}</tr>`);
        html.push(`<div class="table-wrap"><table><thead><tr>${header}</tr></thead><tbody>${rows.join("\n")}</tbody></table></div>`);
      } else {
        html.push(`<p>${inline(tableLines.join("<br>"))}</p>`);
      }
      continue;
    }

    const paragraph = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    const paragraphText = paragraph.join(" ");
    const callout = paragraphText.match(/^\*\*(.+?)\*\*\s*$/);
    if (callout) {
      html.push(`<p class="post-callout">${inline(callout[1])}</p>`);
    } else {
      html.push(`<p>${inline(paragraphText)}</p>`);
    }
  }

  return html.join("\n");
}

function heroOverride(slug) {
  for (const ext of ["webp", "jpg", "png"]) if (existsSync(join(paths.public, "images", "heroes", `${slug}.${ext}`))) return `/images/heroes/${slug}.${ext}`;
  return null;
}

async function loadPosts() {
  const files = (await readdir(paths.blog)).filter((file) => file.endsWith(".md"));
  const posts = await Promise.all(
    files.map(async (file) => {
      const { data, body } = parseMarkdown(await readFile(join(paths.blog, file), "utf8"));
      return {
        slug: slugFromFile(file),
        title: data.title ?? "Untitled Post",
        // Optional: the <title> Google shows, when it should differ from the H1
        seoTitle: data.seo_title ?? "",
        date: data.date ?? "2026-01-01",
        // Optional: when the post was last meaningfully revised
        updated: data.updated ?? "",
        // Drop-in hero (2 Dec 2026): public/images/heroes/<slug>.(webp|jpg|png)
        // replaces the frontmatter image, so a new photo goes live by saving it.
        image: heroOverride(slugFromFile(file)) ?? data.image ?? "/images/layout-reference.jpg",
        excerpt: data.excerpt ?? "",
        description: data.description ?? "",
        // Optional meta-description override (13 Nov 2026). `description` also
        // feeds card excerpts and the search index, so many are deliberately
        // longer than a meta tag can hold; this is the line Google gets.
        metaDescription: data.meta_description ?? "",
        tags: parseListField(data.tags).map((tag) => tag.toLowerCase()),
        relatedSlugs: (() => {
          const declared = parseListField(data.related)
            .map((slug) => slug.replace(/^\/?blog\//, "").replace(/\/$/, ""));
          return declared.length ? declared : relatedFromBody(body);
        })(),
        faq: parseFaqField(data.faq),
        // Optional: a JSON object for Recipe schema (name, yield, prep_time,
        // cook_time, total_time, category, cuisine, ingredients[], steps[]).
        recipe: parseRecipeField(data.recipe),
        // Optional: the board number in 50 Boards Built by Science this post matches
        bookBoard: data.book_board ?? "",
        // Optional: the id of the H2 section the matched printable card follows
        // (e.g. a DIY section that the printable completes). Default: before the FAQ.
        printAfter: data.print_after ?? "",
        body
      };
    })
  );

  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

function socialIcon(name) {
  if (name === "facebook") {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.3 8.1h2.1V4.6c-.4-.1-1.7-.2-3.2-.2-3.2 0-5.4 2-5.4 5.6v3.1H4.3V17h3.5v7h4.2v-7h3.5l.6-3.9H12v-2.7c0-1.1.3-2.3 2.3-2.3Z"/></svg>';
  }
  if (name === "instagram") {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2Zm0 2A3.8 3.8 0 0 0 4 7.8v8.4A3.8 3.8 0 0 0 7.8 20h8.4a3.8 3.8 0 0 0 3.8-3.8V7.8A3.8 3.8 0 0 0 16.2 4H7.8Zm4.2 3.2a4.8 4.8 0 1 1 0 9.6 4.8 4.8 0 0 1 0-9.6Zm0 2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Zm5.2-2.4a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.2 2C6.6 2 3 5.7 3 10.5c0 3.4 1.9 5.3 3 5.3.5 0 .8-1.4.8-1.8 0-.5-1.3-1.6-1.3-3.6 0-4.1 3.1-7 7.3-7 3.5 0 6.1 2 6.1 5.7 0 2.8-1.1 8-4.8 8-1.3 0-2.5-1-2.1-2.4.4-1.7 1.3-3.5 1.3-4.7 0-2.7-3.9-2.2-3.9 1.3 0 1.1.4 1.8.4 1.8s-1.4 5.8-1.6 6.8c-.2 1 0 2.3 0 2.4 0 .1.2.1.3 0 .4-.5 1.5-1.8 2-2.9.2-.6.9-3.3.9-3.3.4.8 1.7 1.5 3 1.5 4 0 6.6-3.6 6.6-8.4C21 5.2 17.6 2 12.2 2Z"/></svg>';
}

function statcounterTag() {
  if (!statcounterProject || !statcounterSecurity) return "";

  // sc_invisible=1 keeps the visible hit-counter badge off the page.
  // The noscript pixel matters more than usual here: Pinterest's in-app
  // browser is the channel we care about and it is not always kind to JS.
  return `  <script>
    var sc_project=${statcounterProject};
    var sc_invisible=1;
    var sc_security="${statcounterSecurity}";
  </script>
  <script src="https://www.statcounter.com/counter/counter.js" async></script>
  <noscript><div class="statcounter"><img class="statcounter"
    src="https://c.statcounter.com/${statcounterProject}/0/${statcounterSecurity}/1/"
    alt="Web Analytics" referrerPolicy="no-referrer-when-downgrade"></div></noscript>`;
}

const CATEGORY_ORDER = [
  "Cheese",
  "Cured Meat & Seafood",
  "Crackers & Breads",
  "Fruit",
  "Vegetables",
  "Nuts & Seeds",
  "Spreads, Jams & Honey",
  "Pickles, Olives & Briny",
  "Finishing Touches"
];

// Each category gets an accent color and a line glyph. The glyph fills the
// card thumbnail until a real photograph exists at /images/ingredients/<slug>.jpg,
// so the grid reads as pictures rather than as a list of links from day one.
const CATEGORY_ART = {
  "Cheese": {
    tint: "#b8862b",
    glyph: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17.4 20.3 6.1a.6.6 0 0 1 .9.5v10.8a.6.6 0 0 1-.6.6H3.6a.6.6 0 0 1-.6-.6Z"/><circle cx="16.2" cy="13.4" r="1.25"/><circle cx="11.3" cy="15.3" r=".95"/></svg>`
  },
  "Cured Meat & Seafood": {
    tint: "#a5453c",
    glyph: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><circle cx="9.3" cy="9.9" r="1.15"/><circle cx="14.7" cy="10.6" r="1"/><circle cx="11.9" cy="14.8" r="1.25"/></svg>`
  },
  "Crackers & Breads": {
    tint: "#9c7440",
    glyph: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.4"/><circle cx="9" cy="9" r=".7"/><circle cx="15" cy="9" r=".7"/><circle cx="9" cy="15" r=".7"/><circle cx="15" cy="15" r=".7"/><circle cx="12" cy="12" r=".7"/></svg>`
  },
  "Fruit": {
    tint: "#9b3f5c",
    glyph: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6c-3.3 0-5.9-2.7-5.9-6.3 0-3.7 2.6-6.5 5.9-6.5s5.9 2.8 5.9 6.5c0 3.6-2.6 6.3-5.9 6.3Z"/><path d="M12 7.8V4.4"/><path d="M12.3 6.4c.2-1.8 1.7-3 3.4-2.9.1 1.8-1.2 3.2-3 3.3"/></svg>`
  },
  "Vegetables": {
    tint: "#5f7f3a",
    glyph: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.6 9.4 5.2 20.1c-.5.5-1.3-.2-.9-.8L13 8"/><path d="M13 8c1.2-1.3 3-1.5 4.2-.4 1.1 1.1.9 3-.4 4.2"/><path d="M15.8 6.7c.3-1.6 1.4-2.8 3-3.1"/><path d="M17.3 8.1c1.4-.6 2.8-.4 3.7.4"/></svg>`
  },
  "Nuts & Seeds": {
    tint: "#7b5233",
    glyph: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.4c3.7 2.7 5.7 5.9 5.7 9.3 0 4.4-2.5 7.9-5.7 7.9s-5.7-3.5-5.7-7.9c0-3.4 2-6.6 5.7-9.3Z"/><path d="M12 7.2v10.4"/></svg>`
  },
  "Spreads, Jams & Honey": {
    tint: "#c2911f",
    glyph: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 4.2h11.2v3.4H6.4z"/><path d="M7.4 7.6h9.2v11a1.8 1.8 0 0 1-1.8 1.8H9.2a1.8 1.8 0 0 1-1.8-1.8Z"/><path d="M10 12.4h4"/></svg>`
  },
  "Pickles, Olives & Briny": {
    tint: "#8a6a2a",
    glyph: `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="13.2" rx="5.7" ry="7.4"/><circle cx="12" cy="11" r="1.7"/><path d="M12 5.9c1.3-1.6 3.2-2.1 4.8-1.8"/></svg>`
  },
  "Finishing Touches": {
    tint: "#7a4a3a",
    glyph: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V8.2"/><path d="M12 13.4c0-3.1 1.9-5.2 4.9-5.6.2 3.2-1.7 5.6-4.9 5.6Z"/><path d="M12 13.4c0-3.1-1.9-5.2-4.9-5.6-.2 3.2 1.7 5.6 4.9 5.6Z"/><path d="M12 8.4c0-2.4 1.5-4 3.8-4.3.2 2.4-1.3 4.3-3.8 4.3Z"/></svg>`
  }
};

const DEFAULT_ART = {
  tint: "#8f6d2e",
  glyph: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="2.6"/></svg>`
};

function categoryArt(category) {
  return CATEGORY_ART[category] || DEFAULT_ART;
}

const SPEC_ICONS = {
  role: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.9"/></svg>`,
  price: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 12.7 12.6 20.3a1.6 1.6 0 0 1-2.3 0L4 14V4h10l6.2 6.3a1.6 1.6 0 0 1 0 2.4Z"/><circle cx="8.4" cy="8.4" r="1.25"/></svg>`,
  serving: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5.4 20.2a6.6 6.6 0 0 1 13.2 0"/></svg>`,
  prep: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.2V12l3.2 2"/></svg>`,
  allergens: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6 21.2 19.8H2.8Z"/><path d="M12 10v4.1"/><path d="M12 17.2h.01"/></svg>`
};

const slugify = (value = "") =>
  String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// frontmatter arrays arrive as the literal string '["a", "b"]'

const FREE_FROM = [
  { key: "dairy-free", label: "Dairy-free", blocks: ["dairy"] },
  { key: "gluten-free", label: "Gluten-free", blocks: ["gluten", "wheat", "rye", "oats"] },
  { key: "nut-free", label: "Nut-free", blocks: ["tree nuts", "peanuts"] },
  { key: "shellfish-free", label: "Shellfish-free", blocks: ["shellfish"] }
];

function freeFromFor(allergens = []) {
  const lower = allergens.map((a) => a.toLowerCase());
  return FREE_FROM.filter((f) => !f.blocks.some((b) => lower.includes(b))).map((f) => f.key);
}

// Drop a photo at public/images/ingredients/<slug>.jpg (or .png/.webp) and the
// card and detail page pick it up on the next build - no frontmatter edit needed.
// An explicit image: in the frontmatter still wins.
// Descriptive alt text for each ingredient photo, written from the photo's
// own prompt (what must be visible in it). It wins over the older frontmatter
// image_alt, which described a planned shot rather than the photo we have.
const ingredientAlt = await readFile(join(root, "src", "data", "ingredient-alt.json"), "utf8")
  .then((t) => JSON.parse(t))
  .catch(() => ({}));

async function ingredientPhotos() {
  const byslug = new Map();
  try {
    for (const file of await readdir(join(paths.public, "images", "ingredients"))) {
      const m = file.match(/^(.+)\.(jpe?g|png|webp|avif)$/i);
      if (m && !byslug.has(m[1].toLowerCase())) {
        byslug.set(m[1].toLowerCase(), `/images/ingredients/${file}`);
      }
    }
  } catch {
    // no photo directory yet
  }
  return byslug;
}

async function loadIngredients() {
  const photos = await ingredientPhotos();
  const sourceByFile = new Map();
  for (const dir of paths.ingredients) {
    let files = [];
    try {
      files = (await readdir(dir)).filter((file) => file.endsWith(".md"));
    } catch {
      continue; // directory is optional
    }
    for (const file of files) sourceByFile.set(file, dir);
  }

  const items = await Promise.all(
    [...sourceByFile.entries()].map(async ([file, dir]) => {
      const { data, body } = parseMarkdown(await readFile(join(dir, file), "utf8"));
      const allergens = parseListField(data.allergens);
      const slug = slugFromFile(file);
      return {
        slug,
        title: data.title ?? "Untitled",
        // Optional per-page <title> override, matched to the question people
        // actually search ("Can you eat guanciale raw?"). The H1 stays the name.
        seoTitle: data.seo_title ?? "",
        // Optional meta description; the excerpt is used when it's missing.
        metaDescription: data.meta_description ?? "",
        // Optional owner URL (10 Nov 2026): when the blog deep dive on the same
        // food is the page Google ranks, this page points its canonical there,
        // drops out of the sitemap and links readers to the full guide.
        canonical: data.canonical ?? "",
        category: data.category ?? "Other",
        categorySlug: slugify(data.category ?? "Other"),
        boardRole: data.board_role ?? "",
        roleGroup: data.role_group ?? "",
        excerpt: data.excerpt ?? "",
        // Publish / last-revised dates: used for the byline, Article schema,
        // article:modified_time and the sitemap lastmod.
        date: data.date ? String(data.date).slice(0, 10) : "",
        updated: data.updated ? String(data.updated).slice(0, 10) : "",
        priceTier: data.price_tier ?? "",
        serving: data.serving_per_person ?? "",
        prepTime: data.prep_time ?? "",
        allergens,
        freeFrom: freeFromFor(allergens),
        tags: parseListField(data.tags),
        pairsWith: parseListField(data.pairs_with),
        avoidWith: parseListField(data.avoid_with),
        boardPost: data.board_post ?? "",
        image: data.image || photos.get(slug) || "",
        imageAlt: ingredientAlt[slug] || data.image_alt || data.title || "",
        faq: parseFaqField(data.faq),
        body,
        html: sensoryBlock(markdownToHtml(body))
      };
    })
  );

  return items.sort((a, b) => a.title.localeCompare(b.title));
}


function ingredientThumb(item, art) {
  if (item.image) {
    return `<img src="${escapeHtml(thumb(item.image))}" alt="${escapeHtml(item.title)}"${imageSize(thumb(item.image))} loading="lazy" decoding="async">`;
  }
  return `<span class="ing-thumb-art">${art.glyph}</span>`;
}

function ingredientCard(item) {
  const art = categoryArt(item.category);
  const facts = [
    item.priceTier ? `<span><b>${escapeHtml(item.priceTier)}</b></span>` : "",
    item.serving ? `<span>${escapeHtml(item.serving)} per person</span>` : ""
  ].filter(Boolean);

  return `      <li class="ing-card" style="--ing-tint:${art.tint}" data-name="${escapeHtml(item.title.toLowerCase())}" data-cat="${item.categorySlug}" data-role="${escapeHtml(item.roleGroup.toLowerCase())}" data-price="${escapeHtml(item.priceTier)}" data-free="${item.freeFrom.join(" ")}" data-search="${escapeHtml([item.title, item.category, item.boardRole, item.excerpt, ...item.tags, item.roleGroup].join(" ").toLowerCase())}">
        <a href="/ingredients/${item.slug}/">
          <span class="ing-thumb">${ingredientThumb(item, art)}<span class="ing-thumb-cat">${escapeHtml(item.category)}</span></span>
          <div class="ing-card-body">
            <h3>${escapeHtml(item.title)}</h3>
            <span class="ing-card-role">${escapeHtml(item.boardRole)}</span>
            ${facts.length ? `<span class="ing-card-facts">${facts.join("")}</span>` : ""}
          </div>
        </a>
      </li>`;
}

function ingredientsFinder(items, { heading, intro, note = "", showCategoryFilter = true }) {
  const categories = CATEGORY_ORDER.filter((c) => items.some((i) => i.category === c));
  const roles = [...new Set(items.map((i) => i.roleGroup).filter(Boolean))].sort();
  const prices = [...new Set(items.map((i) => i.priceTier).filter(Boolean))].sort();

  const chip = (group, value, label, count) =>
    `<button type="button" class="ing-chip" data-group="${group}" data-value="${escapeHtml(value)}" data-label="${escapeHtml(label)}" aria-pressed="false">${escapeHtml(label)}${count ? `<span class="ing-chip-n">${count}</span>` : ""}</button>`;

  return `<section class="ing-finder">
  <div class="section-inner">
    <h1>${escapeHtml(heading)}</h1>
    <p class="ing-intro">${escapeHtml(intro)}</p>
${note ? `    <p class="ing-intro ing-note">${note}</p>
` : ""}
    <div class="ing-searchbar">
      <label class="ing-search-label" for="ing-search">Search ingredients</label>
      <input id="ing-search" class="ing-search" type="search" placeholder="Search ${items.length} ingredients &mdash; brie, gluten free, blue cheese&hellip;" autocomplete="off">
    </div>
    <div class="ing-controls">
      <div class="ing-facets">
        ${showCategoryFilter && categories.length > 1 ? `<div class="ing-facet"><span class="ing-facet-label">Category</span><div class="ing-chips">${categories.map((c) => chip("cat", slugify(c), c, items.filter((i) => i.category === c).length)).join("")}</div></div>` : ""}
        <details class="ing-facet ing-facet-more"><summary><span class="ing-facet-label">Type</span><span class="ing-facet-hint">${roles.length} options</span><span class="ing-facet-count" hidden></span></summary><div class="ing-chips">${roles.map((r) => chip("role", r.toLowerCase(), r)).join("")}</div></details>
        ${prices.length > 1 ? `<div class="ing-facet"><span class="ing-facet-label">Price</span><div class="ing-chips">${prices.map((p) => chip("price", p, p)).join("")}</div></div>` : ""}
        <div class="ing-facet"><span class="ing-facet-label">Free from</span><div class="ing-chips">${FREE_FROM.map((f) => chip("free", f.key, f.label)).join("")}</div></div>
      </div>

      <div class="ing-active" id="ing-active" hidden>
        <span class="ing-active-label">Filtering by</span>
        <div class="ing-active-pills" id="ing-active-pills"></div>
        <button type="button" id="ing-reset" class="ing-reset">Clear all filters</button>
      </div>

      <p class="ing-count" role="status" aria-live="polite"><span id="ing-count">${items.length}</span> ingredients</p>
    </div>

    <ul class="ing-grid" id="ing-grid">
${items.map(ingredientCard).join("\n")}
    </ul>
    <p class="ing-more-wrap"><button type="button" class="button ing-more" id="ing-more">Show all ${items.length} ingredients</button></p>
    <script>(function(){var g=document.getElementById("ing-grid"),b=document.getElementById("ing-more");if(!g||!b)return;function all(){g.classList.add("show-all");b.parentNode.hidden=true}b.addEventListener("click",all);var f=document.querySelector(".ing-finder");if(f){f.addEventListener("input",all);f.addEventListener("change",all);f.addEventListener("click",function(e){if(e.target.closest("button,input,label,summary"))all()})}if(location.hash||location.search)all()})();</script>
    <p class="ing-empty" id="ing-empty" hidden>No ingredients match those filters. <button type="button" class="ing-linkbtn" id="ing-empty-reset">Clear them</button>.</p>
  </div>
</section>

<script>
(function () {
  var grid = document.getElementById("ing-grid");
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".ing-card"));
  var search = document.getElementById("ing-search");
  var countEl = document.getElementById("ing-count");
  var emptyEl = document.getElementById("ing-empty");
  var resetEl = document.getElementById("ing-reset");
  var bar = document.getElementById("ing-active");
  var pillbox = document.getElementById("ing-active-pills");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".ing-chip"));
  var groups = ["cat", "role", "price", "free"];
  var active = { cat: [], role: [], price: [], free: [] };

  function paintChips() {
    chips.forEach(function (b) {
      var on = active[b.dataset.group].indexOf(b.dataset.value) !== -1;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    Array.prototype.forEach.call(document.querySelectorAll(".ing-facet-more"), function (d) {
      var n = d.querySelectorAll(".ing-chip.is-on").length;
      var badge = d.querySelector(".ing-facet-count");
      if (badge) {
        badge.textContent = n ? n + " selected" : "";
        badge.hidden = !n;
      }
      d.classList.toggle("has-active", n > 0);
      if (n > 0) d.open = true;
    });
  }

  function paintBar() {
    var list = [];
    groups.forEach(function (g) {
      active[g].forEach(function (v) {
        var match = null;
        for (var i = 0; i < chips.length; i++) {
          if (chips[i].dataset.group === g && chips[i].dataset.value === v) { match = chips[i]; break; }
        }
        list.push({ g: g, v: v, label: match ? match.dataset.label : v });
      });
    });
    pillbox.innerHTML = "";
    list.forEach(function (f) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ing-pill";
      b.setAttribute("aria-label", "Remove filter " + f.label);
      var t = document.createElement("span");
      t.textContent = f.label;
      var x = document.createElement("span");
      x.className = "ing-pill-x";
      x.setAttribute("aria-hidden", "true");
      x.textContent = "×";
      b.appendChild(t);
      b.appendChild(x);
      b.addEventListener("click", function () { toggle(f.g, f.v); });
      pillbox.appendChild(b);
    });
    var q = (search.value || "").trim();
    bar.hidden = list.length === 0 && !q;
    pillbox.hidden = list.length === 0;
    document.querySelector(".ing-active-label").hidden = list.length === 0;
  }

  function apply() {
    var q = (search.value || "").trim().toLowerCase();
    var shown = 0;
    cards.forEach(function (card) {
      var ok = true;
      if (q && card.dataset.search.indexOf(q) === -1) ok = false;
      if (ok && active.cat.length && active.cat.indexOf(card.dataset.cat) === -1) ok = false;
      if (ok && active.role.length && active.role.indexOf(card.dataset.role) === -1) ok = false;
      if (ok && active.price.length && active.price.indexOf(card.dataset.price) === -1) ok = false;
      if (ok && active.free.length) {
        var has = (card.dataset.free || "").split(" ");
        for (var i = 0; i < active.free.length; i++) {
          if (has.indexOf(active.free[i]) === -1) { ok = false; break; }
        }
      }
      card.hidden = !ok;
      if (ok) shown++;
    });
    countEl.textContent = shown;
    emptyEl.hidden = shown !== 0;
    paintChips();
    paintBar();
  }

  function toggle(g, v) {
    var i = active[g].indexOf(v);
    if (i === -1) active[g].push(v); else active[g].splice(i, 1);
    apply();
  }

  search.addEventListener("input", apply);

  chips.forEach(function (btn) {
    btn.addEventListener("click", function () { toggle(btn.dataset.group, btn.dataset.value); });
  });

  function reset() {
    search.value = "";
    active = { cat: [], role: [], price: [], free: [] };
    apply();
  }
  resetEl.addEventListener("click", reset);
  document.getElementById("ing-empty-reset").addEventListener("click", reset);

  apply();
})();
</script>`;
}

// Each ingredient category has a blog guide that already owns its head term:
// /ingredients/cheese/ drew 0 impressions in the 28 days to 13 Nov while
// /blog/best-cheese-charcuterie-board/ drew 6,101. Six of the eight category
// pages drew nothing at all. So they stop competing: the category page is the
// browse-everything reference, the guide is "which one to buy", and each says
// so and links to the other (14 Nov 2026).
// "All 87 Cheese" reads wrong; these are the counted forms used in the
// category titles and headings.
const CATEGORY_PLURAL = {
  "Cheese": "Cheeses",
  "Cured Meat & Seafood": "Cured Meats & Seafood",
  "Fruit": "Fruits",
  "Pickles, Olives & Briny": "Pickles, Olives & Briny Bites"
};
const categoryPlural = (c) => CATEGORY_PLURAL[c] || c;

const CATEGORY_GUIDE = {
  "Cheese": ["/blog/best-cheese-charcuterie-board/", "which cheeses to buy"],
  "Cured Meat & Seafood": ["/blog/best-meats-charcuterie-board/", "which meats to buy"],
  "Crackers & Breads": ["/blog/best-crackers-for-charcuterie/", "which crackers to buy"],
  "Fruit": ["/blog/charcuterie-board-fruit/", "which fruit to use"],
  "Vegetables": ["/blog/veggie-tray-ideas/", "how to build a veggie tray"],
  "Nuts & Seeds": ["/blog/charcuterie-board-nuts/", "which nuts to use"],
  "Spreads, Jams & Honey": ["/blog/charcuterie-board-condiments/", "which spreads to choose"],
  "Pickles, Olives & Briny": ["/blog/best-olives-for-charcuterie/", "which olives to buy"],
  "Finishing Touches": ["/blog/unique-charcuterie-ingredients/", "25 unusual ones worth trying"]
};

// A directory page is an ItemList inside a CollectionPage. The hub lists its
// eight categories rather than all 375 ingredients: the categories are what the
// page is actually about, and 375 ListItems would add ~40 KB of JSON to a page
// already carrying 5,000 DOM nodes.
function collectionSchema(url, name, description, entries) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${absoluteUrl(url)}#collection`,
    url: absoluteUrl(url),
    name,
    description,
    isPartOf: { "@id": "https://charcuterielab.com/#website" },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: entries.length,
      itemListOrder: "https://schema.org/ItemListOrderAscending",
      itemListElement: entries.map(([itemName, path], i) => ({
        "@type": "ListItem", position: i + 1, name: itemName, url: absoluteUrl(path)
      }))
    }
  };
  return `  <script type="application/ld+json">${jsonForScript(schema)}</script>`;
}

function ingredientsHub(items) {
  const categories = CATEGORY_ORDER.filter((c) => items.some((i) => i.category === c));
  return layout({
    canonical: "/ingredients/",
    // 15 Nov 2026: the hub and its 8 category pages were the last pages still
    // falling through to book-cover.jpg as their og:image. The photo is a grid
    // of separate ingredients rather than a built board, to match a browse page.
    image: "/images/ingredients-hub.webp",
    title: `Charcuterie Ingredients: ${items.length} Cheeses, Meats & More`,
    description:
      "Every charcuterie board ingredient, one page each: what it is, what it pairs with and why, how to prep it, and exactly what to buy.",
    head: [
      breadcrumbSchema([["Home", "/"], ["Ingredients", "/ingredients/"]]),
      collectionSchema(
        "/ingredients/",
        `Charcuterie ingredients: ${items.length} cheeses, meats and more`,
        `Every charcuterie board ingredient in ${categories.length} categories, one page each.`,
        categories.map((c) => [c, `/ingredients/${slugify(c)}/`])
      )
    ].join("\n"),
    body: `<main class="ing-main">
${ingredientsFinder(items, {
  heading: "Charcuterie ingredients, explained",
  intro:
    "Every ingredient a board can hold, one page each. What it is, what it pairs with and why, how to prep it, and exactly what to buy.",
  // Trusted HTML (not escaped). Points at the newest batch of pages.
  note: `New: <a href="/blog/unique-charcuterie-ingredients/">25 unique ingredients worth trying</a>, from spruce-wrapped Harbison to finger limes.`
})}
<div class="ing-book-after">${guideBar("guide_ingredients_hub", "325 of these ingredients, in one book")}</div>
  <section class="section alt">
    <div class="section-inner">
      <p class="section-kicker">Browse by category</p>
      <ul class="ing-catlist">
${categories
  .map(
    (c) =>
      `        <li style="--ing-tint:${categoryArt(c).tint}"><a href="/ingredients/${slugify(c)}/"><span class="ing-catlist-art" aria-hidden="true">${categoryArt(c).glyph}</span><span><strong>${escapeHtml(c)}</strong><span class="ing-catlist-count">${items.filter((i) => i.category === c).length} ingredients</span></span></a></li>`
  )
  .join("\n")}
      </ul>
    </div>
  </section>
${labNext("ingredients_hub", { skip: ["ingredients"] })}
</main>`
  });
}

function ingredientCategoryPage(category, items) {
  const [guideHref, guideLabel] = CATEGORY_GUIDE[category] || [];
  const low = category.toLowerCase();
  return layout({
    canonical: `/ingredients/${slugify(category)}/`,
    image: "/images/ingredients-hub.webp",
    // "All N ... A to Z" rather than "N Types Explained": this is the browse
    // page, and the guide above keeps the "best / which to buy" phrasing.
    title: pageTitle(`All ${items.length} ${categoryPlural(category)} for Charcuterie, A to Z`),
    description: `Browse every ${low} ingredient for a charcuterie board, A to Z. ${items.length} pages, each with pairings, prep and what to buy.`,
    head: [
      breadcrumbSchema([["Home", "/"], ["Ingredients", "/ingredients/"], [category, `/ingredients/${slugify(category)}/`]]),
      collectionSchema(
        `/ingredients/${slugify(category)}/`,
        `All ${items.length} ${categoryPlural(category).toLowerCase()} for charcuterie, A to Z`,
        `Every ${low} ingredient for a charcuterie board, one page each.`,
        items.map((i) => [i.title, `/ingredients/${i.slug}/`])
      )
    ].join("\n"),
    body: `<main class="ing-main">
  <p class="ing-crumb"><a href="/ingredients/">Ingredients</a> <span aria-hidden="true">/</span> ${escapeHtml(category)}</p>
${ingredientsFinder(items, {
  heading: `All ${items.length} ${categoryPlural(category).toLowerCase()} for charcuterie`,
  intro: `Every ${low} a board can hold, A to Z. Each one has its own page with pairings, prep and what to buy.`,
  note: guideHref
    ? `Looking for a recommendation rather than the full list? Read <a href="${guideHref}">${escapeHtml(guideLabel)}</a>.`
    : "",
  showCategoryFilter: false
})}
${labNext(`ingredients_${slugify(category)}`, { skip: ["ingredients"] })}
</main>`
  });
}

// Blog posts were written before the ingredient library existed, so none of them
// link into it. Rather than editing 100+ markdown files by hand - and re-editing
// them every time a post or an ingredient is added - the links are made here, at
// build time, from the ingredient data itself.
//
// Rules: first mention only, longest name first (so "Aged Cheddar" wins over
// "Cheddar"), never inside an existing link, heading or code block, and capped
// per post so a page reads as writing rather than as a link farm.

const AUTOLINK_MAX_PER_POST = 10;

// Names too generic to link safely on their own - they appear constantly in
// prose meaning the everyday item rather than the board ingredient.
const AUTOLINK_SKIP = new Set([
  "honey", "apples", "grapes", "berries", "cherries", "pears", "peaches",
  "plums", "melon", "figs", "olive oil", "sea salt", "cream cheese"
]);

// One combined regex, longest title first, so a single pass over each text
// segment can never re-scan the markup it just inserted. The previous version
// looped over the index mutating the same string, which let a later, shorter
// title match inside an href written by an earlier one - that produced
// <a href="/ingredients/marcona-<a href="/ingredients/almonds/">almonds</a>/">
// on nine live pages.
function buildAutolinkIndex(ingredients) {
  const items = ingredients
    .filter((i) => i.title && !AUTOLINK_SKIP.has(i.title.toLowerCase()))
    .sort((a, b) => b.title.length - a.title.length);
  if (!items.length) return null;

  const bySlug = new Map();
  const alternatives = [];
  for (const item of items) {
    const key = item.title.toLowerCase();
    if (bySlug.has(key)) continue;
    bySlug.set(key, item.slug);
    alternatives.push(item.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  }
  return { bySlug, re: new RegExp(`\\b(?:${alternatives.join("|")})\\b`, "gi") };
}

// Which blog posts talk about each ingredient, most relevant first: the post
// title naming it counts most, then how often the body mentions it. Ingredient
// pages list the top few as "Read more", so the 300+ ingredient pages send
// readers (and link equity) into the blog instead of dead-ending.
function ingredientMentions(posts, index) {
  const out = new Map();
  if (!index) return out;
  for (const post of posts) {
    const text = String(post.html || "").replace(/<[^>]+>/g, " ");
    const counts = new Map();
    index.re.lastIndex = 0;
    for (const m of text.matchAll(index.re)) {
      const slug = index.bySlug.get(m[0].toLowerCase());
      if (slug) counts.set(slug, (counts.get(slug) || 0) + 1);
    }
    const title = `${post.title} ${post.slug.replace(/-/g, " ")}`.toLowerCase();
    for (const [slug, n] of counts) {
      const name = [...index.bySlug].find(([, s]) => s === slug)?.[0] || "";
      const inTitle = name && title.includes(name);
      const score = (inTitle ? 100 : 0) + n;
      if (!out.has(slug)) out.set(slug, []);
      out.get(slug).push({ post, score });
    }
  }
  for (const list of out.values()) list.sort((a, b) => b.score - a.score || String(b.post.date).localeCompare(String(a.post.date)));
  return out;
}

// Category guides fill in when an ingredient is rarely mentioned by name.
const CATEGORY_GUIDES = {
  "Cheese": ["best-cheese-charcuterie-board", "what-cheese-goes-on-charcuterie-board"],
  "Cured Meat & Seafood": ["best-meats-charcuterie-board", "what-goes-on-charcuterie-board"],
  "Crackers & Breads": ["what-bread-for-charcuterie-board", "charcuterie-board-crackers"],
  "Fruit": ["charcuterie-board-fruit", "acid-contrast"],
  "Vegetables": ["veggie-tray-ideas", "vegetarian-charcuterie-board"],
  "Nuts & Seeds": ["charcuterie-board-nuts", "what-goes-on-charcuterie-board"],
  "Pickles, Olives & Briny": ["charcuterie-board-olives", "acid-contrast"],
  "Spreads, Jams & Honey": ["charcuterie-board-condiments", "charcuterie-board-dips"],
  "Finishing Touches": ["charcuterie-board-presentation", "color-and-flavor"]
};
let POSTS_BY_SLUG = new Map();

function ingredientReadMore(item, mentions) {
  const skip = item.boardPost?.replace(/^\/?blog\//, "").replace(/\/$/, "");
  const list = (mentions?.get(item.slug) || []).filter(({ post }) => post.slug !== skip).slice(0, 4);
  for (const slug of CATEGORY_GUIDES[item.category] || []) {
    if (list.length >= 3) break;
    const post = POSTS_BY_SLUG.get(slug);
    if (post && post.slug !== skip && !list.some((x) => x.post.slug === slug)) list.push({ post, score: 0 });
  }
  if (!list.length) return "";
  return `<section class="ing-read">
      <h2>Read more about ${escapeHtml(item.title.toLowerCase())}</h2>
      <div class="ing-read-grid">${list.map(({ post }) => `<a class="ing-read-card" href="/blog/${post.slug}/">
        <img src="${escapeHtml(thumb(post.image, "s"))}" alt="" width="240" height="135" loading="lazy" decoding="async">
        <span>${escapeHtml(post.title)}</span>
      </a>`).join("")}</div>
    </section>`;
}

function autolinkIngredients(html, index, selfSlug) {
  if (!index) return html;
  const used = new Set();
  let linked = 0;

  // Walk the HTML as tags and text so a match can never land inside an
  // attribute, an existing anchor, a heading or code.
  const parts = html.split(/(<[^>]+>)/);
  let skipDepth = 0;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];

    if (part.startsWith("<")) {
      if (part === "<!--nolink-->") { skipDepth += 1; continue; }
      if (part === "<!--/nolink-->") { skipDepth = Math.max(0, skipDepth - 1); continue; }
      // script too (13 Nov 2026): the Best Buys ranking schema is JSON-LD in
      // the body, and linkifying a product name inside it broke the JSON.
      const m = part.match(/^<(\/?)(a|h1|h2|h3|code|pre|script)\b/i);
      if (m) skipDepth += m[1] ? -1 : 1;
      if (skipDepth < 0) skipDepth = 0;
      continue;
    }
    if (skipDepth > 0 || !part.trim()) continue;

    index.re.lastIndex = 0;
    parts[i] = part.replace(index.re, (match) => {
      if (linked >= AUTOLINK_MAX_PER_POST) return match;
      const slug = index.bySlug.get(match.toLowerCase());
      if (!slug || slug === selfSlug || used.has(slug)) return match;
      used.add(slug);
      linked += 1;
      return `<a href="/ingredients/${slug}/">${match}</a>`;
    });
  }
  return parts.join("");
}

function sensoryBlock(html) {
  return html.replace(/<p>(<strong>[^<]+:<\/strong>[\s\S]*?)<\/p>/g, (match, inner) => {
    const parts = inner.split(/(?=<strong>[^<]+:<\/strong>)/).filter((part) => part.trim());
    if (parts.length < 2) return match;
    if (!parts.every((part) => /^<strong>[^<]+:<\/strong>/.test(part.trim()))) return match;
    const rows = parts
      .map((part) => {
        const m = part.trim().match(/^<strong>([^<]+):<\/strong>\s*([\s\S]*)$/);
        return `<div><dt>${m[1]}</dt><dd>${m[2].trim()}</dd></div>`;
      })
      .join("");
    return `<dl class="ing-sensory">${rows}</dl>`;
  });
}

// a board_post that points at a post which does not exist yet would ship a 404,
// so the link only renders once the target is actually in the build
function boardPostLink(item, blogSlugs) {
  if (!item.boardPost) return "";
  const slug = item.boardPost.replace(/^\/blog\//, "").replace(/\/$/, "");
  if (blogSlugs && !blogSlugs.has(slug)) return "";
  return `<p class="ing-boardpost">Building a whole board around it? <a href="${escapeHtml(item.boardPost)}">See board ideas &rarr;</a></p>`;
}

// Eleven ingredient files end with an italic "Building a whole board around it?"
// line pointing at /blog/<x>-charcuterie-board/ posts that were never published.
// boardPostLink() below already prints that line, checked against real posts,
// so the markdown copy is dropped; any other link to a missing post is unlinked.
function ingredientBodyHtml(html, blogSlugs) {
  let out = html
    .replace(/<p><em>Building a whole board around it\?[\s\S]*?<\/em><\/p>\s*/gi, "")
    .replace(/\s*<hr[^>]*>\s*$/i, "")
    .replace(/<h2>What to buy<\/h2>/, '<h2 id="ing-buy">What to buy</h2>')
    .replace(/<h2>Quick FAQ<\/h2>/, '<h2 id="ing-faq">Quick FAQ</h2>')
    .replace(/<h2>(What it pairs with[^<]*)<\/h2>/, '<h2 id="ing-pairs">$1</h2>');
  if (blogSlugs) {
    out = out.replace(/<a href="\/blog\/([^"/]+)\/?"[^>]*>([\s\S]*?)<\/a>/g, (m, slug, text) =>
      blogSlugs.has(slug) ? m : text
    );
  }
  return out;
}

// "What Is Saucisson Sec?" matches how people search for an unfamiliar
// ingredient far better than "Saucisson Sec | Ingredients". Plural titles
// ("Walnuts") read "What Are"; a few singular names end in s.
const SINGULAR_S = new Set(["Cabrales", "Candied Citrus", "Époisses", "Hummus", "Langres", "Physalis", "Speculoos", "Tinned Octopus", "Wensleydale with Cranberries"]);
function ingredientSeoTitle(item) {
  if (item.seoTitle) return item.seoTitle;
  const verb = /s$/.test(item.title) && !SINGULAR_S.has(item.title) ? "Are" : "Is";
  // 8 Nov 2026: the old "How to Serve & Pair It" tail drew 0.4% CTR. People
  // search "what is X", "what does X taste like" and "X pairings", so the tail
  // now names those, longest version that fits in 60 characters.
  const base = `What ${verb} ${item.title}?`;
  const tails = item.category === "Cured Meat & Seafood"
    ? ["Taste, How It's Made & How to Serve", "Taste, How It's Made & Serving", "Taste & How to Serve It", "Taste & Pairings"]
    : item.category === "Cheese"
      ? ["Taste, Pairings & Which to Buy", "Taste, Pairings & What to Buy", "Taste & Pairings"]
      : ["Taste, Pairings & What to Buy", "Taste, Pairings & Uses", "Taste & Pairings"];
  for (const t of tails) if (`${base} ${t}`.length <= TITLE_MAX) return `${base} ${t}`;
  return base;
}

// "At a glance" box right under the lede (8 Nov 2026): the facts a visitor
// came for (taste, texture, role, amount, what to pair, which one to buy) in
// one screen, before the photo. Replaces the old spec grid under the photo.
const PRICE_WORD = { "$": "$ · budget", "$$": "$$ · mid-range", "$$$": "$$$ · splurge" };
function ingredientGlance(item, bySlug, { buy = null, pairUrl = "" } = {}) {
  const dd = (label) => (item.html.match(new RegExp(`<dt>${label}</dt><dd>([\\s\\S]*?)</dd>`)) || [])[1] || "";
  const top = item.pairsWith.map((s) => bySlug.get(s)).filter(Boolean).slice(0, 3);
  const rows = [
    ["Tastes", dd("Taste")],
    ["Texture", dd("Texture")],
    ["On the board", item.boardRole ? escapeHtml(item.boardRole) : ""],
    ["Per person", item.serving ? escapeHtml(item.serving) : ""],
    ["Pairs best with", top.map((r) => `<a href="/ingredients/${r.slug}/">${escapeHtml(r.title)}</a>`).join(", ")],
    ["The one to buy", buy ? `<a href="/blog/${buy.slug}/">${escapeHtml(buy.pick)}</a> <span class="ing-glance-note">our Best Buys pick</span>` : ""],
    ["Price", item.priceTier ? escapeHtml(PRICE_WORD[item.priceTier] || item.priceTier) : ""],
    ["Prep", item.prepTime ? escapeHtml(item.prepTime) : ""],
    ["Allergens", item.allergens.length ? escapeHtml(item.allergens.join(", ")) : ""]
  ].filter(([, v]) => v);
  if (rows.length < 3) return "";
  const jump = [
    pairUrl && `<a href="${pairUrl}">All ${escapeHtml(item.title)} pairings</a>`,
    /id="ing-buy"/.test(item.glanceBody || "") && `<a href="#ing-buy">What to buy</a>`,
    /id="ing-faq"/.test(item.glanceBody || "") && `<a href="#ing-faq">FAQ</a>`
  ].filter(Boolean);
  return `<section class="ing-glance" aria-labelledby="ing-glance-h">
        <h2 id="ing-glance-h">${escapeHtml(item.title)} at a glance</h2>
        <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
        ${jump.length ? `<p class="ing-glance-jump">${jump.join("")}</p>` : ""}
      </section>`;
}

// Cheese and cured-meat pages point at the two buying guides that rank for
// "best cheese for charcuterie board" and "charcuterie meats", so those guides
// get a consistent, keyword-matched internal link from every relevant page.
const SEAFOOD_SLUGS = new Set(["anchovies", "boquerones", "bottarga", "caviar", "gravlax", "sardines", "smoked-salmon", "smoked-trout", "tinned-mackerel", "tinned-octopus"]);
// The full deep dive that owns this food in search (item.canonical).
function ownerGuideLink(item) {
  if (!item.canonical || !item.canonical.startsWith("/blog/")) return "";
  return `<p class="ing-guide ing-owner">Want the in-depth version? Read <a href="${escapeHtml(item.canonical)}">our full ${escapeHtml(item.title)} deep dive</a>.</p>`;
}

function ingredientGuideLink(item, blogSlugs) {
  let slug = "", text = "";
  if (item.category === "Cheese") {
    slug = "best-cheese-charcuterie-board";
    text = `Choosing cheeses? See <a href="/blog/${slug}/">the best cheese for a charcuterie board</a>: 16 cheeses by type, and how many to buy.`;
  } else if (item.category === "Cured Meat & Seafood" && !SEAFOOD_SLUGS.has(item.slug)) {
    slug = "best-meats-charcuterie-board";
    text = `Building the meat side? See the <a href="/blog/${slug}/">charcuterie meats list</a>: the 20 best meats for a board, and how much of each.`;
  }
  if (!slug || (blogSlugs && !blogSlugs.has(slug))) return "";
  return `<p class="ing-guide">${text}</p>`;
}

function ingredientPage(item, bySlug, blogSlugs = null, boardsUsing = [], pairingBlock = "", mentions = null, glanceOpts = {}) {
  const art = categoryArt(item.category);
  const bodyHtml = ingredientBodyHtml(item.html, blogSlugs);
  const glance = ingredientGlance({ ...item, glanceBody: bodyHtml }, bySlug, glanceOpts);
  const related = item.pairsWith.map((s) => bySlug.get(s)).filter(Boolean);
  const spec = [
    item.boardRole && ["role", "Board role", item.boardRole],
    item.priceTier && ["price", "Price", item.priceTier],
    item.serving && ["serving", "Per person", item.serving],
    item.prepTime && ["prep", "Prep time", item.prepTime],
    item.allergens.length && ["allergens", "Allergens", item.allergens.join(", ")]
  ].filter(Boolean);

  return layout({
    canonical: `/ingredients/${item.slug}/`,
    ...(item.canonical ? { canonicalHref: item.canonical } : {}),
    ...(item.image ? { image: item.image, imageAlt: item.imageAlt } : {}),
    modified: item.updated || item.date,
    title: pageTitle(ingredientSeoTitle(item)),
    description: item.metaDescription || item.excerpt,
    head: [faqSchema(item), ingredientArticleSchema(item), breadcrumbSchema([["Home", "/"], ["Ingredients", "/ingredients/"], [item.category, `/ingredients/${item.categorySlug}/`], [item.title, `/ingredients/${item.slug}/`]])].filter(Boolean).join("\n"),
    body: `<main class="ing-main ing-detail">
  <p class="ing-crumb"><a href="/ingredients/">Ingredients</a> <span aria-hidden="true">/</span> <a href="/ingredients/${item.categorySlug}/">${escapeHtml(item.category)}</a> <span aria-hidden="true">/</span> ${escapeHtml(item.title)}</p>
  <article class="ing-article" style="--ing-tint:${art.tint}">
    <header class="ing-header">
      <a class="ing-eyebrow" href="/ingredients/${item.categorySlug}/">${art.glyph}${escapeHtml(item.category)}</a>
      <h1>${escapeHtml(item.title)}</h1>
      <p class="ing-lede">${escapeHtml(item.excerpt)}</p>
      <p class="ing-byline">${byline(longDate(item.updated || item.date) ? ` · Updated ${longDate(item.updated || item.date)}` : "")}</p>
      ${glance}
      ${ownerGuideLink(item)}
      <!--aff-note-->
      ${item.image ? heroImg(escapeHtml(item.image), escapeHtml(item.imageAlt || item.title), "ing-hero") : ""}
      ${
        !glance && spec.length
          ? `<div class="ing-spec">
        <span class="ing-spec-rule" aria-hidden="true"></span>
        <div class="ing-spec-grid">
${spec
  .map(
    ([icon, label, value]) =>
      `          <div class="ing-spec-item"><span class="ing-spec-icon" aria-hidden="true">${SPEC_ICONS[icon]}</span><div><span class="ing-spec-label">${escapeHtml(label)}</span><span class="ing-spec-value">${escapeHtml(value)}</span></div></div>`
  )
  .join("\n")}
        </div>
      </div>`
          : ""
      }
    </header>
    <div class="post-body ing-body">
      ${bodyHtml}
    </div>
    ${ingredientGuideLink(item, blogSlugs)}
    ${FUNNEL.leadBox("ing-lead", `cheat_ing_${item.slug}`, { title: `Serving ${item.title}? Get the free cheat sheet` })}
    ${guideBar(`guide_ingredient_${item.slug}`, `${item.title} and 324 more, in one book`)}
    ${PRINTABLES.card(printableFor({ kind: "ingredient", slug: item.slug, title: item.title, category: item.category }), `ingredient_print_${item.slug}`, { item })}
    ${
      related.length
        ? `<section class="ing-related">
      <h2>Pairs well with</h2>
      <p class="ing-related-note">${related.length} ingredient${related.length === 1 ? "" : "s"} that earn their place next to ${escapeHtml(item.title.toLowerCase())} on the board.</p>
      <ul class="ing-related-list">
${related
  .map((r) => {
    const rart = categoryArt(r.category);
    return `        <li style="--ing-tint:${rart.tint}"><a href="/ingredients/${r.slug}/"><span class="ing-rel-thumb">${ingredientThumb(r, rart)}</span><span class="ing-rel-text"><strong>${escapeHtml(r.title)}</strong><span class="ing-rel-role">${escapeHtml(r.boardRole || r.category)}</span></span></a></li>`;
  })
  .join("\n")}
      </ul>
    </section>`
        : ""
    }
    ${pairingBlock}
    ${
      boardsUsing.length
        ? `<section class="ing-boards">
      <h2>Boards that use ${escapeHtml(item.title.toLowerCase())}</h2>
      <ul>${boardsUsing.slice(0, 6).map((b) => `<li><a href="/boards/${b.slug}/">${escapeHtml(b.h1)}</a></li>`).join("")}</ul>
    </section>`
        : ""
    }
    ${boardPostLink(item, blogSlugs)}
    ${item.category === "Cheese" && (!blogSlugs || blogSlugs.has("types-of-cheese")) ? `<p class="ing-boardpost">Comparing cheeses? <a href="/blog/types-of-cheese/">See all 100 types of cheese, with a chart &rarr;</a></p>` : ""}
    ${item.category === "Cured Meat & Seafood" && (!blogSlugs || blogSlugs.has("types-of-cured-meat")) ? `<p class="ing-boardpost">Comparing cured meats? <a href="/blog/types-of-cured-meat/">See all 100 types of cured meat, with a chart &rarr;</a></p>` : ""}${ITALIAN_SALUMI.has(item.slug) && (!blogSlugs || blogSlugs.has("italian-cured-meats")) ? `<p class="ing-boardpost">Part of Italy's salumi family. <a href="/blog/italian-cured-meats/">See Italian cured meats, region by region &rarr;</a></p>` : ""}
    ${ingredientReadMore(item, mentions)}
    <p class="ing-back"><a href="/ingredients/${item.categorySlug}/">&larr; All ${escapeHtml(item.category.toLowerCase())}</a></p>
  </article>
${labNext(`ingredient_${item.slug}_next`, { skip: ["book"], heading: "Plan the rest of the board" })}
${newsletterPanel("ing-email", `ingredient_${item.slug}`)}
</main>`
  });
}


// Google shows roughly 60 characters of a title. When the headline already
// fills that on its own, the " | Charcuterie Lab" suffix is truncated away
// anyway - dropping it buys back 19 characters of the words that matter.
// Google shows about 60 characters of a title. The brand suffix is added only
// when the whole title still fits; layout() also strips it from any title that
// comes in already suffixed and too long.
const TITLE_MAX = 60;
const TITLE_SUFFIX = " | Charcuterie Lab";
function pageTitle(title) {
  const t = String(title).trim();
  return (t + TITLE_SUFFIX).length <= TITLE_MAX ? t + TITLE_SUFFIX : t;
}
function fitTitle(title) {
  const t = String(title).trim();
  return t.length > TITLE_MAX && t.endsWith(TITLE_SUFFIX) ? t.slice(0, -TITLE_SUFFIX.length) : t;
}

// Search results cut the description at about 160 characters. Trim at the last
// sentence or word boundary before that rather than mid-word.
// Anything longer than `limit` is cut and shown to Google trailing an ellipsis.
// 244 pages were doing that unnoticed on 13 Nov 2026, so the build now counts
// them: see the "Meta descriptions cut" line at the end of a build.
export const META_LIMIT = 158;
const metaCut = new Set(); // by description, so one page counts once
export function metaCutReport() {
  const n = metaCut.size;
  metaCut.clear();
  return n;
}

// A cut that leaves one of these last has chopped a phrase in half.
const META_TRAIL = new Set("and plus or with from for the a an in on to at by of its their how what why when where which each both every all that this these those put use make buy serve pick get do go is are was were be been as but so if than then into over under up out off per vs versus you it".split(" "));
// A trailing clause opening with one of these is a fragment, not a phrase.
const META_FRAG = new Set("which how what why when where and plus or that who whether so but then because if".split(" "));
const META_FLOOR = 112;

const metaWord = (w) => w.replace(/[^\w']/g, "").toLowerCase();

function metaTidy(input) {
  let s = input;
  for (;;) {
    s = s.replace(/[\s,;:\u2014-]+$/, "");
    const w = s.split(" ");
    if (w.length > 1 && META_TRAIL.has(metaWord(w[w.length - 1]))) { s = w.slice(0, -1).join(" "); continue; }
    break;
  }
  for (const [open, close] of [["(", ")"], ["[", "]"]]) {
    while (s.split(open).length > s.split(close).length) s = s.slice(0, s.lastIndexOf(open));
  }
  if ((s.split('"').length - 1) % 2) s = s.slice(0, s.lastIndexOf('"'));
  s = s.replace(/[\s,;:\u2014-]+$/, "");
  // a stranded short final sentence ("... lead. Ratings") is debris
  const parts = s.split(/(?<=[.!?]) +/);
  while (parts.length > 1 && parts[parts.length - 1].replace(/\.$/, "").length < 22) parts.pop();
  s = parts.join(" ").replace(/[\s,;:\u2014-]+$/, "");
  // a final comma-clause that is a fragment, or too short to say anything
  for (;;) {
    const i = s.lastIndexOf(", ");
    if (i < 0) break;
    const tail = s.slice(i + 2);
    const first = metaWord(tail.split(" ")[0] || "");
    if (META_FRAG.has(first) || tail.length < 12) { s = s.slice(0, i).replace(/[\s,;:\u2014-]+$/, ""); continue; }
    break;
  }
  s = s.replace(/[\s,;:\u2014-]+$/, "");
  return s && !".!?".includes(s.slice(-1)) ? `${s}.` : s;
}

// Over the limit, cut at the last clause boundary that still reads as a finished
// phrase, rather than mid-word with an ellipsis. 243 pages were showing Google a
// snippet that trailed off (13 Nov 2026). Falls back to the old word-cut when no
// boundary leaves enough text.
function metaSnippet(text, limit = META_LIMIT) {
  const t = String(text).trim();
  if (t.length <= limit) return t;
  metaCut.add(t.slice(0, 80));
  const head = t.slice(0, limit + 1);
  const ends = [];
  for (const m of head.matchAll(/[.!?] /g)) ends.push([m.index + 1, 0]);
  for (const m of head.matchAll(/; /g)) ends.push([m.index, 1]);
  // not inside a noun phrase: "give a mild, creamy cheese" cut at the comma left
  // "give a mild." on the brie guide (15 Nov 2026)
  for (const m of head.matchAll(/, /g)) {
    const before = head.slice(0, m.index), next = metaWord(head.slice(m.index + 2).split(" ")[0] || "");
    if (/\b(a|an|the|very|so|more|most)\s+[\w'-]+$/i.test(before) && next && !META_TRAIL.has(next) && !META_FRAG.has(next)) continue;
    ends.push([m.index, 2]);
  }
  for (const m of head.matchAll(/ \u2014 /g)) ends.push([m.index, 2]);
  // Two passes: prefer a cut of a decent length, but a short clean sentence
  // still beats a long one that trails off.
  for (const floor of [META_FLOOR, 88]) {
    let best = null;
    for (const [end, rank] of ends) {
      const cut = metaTidy(head.slice(0, end));
      if (cut.length < floor || cut.length > limit) continue;
      const score = cut.length + (rank === 0 ? 25 : 0);
      if (!best || score > best[0]) best = [score, cut];
    }
    if (best) return best[1];
  }
  // no clean clause: a whole first sentence beats a word-cut with an ellipsis (15 Nov 2026)
  const sent = ends.filter(([end, rank]) => rank === 0 && end >= 60 && end <= limit).map(([end]) => end).pop();
  if (sent) return head.slice(0, sent).trim();
  const word = head.slice(0, limit).lastIndexOf(" ");
  return `${head.slice(0, word > 0 ? word : limit).trimEnd()}...`;
}

// Site menu (12 Oct 2026): five groups by what the visitor is trying to do.
// Each top link goes to the section's front page; the sub-links open on hover
// or focus on desktop (the caret button for touch and keyboard) and are listed
// under their heading in the phone menu. URLs did not change.
const NAV_GROUPS = [
  { key: "plan", label: "Plan a board", href: "/boards/", match: /^\/(boards|holidays|party-planner|board-builder|dietary|around-the-world)\/|^\/blog\/charcuterie-board-ideas\//, links: [
    ["/blog/charcuterie-board-ideas/", "Board ideas: 170+ by occasion"], ["/boards/", "Board Library"], ["/holidays/", "Holiday boards"], ["/party-planner/", "Party Planner: how much to buy"], ["/board-builder/", "Build a Board"], ["/dietary/", "Dietary swaps"] ] },
  { key: "best", label: "Best buys", href: "/blog/best-charcuterie-brands/", match: /^\/blog\/best-/, links: [
    ["/blog/best-charcuterie-brands/", "All buying guides"], ["/blog/best-charcuterie-brands/?c=cheese#finder", "Best cheese"], ["/blog/best-charcuterie-brands/?c=meat#finder", "Best cured meat"], ["/blog/best-charcuterie-brands/?c=crackers#finder", "Best crackers and chips"], ["/blog/best-charcuterie-brands/?c=spreads#finder", "Best spreads and dips"], ["/blog/best-charcuterie-brands/?c=stores#finder", "Store guides: Costco, Aldi, TJ's"] ] },
  { key: "learn", label: "Learn", href: "/ingredients/", match: /^\/(ingredients|pairings|blog)\//, links: [
    ["/blog/start-here/", "Start here: your first board"], ["/ingredients/", "Ingredient library"], ["/blog/charcuterie-substitutions/", "Swap chart: can't find it?"], ["/blog/whats-in-season/", "What's in season"], ["/blog/charcuterie-glossary/", "Glossary"], ["/blog/types-of-cheese/", "Types of cheese: the chart"], ["/blog/types-of-cured-meat/", "Types of cured meat: the chart"], ["/pairings/", "Pairings: what goes with what"], ["/blog/", "Blog"], ["/about/", "About the Lab"] ] },
  { key: "shop", label: "Shop", href: "/shop/", match: /^\/(shop|printables|ebook|books)\//, links: [
    ["/shop/", "Shop all"], ["/shop/#ebooks", "Books: ebooks and paperbacks"], ["/shop/printables/", "All printables"], ["/ebook/", "50 Boards Built by Science"] ] }
];

function siteNav(canonical = "/") {
  const groups = [...NAV_GROUPS];
  if (giftsInNav()) groups.push({ key: "gifts", label: "Gift Guide", href: "/gifts/", match: /^\/gifts\//, links: [] });
  return groups.map((g) => {
    const cur = g.match.test(canonical) && !(g.key === "learn" && /^\/blog\/(best-|charcuterie-board-ideas\/)/.test(canonical));
    const top = `<a class="nav-top${g.key === "shop" ? " nav-book" : ""}${g.key === "gifts" ? " nav-gifts" : ""}" href="${g.href}"${cur ? ' aria-current="true"' : ""}>${g.label}</a>`;
    if (!g.links.length) return `        <div class="nav-group nav-solo">${top}</div>`;
    const id = `nav-sub-${g.key}`;
    return `        <div class="nav-group${cur ? " is-current" : ""}">${top}<button class="nav-caret" type="button" aria-expanded="false" aria-controls="${id}" aria-label="More in ${g.label}"><svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true" focusable="false"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="nav-sub" id="${id}">${g.links.map(([href, label]) => `<a href="${href}">${label}</a>`).join("")}</div></div>`;
  }).join("\n");
}

function layout({
  title,
  description,
  body,
  head = "",
  topHead = "",
  footNote = "",
  canonical = "/",
  // A page whose twin owns the search (10 Nov 2026, one page per food): the
  // nav still uses canonical, but <link rel=canonical> points at the owner.
  canonicalHref = "",
  image = "/images/book-cover.jpg",
  imageAlt = "",
  type = "website",
  published = "",
  modified = ""
}) {
  title = fitTitle(title);
  const pageUrl = absoluteUrl(canonicalHref || canonical);
  const imageUrl = absoluteUrl(image);
  const shareTitle = title.replace(/\s*\|\s*Charcuterie Lab\s*$/, "");
  const articleTimes = type === "article"
    ? `  <meta property="article:published_time" content="${escapeHtml(published)}">
  <meta property="article:modified_time" content="${escapeHtml(modified || published)}">
`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
${topHead ? `  ${topHead}\n` : ""}  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(metaSnippet(description))}">
  <title>${escapeHtml(title)}</title>
  <link rel="canonical" href="${pageUrl}">
${/name="robots"/.test(head) ? "" : `  <meta name="robots" content="index, follow, max-image-preview:large">\n`}
  <meta property="og:site_name" content="Charcuterie Lab">
  <meta property="og:locale" content="en_US">
  <meta property="og:type" content="${type}">
  <meta property="og:url" content="${pageUrl}">
  <meta property="og:title" content="${escapeHtml(shareTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${imageUrl}">
  <meta property="og:image:alt" content="${escapeHtml(imageAlt || shareTitle)}">
${articleTimes}  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(shareTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${imageUrl}">
  <link rel="icon" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preload" href="/fonts/lora-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/source-sans-3-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/site.css?v=${assetVersion}">
  <script src="/assets/search.js?v=${searchVersion}" defer></script>
  <script>(function(){var m=new Date().getMonth();if(m===10||m===11)document.documentElement.classList.add("season-holiday")})();</script>
  <style>
    .socials a{width:2.55rem;height:2.55rem;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;border:1px solid rgba(55,35,25,.18);background:rgba(255,255,255,.66);color:inherit;text-decoration:none;transition:transform .18s ease,background .18s ease,box-shadow .18s ease;}
    .socials a:hover{transform:translateY(-2px);background:#fff;box-shadow:0 12px 24px rgba(55,35,25,.12);}
    .socials svg{width:1.15rem;height:1.15rem;fill:currentColor;display:block;}
    .post-cta{margin:2.5rem 0;padding:1.6rem;border:1px solid rgba(128,67,46,.22);border-radius:1.4rem;background:linear-gradient(135deg,#fff7ec,#f3dfc4);box-shadow:0 18px 42px rgba(55,35,25,.08);}
    .post-cta p{margin:0 0 1rem;font-weight:700;color:#4f281c;}
    .post-cta-button{display:inline-flex;width:auto;}
  </style>
${head}
</head>
<body>
  <header class="site-header">
    <nav class="nav" aria-label="Primary navigation">
      <a class="brand" href="/">Charcuterie Lab</a>
      <a class="nav-m-search" href="/search/" aria-label="Search the site"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></a>
      <a class="nav-free" href="/newsletter/"><span class="nav-free-long">Free printables</span><span class="nav-free-short">Free</span></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-menu"><span class="nav-toggle-bars" aria-hidden="true"></span><span class="nav-toggle-label">Menu</span></button>
      <div class="nav-links" id="site-menu">
${siteNav(canonical)}
        <a class="nav-search" href="/search/" aria-label="Search the site"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span class="nav-search-label">Search</span></a>
      </div>
    </nav>
  </header>
  <script>(function(){var h=document.querySelector(".site-header"),t=h&&h.querySelector(".nav-toggle");if(!t)return;var mq=window.matchMedia("(max-width: 820px)");t.addEventListener("click",function(){var o=h.classList.toggle("is-open");t.setAttribute("aria-expanded",o?"true":"false")});h.querySelectorAll(".nav-caret").forEach(function(c){c.addEventListener("click",function(e){e.preventDefault();var g=c.parentNode,o=!g.classList.contains("is-open");h.querySelectorAll(".nav-group.is-open").forEach(function(x){x.classList.remove("is-open");x.querySelector(".nav-caret").setAttribute("aria-expanded","false")});if(o){g.classList.add("is-open");c.setAttribute("aria-expanded","true")}})});document.addEventListener("click",function(e){if(!e.target.closest||!e.target.closest(".nav-group"))h.querySelectorAll(".nav-group.is-open").forEach(function(x){x.classList.remove("is-open");x.querySelector(".nav-caret").setAttribute("aria-expanded","false")})});document.addEventListener("keydown",function(e){if(e.key==="Escape"){h.querySelectorAll(".nav-group.is-open").forEach(function(x){x.classList.remove("is-open");x.querySelector(".nav-caret").setAttribute("aria-expanded","false")})}if(e.key==="Escape"&&h.classList.contains("is-open")){h.classList.remove("is-open");t.setAttribute("aria-expanded","false");t.focus()}});var y=window.scrollY;window.addEventListener("scroll",function(){var n=window.scrollY;if(!mq.matches||h.classList.contains("is-open")){h.classList.remove("is-tucked");y=n;return}if(n>y+6&&n>140)h.classList.add("is-tucked");else if(n<y-6||n<140)h.classList.remove("is-tucked");y=n},{passive:true})})();</script>
  ${body}
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">Charcuterie Lab</div>
      <div class="socials" aria-label="Social links">
        <a href="https://www.facebook.com/profile.php?id=61586809154604" target="_blank" rel="noopener" aria-label="Facebook">${socialIcon("facebook")}</a>
        <a href="https://www.instagram.com/charcuterielabflavor/" target="_blank" rel="noopener" aria-label="Instagram">${socialIcon("instagram")}</a>
        <a href="https://www.pinterest.com/charcuterielabflavor/" target="_blank" rel="noopener" aria-label="Pinterest">${socialIcon("pinterest")}</a>
      </div>
      <div class="footer-links footer-cols">
        <div><p class="footer-h">Plan a board</p><a href="/blog/charcuterie-board-ideas/">Charcuterie board ideas</a><a href="/boards/">Board Library</a><a href="/holidays/">Holiday boards</a>${FOOTER_HOLIDAYS.map(([u, t]) => `<a href="${u}">${escapeHtml(t)}</a>`).join("")}<a href="/party-planner/">Party Planner</a><a href="/board-builder/">Board Builder</a><a href="/dietary/">Dietary swaps</a></div>
        <div><p class="footer-h">Best buys</p><a href="/blog/best-charcuterie-brands/">All buying guides</a><a href="/blog/best-costco-charcuterie-items/">Costco picks</a><a href="/blog/best-trader-joes-cheeses/">Trader Joe's picks</a><a href="/blog/best-aldi-charcuterie-items/">Aldi picks</a><a href="/gifts/">Gift Guide</a></div>
        <div><p class="footer-h">Learn</p><a href="/blog/start-here/">Start here</a><a href="/ingredients/">Ingredients</a><a href="/blog/charcuterie-substitutions/">Swap chart</a><a href="/blog/whats-in-season/">What's in season</a><a href="/blog/charcuterie-glossary/">Glossary</a><a href="/pairings/">Pairings</a><a href="/blog/charcuterie-recipes/">Charcuterie recipes</a><a href="/blog/">Blog</a><a href="/newsletter/">Free printables</a><a href="/about/">About</a></div>
        <div><p class="footer-h">Shop</p><a href="/shop/">Shop all</a><a href="/ebook/">The Book</a><a href="/newsletter/">Free printables</a><a href="${paperbackUrl}" target="_blank" rel="noopener">Paperback on Amazon</a><a href="/privacy/">Privacy</a><a href="/advertise/">Advertise with us</a></div>
      </div>
      <p class="footer-disclosure">${DISCLOSURE} Links to Amazon may earn this site a small commission at no extra cost to you. <a href="/privacy/#affiliate-links">How that works</a>.</p>
      <div class="copyright">© 2026 Charcuterie Lab. All rights reserved.</div>
${footNote ? `      <p class="copyright">${footNote}</p>\n` : ""}    </div>
  </footer>
  <button class="to-top" type="button" aria-label="Back to top" hidden><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  <script>(function(){var b=document.querySelector(".to-top");if(!b)return;var mq=matchMedia("(max-width: 820px)");function on(){b.hidden=!(mq.matches&&scrollY>innerHeight*3)}addEventListener("scroll",on,{passive:true});b.addEventListener("click",function(){scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});var h=document.querySelector(".brand");if(h)h.focus({preventScroll:true})})})();</script>
${statcounterTag()}
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Promotion order, site-wide: 1. the book (ebook on Gumroad, paperback on
// Amazon), 2. the Board Builder, 3. the Ingredients library. Every page uses
// these helpers so the order and the prices can only ever be changed in one
// place.
// ---------------------------------------------------------------------------

const ebookHref = (campaign) => withTracking(ebookUrl, campaign);

function bookButtons(campaign, { size = "" } = {}) {
  const cls = size ? ` book-buy-${size}` : "";
  return `<div class="book-buy${cls}">
      <a class="button primary book-buy-ebook" href="${ebookHref(campaign)}" target="_blank" rel="noopener">Get the ebook · ${ebookPrice}</a>
      <a class="button book-buy-print" href="${paperbackUrl}" target="_blank" rel="noopener">Paperback on Amazon · ${paperbackPrice}</a>
    </div>`;
}

const bookFormatsLine = `Instant PDF download on Gumroad, or a full-color paperback from Amazon.`;

// Slim banner for the top of a page: the book, both editions, nothing else.
function bookBar(campaign, label = "The Charcuterie Lab book") {
  return `<aside class="book-bar" aria-label="The Charcuterie Lab book">
    <img class="book-bar-cover" src="${thumb("/images/book-cover.jpg", "s")}" alt="" width="64" height="83" loading="lazy" decoding="async">
    <div class="book-bar-copy">
      <p class="eyebrow">${escapeHtml(label)}</p>
      <p>50 complete boards with shopping lists, pairing logic and build order. ${bookFormatsLine}</p>
    </div>
    ${bookButtons(campaign, { size: "sm" })}
  </aside>`;
}

// Ingredient pages and the ingredients hub sell The Ingredient Guide (Book 6).
function guideBar(campaign, label) {
  const paper = GUIDE_BOOK.paperbackUrl ? `<a class="button book-buy-print" href="${GUIDE_BOOK.paperbackUrl}" target="_blank" rel="noopener">Paperback on Amazon · ${GUIDE_BOOK.paperbackPrice}</a>` : "";
  return `<aside class="book-bar" aria-label="The Ingredient Guide">
    <img class="book-bar-cover" src="${thumb(GUIDE_BOOK.cover, "s")}" alt="" width="64" height="83" loading="lazy" decoding="async">
    <div class="book-bar-copy">
      <p class="eyebrow">${escapeHtml(label)}</p>
      <p>325 ingredients in one 224-page book, as a PDF or a paperback: what each one tastes like, what pairs with it and why, how much to buy, plus 8 ready-made shopping lists.</p>
    </div>
    <div class="book-buy book-buy-sm">
      <a class="button primary book-buy-ebook" href="${withTracking(GUIDE_BOOK.ebookUrl, campaign)}" target="_blank" rel="noopener">Get the ebook · ${GUIDE_BOOK.ebookPrice}</a>${paper}
    </div>
  </aside>`;
}

const builderPitch = {
  eyebrow: "Free tool",
  title: "Build your own board",
  text: "Pick what you like, get pairing advice as you go, then a shopping list, prep steps and a layout sized to your guest count.",
  href: "/board-builder/",
  cta: "Open the Board Builder"
};

const ingredientsPitch = {
  eyebrow: "Ingredient library",
  title: "Look up any ingredient",
  text: "Hundreds of cheeses, meats, fruits, spreads and crackers — what each one pairs with and why, how to prep it, and what to buy.",
  href: "/ingredients/",
  cta: "Browse the ingredients"
};

function pitchCard(p, rank) {
  return `<article class="lab-next-card lab-next-${rank}">
      <p class="eyebrow">${p.eyebrow}</p>
      <h3>${p.title}</h3>
      <p>${p.text}</p>
      <a class="button secondary-dark" href="${p.href}">${p.cta}</a>
    </article>`;
}

// The three-step block that closes a page: book, then Board Builder, then
// Ingredients. Pass skip to leave out the page the reader is already on.
function labNext(campaign, { skip = [], heading = "Keep going" } = {}) {
  const cards = [];
  if (!skip.includes("builder")) cards.push(pitchCard(builderPitch, "builder"));
  if (!skip.includes("ingredients")) cards.push(pitchCard(ingredientsPitch, "ingredients"));
  const book = skip.includes("book")
    ? ""
    : `<!--lnb--><div class="lab-next-book">
      <img src="${thumb("/images/book-3d-mockup.webp")}" alt="${bookTitle}" width="320" height="320" loading="lazy" decoding="async">
      <div>
        <p class="eyebrow">The Book</p>
        <h2>50 boards, built by science</h2>
        <p>Every board comes with a shopping list, the pairing logic behind it, substitutions and the order to build it in. ${bookFormatsLine}</p>
        ${bookButtons(campaign)}
      </div>
    </div><!--/lnb-->`;
  return `<section class="lab-next" aria-label="${escapeHtml(heading)}">
    <div class="lab-next-inner">
    ${book}
    ${cards.length ? `<div class="lab-next-cards">${cards.join("\n")}</div>` : ""}
    </div>
  </section>`;
}

// The newsletter box at the foot of most pages. It offers the free Cheat
// Sheet for the email, which converts far better than "subscribe".
function newsletterPanel(id, campaign) {
  return `<section class="lab-news" aria-label="Free cheat sheet and newsletter">
    <div class="lab-news-inner">
      <div class="lab-news-offer">
        <img src="/images/charcuterie-cheat-sheet.webp" alt="" width="480" height="621" loading="lazy" decoding="async">
        <div>
          <p class="eyebrow">Free printable</p>
          <h2>Get the Charcuterie Cheat Sheet</h2>
          <p>How much to buy for any guest count, the build order, fridge timing and pairing rules on two printable pages. Plus the Lab Report: one pairing that works and why, and new printables the day they land.</p>
        </div>
      </div>
      ${FUNNEL.cheatForm(id, `cheat_${campaign}`)}
    </div>
  </section>`;
}

// "Popular this week" (20 Oct 2026): the next two holidays within 60 days,
// then the 12-person party plan. Recomputed on every build, so it moves on by
// itself (Halloween drops off on 1 Nov and Christmas comes in).
function homePopular(holidays = []) {
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
  const up = holidays
    .map((x) => ({ x, d: (x.dates || []).filter((d) => d >= today).sort()[0] }))
    .filter((o) => o.d && o.d <= soon)
    .sort((a, b) => a.d.localeCompare(b.d))
    .slice(0, 2);
  const items = up.map(({ x }) => ({
    href: `/holidays/${x.slug}/`,
    img: x.image,
    k: `<span data-countdown='${JSON.stringify(x.dates)}'>${escapeHtml(x.name || "Holiday")}</span>`,
    t: x.h1 || `${x.name} board ideas`,
    d: "Board ideas, shapes and a countdown plan"
  }));
  items.push({ href: "/party-planner/charcuterie-board-for-12-people/", img: "/images/how-much-charcuterie-per-person.webp", k: "Party Planner", t: "How much to buy for 12 people", d: "Meat, cheese and crackers by weight, plus a timeline" });
  if (items.length < 3) items.push({ href: "/blog/charcuterie-board-ideas/", img: "/images/50-boards-29-book-club-afternoon.webp", k: "Board ideas", t: "170+ charcuterie board ideas", d: "Filter by guests, budget and time" });
  return `<section class="section home-popular" aria-labelledby="home-popular-h">
    <div class="section-inner">
      <p class="section-kicker">Popular this week</p>
      <h2 class="section-title" id="home-popular-h">What hosts are planning right now</h2>
      <ul class="home-pop-grid">
${items.map((i) => `        <li><a class="home-pop" href="${i.href}"><img src="${thumb(i.img, "s")}" alt="" width="96" height="72" loading="lazy" decoding="async"><span class="home-pop-copy"><span class="home-pop-k">${i.k}</span><strong>${escapeHtml(i.t)}</strong><span class="home-pop-d">${escapeHtml(i.d)}</span></span></a></li>`).join("\n")}
      </ul>
    </div>
  </section>${up.length ? countdownJs() : ""}`;
}

// Homepage shop (20 Oct 2026): three picks instead of the whole catalog.
// The book, the seasonal pack and the best starting printable; everything
// else is one click away on /shop/.
const HOME_SHOP_PICKS = ["holiday-hosting-pack", "classic-entertaining-board-blueprint"];
function homeShop(products) {
  const picks = HOME_SHOP_PICKS.map((slug) => products.find((p) => p.slug === slug)).filter(Boolean);
  const card = (p, kicker) => `<article class="home-pick">
        <!-- The card's heading already links here, so this thumbnail is a
             duplicate link: hide it from assistive tech and from the tab order,
             the same way fx-top-img does. Without this it is announced as an
             unlabelled link (14 Nov 2026). -->
        <a class="home-pick-img" href="/printables/${p.slug}/" aria-hidden="true" tabindex="-1"><img src="${thumb(p.image)}" alt=""${imageSize(thumb(p.image))} loading="lazy" decoding="async"></a>
        <p class="home-pick-k">${kicker}</p>
        <h3><a href="/printables/${p.slug}/">${escapeHtml(p.title)}</a></h3>
        <p>${escapeHtml(p.hook || p.description)}</p>
        <div class="home-pick-buy"><a class="button primary" href="${withTracking(p.url, "home_shop")}" target="_blank" rel="noopener">Get it · ${escapeHtml(p.priceShort || p.price)}</a><a class="text-link" href="/printables/${p.slug}/">What's inside</a></div>
      </article>`;
  const kickers = { "holiday-hosting-pack": `Holiday pack · save ${escapeHtml(picks.find((p) => p.slug === "holiday-hosting-pack")?.save || "")}`, "classic-entertaining-board-blueprint": "Best place to start" };
  const others = products.length;
  return `<section class="section alt" id="shop">
    <div class="section-inner">
      <p class="section-kicker">Shop</p>
      <h2 class="section-title">The book and the printables</h2>
      <div class="home-picks">
        <article class="home-pick home-pick-book">
          <a class="home-pick-img" href="${ebookPageUrl}"><img src="${thumb("/images/book-3d-mockup.webp")}" alt="${bookTitle} book"${imageSize(thumb("/images/book-3d-mockup.webp"))} loading="lazy" decoding="async"></a>
          <p class="home-pick-k">The book · all 50 boards</p>
          <h3><a href="${ebookPageUrl}">50 Charcuterie Boards, Built by Science</a></h3>
          <p>Shopping lists, pairing logic, substitutions and a build order for every board, so you can repeat them, not just admire them. ${bookFormatsLine}</p>
          <div class="home-pick-buy">${bookButtons("home_shop")}</div>
          <p class="hero-more"><a href="${ebookPageUrl}">See what's inside the book &rarr;</a></p>
        </article>
${picks.map((p) => card(p, kickers[p.slug] || "Printable")).join("\n")}
      </div>
      <div class="section-link"><a class="button" href="/shop/printables/">See all ${others} printables</a></div>
    </div>
  </section>`;
}

function homePage(posts, products, { boardStrip = "", worldStrip = "", popular = "", hero = null } = {}) {
  const featuredPosts = posts.slice(0, 3);
  // Holiday look (1 Nov 2026): in the weeks before a holiday its board photo
  // and a countdown replace the Classic American Starter.
  const heroSrc = hero ? hero.img : "/images/50-boards-01-classic-american-starter.webp";
  const heroAlt = hero ? hero.alt : "A classic American charcuterie board with cheddar, salami, pepperoni, crackers, grapes, almonds and honey";
  const heroHref = hero ? hero.href : "/boards/";
  const heroCap = hero
    ? `<a href="${hero.href}"><strong>${escapeHtml(hero.name.charAt(0).toUpperCase() + hero.name.slice(1))}:</strong> <span data-countdown='${JSON.stringify(hero.dates)}'>coming up</span> · board ideas and a countdown plan &rarr;</a>`
    : "Board 01 from the book: the Classic American Starter";
  return layout({
    title: "Charcuterie Lab: Board Ideas, Pairings & How Much to Buy",
    canonical: "/",
    topHead: `<meta name='impact-site-verification' value='dd3b06f6-77c3-4e4b-a2ad-7da15a9cf24c'>`,
    footNote: "Impact-Site-Verification: 05d04477-5ece-41ef-b6fa-24bc38f1739b",
    head: `${siteSchema()}\n  <link rel="preload" as="image" href="${heroSrc}" fetchpriority="high">`,
    description: `Charcuterie board ideas, how much to buy for any crowd, the brands worth buying and what goes with what. Free Party Planner, pairing finder and board plans.`,
    body: `<main>
  <section class="hero home-intent">
    <div class="home-intent-inner">
      <div class="home-intent-top">
        <div class="home-intent-copy">
          <h1>Plan it, shop it, build it: charcuterie boards that work</h1>
          <p class="home-intent-lede">How much to buy, which brands are worth it and what goes with what, worked out with real pairing science. Start with what you need right now.</p>
          <p class="home-start"><a href="/blog/start-here/">New to boards? Start here: 5 short lessons</a></p>
        </div>
        <figure class="home-hero-photo${hero ? " is-season" : ""}">
          <a href="${heroHref}"><img src="${heroSrc}" alt="${escapeHtml(heroAlt)}"${imageSize(heroSrc) || ' width="900" height="503"'} fetchpriority="high" decoding="async"></a>
          <figcaption>${heroCap}</figcaption>
        </figure>
      </div>
      <div class="home-intent-grid">
        <div class="home-intent-card">
          <p class="home-intent-k">I'm hosting soon</p>
          <h2><a href="/party-planner/">How much should I buy?</a></h2>
          <p>Meat, cheese, crackers and a timeline for your guest count.</p>
          <div class="home-intent-chips">${[8, 12, 20, 30].map((n) => `<a href="/party-planner/charcuterie-board-for-${n}-people/">${n} people</a>`).join("")}</div>
          <a class="button primary" href="/party-planner/">Open the Party Planner</a>
        </div>
        <div class="home-intent-card">
          <p class="home-intent-k">I'm at the store</p>
          <h2><a href="/blog/best-charcuterie-brands/">What should I buy?</a></h2>
          <p>The best brand of ${BEST_COUNT || 50} board staples, ranked, plus picks at Costco, Aldi and Trader Joe's.</p>
          <div class="home-intent-chips"><a href="/blog/best-charcuterie-brands/?c=cheese#finder">Cheese</a><a href="/blog/best-charcuterie-brands/?c=meat#finder">Cured meat</a><a href="/blog/best-charcuterie-brands/?c=crackers#finder">Crackers</a><a href="/blog/best-charcuterie-brands/?c=stores#finder">By store</a></div>
          <a class="button primary" href="/blog/best-charcuterie-brands/">See the best buys</a>
        </div>
        <div class="home-intent-card">
          <p class="home-intent-k">I'm building the board</p>
          <h2><a href="/pairings/">What goes with ___?</a></h2>
          <form class="home-intent-search" action="/search/" method="get" role="search"><label class="sr-only" for="home-q">What goes with</label><input id="home-q" name="q" type="search" placeholder="brie, prosciutto, pinot noir..." autocomplete="off"><input type="hidden" name="pair" value="1"><button class="button" type="submit">Find</button></form>
          <div class="home-intent-chips"><a href="/pairings/food/brie/">Brie</a><a href="/pairings/food/prosciutto-di-parma/">Prosciutto</a><a href="/pairings/wine-and-cheese-chart/">Wine chart</a></div>
          <a class="button primary" href="/pairings/">Open the Pairings Hub</a>
        </div>
      </div>
    </div>
  </section>

  <!--offer-top-->

  <div class="home-boards">${boardStrip}</div>

  ${popular}

  <section class="section home-signup-band" aria-label="Free Charcuterie Cheat Sheet">
    <div class="section-inner">
      <div class="home-signup">
        <img src="/images/charcuterie-cheat-sheet.webp" alt="" width="64" height="83" loading="lazy" decoding="async">
        <div class="home-signup-copy"><p class="home-signup-t">Get the free Charcuterie Cheat Sheet</p><p>How much to buy for any party, plus one board idea a week. <a href="/newsletter/">See all the free printables</a></p></div>
        <div class="home-signup-form">${FUNNEL.cheatForm("home-hero", "cheat_home_hero")}</div>
      </div>
    </div>
  </section>

  ${HOME_BEST}

  ${homeShop(products)}

  ${worldStrip}

  <section class="section lab-free" aria-label="Free from the Lab">
    <div class="section-inner">
      <p class="section-kicker">Free from the Lab</p>
      <h2 class="section-title">Plan your next board</h2>
      <div class="lab-next-cards">
        ${pitchCard(builderPitch, "builder")}
        ${pitchCard(ingredientsPitch, "ingredients")}
      </div>
    </div>
  </section>

  <section class="section" id="blog">
    <div class="section-inner">
      <p class="section-kicker">Daily Lab Report</p>
      <h2 class="section-title">Latest from the Lab</h2>
      <div class="grid three blog-preview-grid">
        ${featuredPosts.map((post) => articleCard(post)).join("\n")}
      </div>
      <div class="section-link">
        <a class="text-link" href="/blog/">View all blog posts</a>
      </div>
    </div>
  </section>

  <section class="section newsletter" id="newsletter">
    <div class="newsletter-row">
      <div>
        <h2>Get the free Charcuterie Cheat Sheet</h2>
        <p>How much to buy for 4 to 50 guests, the build order and four pairing rules on two printable pages. Plus the Lab Report: one pairing that works and why, and new printables the day they land. Free, and you can leave any time.</p>
      </div>
      <div class="newsletter-form">${FUNNEL.cheatForm("home-email", "cheat_home")}</div>
    </div>
  </section>
</main>`
  });
}

function bookSchema() {
  const offer = (url, price, format) => ({
    "@type": "Offer",
    url,
    price: price.replace("$", ""),
    priceCurrency: "USD",
    availability: "https://schema.org/InStock",
    itemOffered: { "@type": "Book", name: bookTitle, bookFormat: format }
  });
  const data = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: bookTitle,
    author: authorRef,
    url: absoluteUrl(ebookPageUrl),
    image: absoluteUrl("/images/book-cover.jpg"),
    numberOfPages: 259,
    offers: [
      offer(ebookUrl, ebookPrice, "https://schema.org/EBook"),
      offer(paperbackUrl, paperbackPrice, "https://schema.org/Paperback")
    ]
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`;
}

function ebookPage() {
  const buy = (campaign) => bookButtons(`ebook_page_${campaign}`, { size: "lg" });
  const X = ebookSections({ escapeHtml, withTracking }, BOOK_BOARDS, FUNNEL);

  return layout({
    title: "Charcuterie Lab | 50 Boards Built by Science",
    canonical: "/ebook/",
    image: "/images/book-cover.jpg",
    description: `Charcuterie Lab: 50 board blueprints with shopping lists, pairing logic, substitutions and build notes. Ebook ${ebookPrice} on Gumroad or paperback ${paperbackPrice} on Amazon.`,
    // 15 Nov 2026: breadcrumbs. Home, /search/ and the post-signup thanks
    // page are skipped on purpose; a breadcrumb on the root means nothing.
    head: `${bookSchema()}\n${breadcrumbSchema([["Home", "/"], ["The Book", "/ebook/"]])}`,
    body: `<main class="ebook-page">
  <section class="ebook-hero">
    <div class="ebook-hero-inner">
      <p class="ebook-kicker">The Book</p>
      <h1>Build charcuterie boards that look beautiful because they make sense.</h1>
      <p>50 complete boards, each with a shopping list, pairings, swaps and step-by-step build notes.</p>
      <div class="ebook-hero-actions">
        ${buy("hero")}
        <span>Ebook: instant PDF download from Gumroad. Paperback: printed and shipped by Amazon. <a href="#sample">Read board 01 free</a> or <a href="#look-inside">look inside</a>.</span>
      </div>
      <div class="ebook-metrics" aria-label="Book highlights">
        <span><strong>50</strong> board plans</span>
        <span><strong>259</strong> pages</span>
        <span><strong>2</strong> editions</span>
        <span><strong>${FUNNEL.perBoard}</strong> a board</span>
      </div>
      <div class="ebook-hero-product">
        <img src="/images/book-3d-mockup.webp" alt="${bookTitle}" width="640" height="640">
      </div>
    </div>
  </section>

  <section class="ebook-section ebook-editions" id="editions">
    <div class="ebook-section-inner">
      <p class="section-kicker">Choose your edition</p>
      <h2>Same 50 boards, two ways to own them</h2>
      <div class="edition-grid">
        <article class="edition-card edition-ebook">
          <p class="edition-tag">Ebook</p>
          <p class="edition-price">${ebookPrice}</p>
          <ul>
            <li>Instant PDF download</li>
            <li>Read it on your phone, tablet or laptop</li>
            <li>Print just the boards you need</li>
          </ul>
          <a class="button primary" href="${ebookHref("ebook_page_editions")}" target="_blank" rel="noopener">Get the ebook on Gumroad</a>
        </article>
        <article class="edition-card edition-print">
          <p class="edition-tag">Paperback</p>
          <p class="edition-price">${paperbackPrice}</p>
          <ul>
            <li>259 pages, full color, 8.5&Prime; &times; 11&Prime;</li>
            <li>Lies open on the counter while you build</li>
            <li>Printed and shipped by Amazon</li>
          </ul>
          <a class="button primary" href="${paperbackUrl}" target="_blank" rel="noopener">Paperback on Amazon</a>
        </article>
      </div>
    </div>
  </section>

  <section class="ebook-strip" aria-label="Who it is for">
    <span>Dinner parties</span>
    <span>Wine nights</span>
    <span>Holidays</span>
    <span>Game day</span>
    <span>Date nights</span>
  </section>

  <section class="ebook-section">
    <div class="ebook-section-inner ebook-two-col">
      <div>
        <p class="section-kicker">The Problem</p>
        <h2>Pretty boards are easy to admire. They are harder to repeat.</h2>
        <p>Most charcuterie advice gives you a photo and a pile of ingredients. Charcuterie Lab gives you a system: what to buy, why it belongs, where it goes, and how to swap ingredients without breaking the board.</p>
      </div>
      <div class="ebook-checklist">
        <div><strong>No more random grocery runs.</strong><span>Each board includes a focused shopping list.</span></div>
        <div><strong>No more flavor clashes.</strong><span>Pairings are built around contrast, fat, salt, acid, crunch, and sweetness.</span></div>
        <div><strong>No more blank-board panic.</strong><span>Every board has a build plan you can follow.</span></div>
      </div>
    </div>
  </section>

  <section class="ebook-section ebook-contents">
    <div class="ebook-section-inner">
      <p class="section-kicker">What You Get</p>
      <h2>Inside the book</h2>
      <div class="ebook-grid">
        <article>
          <h3>50 Complete Board Blueprints</h3>
          <p>Classic boards, seasonal boards, budget boards, wine-night boards, party boards, and premium entertaining boards.</p>
        </article>
        <article>
          <h3>Shopping Lists</h3>
          <p>Know what to buy before you walk into the store, with enough structure to stay focused and enough flexibility to substitute.</p>
        </article>
        <article>
          <h3>Pairing Logic</h3>
          <p>Understand why cheeses, meats, fruits, spreads, crunch, and briny elements work together.</p>
        </article>
        <article>
          <h3>Substitutions</h3>
          <p>Swap ingredients confidently when something is expensive, unavailable, or not right for your guests.</p>
        </article>
        <article>
          <h3>Step-by-Step Builds</h3>
          <p>Follow a repeatable order that makes boards easier to assemble and better to look at.</p>
        </article>
        <article>
          <h3>Hosting Upgrades</h3>
          <p>Use simple elevation ideas to make boards feel more intentional, premium, and memorable.</p>
        </article>
      </div>
    </div>
  </section>

${X.samples}

${X.look}

${X.sample}

  <section class="ebook-section ebook-preview">
    <div class="ebook-section-inner ebook-two-col">
      <img src="/images/book-3d-mockup.webp" alt="${bookTitle}" width="640" height="640" loading="lazy" decoding="async">
      <div>
        <p class="section-kicker">Which edition?</p>
        <h2>Ebook for tonight, paperback for the kitchen shelf.</h2>
        <p>The ebook lands in your inbox the moment you buy it, so you can shop for a board this afternoon. The paperback is 8.5 by 11 inches and lies open while your hands are busy, with every layout printed large enough to read mid-build.</p>
        ${buy("why")}
      </div>
    </div>
  </section>

${X.list}

  <section class="ebook-section ebook-faq">
    <div class="ebook-section-inner">
      <p class="section-kicker">Questions</p>
      <h2>Before you buy</h2>
      <div class="ebook-faq-list">
        <details open>
          <summary>What's the difference between the ebook and the paperback?</summary>
          <p>Nothing in the content: the same 50 boards, shopping lists, pairing logic and build notes. The ebook (${ebookPrice}) is a PDF you download instantly from Gumroad. The paperback (${paperbackPrice}) is 259 full-color pages, printed and shipped by Amazon.</p>
        </details>
        <details>
          <summary>Can I see inside before I buy?</summary>
          <p>Yes. <a href="#look-inside">Look inside</a> shows real pages, and <a href="#sample">board 01 is free</a>: the introduction, the contents and the full five-page Classic American Starter Board as an 11-page PDF.</p>
        </details>
        <details>
          <summary>Is it beginner-friendly?</summary>
          <p>Yes. The book is built around repeatable board formulas, shopping lists, substitutions, and clear steps.</p>
        </details>
        <details>
          <summary>Can I use this for parties and holidays?</summary>
          <p>Yes. The 50 board plans cover everyday hosting, seasonal events, wine nights, game day, budget boards, and more polished entertaining.</p>
        </details>
        <details>
          <summary>How do I get the ebook after buying?</summary>
          <p>Gumroad emails you a download link straight away, and the PDF stays in your Gumroad library if you need it again. <a href="${ebookHref("ebook_page_faq")}" target="_blank" rel="noopener">Get the ebook on Gumroad</a>.</p>
        </details>
      </div>
    </div>
  </section>

  <section class="ebook-final-cta">
    <div>
      <p class="ebook-kicker">Charcuterie Lab</p>
      <h2>Start building better boards today.</h2>
      <p>Fifty boards, every one of them explained — so your next board is planned, balanced, and repeatable.</p>
      ${buy("final")}
    </div>
  </section>
${labNext("ebook_page_next", { skip: ["book"], heading: "Free from the Lab" })}
</main>`
  });
}

function articleCard(post) {
  return `<article class="card">
  <a href="/blog/${post.slug}/" tabindex="-1" aria-hidden="true"><img class="blog-preview-image" src="${thumb(post.image)}" alt=""${imageSize(thumb(post.image))} loading="lazy" decoding="async"></a>
  <h3><a href="/blog/${post.slug}/">${escapeHtml(post.title)}</a></h3>
  <p>${escapeHtml(clampText(metaDescription(post), 155))}</p>
</article>`;
}

// /shop/ : books first, then printables, then the free tools. Few words on
// purpose: covers, titles, prices, buttons.
function shopPage(products) {
  const W = WORLD_BOOK;
  const worldLive = worldIsLive(W);
  const books = [
    {
      cover: "/images/book-cover.jpg", w: 687, h: 1024, tag: "Bestseller", title: "50 Boards Built by Science",
      line: "50 complete board blueprints for every occasion.",
      buttons: [[`Ebook · ${ebookPrice}`, ebookHref("shop_book1"), true], [`Paperback · ${paperbackPrice}`, paperbackUrl, false]],
      more: ["What's inside", ebookPageUrl]
    },
    {
      cover: W.cover, w: 600, h: 787, tag: worldLive ? "New" : `Coming ${W.launch.replace(/, \d{4}$/, "")}`, title: "Around the World in 16 Boards",
      line: "16 international boards, from Bavaria to Korea to Peru.",
      buttons: worldLive
        ? [...(W.ebookUrl ? [[`Ebook${W.ebookPrice ? ` · ${W.ebookPrice}` : ""}`, W.ebookUrl, true]] : []), ...(W.paperbackUrl ? [[`Paperback${W.paperbackPrice ? ` · ${W.paperbackPrice}` : ""}`, W.paperbackUrl, !W.ebookUrl]] : [])]
        : [["Tell me on launch day", withTracking(newsletterUrl, "shop_world_notify"), true]],
      more: ["See the 16 boards", "/around-the-world/"]
    },
    {
      cover: IMPOSSIBLE_BOOK.cover, w: 600, h: 787, tag: "New · Showstoppers", title: "Impossible Boards",
      line: "25 shaped showpiece boards, from a salami dragon to a fondue volcano.",
      buttons: [[`Ebook · ${IMPOSSIBLE_BOOK.ebookPrice}`, withTracking(IMPOSSIBLE_BOOK.ebookUrl, "shop_impossible"), true], ...(IMPOSSIBLE_BOOK.paperbackUrl ? [[`Paperback · ${IMPOSSIBLE_BOOK.paperbackPrice}`, IMPOSSIBLE_BOOK.paperbackUrl, false]] : [])],
      more: ["See the 25 boards", "/books/impossible-boards/"]
    },
    {
      cover: "/images/books/plant-based-cover.webp", w: 600, h: 794, tag: "Plant-based", title: "15 Show-Stopping Plant-Based Boards",
      line: "No meat, no dairy, same pairing science.",
      buttons: [[`Ebook · ${PLANT_BOOK.ebookPrice}`, withTracking(PLANT_BOOK.ebookUrl, "shop_plant"), true], PLANT_BOOK.paperbackUrl ? [`Paperback · ${PLANT_BOOK.paperbackPrice}`, PLANT_BOOK.paperbackUrl, false] : [`Kindle · ${PLANT_BOOK.kindlePrice}`, PLANT_BOOK.kindleUrl, false]],
      more: ["See the 15 boards", "/books/plant-based-charcuterie-boards/"]
    },
    {
      cover: TWO_BOOK.cover, w: 600, h: 787, tag: "New · For two", title: "Boards for Two",
      line: "25 boards for date nights, celebrations and cozy nights in.",
      buttons: [[`Ebook · ${TWO_BOOK.ebookPrice}`, withTracking(TWO_BOOK.ebookUrl, "shop_two"), true], ...(TWO_BOOK.paperbackUrl ? [[`Paperback · ${TWO_BOOK.paperbackPrice}`, TWO_BOOK.paperbackUrl, false]] : [])],
      more: ["See the 25 boards", "/books/boards-for-two/"]
    },
    {
      cover: GUIDE_BOOK.cover, w: 600, h: 776, tag: "New · Reference", title: "The Ingredient Guide",
      line: "325 cheeses, meats, breads and extras: what pairs with each and why.",
      buttons: [[`Ebook · ${GUIDE_BOOK.ebookPrice}`, withTracking(GUIDE_BOOK.ebookUrl, "shop_guide"), true], ...(GUIDE_BOOK.paperbackUrl ? [[`Paperback · ${GUIDE_BOOK.paperbackPrice}`, GUIDE_BOOK.paperbackUrl, false]] : [])],
      more: ["Browse the ingredients", "/ingredients/"]
    },
    {
      cover: KETO_BOOK.cover, w: 600, h: 787, tag: "New · Keto", title: "Keto & Low-Carb Boards",
      line: "20 boards at 4–9 g net carbs per serving, with full macros.",
      buttons: [[`Ebook · ${KETO_BOOK.ebookPrice}`, withTracking(KETO_BOOK.ebookUrl, "shop_keto"), true], ...(KETO_BOOK.paperbackUrl ? [[`Paperback · ${KETO_BOOK.paperbackPrice}`, KETO_BOOK.paperbackUrl, false]] : [])],
      more: ["See the 20 boards", "/books/keto-charcuterie-boards/"]
    }
  ];
  const ext = (href) => /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "";
  const bookCard = (b) => `<article class="shop-book-card">
      <div class="shop-cover"><img src="${thumb(b.cover)}" alt="${escapeHtml(b.title)} cover" width="${b.w}" height="${b.h}" loading="lazy" decoding="async"><span class="shop-tag">${escapeHtml(b.tag)}</span></div>
      <h3>${escapeHtml(b.title)}</h3>
      <p>${escapeHtml(b.line)}</p>
      <div class="shop-buttons">${b.buttons.map(([label, href, primary]) => `<a class="button${primary ? " primary" : ""}" href="${escapeHtml(href)}"${ext(href)}>${escapeHtml(label)}</a>`).join("")}</div>
      <a class="shop-more" href="${b.more[1]}">${escapeHtml(b.more[0])} &rarr;</a>
    </article>`;
  const printCard = (p) => {
    const url = `/printables/${p.slug}/`;
    return `<a class="shop-print" href="${url}">
      <img src="${thumb(p.image)}" alt=""${imageSize(thumb(p.image))} loading="lazy" decoding="async">
      <span class="shop-print-body"><strong>${escapeHtml(p.title)}</strong><span class="shop-price">${escapeHtml(p.priceShort || p.price)} · instant PDF</span></span>
    </a>`;
  };
  return layout({
    title: "Shop: Charcuterie Books & Printables | Charcuterie Lab",
    canonical: "/shop/",
    image: "/images/book-cover.jpg",
    description: `Charcuterie Lab books and printables: 50 Boards Built by Science (ebook ${ebookPrice}, paperback ${paperbackPrice}), the plant-based edition, Around the World in 16 Boards, and printable pairing guides.`,
    head: `  <script type="application/ld+json">${jsonForScript({
      "@context": "https://schema.org", "@type": "ItemList", name: "Charcuterie Lab shop", url: absoluteUrl("/shop/"),
      itemListElement: [...books.map((b) => b.title), ...products.map((p) => p.title)].map((name, i) => ({ "@type": "ListItem", position: i + 1, name }))
    })}</script>`,
    body: `<main class="shop-main">
  <header class="shop-hero">
    <p class="section-kicker">Shop</p>
    <h1>Build better boards</h1>
    <p>Printables and ebooks as instant PDF downloads on Gumroad. Paperbacks on Amazon.</p>
  </header>
  <section class="shop-section" aria-labelledby="shop-printables">
    <h2 id="shop-printables">Printables</h2>
    <p class="shop-sub">Instant PDF downloads. <a href="/printables/">See what's inside each one &rarr;</a></p>
    <div class="shop-prints">
    ${products.map(printCard).join("\n    ")}
    </div>
  </section>
  <section class="shop-section" aria-labelledby="shop-books">
    <h2 id="shop-books">Ebooks and paperbacks</h2>
    <div class="shop-books">
    ${books.map(bookCard).join("\n    ")}
    </div>
  </section>
  <section class="shop-section shop-free" aria-labelledby="shop-free">
    <h2 id="shop-free">Free</h2>
    <div class="shop-free-links">
      <a href="/board-builder/"><strong>Board Builder</strong><span>Shopping list for your guest count</span></a>
      <a href="/boards/"><strong>Board Library</strong><span>Plans for every occasion</span></a>
      <a href="/ingredients/"><strong>Ingredients</strong><span>${INGREDIENT_COUNT} pairing guides</span></a>
    </div>
  </section>
</main>`
  });
}

function productCard(product) {
  const trackedUrl = withTracking(product.url, "home_shop");
  return `<article class="card product">
  <a href="/printables/${product.slug}/"><img src="${thumb(product.image)}" alt=""${imageSize(thumb(product.image))} loading="lazy" decoding="async"></a>
  <h3><a href="/printables/${product.slug}/">${escapeHtml(product.title)}</a></h3>
  <p>${escapeHtml(product.description)}</p>
  <span class="price">${escapeHtml(product.price)}</span>
  <a class="button product-button" href="${trackedUrl}" target="_blank" rel="noopener">Get it on Gumroad</a>
</article>`;
}

// Mid-article promo. The book already leads the page (top banner) and closes
// it (footer), so the middle slot goes to the second priority, the Board
// Builder, instead of a third identical book button.
function postInlinePromo(post) {
  return `<aside class="post-inline-promo" aria-label="Board Builder">
    <p class="eyebrow">Free tool</p>
    <h2>Turn this idea into your own board.</h2>
    <p>Pick the ingredients you like and the Board Builder suggests what pairs with them, then gives you a shopping list, prep steps and a layout for your guest count.</p>
    <a class="button primary" href="/board-builder/?utm_source=charcuterielab&utm_medium=blog&utm_campaign=inline_${post.slug}">Open the Board Builder</a>
  </aside>`;
}

function addInlinePromo(html, post) {
  const promo = postInlinePromo(post);
  if (html.includes("<h2")) {
    return html.replace(/<h2/, `${promo}\n<h2`);
  }
  return `${html}\n${promo}`;
}

// Advertise with us (30 Nov 2026). Quiet on purpose: linked from the footer
// and the About page only, no nav item. Enquiries go through a Netlify form
// (form detection must be on in the Netlify UI; notifications under Forms).
function advertisePage({ posts = 0, ingredients = 0, boards = 0 } = {}) {
  const n = (x) => Number(x).toLocaleString("en-US");
  return layout({
    title: "Advertise with Charcuterie Lab | Newsletter and Site Sponsorships",
    canonical: "/advertise/",
    description: "Sponsor The Lab Report newsletter or a spot on Charcuterie Lab. Placements for cheese, cured meat, wine, cracker, preserve and boardware brands, always labeled.",
    head: breadcrumbSchema([["Home", "/"], ["Advertise", "/advertise/"]]),
    body: `<main class="ebook-page adv-page">
<!--no-offers-->
  <section class="ebook-section">
    <div class="ebook-section-inner">
      <div class="legal-prose">
        <p class="section-kicker">Advertise</p>
        <h1>Advertise with Charcuterie Lab</h1>
        <p>People come here while they are planning a board: deciding what to buy, how much of it, and what goes with what. If your brand makes cheese, cured meat, crackers, preserves, wine, spirits, boards or serving tools, there are a few ways to sit alongside that planning.</p>
        <ul class="adv-facts">
          <li><strong>${n(posts)}</strong> articles</li>
          <li><strong>${n(ingredients)}</strong> ingredient guides</li>
          <li><strong>${n(boards)}</strong> board plans</li>
          <li><strong>Weekly</strong> newsletter</li>
        </ul>
        <p>Current traffic, newsletter subscribers and open rates come with the media kit. Ask below and I'll send it.</p>

        <h2>Ways to work together</h2>
        <div class="adv-options">
          <div class="adv-option">
            <h3>Newsletter sponsor</h3>
            <p>The lead spot in The Lab Report, the weekly email. One sponsor per issue, written in the newsletter's own voice, with your link and an offer if you have one.</p>
          </div>
          <div class="adv-option">
            <h3>Newsletter mention</h3>
            <p>A short text spot further down the issue. A lighter, cheaper way to test the audience.</p>
          </div>
          <div class="adv-option">
            <h3>Site placement</h3>
            <p>A labeled spot on the section that matches what you sell: a cheesemaker on the cheese guides, a winery on the wine pairing pages, a boardmaker on the board ideas.</p>
          </div>
        </div>
        <p>Package deals across the newsletter and site are available, and so are holiday dates. Christmas, New Year's Eve, the Super Bowl, Valentine's Day and Thanksgiving book first.</p>

        <h2>The ground rules</h2>
        <ul class="adv-rules">
          <li>Everything paid is labeled as sponsored, on the site and in the newsletter.</li>
          <li>Rankings, best-buy picks and taste-test verdicts are not for sale. A sponsorship can't buy a spot in a list or change what a review says.</li>
          <li>I only take on products I would put on a board myself, so I may ask for a sample first.</li>
          <li>No pop-ups, autoplay video or ads that cover the page.</li>
        </ul>

        <h2 id="enquire">Get in touch</h2>
        <p>Tell me a little about your brand and what you have in mind. I reply to every enquiry, usually within a few business days.</p>
        <form class="adv-form" name="advertise" method="POST" action="/advertise/thanks/" data-netlify="true" netlify-honeypot="company_url">
          <input type="hidden" name="form-name" value="advertise">
          <p class="adv-hp" aria-hidden="true"><label>Leave this empty <input name="company_url" tabindex="-1" autocomplete="off"></label></p>
          <div class="adv-row">
            <label>Your name<input name="name" type="text" autocomplete="name" required></label>
            <label>Email<input name="email" type="email" autocomplete="email" required></label>
          </div>
          <div class="adv-row">
            <label>Brand or company<input name="company" type="text" autocomplete="organization" required></label>
            <label>Website<input name="website" type="text" inputmode="url" placeholder="example.com"></label>
          </div>
          <fieldset>
            <legend>Interested in</legend>
            <label class="adv-check"><input type="checkbox" name="interest" value="Newsletter sponsor"> Newsletter sponsor</label>
            <label class="adv-check"><input type="checkbox" name="interest" value="Newsletter mention"> Newsletter mention</label>
            <label class="adv-check"><input type="checkbox" name="interest" value="Site placement"> Site placement</label>
            <label class="adv-check"><input type="checkbox" name="interest" value="Not sure yet"> Not sure yet</label>
          </fieldset>
          <label><span>Timing and budget <span class="adv-opt">(optional)</span></span><input name="timing" type="text" placeholder="e.g. December issues, around $500"></label>
          <label>Anything else<textarea name="message" rows="5" placeholder="Your product, who you're trying to reach, any dates that matter"></textarea></label>
          <button class="button primary" type="submit">Send enquiry</button>
          <p class="adv-fine">Your details are used to reply to you and nothing else. <a href="/privacy/">Privacy</a>.</p>
        </form>
      </div>
    </div>
  </section>
</main>`
  });
}

function advertiseThanksPage() {
  return layout({
    title: "Thanks for Getting in Touch | Charcuterie Lab",
    canonical: "/advertise/thanks/",
    description: "Your advertising enquiry reached Charcuterie Lab.",
    head: `  <meta name="robots" content="noindex, follow">`,
    body: `<main class="ebook-page adv-page">
<!--no-offers-->
  <section class="ebook-section">
    <div class="ebook-section-inner">
      <div class="legal-prose">
        <p class="section-kicker">Advertise</p>
        <h1>Thanks, your enquiry is in</h1>
        <p>It reached me, and I'll reply by email, usually within a few business days, with the media kit and current dates.</p>
        <p><a class="button primary" href="/">Back to Charcuterie Lab</a></p>
      </div>
    </div>
  </section>
</main>`
  });
}

function privacyPage() {
  return layout({
    title: "Privacy | Charcuterie Lab",
    canonical: "/privacy/",
    description: "What Charcuterie Lab collects, why, and how to opt out. Analytics, the newsletter, and links to Amazon and Gumroad.",
    head: breadcrumbSchema([["Home", "/"], ["Privacy", "/privacy/"]]),
    body: `<main class="ebook-page">
  <section class="ebook-section">
    <div class="ebook-section-inner">
      <div class="legal-prose">
        <p class="section-kicker">Privacy</p>
        <h1>What this site collects</h1>
        <p>Charcuterie Lab is a food blog run by one person. This page describes, in plain language, what happens to information when you visit.</p>

        <h2>Analytics</h2>
        <p>This site uses Statcounter to count visits and see which pages people read and where they arrived from. It records things like the page you viewed, the time, the site or search that referred you, your browser and device type, your approximate location, and your IP address. It is used to understand which articles are useful — not to identify you personally, and it is never sold or shared.</p>
        <p>Statcounter sets a cookie to tell a returning visit from a new one. You can block it with your browser's cookie settings, with any ad or tracker blocker, or through <a href="https://statcounter.com/about/legal/#optout" target="_blank" rel="noopener">Statcounter's own opt-out</a>. Nothing on this site stops working if you do.</p>
        <p>The site is hosted on Netlify, which keeps its own basic server logs and aggregate traffic counts as part of hosting.</p>

        <h2>The newsletter</h2>
        <p>If you subscribe, your email address goes to beehiiv, which sends the newsletter and records opens and clicks so I can tell which issues were worth reading. Your address is used for the newsletter and nothing else — never sold, never rented, never passed on. Every email has an unsubscribe link, and it works immediately.</p>

        <h2>Links to other places</h2>
        <p>Some links lead to Gumroad, where the ebook and the printables are sold, and to Amazon, where the paperback is sold. Purchases happen entirely on those sites under their own privacy policies and payment handling — no payment details ever reach this site, because there is nothing here to pay for. Links may carry a tracking tag so I can tell which article sent someone; that tag identifies the article, not you.</p>

        <h2 id="affiliate-links">Affiliate links</h2>
        <p>Charcuterie Lab is a participant in the Amazon Services LLC Associates Program, an affiliate advertising program designed to provide a means for sites to earn advertising fees by advertising and linking to Amazon.com. As an Amazon Associate I earn from qualifying purchases. If you click an Amazon link here and buy something, Amazon pays this site a small commission. The price you pay is the same.</p>
        <p>Products are picked from published taste tests, awards and ingredient lists before any link is added, and a commission never changes a ranking. Amazon uses its own cookies to credit the sale; see Amazon's privacy notice for how it handles that.</p>

        <h2>Children</h2>
        <p>This site is meant for adults and is not directed at children under 13.</p>

        <h2>Your choices</h2>
        <p>You can block cookies and trackers in your browser, unsubscribe from the newsletter at any time, or write to me to ask what has been collected about you or to have it deleted. If you are in the EU or UK, GDPR gives you those rights explicitly; I will honor them regardless of where you live.</p>

        <h2>Changes</h2>
        <p>If what the site collects changes, this page changes with it.</p>

        <p><em>Last updated: August 2026.</em></p>
      </div>
    </div>
  </section>
</main>`
  });
}

// About: who writes the site and the books, and how the content is made.
// Kept to facts Chris has confirmed; add personal story lines here.
function aboutPage({ posts = 0, ingredients = 0, boards = 0 } = {}) {
  const person = {
    "@context": "https://schema.org",
    ...authorRef,
    jobTitle: "Author",
    description: "Author of the Charcuterie Lab books and writer of charcuterielab.com. Runs a local charcuterie catering business.",
    worksFor: { "@type": "Organization", name: "Charcuterie Lab", url: siteUrl },
    knowsAbout: ["Charcuterie boards", "Charcuterie catering", "Cheese pairing", "Cured meats", "Entertaining"]
  };
  const page = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About Charcuterie Lab",
    url: absoluteUrl("/about/"),
    mainEntity: { "@id": authorRef["@id"] },
    publisher: { "@type": "Organization", name: "Charcuterie Lab", url: siteUrl }
  };
  const round = (n) => (n >= 100 ? `${Math.floor(n / 10) * 10}+` : String(n));
  return layout({
    title: "About Charcuterie Lab and Jimmy Wilson",
    canonical: "/about/",
    description: `Charcuterie Lab is written by Jimmy Wilson, author of the Charcuterie Lab books. How the boards, amounts and pairings on this site are put together.`,
    head: `  <script type="application/ld+json">${jsonForScript(person)}</script>
  <script type="application/ld+json">${jsonForScript(page)}</script>
${breadcrumbSchema([["Home", "/"], ["About", "/about/"]])}`,
    body: `<main class="ebook-page about-page">
  <section class="ebook-section">
    <div class="ebook-section-inner">
      <div class="legal-prose">
        <p class="section-kicker">About</p>
        <h1>About Charcuterie Lab</h1>
        <p class="about-lede">Charcuterie Lab is about building charcuterie boards on purpose: what to buy, how much of it, the order to put it down in, and why the pairings work. It's written by ${AUTHOR_NAME}, author of the Charcuterie Lab books.</p>

        <h2 id="jimmy-wilson">${AUTHOR_NAME}</h2>
        <blockquote class="about-quote"><p>"I have always had a fondness for charcuterie. I still run my own local charcuterie catering business. Charcuterie Lab was started to dive into all the ingredients, pairings and boards, and take the charcuterie experience to the next level."</p><p class="about-quote-by">${AUTHOR_NAME}</p></blockquote>
        <p>${AUTHOR_NAME} writes this site and the Charcuterie Lab books, alongside running a local charcuterie catering business. Every board he publishes follows the same format: a shopping list with amounts, a build order, and the reason each pairing works, so you can repeat a good board instead of guessing at it.</p>
        <ul class="about-books">
          <li><a href="/ebook/"><strong>${bookTitle}</strong></a>: 50 complete boards, as an ebook and a ${paperbackPrice} paperback.</li>
          <li><a href="${escapeHtml(withTracking(PLANT_BOOK.ebookUrl, "about_plant"))}" target="_blank" rel="noopener"><strong>${escapeHtml(PLANT_BOOK.title)}</strong></a>: 15 plant-based boards.</li>
          <li><a href="/around-the-world/"><strong>${escapeHtml(WORLD_BOOK.title)}</strong></a>: 16 international boards${worldIsLive() ? "" : `, out ${escapeHtml(WORLD_BOOK.launch)}`}.</li>
        </ul>

        <h2>What's on the site</h2>
        <ul>
          <li><a href="/blog/">${round(posts)} articles</a> on pairing science, board ideas and ingredients</li>
          <li><a href="/ingredients/">${round(ingredients)} ingredient guides</a>: what each one is, how much to buy and what it pairs with</li>
          <li><a href="/boards/">${boards} complete boards</a> with shopping lists and build steps</li>
          <li>Free tools: the <a href="/party-planner/">Party Planner</a> for amounts by guest count, the <a href="/board-builder/">Board Builder</a> and the <a href="/pairings/">Pairings Hub</a></li>
        </ul>

        <h2>How the content is made</h2>
        <ul>
          <li><strong>One set of amounts.</strong> Every page uses the same standard: 2 oz each of meat and cheese per guest before a meal, 3 oz when the board is the party food, 4 oz when it's the meal, plus 10% from 20 guests up. The Party Planner, the Board Builder and the articles all agree.</li>
          <li><strong>Food safety from the source.</strong> How long a board can sit out follows <a href="https://ask.fsis.usda.gov/article/What-is-the-2-Hour-Rule-with-leaving-food-out" target="_blank" rel="noopener">USDA guidance</a>: no more than 2 hours, or 1 hour above 90°F.</li>
          <li><strong>Dates you can see.</strong> Articles show when they were published and when they were last updated.</li>
          <li><strong>Our own products only.</strong> Links to books and printables go to Charcuterie Lab's own titles on Gumroad and Amazon.</li>
        </ul>

        <h2>Get in touch</h2>
        <p>Spotted a mistake, or have a board you want worked out? Reply to any issue of the Lab Report newsletter and it reaches ${AUTHOR_NAME}. Brands interested in sponsoring the newsletter or the site can <a href="/advertise/">get in touch here</a>.</p>
      </div>
    </div>
  </section>
${newsletterPanel("about-email", "about")}
</main>`
  });
}

// Blog hub by topic (3 Nov 2026), upgraded 8 Nov 2026:
// - a compact top (search with its button inline, topic chips in one swipe row)
// - the search box filters every card on the page as you type
// - "This week" picks for the next holiday (chosen on the visitor's clock)
// - "Most read this week" from Search Console (src/data/blog-popular.json)
// - topic rows lead with posts not already shown above (no repeats)
// - an "Around the world" row (international posts + the World book's boards)
// - topic, New and Updated labels on the cards
// - the Buying guides row leads with seasonal and most-read guides, and has
//   category buttons into the Best Buys finder
// Every post sits in exactly one topic row; the rules below go in order and
// the first match wins.
const BLOG_START = ["start-here", "how-much-charcuterie-per-person", "charcuterie-board-ideas"];
const BLOG_PILLARS = [
  ["buying", "Buying guides", "The best brand of everything, ranked, plus what to buy at Costco, Trader Joe's and Aldi.", /^best-|reviewed|holiday-charcuterie-items|costco-holiday|price-index|charcuterie-books|^costco-charcuterie|^trader-joes-charcuterie|gift-basket|supplies|slicer|accessories|knife-set/],
  ["holidays", "Holidays and seasons", "Thanksgiving to New Year's, game day, Valentine's and every season in between.", /thanksgiving|christmas|halloween|jack-o|new-years|easter|valentine|friendsgiving|noche-buena|holiday|^fall-|^winter-|^summer-|^spring-|hot-cocoa|advent|beaujolais/],
  ["pairing", "Pairing science", "Why some bites work: wine, beer and whiskey, salt and sweet, acid and fat.", /pair|wine|beer|whiskey|acid-rule|salt-sweet|color-and-flavor|contrast|what-to-serve|charcuterie-chart|bubbles-cut-fat|umami-cheese|cheese-rind-types|how-to-taste-cheese/],
  ["building", "Building a board", "How much to buy, what goes on it, how to cut, arrange, store and carry it.", /^how-|^start-here|glossary|substitutions|whats-in-season|etiquette|mistakes|sizes|presentation|build-sequence|storage|can-you|pregnan|business|captions|pronounce|what-is|leftover|difficult|unhealthy|cost|before-and-after|beginners|night-before|temperature|what-goes-on|what-bread|large-group|which-charcuterie|-vs-cheese-board|grazing-board-vs|smorgasbord-vs|how-many|appetizer|condiments|crackers|dips|-fruit$|-nuts$|-olives$|-chocolate$|safe-during|freeze/],
  ["ingredients", "Ingredient deep dives", "One ingredient at a time, plus the head-to-heads: brie vs camembert, salami vs pepperoni.", /-vs-|deep-dive|types-of|tier-list|mild-to-strong|never-tried|unique-charcuterie-ingredients|aging-caves|crystal/],
  ["ideas", "Board ideas and recipes", "Boards, trays, cups, skewers and grazing tables to copy, from $20 to showstopper.", /board|tray|platter|cups|skewers|grazing|jarcuterie|lunchables|fondue-dippers|snackle|salad|river|rose|course|cheese-ball|baked-brie|butter|-recipe$/]
];
const BLOG_SHORT = { buying: "Buying guide", holidays: "Holidays", pairing: "Pairing", building: "How-to", ingredients: "Ingredients", ideas: "Board idea" };
const BLOG_WORLD = /noche-buena|smorgasbord|halal|nduja|jamon-iberico|mezze|meze|tapas|antipasto|international|around-the-world|world-|-world|cheese-advent-calendar-australia/;
// Seasonal lead for the buying row. Until 14 Dec 2026 this was a single
// hard-coded Christmas list with nothing to rotate it, so on 1 January the
// blog still opened with panettone and eggnog. Windows match SEASONS in
// best-buys.mjs. Resolved at build time, so a month boundary needs a deploy
// to show - the site rebuilds on every push, which is most days.
const BLOG_SEASONAL_BY_MONTH = [
  { m: [11, 12], s: ["best-frozen-appetizers", "best-mulled-wine", "best-shrimp-cocktail", "best-panettone", "best-eggnog", "best-cranberry-sauce", "best-champagne-under-30", "best-store-bought-christmas-cookies", "best-charcuterie-gift-boxes", "best-hot-cocoa-mix", "costco-holiday-charcuterie", "trader-joes-holiday-charcuterie-items", "aldi-holiday-charcuterie-items", "best-sparkling-cider", "best-stilton"] },
  { m: [1, 2], s: ["best-frozen-chicken-wings", "best-store-bought-dips", "best-buffalo-chicken-dip", "best-queso", "best-salsa", "best-tortilla-chips", "best-frozen-meatballs", "best-guacamole", "best-chocolate-truffles", "best-chocolate-covered-strawberries", "best-dark-chocolate", "best-prosecco", "best-rose-under-20", "best-non-alcoholic-beer", "best-kombucha"] },
  { m: [3, 4, 5], s: ["best-goat-cheese-brands", "best-prosciutto-brands", "best-strawberry-jam", "best-sparkling-cider", "best-burrata", "best-fresh-mozzarella", "best-marinated-artichoke-hearts", "best-green-olives", "best-halloumi", "best-pesto"] },
  { m: [6, 7, 8], s: ["best-soft-coolers", "best-picnic-baskets", "best-kettle-chips", "best-summer-sausage", "best-marcona-almonds", "best-smoked-almonds", "best-rose-under-20", "best-fresh-mozzarella", "best-green-olives", "best-pita-chips"] },
  { m: [9, 10], s: ["best-beef-jerky", "best-meat-sticks", "best-pretzels-for-charcuterie", "best-cheddar-brands", "best-summer-sausage", "best-smoked-almonds", "best-pork-rinds", "best-kettle-chips", "best-ranch-dip", "best-mixed-nuts"] }
];
const BLOG_SEASONAL_BUYING = (BLOG_SEASONAL_BY_MONTH.find((x) => x.m.includes(new Date().getMonth() + 1)) || { s: [] }).s;
function blogPillarOf(slug) {
  const hit = BLOG_PILLARS.find(([, , , re]) => re.test(slug));
  return hit ? hit[0] : "ingredients";
}
const daysSince = (d) => (d ? (Date.now() - new Date(`${String(d).slice(0, 10)}T00:00:00Z`).getTime()) / 864e5 : 9999);

function blogCard(post, { label = true } = {}) {
  const k = blogPillarOf(post.slug);
  const fresh = daysSince(post.date) <= 7 ? `<span class="bp-badge is-new">New</span>` : post.updated && post.updated !== post.date && daysSince(post.updated) <= 14 ? `<span class="bp-badge">Updated</span>` : "";
  const q = `${post.title} ${metaDescription(post)} ${BLOG_SHORT[k]}`.toLowerCase();
  return `<article class="card" data-q="${escapeHtml(q)}">
  <a href="/blog/${post.slug}/" tabindex="-1" aria-hidden="true"><img class="blog-preview-image" src="${thumb(post.image)}" alt=""${imageSize(thumb(post.image))} loading="lazy" decoding="async"></a>
  ${label || fresh ? `<p class="bp-labels">${label ? `<span class="bp-topic">${BLOG_SHORT[k]}</span>` : ""}${fresh}</p>` : ""}
  <h3><a href="/blog/${post.slug}/">${escapeHtml(post.title)}</a></h3>
  <p>${escapeHtml(clampText(metaDescription(post), 155))}</p>
</article>`;
}

const BLOG_FILTER_JS = `(function(){var q=document.getElementById("blog-q"),main=document.querySelector(".bp-main");if(!q||!main)return;var st=document.getElementById("bp-status");function run(){var v=q.value.trim().toLowerCase(),n=0;main.classList.toggle("bp-searching",!!v);document.querySelectorAll(".bp-topic-row").forEach(function(r){var k=0;r.querySelectorAll(".card").forEach(function(c){var ok=!v||v.split(/\\s+/).every(function(w){return c.dataset.q.indexOf(w)>=0});c.hidden=!ok;if(ok)k++});r.hidden=!!v&&k===0;n+=v?k:0});if(st){if(v){st.hidden=false;st.querySelector("b").textContent=n+(n===1?" article":" articles");var a=st.querySelector("a");a.href="/search/?q="+encodeURIComponent(q.value.trim());}else st.hidden=true}}q.addEventListener("input",run);document.querySelectorAll(".bp-more").forEach(function(b){b.addEventListener("click",function(){var g=document.getElementById(b.dataset.bp);if(g)g.classList.remove("bp-capped");b.parentNode.hidden=true})})})();`;

function blogPage(posts, { boards = [], holidays = [] } = {}) {
  const sorted = [...posts].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const start = BLOG_START.map((s) => bySlug.get(s)).filter(Boolean);
  const newest = sorted.slice(0, 6);
  let popular = [];
  let popWeek = "";
  let popAll = [];
  try {
    const pj = JSON.parse(readFileSync(join(root, "src", "data", "blog-popular.json"), "utf8"));
    popWeek = pj.week || "";
    popAll = pj.slugs || [];
    popular = popAll.map((s) => bySlug.get(s)).filter((p) => p && !newest.includes(p) && !start.includes(p)).slice(0, 6);
  } catch {}
  const shown = new Set([...start, ...newest, ...popular].map((p) => p.slug));
  const lead = (list, first = []) => {
    const pri = first.map((s) => list.find((p) => p.slug === s)).filter((p) => p && !shown.has(p.slug));
    const rest = list.filter((p) => !pri.includes(p));
    return [...pri, ...rest.filter((p) => !shown.has(p.slug)), ...rest.filter((p) => shown.has(p.slug))];
  };
  const order = ["holidays", "ideas", "building", "pairing", "ingredients", "buying"];
  const rows = order.map((k) => BLOG_PILLARS.find((x) => x[0] === k)).map(([key, name, sub]) => {
    const list = sorted.filter((p) => blogPillarOf(p.slug) === key);
    return { key, name, sub, list: key === "buying" ? lead(list, [...BLOG_SEASONAL_BUYING, ...popAll]) : lead(list) };
  }).filter((r) => r.list.length);
  const grid = (list, id, cap, opts) => `<div class="grid three blog-preview-grid archive-grid bp-grid${list.length > cap ? " bp-capped" : ""}" id="${id}">
        ${list.map((post) => blogCard(post, opts)).join("\n        ")}
      </div>`;
  const BB_CATS = [["cheese", "Cheese"], ["meat", "Cured meat"], ["crackers", "Crackers"], ["spreads", "Spreads and dips"], ["sweets", "Sweets"], ["drinks", "Drinks"], ["gifts", "Gifts and gear"], ["stores", "By store"]];
  const row = (r) => `<section class="section bp-row bp-topic-row" id="topic-${r.key}" aria-labelledby="bp-h-${r.key}">
    <div class="section-inner">
      <div class="bp-head"><h2 id="bp-h-${r.key}">${escapeHtml(r.name)}</h2><span>${r.list.length} articles</span></div>
      <p class="bp-sub">${escapeHtml(r.sub)}</p>
      ${r.key === "buying" ? `<nav class="bp-chips bp-cat-chips" aria-label="Buying guides by category">${BB_CATS.map(([c, l]) => `<a href="/blog/best-charcuterie-brands/?c=${c}#finder">${l}</a>`).join("")}</nav>` : ""}
      ${grid(r.list, `bp-${r.key}`, 6, { label: false })}
      ${r.list.length > 6 ? `<p class="bp-more-wrap"><button type="button" class="bp-more" data-bp="bp-${r.key}">Show all ${r.list.length}</button>${r.key === "buying" ? ` <a class="text-link" href="/blog/best-charcuterie-brands/">All buying guides, by category &rarr;</a>` : ""}</p>` : ""}
    </div>
  </section>`;
  // Around the world: international posts plus the World book's board plans.
  const worldPosts = sorted.filter((p) => BLOG_WORLD.test(p.slug));
  const worldBoards = boards.filter((b) => b.book === "world").slice(0, 8);
  const world = worldPosts.length + worldBoards.length >= 4 ? `<section class="section bp-row bp-extra" id="topic-world" aria-labelledby="bp-h-world">
    <div class="section-inner">
      <div class="bp-head"><h2 id="bp-h-world">Around the world</h2><span>${worldPosts.length} articles · ${boards.filter((b) => b.book === "world").length} board plans</span></div>
      <p class="bp-sub">Boards and traditions from other places: Noche Buena, smorgasbord, mezze, Korean BBQ, Bavarian and more.</p>
      <ul class="hx-tiles bp-world">${[...worldPosts.map((p) => `<li><a href="/blog/${p.slug}/"><img src="${escapeHtml(thumb(p.image, "s"))}" alt=""${imageSize(thumb(p.image, "s"))} loading="lazy" decoding="async"><span class="hx-k">Article</span><strong>${escapeHtml(p.title.replace(/:.*$/, ""))}</strong></a></li>`), ...worldBoards.map((b) => `<li><a href="/boards/${b.slug}/"><img src="${escapeHtml(thumb(b.image, "s"))}" alt=""${imageSize(thumb(b.image, "s"))} loading="lazy" decoding="async"><span class="hx-k">Board plan</span><strong>${escapeHtml(b.h1 || b.title)}</strong></a></li>`)].join("")}</ul>
      <p class="bp-more-wrap"><a class="text-link" href="/boards/around-the-world/">All international board plans &rarr;</a></p>
    </div>
  </section>` : "";
  // This week: one strip per holiday with posts; the visitor's clock shows the
  // next one within 45 days.
  const today = new Date().toISOString().slice(0, 10);
  const weekStrips = holidays.map((hol) => {
    const picks = [...(hol.blog || []), ...(hol.read || [])].map((s) => bySlug.get(s)).filter(Boolean).filter((p, i, a) => a.indexOf(p) === i).slice(0, 5);
    if (!picks.length || !hol.dates) return "";
    const next = hol.dates.find((d) => d >= today) || hol.dates[hol.dates.length - 1];
    return `<div class="bp-week" data-d="${next}" data-name="${escapeHtml(hol.name)}" hidden>
        <div class="bp-head"><h2>This week: ${escapeHtml(hol.name)}</h2><span class="bp-week-in"></span></div>
        <ul class="hx-tiles"><li><a href="/holidays/${hol.slug}/"><img src="${escapeHtml(thumb(hol.image, "s"))}" alt=""${imageSize(thumb(hol.image, "s"))} loading="lazy" decoding="async"><span class="hx-k">Holiday plan</span><strong>${escapeHtml(hol.h1 || hol.name)}</strong></a></li>${picks.map((p) => `<li><a href="/blog/${p.slug}/"><img src="${escapeHtml(thumb(p.image, "s"))}" alt=""${imageSize(thumb(p.image, "s"))} loading="lazy" decoding="async"><span class="hx-k">${BLOG_SHORT[blogPillarOf(p.slug)]}</span><strong>${escapeHtml(p.title.replace(/:.*$/, ""))}</strong></a></li>`).join("")}</ul>
      </div>`;
  }).filter(Boolean).join("\n      ");
  const firstTwo = rows.slice(0, 2).map(row).join("\n");
  const rest = rows.slice(2).map(row).join("\n");
  return layout({
    title: "Charcuterie Articles by Topic | Charcuterie Lab",
    canonical: "/blog/",
    // The hub had no JSON-LD at all: 935 impressions at position 5.8 and zero
    // clicks (14 Nov 2026). It is a directory of topics, so that is what it says.
    head: [
      breadcrumbSchema([["Home", "/"], ["Articles", "/blog/"]]),
      collectionSchema(
        "/blog/",
        "Charcuterie articles by topic",
        `${posts.length} articles on building, pairing and buying for a charcuterie board.`,
        // Anchors on this page, not ?cat= URLs: those query-string variants are
        // already sitting in Google's "crawled - currently not indexed" list.
        rows.map((r) => [r.name, `/blog/#topic-${r.key}`])
      )
    ].join("\n"),
    description: `Every Charcuterie Lab article by topic: ${rows.map((r) => r.name.toLowerCase()).join(", ")}. ${posts.length} articles on building, pairing and buying for a charcuterie board.`,
    body: `<main class="archive-main bp-main">
  <section class="archive-hero">
    <div class="archive-hero-inner">
      <p class="section-kicker">The Lab Report</p>
      <h1>Charcuterie articles, by topic</h1>
      <p>${posts.length} articles on building, pairing and buying for a board. Pick a topic, or start typing to filter.</p>
      <form class="search-form search-inline bp-search" role="search" action="/search/" method="get">
        <label class="sr-only" for="blog-q">Filter articles</label>
        <input id="blog-q" name="q" type="search" placeholder="Type to filter: brie, Thanksgiving, wine..." autocomplete="off">
        <button class="button primary" type="submit">Search</button>
      </form>
      <nav class="bp-chips bp-topic-chips" aria-label="Topics">${rows.map((r) => `<a href="#topic-${r.key}">${escapeHtml(r.name)} <span>${r.list.length}</span></a>`).join("")}${world ? `<a href="#topic-world">Around the world</a>` : ""}</nav>
    </div>
  </section>
  <p class="bp-status section-inner" id="bp-status" aria-live="polite" hidden><b></b> match. <a href="/search/">Search the whole site (boards, ingredients, pairings) &rarr;</a></p>
  ${weekStrips ? `<section class="section bp-row bp-extra bp-week-wrap" aria-label="This week">
    <div class="section-inner">
      ${weekStrips}
    </div>
    <script>(function(){var t=new Date();t.setHours(0,0,0,0);var best=null,bn=1e9;document.querySelectorAll(".bp-week").forEach(function(w){var n=Math.round((new Date(w.dataset.d+"T00:00:00")-t)/864e5);if(n>=0&&n<=45&&n<bn){best=w;bn=n}});if(!best){var s=document.querySelector(".bp-week-wrap");if(s)s.hidden=true;return}best.hidden=false;best.querySelector(".bp-week-in").textContent=bn===0?"Today":bn===1?"Tomorrow":bn+" days to go"})();</script>
  </section>` : ""}
  ${start.length ? `<section class="section bp-row bp-start bp-extra" aria-labelledby="bp-h-start">
    <div class="section-inner">
      <div class="bp-head"><h2 id="bp-h-start">New here? Start with these</h2></div>
      <div class="grid three blog-preview-grid archive-grid bp-grid bp-start-grid">
        ${start.map((post) => blogCard(post)).join("\n        ")}
      </div>
    </div>
  </section>` : ""}
  <section class="section bp-row bp-extra" id="topic-new" aria-labelledby="bp-h-new">
    <div class="section-inner">
      <div class="bp-head"><h2 id="bp-h-new">Newest</h2><span>A new article most days</span></div>
      ${grid(newest, "bp-new", 6)}
    </div>
  </section>
  ${popular.length ? `<section class="section bp-row bp-extra" id="topic-popular" aria-labelledby="bp-h-pop">
    <div class="section-inner">
      <div class="bp-head"><h2 id="bp-h-pop">Most read this week</h2><span>${escapeHtml(popWeek ? `From Google searches, ${popWeek}` : "From Google searches")}</span></div>
      ${grid(popular, "bp-pop", 6)}
    </div>
  </section>` : ""}
${firstTwo}
${world}
  ${bookBar("blog_index_top")}
${rest}
  <script>${BLOG_FILTER_JS}</script>
${labNext("blog_index")}
</main>`
  });
}

// "Pair it, plate it": every post links to the Pairings Hub pages and board
// plans that fit what it talks about (pairings.mjs postPairingLinks, and
// boardsForPost below). Before this, 92% of posts linked to no pairing page
// and 90% to no board.
const BOARD_STOP = new Set(["charcuterie", "board", "boards", "the", "a", "an", "and", "for", "of", "with", "ideas", "idea", "plan", "how", "to", "what", "your", "best", "easy", "make", "guide", "on", "in", "s", "cheese", "meat"]);
const tokens = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !BOARD_STOP.has(w));

function postMentionCounts(post, index) {
  const counts = new Map();
  if (!index) return counts;
  const text = String(post.html || "").replace(/<[^>]+>/g, " ");
  index.re.lastIndex = 0;
  for (const m of text.matchAll(index.re)) {
    const slug = index.bySlug.get(m[0].toLowerCase());
    if (slug) counts.set(slug, (counts.get(slug) || 0) + 1);
  }
  return counts;
}

// Words a post title might use for each board's occasion, beyond the words
// already in the board's own name.
const BOARD_TOPICS = {
  "classic-american-starter-board": "beginner easy simple first basic starter classic american",
  "holiday-entertaining-board": "holiday holidays christmas winter festive december entertaining",
  "game-day-charcuterie-board": "game football super bowl tailgate tailgating sports",
  "25-dollar-budget-charcuterie-board": "budget cheap affordable under dollar save money",
  "luxury-charcuterie-board": "luxury expensive fancy premium splurge upscale",
  "thanksgiving-charcuterie-board": "thanksgiving friendsgiving turkey november",
  "new-years-eve-charcuterie-board": "new year years eve nye champagne",
  "fall-harvest-charcuterie-board": "fall autumn harvest pumpkin apple october halloween",
  "office-party-charcuterie-board": "office work large group crowd corporate party",
  "cocktail-party-charcuterie-board": "cocktail cocktails party appetizer",
  "plant-based-fall-harvest-board": "vegan vegetarian plant based dairy free",
  "plant-based-holiday-board": "vegan vegetarian plant based dairy free",
  "german-bavarian-charcuterie-board": "german bavarian oktoberfest pretzel beer",
  "british-ploughmans-board": "british english ploughman ploughmans pub",
  "swiss-alpine-charcuterie-board": "swiss alpine alps fondue raclette",
  "portuguese-petiscos-board": "portuguese portugal",
  "eastern-european-deli-board": "eastern european polish deli",
  "turkish-meze-board": "turkish meze mezze middle eastern",
  "moroccan-charcuterie-board": "moroccan morocco north african",
  "indian-charcuterie-board": "indian india",
  "thai-charcuterie-board": "thai thailand",
  "vietnamese-charcuterie-board": "vietnamese vietnam",
  "dim-sum-charcuterie-board": "dim sum chinese",
  "korean-bbq-charcuterie-board": "korean korea bbq",
  "brazilian-churrasco-board": "brazilian brazil churrasco",
  "argentine-asado-board": "argentine argentina asado",
  "peruvian-charcuterie-board": "peruvian peru",
  "caribbean-charcuterie-board": "caribbean tropical island"
};
const SEASONAL = /holiday|thanksgiving|new-years|fall|plant-based/;

// Board plans that fit a post: its title naming the board's occasion counts
// most, then shared ingredients (scaled by board size so the 24-item boards
// don't win every post). Occasion boards need a topic match or a strong
// overlap. `used` spreads links across all boards instead of the same two.
function boardsForPost(post, boards, mentions, exclude, used, max = 2) {
  const words = new Set(tokens(`${post.title} ${post.slug}`));
  const picked = boards
    .filter((b) => b !== exclude)
    .map((b) => {
      const topic = new Set(tokens(`${b.slug} ${b.h1} ${BOARD_TOPICS[b.slug] || ""}`).filter((w) => words.has(w))).size;
      const items = boardSlugsFor(b);
      const shared = items.filter((s) => mentions.has(s)).length;
      let fit = items.length ? shared / Math.sqrt(items.length) : 0;
      if (!topic && (SEASONAL.test(b.slug) || b.category === "around-the-world")) fit *= 0.5;
      const spread = 1 / (1 + (used.get(b.slug) || 0) / 12);
      return { b, score: topic * 10 + fit * spread };
    })
    .filter((x) => x.score > 0.25)
    .sort((a, b) => b.score - a.score || a.b.slug.localeCompare(b.b.slug))
    .slice(0, max)
    .map((x) => x.b);
  // No clear fit: the least-linked everyday board, so every post offers a plan.
  if (!picked.length) {
    const everyday = boards.filter((b) => b !== exclude && /classic-budget-luxury|occasions-parties/.test(b.category));
    everyday.sort((a, b) => (used.get(a.slug) || 0) - (used.get(b.slug) || 0) || a.slug.localeCompare(b.slug));
    if (everyday[0]) picked.push(everyday[0]);
  }
  picked.forEach((b) => used.set(b.slug, (used.get(b.slug) || 0) + 1));
  return picked;
}

function pairAndPlate(pairLinks, boardLinks) {
  if (!pairLinks.length && !boardLinks.length) return "";
  const tile = (href, img, kicker, label, sub = "") => `<a class="pp-tile" href="${href}">
        ${img ? `<img src="${escapeHtml(thumb(img, "s"))}" alt="" width="72" height="54" loading="lazy" decoding="async">` : `<span class="pp-tile-art" aria-hidden="true"></span>`}
        <span><small>${escapeHtml(kicker)}</small><strong>${escapeHtml(label)}</strong>${sub ? `<em>${escapeHtml(sub)}</em>` : ""}</span>
      </a>`;
  const col = (title, more, items) => items.length ? `<div class="pp-col">
      <h3>${title}</h3>
      ${items.join("\n      ")}
      ${more}
    </div>` : "";
  return `<aside class="pair-plate" aria-label="Pairings and board plans">
    <p class="eyebrow">Pair it, plate it</p>
    <h2>What to pour and what to build</h2>
    <div class="pp-grid">
    ${col("Pairings", `<a class="pp-more" href="/pairings/">All pairings &rarr;</a>`, pairLinks.map((x) => tile(x.url, x.image, x.kicker, x.label)))}
    ${col("Board plans", `<a class="pp-more" href="/boards/">All board plans &rarr;</a>`, boardLinks.map((b) => tile(`/boards/${b.slug}/`, b.image, "Board plan", b.h1, [b.serves && `Serves ${b.serves}`, b.cost].filter(Boolean).join(" · "))))}
    </div>
  </aside>`;
}

function relatedReading(relatedPosts) {
  if (!relatedPosts.length) return "";

  return `<aside class="related-reading" aria-label="Related reading">
    <p class="eyebrow">Related Reading</p>
    <h2>Keep building the board</h2>
    <div class="related-grid">
      ${relatedPosts.map((related) => `<a class="related-card" href="/blog/${related.slug}/">
        <img src="${escapeHtml(thumb(related.image, "s"))}"${thumb(related.image, "s") !== related.image ? ` srcset="${thumb(related.image, "s")} 240w, ${thumb(related.image, "m")} 640w" sizes="(max-width: 560px) calc(100vw - 64px), 116px"` : ""} alt=""${imageSize(thumb(related.image, "s"))} loading="lazy" decoding="async">
        <span>${escapeHtml(related.title)}</span>
        <strong>Read next</strong>
      </a>`).join("\n")}
    </div>
  </aside>`;
}

// "In this article" list for long posts. Gives every article H2 an id (the
// funnel boxes are <aside>s and are skipped) and inserts a jump list after
// the quick answer. Only for posts with 4+ sections and 900+ words.
function addTableOfContents(html, words) {
  const items = [];
  const used = new Set();
  let asideDepth = 0;
  const parts = html.split(/(<\/?aside\b[^>]*>|<h2\b[^>]*>[\s\S]*?<\/h2>)/i);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (/^<aside\b/i.test(p)) { asideDepth += 1; continue; }
    if (/^<\/aside>/i.test(p)) { asideDepth = Math.max(0, asideDepth - 1); continue; }
    const m = p.match(/^<h2\b([^>]*)>([\s\S]*?)<\/h2>$/i);
    if (!m || asideDepth > 0) continue;
    const text = m[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (!text || /^(related reading|faq|frequently asked questions)$/i.test(text)) continue;
    // Keep an id the heading already has, so the list's links match it.
    const own = m[1].match(/\bid="([^"]+)"/);
    let id = own ? own[1] : slugify(text).slice(0, 60) || `section-${items.length + 1}`;
    while (!own && used.has(id)) id += "-2";
    used.add(id);
    parts[i] = /\bid=/.test(m[1]) ? p : `<h2 id="${id}"${m[1]}>${m[2]}</h2>`;
    items.push([id, text]);
  }
  const out = parts.join("");
  // Pages in the scannable format bring their own jump links (sk-jump).
  if (items.length < 4 || words < 900 || out.includes('class="sk-jump"')) return out;
  const nav = `<nav class="post-toc" aria-label="In this article">
  <details open><summary>In this article <span>${items.length} sections</span></summary>
  <ol>${items.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join("")}</ol>
  </details>
</nav><script>try{if(matchMedia("(max-width: 820px)").matches){var t=document.currentScript.previousElementSibling.querySelector("details");if(t)t.open=false}}catch(e){}</script>`;
  // After the quick answer if there is one, otherwise before the first section.
  const qa = out.match(/<blockquote>[\s\S]*?(Quick Answer|short answer)[\s\S]*?<\/blockquote>/i);
  if (qa && qa.index < out.search(/<h2\b/i)) return out.slice(0, qa.index + qa[0].length) + nav + out.slice(qa.index + qa[0].length);
  const h = out.search(/<h2\b/i);
  return h >= 0 ? out.slice(0, h) + nav + out.slice(h) : out;
}

function demoteBodyHeadings(html, title) {
  const plain = (v) => String(v).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  let out = html.replace(/^\s*<h1[^>]*>([\s\S]*?)<\/h1>\s*/i, (match, inner) =>
    plain(inner) === plain(title) ? "" : match
  );
  return out.replace(/<(\/?)h1\b([^>]*)>/gi, "<$1h2$2>");
}

// Set once per build, in build(): the book's 50 boards, the funnel blocks and
// the printables catalog (scripts/funnel.mjs).
let BOOK_BOARDS = new Map();
let FUNNEL = null;
let PRINTABLES = null;
// Gumroad-first offers (scripts/offers.mjs): set in build(), injected into every page after it.
let OFFERS = null;
let OFFER_CTX = () => ({});
// Brand guide slug -> "Put the winners to work" block (set in build()).
let BEST_NEXT = new Map();
let HOME_BEST = "";
let BEST_COUNT = 0;

// Blog post body: the matched book card goes after the first section (the
// reader gets the answer first), the Board Builder promo moves to the middle,
// and the matched printable sits before the questions at the end.
function funnelPostBody(html, post, bookBoard) {
  const parts = html.split(/(?=<h2)/);
  const card = FUNNEL.bookCard(bookBoard, `post_card_${post.slug}`);
  // Middle slot: the free Cheat Sheet for an email. The Board Builder is still
  // offered in the "Lab next" block at the end of every post.
  const promo = FUNNEL.leadBox("post-lead", `cheat_post_${post.slug}`);
  const print = PRINTABLES.card(printableFor({ kind: "post", slug: post.slug, title: post.title }), `post_print_${post.slug}`);
  // parts[0] = intro, parts[1] = first section
  if (parts.length >= 3) parts.splice(2, 0, card);
  else parts.push(card);
  const h2s = parts.map((x, i) => (x.startsWith("<h2") ? i : -1)).filter((i) => i >= 0);
  if (h2s.length >= 4) parts.splice(h2s[3], 0, promo);
  else parts.push(promo);
  const faqIdx = parts.findIndex((x) => /^<h2[^>]*>\s*(common questions|faq|frequently asked|questions)/i.test(x));
  // Headings get their ids later (addTableOfContents), so match on the slug of the heading text.
  const afterIdx = post.printAfter ? parts.findIndex((x) => { const m = x.match(/^<h2\b[^>]*>([\s\S]*?)<\/h2>/i); return !!m && slugify(m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()).slice(0, 60) === post.printAfter; }) : -1;
  if (afterIdx > 0) parts.splice(afterIdx + 1, 0, print);
  else if (faqIdx > 0) parts.splice(faqIdx, 0, print);
  else parts.push(print);
  return parts.join("");
}

// Best buys (2 Nov 2026): hub, finder and guide helpers live in best-buys.mjs.
let BEST_CARDS = [];
const BEST_H = { escapeHtml: (x) => escapeHtml(x), thumb: (src, size) => thumb(src, size), jsonForScript: (x) => jsonForScript(x) };

function postPage(post, relatedPosts = [], autolinkIndex = [], board = null, holiday = null, pairPlate = "") {
  const date = new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${post.date}T00:00:00Z`));

  // The hero already prints the title as the page's H1. Markdown posts open
  // with "# Title" too, which put two H1s on 102 pages - visible to readers,
  // not just to crawlers. Drop a leading H1 that repeats the title, and demote
  // any others (50-charcuterie-board-ideas used H1 for all eleven sections).
  const bookBoard = bookBoardFor(post, BOOK_BOARDS, board);
  const postHtml = addTableOfContents(demoteBodyHeadings(
    funnelPostBody(autolinkIngredients(post.html + visibleFaqHtml(post), autolinkIndex, post.slug), post, bookBoard),
    post.title
  ), String(post.body || "").split(/\s+/).length);

  const description = metaDescription(post);
  const bc = bestCrumb(post.slug, BEST_CARDS);
  const crumbHtml = bc
    ? `<a href="/blog/best-charcuterie-brands/">Best buys</a> <span aria-hidden="true">/</span> <a href="/blog/best-charcuterie-brands/?c=${bc.cat}#finder">${escapeHtml(bc.label)}</a> <span aria-hidden="true">/</span> ${escapeHtml(bc.name)}`
    : post.slug === "best-charcuterie-brands" ? `<a href="/blog/">Blog</a> <span aria-hidden="true">/</span> Best buys` : `<a href="/blog/">Blog</a> <span aria-hidden="true">/</span> ${escapeHtml(post.title)}`;
  const crumbs = bc ? [["Home", "/"], ["Best buys", "/blog/best-charcuterie-brands/"], [post.title, `/blog/${post.slug}/`]] : [["Home", "/"], ["Blog", "/blog/"], [post.title, `/blog/${post.slug}/`]];
  // Buying-guides hub: the finder comes before the table of contents.
  let bodyHtml = postHtml;
  {
    const toc = bodyHtml.match(/<nav class="post-toc"[\s\S]*?<\/nav><script>[\s\S]*?<\/script>/);
    const fd = bodyHtml.indexOf('<section class="best-finder"');
    if (toc && post.slug === "best-charcuterie-brands") bodyHtml = bodyHtml.replace(toc[0], "");
    else if (toc && fd > toc.index) {
      bodyHtml = bodyHtml.replace(toc[0], "");
      const fe = bodyHtml.indexOf("</section>", bodyHtml.indexOf('<section class="best-finder"')) + 10;
      bodyHtml = bodyHtml.slice(0, fe) + toc[0] + bodyHtml.slice(fe);
    }
  }

  return layout({
    title: pageTitle(post.seoTitle || post.title),
    description,
    canonical: `/blog/${post.slug}/`,
    image: post.image,
    type: "article",
    published: post.date,
    modified: post.updated || post.date,
    head: `${articleSchema(post, description)}\n${faqSchema(post)}\n${recipeSchema(post, description)}\n${breadcrumbSchema(crumbs)}`,
    body: `<main class="post-main">
  <section class="post-hero">
    <div class="post-hero-inner">
      <p class="ing-crumb post-crumb">${crumbHtml}</p>
      <p class="post-date">${date} · ${byline()}${post.updated && post.updated !== post.date ? ` · Updated ${new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${post.updated}T00:00:00Z`))}` : ""}</p>
      <h1>${escapeHtml(post.title)}</h1>
    </div>
    ${heroImg(post.image, escapeHtml(post.title), "post-image")}
  </section>
  <!--offer-top-->
  <article class="post-body">
    ${bodyHtml}
  </article>
  ${holiday ? `<a class="bl-banner hol-post-link" href="/holidays/${holiday.slug}/"><span class="bl-banner-k">Planning ${escapeHtml(holiday.name)}?</span> <strong>See the ${escapeHtml(holiday.name)} hub</strong> <span>board ideas, shapes, a countdown plan and how much to buy &rarr;</span></a>` : ""}
  ${BEST_NEXT.get(post.slug) || ""}
  ${board ? `<aside class="post-cta bl-post-link"><p>Want to build it? See the ${escapeHtml(board.h1)}: how much to buy for your group, where everything goes and the build steps, free.</p><a class="button primary post-cta-button" href="/boards/${board.slug}/">See the board</a></aside>` : ""}
  ${pairPlate}
  ${relatedReading(relatedPosts)}
  ${labNext(`footer_${post.slug}`)}
  ${newsletterPanel("post-email", `blog_${post.slug}`)}
  ${FUNNEL.stickyBar(`sticky_${post.slug}`, bookBoard)}
</main>`
  });
}

function sitemap(posts, ingredients = [], boards = [], holidays = [], extra = []) {
  const ingredientCategories = CATEGORY_ORDER.filter((c) =>
    ingredients.some((i) => i.category === c)
  );
  const urls = [
    { loc: "/", priority: "1.0" },
    { loc: "/ebook/", priority: "0.9" },
    { loc: "/blog/", priority: "0.8" },
    ...(ingredients.length ? [{ loc: "/board-builder/", priority: "0.8" }] : []),
    { loc: "/shop/", priority: "0.8" },
    { loc: "/shop/printables/", priority: "0.7" },
    { loc: "/newsletter/", priority: "0.8" },
    { loc: "/about/", priority: "0.5" },
    { loc: "/privacy/", priority: "0.2" },
    { loc: "/advertise/", priority: "0.2" },
    ...(boards.length ? [{ loc: "/boards/", priority: "0.9" }] : []),
    ...(boards.some((b) => b.book === "world") ? [{ loc: "/around-the-world/", priority: "0.9" }] : []),
    ...(holidays.length ? [{ loc: "/holidays/", priority: "0.9" }, ...holidays.map((x) => ({ loc: `/holidays/${x.slug}/`, priority: "0.9" }))] : []),
    ...BOARD_CATEGORIES.filter((c) => boards.some((b) => b.category === c.slug)).map((c) => ({
      loc: `/boards/${c.slug}/`,
      priority: "0.7"
    })),
    ...boards.map((b) => ({ loc: `/boards/${b.slug}/`, images: b.image && !b.placeholder && !String(b.image).endsWith(".svg") ? [b.image] : [], lastmod: b.updated, priority: "0.8" })),
    ...(ingredients.length ? [{ loc: "/ingredients/", priority: "0.8" }] : []),
    ...ingredientCategories.map((category) => ({
      loc: `/ingredients/${slugify(category)}/`,
      priority: "0.7"
    })),
    ...ingredients.filter((item) => !item.canonical).map((item) => ({
      loc: `/ingredients/${item.slug}/`,
      images: item.image ? [item.image] : [],
      lastmod: item.updated || item.date,
      priority: "0.6"
    })),
    ...posts.map((post) => ({
      loc: `/blog/${post.slug}/`,
      images: post.image && !post.image.includes("layout-reference") ? [post.image] : [],
      lastmod: post.updated || post.date,
      priority: "0.7"
    })),
    ...extra
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls
  .map((url) => `  <url>
    <loc>${siteUrl}${url.loc}</loc>
    <lastmod>${String(url.lastmod || BUILD_DATE).slice(0, 10)}</lastmod>
    <priority>${url.priority}</priority>
${(url.images || []).filter((i) => String(i).startsWith("/images/")).map((i) => `    <image:image><image:loc>${escapeHtml(absoluteUrl(i))}</image:loc></image:image>\n`).join("")}  </url>`)
  .join("\n")}
</urlset>
`;
}

async function loadRedirectSources() {
  const set = new Set();
  for (const file of [join(root, "..", "netlify.toml"), join(root, "netlify.toml")]) {
    try {
      const text = await readFile(file, "utf8");
      for (const m of text.matchAll(/^\s*from\s*=\s*"([^"]+)"/gm)) set.add(m[1]);
    } catch {}
  }
  return set;
}

// Board ideas feature page data, filled in by build() and used after the
// post-build passes so no later pass rewrites the idea cards.
let IDEAS_DATA = null;

async function build() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(join(dist, "assets"), { recursive: true });
  await cp(paths.public, dist, { recursive: true });
  await writeFile(join(dist, "assets", "site.css"), styleText);
  await cp(searchSrc, join(dist, "assets", "search.js"));

  const [allPosts, allProducts, ingredients, boards, holidays, pairingData, dietData] = await Promise.all([
    loadPosts(),
    readFile(paths.products, "utf8").then(JSON.parse),
    loadIngredients(),
    loadBoards(root),
    loadHolidays(root),
    loadPairings(root),
    loadDietary(root)
  ]);
  FOOTER_HOLIDAYS = upcomingHolidayLinks(holidays, 3);
  // Posts merged into another page stay in content/blog but are not built
  // (content/merged/redirects.json; netlify.toml has the 301s).
  let mergedMap = {};
  try { mergedMap = JSON.parse(await readFile(join(root, "content", "merged", "redirects.json"), "utf8")); } catch {}
  const posts = allPosts.filter((post) => isPublishedPost(post) && !mergedMap[post.slug]);
  // A printable goes live on the site once its Gumroad URL is filled in.
  const products = allProducts.filter((p) => p.url);
  linkIndex.live = new Set(posts.map((post) => post.slug));
  IDEAS_DATA = { boards, posts, holidays };
  linkIndex.redirects = await loadRedirectSources();
  try { linkIndex.merged = JSON.parse(await readFile(join(root, "content", "merged", "redirects.json"), "utf8")); } catch {}
  posts.forEach((post) => {
    post.html = markdownToHtml(post.body);
  });
  {
    const hub = posts.find((p) => p.slug === "best-charcuterie-brands");
    BEST_CARDS = hub ? bestParse(hub.body, new Map(posts.map((p) => [p.slug, p]))).cards : [];
    if (BEST_CARDS.length) hub.html = bestHubHtml(hub.html, BEST_CARDS, BEST_H);
    const finder = BEST_CARDS.length ? hub.html : "";
    const bestSet = new Set(BEST_CARDS.map((c) => c.slug));
    for (const p of posts) if ((/^best-/.test(p.slug) || bestSet.has(p.slug)) && p.slug !== "best-charcuterie-brands") p.html = bestGuideHtml(p.html, BEST_H, p.slug);
    if (finder) {
      BEST_COUNT = BEST_CARDS.filter((c) => !["stores", "gifts"].includes(c.cat)).length;
      const want = ["best-brie-brands", "best-salami-brands", "best-fig-jam", "best-crackers-for-charcuterie", "best-costco-charcuterie-items", "best-cheddar-brands"];
      const lis = want.map((s) => (finder.match(new RegExp(`<li data-c="[^"]*" data-q="[^"]*"><a href="/blog/${s}/">[\\s\\S]*?</li>`)) || [])[0]).filter(Boolean);
      HOME_BEST = `<section class="section home-best" aria-labelledby="home-best-h"><div class="section-inner">
      <p class="section-kicker">Best buys</p>
      <h2 class="section-title" id="home-best-h">The brands worth buying</h2>
      <ul class="best-grid">${lis.join("")}</ul>
      <div class="section-link"><a class="text-link" href="/blog/best-charcuterie-brands/">All the buying guides &rarr;</a></div>
    </div></section>`;
    }
  }
  if (linkIndex.held.size) {
    const list = [...linkIndex.held].map(([slug, n]) => `${slug}${n > 1 ? ` x${n}` : ""}`).join(", ");
    console.log(`Blog links shown as plain text until their post is live (${linkIndex.held.size}): ${list}`);
  }

  BOOK_BOARDS = await loadBookBoards(root);
  FUNNEL = makeFunnel({ thumb, escapeHtml, ebookHref, ebookPrice, paperbackUrl, paperbackPrice, withTracking, newsletterUrl, bundlesForBoard: (n) => products.filter((p) => p.bundle && (p.boards || []).includes(n)).sort((a, b) => (a.boards || []).length - (b.boards || []).length) });
  PRINTABLES = makePrintables({ breadcrumbSchema, thumb, layout, escapeHtml, withTracking, absoluteUrl, jsonForScript, bookCard: FUNNEL.bookCard, sampleForm: FUNNEL.sampleForm, ebooks: [{ title: "50 Boards Built by Science", line: "50 complete boards for every occasion, each with a shopping list, a timed build and a swap for every ingredient.", cover: "/images/book-cover.jpg", price: ebookPrice, url: ebookUrl, page: "/ebook/", paperbackUrl, paperbackPrice }, { title: "Impossible Boards", line: "25 shaped showpiece boards, from a salami dragon to a fondue volcano, each with the trick that makes it work and a shopping list for 12 to 15.", cover: IMPOSSIBLE_BOOK.cover, price: IMPOSSIBLE_BOOK.ebookPrice, url: IMPOSSIBLE_BOOK.ebookUrl, page: "/books/impossible-boards/", paperbackUrl: IMPOSSIBLE_BOOK.paperbackUrl, paperbackPrice: IMPOSSIBLE_BOOK.paperbackPrice }, { title: "Charcuterie on Any Budget", line: "24 boards from $15 to $250, each with a shopping list printed like a store receipt, plus crowd boards for 20 to 100 guests.", cover: BUDGET_BOOK.cover, price: BUDGET_BOOK.ebookPrice, url: BUDGET_BOOK.ebookUrl, page: BUDGET_BOOK.path, paperbackUrl: BUDGET_BOOK.paperbackUrl, paperbackPrice: BUDGET_BOOK.paperbackPrice }, ...(worldIsLive(WORLD_BOOK) && WORLD_BOOK.ebookUrl ? [{ title: "Around the World in 16 Boards", line: "16 international boards, from Bavaria to Korea to Peru, with shopping lists and prep countdowns.", cover: WORLD_BOOK.cover, price: WORLD_BOOK.ebookPrice, url: WORLD_BOOK.ebookUrl, page: "/around-the-world/", paperbackUrl: WORLD_BOOK.paperbackUrl, paperbackPrice: WORLD_BOOK.paperbackPrice }] : []), ...(TWO_BOOK.ebookUrl ? [{ title: "Boards for Two", line: "25 boards sized for two, from a first date to New Year's Eve, with shopping lists and a drink for every board.", cover: TWO_BOOK.cover, price: TWO_BOOK.ebookPrice, url: TWO_BOOK.ebookUrl, page: "/books/boards-for-two/", paperbackUrl: TWO_BOOK.paperbackUrl, paperbackPrice: TWO_BOOK.paperbackPrice }] : []), ...(GUIDE_BOOK.ebookUrl ? [{ title: "The Ingredient Guide", line: "325 ingredients in one 224-page PDF: what each tastes like, what pairs with it and why, and how much to buy.", cover: GUIDE_BOOK.cover, price: GUIDE_BOOK.ebookPrice, url: GUIDE_BOOK.ebookUrl, page: "/ingredients/", paperbackUrl: GUIDE_BOOK.paperbackUrl, paperbackPrice: GUIDE_BOOK.paperbackPrice }] : []), ...(KETO_BOOK.ebookUrl ? [{ title: "Keto & Low-Carb Boards", line: "20 keto boards at 4–9 g net carbs per serving, with full macros and shopping lists.", cover: KETO_BOOK.cover, price: KETO_BOOK.ebookPrice, url: KETO_BOOK.ebookUrl, page: "/books/keto-charcuterie-boards/", paperbackUrl: KETO_BOOK.paperbackUrl, paperbackPrice: KETO_BOOK.paperbackPrice }] : []), ...(PLANT_BOOK.ebookUrl ? [{ title: "15 Show-Stopping Plant-Based Boards", line: "15 boards with no meat and no dairy, each with a shopping list, a step-by-step build and the pairing science.", cover: PLANT_BOOK.cover, price: PLANT_BOOK.ebookPrice, url: PLANT_BOOK.ebookUrl, page: "/books/plant-based-charcuterie-boards/", paperbackUrl: PLANT_BOOK.paperbackUrl || PLANT_BOOK.kindleUrl, paperbackPrice: PLANT_BOOK.paperbackUrl ? PLANT_BOOK.paperbackPrice : PLANT_BOOK.kindlePrice, altLabel: PLANT_BOOK.paperbackUrl ? "" : "Kindle on Amazon" }] : [])] }, products);
  console.log(`Funnel: ${BOOK_BOARDS.size} book boards, ${products.length} printables`);

  // Board Library helpers: boards.mjs gets the site's shared page parts so
  // every board page promotes in the same order as the rest of the site.
  // $3 single plans from books 2-5 (gumroad-automation/sync_book_singles.py) and the blurred plan pages shown on board pages
  let BOOK_SINGLES = {};
  try { BOOK_SINGLES = JSON.parse(await readFile(join(root, "src", "data", "book-singles.json"), "utf8")); } catch {}
  let PLAN_LOOKS = new Set();
  try { PLAN_LOOKS = new Set((await readdir(join(root, "public", "images", "plans"))).filter((f) => f.endsWith("-look.webp")).map((f) => f.replace(/-look\.webp$/, ""))); } catch {}
  // Category hubs with their own copy become "X board ideas" pages (content/board-hubs/<category>.json)
  const CATEGORY_PAGES = {};
  try {
    for (const f of (await readdir(join(root, "content", "board-hubs"))).filter((x) => x.endsWith(".json"))) {
      const P = JSON.parse(await readFile(join(root, "content", "board-hubs", f), "utf8"));
      if (P.book === "plant") P.book_box = (h) => plantBookBox(h);
      if (["two", "keto", "impossible"].includes(P.book)) P.book_box = (h) => seriesHubBox(h, P.book, `boards_${P.category}_hub`);
      if (P.book === "world") P.book_box = (h) => worldOffer(h, "boards_world_hub", { heading: "16 of these boards, fully planned", lead: `The exact shopping lists with amounts and prices, step-by-step blueprints and the pairing science for 16 of the boards on this page are in <em>${WORLD_BOOK.title}</em>.` });
      CATEGORY_PAGES[P.category] = P;
    }
  } catch {}
  const boardHelpers = { breadcrumbSchema, categoryPages: CATEGORY_PAGES, authorRef, byline, longDate, thumb, imageSize, layout, escapeHtml, jsonForScript, absoluteUrl, bookBar, labNext, bookButtons, newsletterPanel, bookTitle, newsletterHref: (campaign) => withTracking(newsletterUrl, campaign), bookCard: FUNNEL.bookCard, stickyBar: FUNNEL.stickyBar, bookBoards: BOOK_BOARDS, printCard: (slug, campaign, opts) => PRINTABLES.card(slug, campaign, opts), withTracking, bookSingles: BOOK_SINGLES, planLook: (b) => (PLAN_LOOKS.has(b.slug) ? `/images/plans/${b.slug}-look.webp` : "") };
  // blog post -> the board plan it overlaps (first board that lists it)
  const holidayForPost = new Map();
  holidays.forEach((x) => (x.blog || []).forEach((s) => holidayForPost.has(s) || holidayForPost.set(s, x)));
  const boardForPost = new Map();
  boards.forEach((b) => (b.blog || []).forEach((s) => boardForPost.has(s) || boardForPost.set(s, b)));
  OFFERS = makeOffers({ escapeHtml, thumb, withTracking, printCard: (slug, campaign) => PRINTABLES.card(slug, campaign) }, allProducts, {
    main: { key: "book-main", title: "50 Boards Built by Science", price: ebookPrice, url: ebookUrl, image: "/images/book-cover.jpg", page: "/ebook/", hook: "50 complete boards for every occasion: a shopping list with amounts and prices, a timed build and a swap for every ingredient.", paperbackUrl, paperbackPrice },
    two: TWO_BOOK.ebookUrl ? { key: "book-two", title: "Boards for Two", price: TWO_BOOK.ebookPrice, url: TWO_BOOK.ebookUrl, image: TWO_BOOK.cover, page: "/books/boards-for-two/", hook: "25 boards sized for two, from a first date to New Year's Eve, each with a shopping list, a prep countdown and a drink to pour.", paperbackUrl: TWO_BOOK.paperbackUrl, paperbackPrice: TWO_BOOK.paperbackPrice } : null,
    impossible: { key: "book-impossible", title: "Impossible Boards", price: IMPOSSIBLE_BOOK.ebookPrice, url: IMPOSSIBLE_BOOK.ebookUrl, image: IMPOSSIBLE_BOOK.cover, page: "/books/impossible-boards/", hook: "25 showpiece boards that make guests ask \"How?\": a dragon, an octopus, a fondue volcano and more, each with the one trick that makes it work, a full shopping list for 12 to 15 and eight build steps.", paperbackUrl: IMPOSSIBLE_BOOK.paperbackUrl, paperbackPrice: IMPOSSIBLE_BOOK.paperbackPrice },
    keto: KETO_BOOK.ebookUrl ? { key: "book-keto", title: "Keto & Low-Carb Boards", price: KETO_BOOK.ebookPrice, url: KETO_BOOK.ebookUrl, image: KETO_BOOK.cover, page: "/books/keto-charcuterie-boards/", hook: "20 keto boards at 4–9 g net carbs per serving, each with full macros, a shopping list with the net carbs of every item and a step-by-step build.", paperbackUrl: KETO_BOOK.paperbackUrl, paperbackPrice: KETO_BOOK.paperbackPrice } : null,
    plant: PLANT_BOOK.ebookUrl ? { key: "book-plant", title: "15 Show-Stopping Plant-Based Boards", price: PLANT_BOOK.ebookPrice, url: PLANT_BOOK.ebookUrl, image: PLANT_BOOK.cover, page: "/books/plant-based-charcuterie-boards/", hook: "15 boards with no meat and no dairy, each with a shopping list, a step-by-step build and the pairing science behind it.", paperbackUrl: PLANT_BOOK.paperbackUrl || PLANT_BOOK.kindleUrl, paperbackPrice: PLANT_BOOK.paperbackUrl ? PLANT_BOOK.paperbackPrice : PLANT_BOOK.kindlePrice, altLabel: PLANT_BOOK.paperbackUrl ? "" : "Kindle" } : null,
    world: worldIsLive(WORLD_BOOK) && WORLD_BOOK.ebookUrl ? { key: "book-world", title: "Around the World in 16 Boards", price: WORLD_BOOK.ebookPrice, url: WORLD_BOOK.ebookUrl, image: WORLD_BOOK.cover, page: "/around-the-world/", hook: "16 international boards, from a Bavarian beer-hall spread to a Korean BBQ board, each with a shopping list, a prep countdown and the pairing science.", paperbackUrl: WORLD_BOOK.paperbackUrl || paperbackUrl, paperbackPrice: WORLD_BOOK.paperbackPrice || paperbackPrice } : null
  });
  {
    const ingCat = new Map(ingredients.map((i) => [i.slug, i.category]));
    const postBy = new Map(posts.map((p) => [p.slug, p]));
    const boardBy = new Map(boards.map((b) => [b.slug, b]));
    const bookOf = (b) => (b && b.book === "main" && /^B1-\d\d$/.test(b.number || "") ? BOOK_BOARDS.get(Number(b.number.slice(3))) || null : null);
    OFFER_CTX = (path) => {
      const [, sec, slug = "", sub = ""] = path.split("/");
      if (sec === "ingredients") return { category: ingCat.get(slug) || "" };
      if (sec === "blog" && postBy.has(slug)) { const p = postBy.get(slug); return { bookBoard: bookBoardFor(p, BOOK_BOARDS, boardForPost.get(slug) || null) }; }
      if (sec === "boards" && boardBy.has(slug)) return { bookBoard: bookOf(boardBy.get(slug)), plant: boardBy.get(slug).book === "plant" && !(BOOK_SINGLES || {})[slug] };
      if (sec === "holidays" && HOLIDAY_BOOK_BOARD[slug]) return { bookBoard: BOOK_BOARDS.get(HOLIDAY_BOOK_BOARD[slug]) || null };
      if (sec === "pairings" && slug === "food" && sub) return { category: ingCat.get(sub) || "" };
      return {};
    };
  }
  // ingredient -> boards that use it
  const boardsUsing = new Map();
  boards.forEach((b) => boardSlugsFor(b).forEach((s) => boardsUsing.set(s, [...(boardsUsing.get(s) || []), b])));

  // Ebook landing pages (/books/...): Gumroad first, Amazon paperback second.
  const BOOK_PAGES = await (async () => {
    const rd = async (f) => JSON.parse(await readFile(join(root, "content", "books", f), "utf8"));
    const list = [
      { key: "main", path: "/ebook/", title: "50 Boards Built by Science", short: "50 Boards Built by Science", line: "50 complete boards for every occasion, each with a shopping list, a timed build and a swap for every ingredient.", cover: "/images/book-cover.jpg", ebookUrl, ebookPrice, paperbackUrl, paperbackPrice },
      ...(worldIsLive(WORLD_BOOK) ? [{ key: "world", path: "/around-the-world/", title: WORLD_BOOK.title, short: "Around the World in 16 Boards", line: "16 international boards, from a Bavarian beer-hall spread to a Korean BBQ board, with shopping lists and prep countdowns.", cover: WORLD_BOOK.cover, ebookUrl: WORLD_BOOK.ebookUrl, ebookPrice: WORLD_BOOK.ebookPrice, paperbackUrl: WORLD_BOOK.paperbackUrl, paperbackPrice: WORLD_BOOK.paperbackPrice }] : []),
      { key: "two", path: "/books/boards-for-two/", title: TWO_BOOK.title, short: "Boards for Two", line: "25 boards sized for two, from a first date to New Year's Eve, each with a drink to pour.", cover: TWO_BOOK.cover, ebookUrl: TWO_BOOK.ebookUrl, ebookPrice: TWO_BOOK.ebookPrice, paperbackUrl: TWO_BOOK.paperbackUrl, paperbackPrice: TWO_BOOK.paperbackPrice, pages: 136 },
      { key: "keto", path: "/books/keto-charcuterie-boards/", title: KETO_BOOK.title, short: "Keto & Low-Carb Boards", line: "20 keto boards at 4–9 g net carbs per serving, with full macros and net-carb shopping lists.", cover: KETO_BOOK.cover, ebookUrl: KETO_BOOK.ebookUrl, ebookPrice: KETO_BOOK.ebookPrice, paperbackUrl: KETO_BOOK.paperbackUrl, paperbackPrice: KETO_BOOK.paperbackPrice, pages: 112 },
      { key: "impossible", path: "/books/impossible-boards/", title: IMPOSSIBLE_BOOK.title, short: "Impossible Boards", line: "25 shaped showpiece boards, from a salami dragon to a fondue volcano, each with the trick that makes it work.", cover: IMPOSSIBLE_BOOK.cover, ebookUrl: IMPOSSIBLE_BOOK.ebookUrl, ebookPrice: IMPOSSIBLE_BOOK.ebookPrice, paperbackUrl: IMPOSSIBLE_BOOK.paperbackUrl, paperbackPrice: IMPOSSIBLE_BOOK.paperbackPrice, pages: 169 },
      { key: "plant", path: "/books/plant-based-charcuterie-boards/", title: PLANT_BOOK.title, short: "15 Plant-Based Boards", line: "15 vegan boards with no meat and no dairy, each with a shopping list, a blueprint and the pairing science.", cover: PLANT_BOOK.cover, ebookUrl: PLANT_BOOK.ebookUrl, ebookPrice: PLANT_BOOK.ebookPrice, paperbackUrl: PLANT_BOOK.paperbackUrl, paperbackPrice: PLANT_BOOK.paperbackPrice, pages: 77 },
      { key: "budget", path: BUDGET_BOOK.path, title: BUDGET_BOOK.title, short: BUDGET_BOOK.short, line: "24 boards from $15 to $250, each with a shopping list printed like a store receipt.", cover: BUDGET_BOOK.cover, ebookUrl: BUDGET_BOOK.ebookUrl, ebookPrice: BUDGET_BOOK.ebookPrice, paperbackUrl: BUDGET_BOOK.paperbackUrl, paperbackPrice: BUDGET_BOOK.paperbackPrice, packs: BUDGET_BOOK.packs, packPrice: BUDGET_BOOK.packPrice, pages: 144 }
    ];
    const out = bookLandingPages({ layout, escapeHtml, withTracking, jsonForScript, absoluteUrl, authorRef }, { keto: await rd("keto.json"), two: await rd("boards-for-two.json"), impossible: await rd("impossible.json"), budget: await rd("budget.json"), plant: (await Promise.all((await readdir(join(root, "content", "boards"))).filter((f) => f.endsWith(".json")).map(async (f) => JSON.parse(await readFile(join(root, "content", "boards", f), "utf8"))))).filter((b) => b.book === "plant"), books: list });
    return out.filter((x) => !["/ebook/", "/around-the-world/", "/books/"].includes(x.path));
  })();

  // Gift guide (/gifts/): paperback is the main button on these pages.
  const amazonImages = await fetchAmazonImages(GIFT_ASINS, AMAZON_TAG);
  const GIFT_PAGES = giftPages({ layout, escapeHtml, withTracking, jsonForScript, absoluteUrl, thumb, bhForm, amazonImages }, {
    main: { title: "Charcuterie Lab: 50 Boards, Built by Science", short: "50 Boards, Built by Science", path: "/ebook/", cover: "/images/book-cover.jpg", ebookUrl, ebookPrice, paperbackUrl, paperbackPrice, who: "For the host or the beginner", line: "50 complete boards for every occasion, each with a shopping list, a build order and a swap for every ingredient." },
    ...(worldIsLive(WORLD_BOOK) ? { world: { title: WORLD_BOOK.title, short: "Around the World in 16 Boards", path: "/around-the-world/", cover: WORLD_BOOK.cover, ebookUrl: WORLD_BOOK.ebookUrl, ebookPrice: WORLD_BOOK.ebookPrice, paperbackUrl: WORLD_BOOK.paperbackUrl, paperbackPrice: WORLD_BOOK.paperbackPrice, who: "For the adventurous eater", line: "16 international boards, from a Bavarian beer-hall spread to a Korean BBQ board, with shopping lists and prep countdowns." } } : {}),
    guide: { title: GUIDE_BOOK.title, short: "The Ingredient Guide", path: "/ingredients/", cover: GUIDE_BOOK.cover, ebookUrl: GUIDE_BOOK.ebookUrl, ebookPrice: GUIDE_BOOK.ebookPrice, paperbackUrl: GUIDE_BOOK.paperbackUrl, paperbackPrice: GUIDE_BOOK.paperbackPrice, who: "For the cheese nerd", line: "325 ingredients in one book: how each tastes, what pairs with it and why, and how much to buy." },
    plant: { title: PLANT_BOOK.title, short: "15 Plant-Based Boards", path: "/books/plant-based-charcuterie-boards/", cover: PLANT_BOOK.cover, ebookUrl: PLANT_BOOK.ebookUrl, ebookPrice: PLANT_BOOK.ebookPrice, paperbackUrl: PLANT_BOOK.paperbackUrl, paperbackPrice: PLANT_BOOK.paperbackPrice, who: "For the vegan or vegetarian", line: "15 boards with no meat and no dairy, each with a shopping list and the pairing science." },
    keto: { title: KETO_BOOK.title, short: "Keto & Low-Carb Boards", path: "/books/keto-charcuterie-boards/", cover: KETO_BOOK.cover, ebookUrl: KETO_BOOK.ebookUrl, ebookPrice: KETO_BOOK.ebookPrice, paperbackUrl: KETO_BOOK.paperbackUrl, paperbackPrice: KETO_BOOK.paperbackPrice, who: "For the keto friend", line: "20 keto boards at 4 to 9 g net carbs per serving, with full macros." },
    impossible: { title: IMPOSSIBLE_BOOK.title, short: "Impossible Boards", path: "/books/impossible-boards/", cover: IMPOSSIBLE_BOOK.cover, ebookUrl: IMPOSSIBLE_BOOK.ebookUrl, ebookPrice: IMPOSSIBLE_BOOK.ebookPrice, paperbackUrl: IMPOSSIBLE_BOOK.paperbackUrl, paperbackPrice: IMPOSSIBLE_BOOK.paperbackPrice, who: "For the host who loves a showpiece", line: "25 shaped boards, from a salami dragon to a fondue volcano, each with the one trick that makes it work." },
    budget: { title: BUDGET_BOOK.title, short: "Charcuterie on Any Budget", path: BUDGET_BOOK.path, cover: BUDGET_BOOK.cover, ebookUrl: BUDGET_BOOK.ebookUrl, ebookPrice: BUDGET_BOOK.ebookPrice, paperbackUrl: BUDGET_BOOK.paperbackUrl, paperbackPrice: BUDGET_BOOK.paperbackPrice, who: "For the practical host", line: "24 boards from $15 to $250, each with a shopping list priced like a store receipt." },
    two: { title: TWO_BOOK.title, short: "Boards for Two", path: "/books/boards-for-two/", cover: TWO_BOOK.cover, ebookUrl: TWO_BOOK.ebookUrl, ebookPrice: TWO_BOOK.ebookPrice, paperbackUrl: TWO_BOOK.paperbackUrl, paperbackPrice: TWO_BOOK.paperbackPrice, who: "For a couple", line: "25 boards sized for two, from a first date to New Year's Eve, each with a drink to pour." }
  });
  await writeFile(join(dist, "index.html"), homePage(posts, products, { hero: seasonHero(holidays), boardStrip: homeSeasonLinks(boardsStrip(boardHelpers, boards, upcomingWithBoards(holidays, boards).length ? { kicker: "For this season", title: `Boards for ${seasonTitle(upcomingWithBoards(holidays, boards))}`, picks: seasonBoards(upcomingWithBoards(holidays, boards), boards, 6).map((x) => x.b) } : {}), upcomingWithBoards(holidays, boards)), worldStrip: boards.some((b) => b.book === "world") ? `<div class="home-world">${worldBanner(boardHelpers)}</div>` : "", popular: homePopular(holidays) }));
  // Pairings Hub index: built before any page so ingredient and holiday pages
  // can link into it. Throws if the pairing data disagrees with itself.
  const pairIdx = pairingData && ingredients.length ? pairingsIndex(pairingData, ingredients, { blogSlugs: new Set(posts.map((p) => p.slug)) }) : null;
  // Dietary Hub index: also sets item.diets, which the Board Builder data
  // reads. Throws if any ingredient is missing a diet verdict.
  const dietIdx = dietData && ingredients.length ? dietaryIndex(dietData, ingredients, boards) : null;
  await writeFile(join(dist, "sitemap.xml"), sitemap(posts, ingredients, boards, holidays, [...pairingUrls(pairIdx), ...dietaryUrls(dietIdx), ...BOOK_PAGES.map((x) => ({ loc: x.path, priority: "0.9" })), ...GIFT_PAGES.map((x) => ({ loc: x.path, priority: "0.8" })), { loc: "/party-planner/", priority: "0.9" }, { loc: "/boards/by-price/", priority: "0.9" }, ...PARTY_COUNTS.map((n) => ({ loc: partyUrl(n), priority: "0.8" })), ...products.map((p) => ({ loc: `/printables/${p.slug}/`, priority: "0.7" }))]));
  await mkdir(join(dist, "ebook"), { recursive: true });
  await writeFile(join(dist, "ebook", "index.html"), ebookPage());
  for (const bp of BOOK_PAGES) {
    await mkdir(join(dist, bp.path), { recursive: true });
    await writeFile(join(dist, bp.path, "index.html"), bp.html);
  }
  for (const gp of GIFT_PAGES) {
    await mkdir(join(dist, gp.path), { recursive: true });
    await writeFile(join(dist, gp.path, "index.html"), gp.html);
  }
  await mkdir(join(dist, "blog"), { recursive: true });
  await writeFile(join(dist, "blog", "index.html"), blogPage(posts, { boards, holidays }));
  // One Shop (12 Oct 2026): /shop/ is the old printables landing plus a Start
  // here row; /printables/ and /books/ redirect to it (netlify.toml).
  await mkdir(join(dist, "shop"), { recursive: true });
  await writeFile(join(dist, "shop", "index.html"), PRINTABLES.landing(BOOK_BOARDS));
  await mkdir(join(dist, "shop", "printables"), { recursive: true });
  await writeFile(join(dist, "shop", "printables", "index.html"), PRINTABLES.printablesPage(BOOK_BOARDS));
  await mkdir(join(dist, "printables"), { recursive: true });
  for (const product of products) {
    await mkdir(join(dist, "printables", product.slug), { recursive: true });
    await writeFile(join(dist, "printables", product.slug, "index.html"), PRINTABLES.productPage(product));
  }
  await mkdir(join(dist, "privacy"), { recursive: true });
  await writeFile(join(dist, "privacy", "index.html"), privacyPage());
  await mkdir(join(dist, "advertise", "thanks"), { recursive: true });
  await writeFile(join(dist, "advertise", "index.html"), advertisePage({ posts: posts.length, ingredients: ingredients.length, boards: boards.length }));
  await writeFile(join(dist, "advertise", "thanks", "index.html"), advertiseThanksPage());
  await writeFile(join(dist, "404.html"), notFoundPage());
  await mkdir(join(dist, "newsletter"), { recursive: true });
  await writeFile(join(dist, "newsletter", "index.html"), newsletterPage());
  await mkdir(join(dist, "thanks", "cheat-sheet"), { recursive: true });
  await writeFile(join(dist, "thanks", "cheat-sheet", "index.html"), cheatThanksPage());
  await mkdir(join(dist, "about"), { recursive: true });
  await writeFile(join(dist, "about", "index.html"), aboutPage({ posts: posts.length, ingredients: ingredients.length, boards: boards.length }));

  const autolinkIndex = buildAutolinkIndex(ingredients);
  const boardUse = new Map();
  const pairPlateFor = (post) => {
    const mentions = postMentionCounts(post, autolinkIndex);
    const text = String(post.html || "").replace(/<[^>]+>/g, " ");
    return pairAndPlate(
      postPairingLinks(pairIdx, { title: `${post.title} ${post.slug.replace(/-/g, " ")}`, text, mentions }, 4),
      boardsForPost(post, boards, mentions, boardForPost.get(post.slug) || null, boardUse, 2)
    );
  };

  // oldest post first, so the spread of board links doesn't depend on write order
  const plates = new Map([...posts].sort((a, b) => String(a.date).localeCompare(String(b.date)) || a.slug.localeCompare(b.slug)).map((p) => [p.slug, pairPlateFor(p)]));
  // Related Reading for every post. A post that few others list would have
  // almost no links in (grazing-vs-charcuterie had 1 with 830 impressions), so
  // each post is added as an extra card (up to 5 per list) to its closest
  // matches until 3 posts point at it.
  const relatedFor = new Map(posts.map((p) => [p.slug, selectRelatedPosts(p, posts)]));
  const listedBy = new Map(posts.map((p) => [p.slug, 0]));
  for (const list of relatedFor.values()) for (const r of list) listedBy.set(r.slug, (listedBy.get(r.slug) || 0) + 1);
  for (const post of [...posts].sort((a, b) => listedBy.get(a.slug) - listedBy.get(b.slug) || a.slug.localeCompare(b.slug))) {
    if (listedBy.get(post.slug) >= 3) continue;
    const terms = topicTerms(post);
    const hosts = posts
      .filter((h) => h.slug !== post.slug && !relatedFor.get(h.slug).some((r) => r.slug === post.slug) && relatedFor.get(h.slug).length < 5)
      .map((h) => {
        const ht = topicTerms(h);
        let score = 0;
        for (const t of terms) if (ht.has(t)) score += 1;
        score += post.tags.filter((t) => h.tags.includes(t)).length * 5;
        return { h, score };
      })
      .sort((a, b) => b.score - a.score || a.h.slug.localeCompare(b.h.slug));
    for (const { h } of hosts) {
      if (listedBy.get(post.slug) >= 3) break;
      relatedFor.get(h.slug).push(post);
      listedBy.set(post.slug, listedBy.get(post.slug) + 1);
    }
  }
  // Brand guides end with a next step (12 Oct 2026): boards that use the
  // ingredient, its pairing guide, and how much to buy.
  {
    const ingBy = new Map(ingredients.map((i) => [i.slug, i]));
    const guideIngs = new Map();
    for (const i of ingredients) for (const m of String(i.body || "").matchAll(/\/blog\/(best-[a-z0-9-]+)\//g)) {
      if (!guideIngs.has(m[1])) guideIngs.set(m[1], []);
      if (!guideIngs.get(m[1]).includes(i.slug)) guideIngs.get(m[1]).push(i.slug);
    }
    const STORE_POSTS = { "best-costco-charcuterie-items": "costco-charcuterie-board", "best-trader-joes-cheeses": "trader-joes-charcuterie-board", "best-aldi-charcuterie-items": "budget-charcuterie-board", "best-walmart-charcuterie-items": "budget-charcuterie-board" };
    const postSet = new Set(posts.map((p) => p.slug));
    const titleOf = new Map(posts.map((p) => [p.slug, p.title]));
    // Ingredient -> its most specific buying guide and #1 pick, for the
    // "Our pick" links on board pages (8 Nov 2026). Store and gift guides
    // are skipped; a guide that covers fewer ingredients wins.
    {
      const cardBy = new Map(BEST_CARDS.filter((c) => !["stores", "gifts"].includes(c.cat)).map((c) => [c.slug, c]));
      const forIng = new Map();
      for (const [g, ings] of guideIngs) {
        const c = cardBy.get(g);
        if (!c) continue;
        for (const s of ings) { const cur = forIng.get(s); if (!cur || ings.length < cur.n) forIng.set(s, { slug: g, pick: c.pick, n: ings.length }); }
      }
      boardHelpers.bestFor = (slug) => forIng.get(slug) || null;
    }
    // Seasonal/review guides listed on the Best Buys hub without best- in the slug get the block too.
    for (const post of posts.filter((p) => (/^best-/.test(p.slug) || BEST_CARDS.some((c) => c.slug === p.slug)) && p.slug !== "best-charcuterie-brands")) {
      const ings = (guideIngs.get(post.slug) || []).filter((s) => ingBy.has(s));
      const seen = new Set();
      const bds = ings.flatMap((s) => boardsUsing.get(s) || []).filter((b) => !seen.has(b.slug) && seen.add(b.slug)).slice(0, 2);
      const items = [];
      bds.forEach((b) => items.push(`<a href="/boards/${b.slug}/"><span class="bn-k">Board plan</span><strong>${escapeHtml(b.h1 || b.title)}</strong><span>What goes on it and why it works</span></a>`));
      const st = STORE_POSTS[post.slug];
      if (st && postSet.has(st)) items.push(`<a href="/blog/${st}/"><span class="bn-k">Shopping list</span><strong>${escapeHtml(titleOf.get(st))}</strong><span>The whole cart, with prices</span></a>`);
      if (ings[0]) items.push(`<a href="/ingredients/${ings[0]}/"><span class="bn-k">Pairing guide</span><strong>What goes with ${escapeHtml(ingBy.get(ings[0]).title.toLowerCase().replace(/^\w/, (c) => c.toUpperCase()))}</strong><span>Pairings, prep and how to serve it</span></a>`);
      items.push(`<a href="/party-planner/"><span class="bn-k">Free tool</span><strong>How much to buy</strong><span>Amounts for 4 to 200 guests</span></a>`);
      BEST_NEXT.set(post.slug, `<section class="best-next" aria-labelledby="best-next-h">
    <h2 id="best-next-h">Put the winners to work</h2>
    <div class="best-next-grid">${items.slice(0, 4).join("")}</div>
    ${bestSiblings(post.slug, BEST_CARDS, BEST_H)}
  </section>`);
    }
  }
  await Promise.all(
    posts.map(async (post) => {
      const dir = join(dist, "blog", post.slug);
      await mkdir(dir, { recursive: true });
      await writeFile(
        join(dir, "index.html"),
        postPage(post, relatedFor.get(post.slug), autolinkIndex, boardForPost.get(post.slug) || null, holidayForPost.get(post.slug) || null, plates.get(post.slug))
      );
    })
  );

  if (ingredients.length) {
    const bySlug = new Map(ingredients.map((item) => [item.slug, item]));
    const blogSlugs = new Set(posts.map((post) => post.slug));
    const mentions = ingredientMentions(posts, autolinkIndex);
    POSTS_BY_SLUG = new Map(posts.map((p) => [p.slug, p]));
    await mkdir(join(dist, "ingredients"), { recursive: true });
    await writeFile(join(dist, "ingredients", "index.html"), ingredientsHub(ingredients));

    const categories = CATEGORY_ORDER.filter((c) => ingredients.some((i) => i.category === c));
    await Promise.all(
      categories.map(async (category) => {
        const dir = join(dist, "ingredients", slugify(category));
        await mkdir(dir, { recursive: true });
        await writeFile(
          join(dir, "index.html"),
          ingredientCategoryPage(category, ingredients.filter((i) => i.category === category))
        );
      })
    );

    const ingGlanceOpts = (item) => {
      const bf = boardHelpers.bestFor ? boardHelpers.bestFor(item.slug) : null;
      return {
        buy: bf && pickFits(item.title, bf.pick) ? bf : null,
        pairUrl: pairIdx && pairIdx.foodPage && pairIdx.foodPage.has(item.slug) ? `/pairings/food/${item.slug}/` : ""
      };
    };
    await Promise.all(
      ingredients.map(async (item) => {
        const dir = join(dist, "ingredients", item.slug);
        await mkdir(dir, { recursive: true });
        await writeFile(join(dir, "index.html"), ingredientPage(item, bySlug, blogSlugs, boardsUsing.get(item.slug) || [], ingredientPairingBlock({ escapeHtml }, pairIdx, item) + ingredientDietBlock({ escapeHtml }, dietIdx, item), mentions, ingGlanceOpts(item)));
      })
    );

    // Board Builder: data + script + styles are separate files so the page
    // itself stays small and each part caches on its own content hash.
    const builder = boardBuilderData(ingredients, { categoryArt });
    const builderSrc = join(root, "src", "board-builder");
    const builderLogic = await readFile(join(builderSrc, "board-logic.js"), "utf8");
    const builderStyles = await readFile(join(builderSrc, "board-builder.css"), "utf8");
    const hash = (value) => createHash("sha1").update(value).digest("hex").slice(0, 12);
    // /assets/ is cached forever, so the page script imports the logic module
    // by its content hash too
    const builderScript = (await readFile(join(builderSrc, "board-builder.js"), "utf8"))
      .replace('from "./board-logic.js"', `from "./board-logic.js?v=${hash(builderLogic)}"`);
    await writeFile(join(dist, "assets", "board-builder-data.json"), builder.json);
    await writeFile(join(dist, "assets", "board-builder-prep.json"), builder.prepJson);
    await writeFile(join(dist, "assets", "board-logic.js"), builderLogic);
    await writeFile(join(dist, "assets", "board-builder.js"), builderScript);
    await writeFile(join(dist, "assets", "board-builder.css"), builderStyles);
    await mkdir(join(dist, "board-builder"), { recursive: true });
    await writeFile(
      join(dist, "board-builder", "index.html"),
      boardBuilderPage({
        breadcrumbSchema,
        layout,
        escapeHtml,
        bookBar,
        labNext,
        book: { ebookUrl: ebookHref("board_builder_results"), ebookPrice, paperbackUrl, paperbackPrice },
        newsletterUrl,
        itemCount: builder.stats.items,
        dataVersion: builder.version,
        prepVersion: builder.prepVersion,
        scriptVersion: hash(builderScript),
        styleVersion: hash(builderStyles)
      })
    );
    if (boards.length) {
      const { notes } = JSON.parse(builder.json);
      const blogTitles = new Map(posts.map((post) => [post.slug, post.title]));
      await mkdir(join(dist, "boards"), { recursive: true });
      await mkdir(join(dist, "images", "boards"), { recursive: true });
      for (const b of boards.filter((x) => x.placeholder)) {
        await writeFile(join(dist, "images", "boards", `${b.slug}.svg`), placeholderSvg(b));
      }
      await writeFile(join(dist, "boards", "index.html"), boardsHub(boardHelpers, boards, {
        season: seasonRow(boardHelpers, holidays, boards),
        // Sales upgrade (2 Nov 2026): the books compared per board, the plan packs and a free sample plan.
        books: [
          { key: "main", title: "50 Boards Built by Science", cover: "/images/book-cover.jpg", page: "/ebook/", url: ebookUrl, price: ebookPrice, paperbackUrl, paperbackPrice },
          { key: "impossible", title: "Impossible Boards", cover: IMPOSSIBLE_BOOK.cover, page: "/books/impossible-boards/", url: IMPOSSIBLE_BOOK.ebookUrl, price: IMPOSSIBLE_BOOK.ebookPrice, paperbackUrl: IMPOSSIBLE_BOOK.paperbackUrl, paperbackPrice: IMPOSSIBLE_BOOK.paperbackPrice },
          { key: "two", title: "Boards for Two", cover: TWO_BOOK.cover, page: "/books/boards-for-two/", url: TWO_BOOK.ebookUrl, price: TWO_BOOK.ebookPrice, paperbackUrl: TWO_BOOK.paperbackUrl, paperbackPrice: TWO_BOOK.paperbackPrice },
          { key: "keto", title: "Keto & Low-Carb Boards", cover: KETO_BOOK.cover, page: "/books/keto-charcuterie-boards/", url: KETO_BOOK.ebookUrl, price: KETO_BOOK.ebookPrice, paperbackUrl: KETO_BOOK.paperbackUrl, paperbackPrice: KETO_BOOK.paperbackPrice },
          ...(worldIsLive(WORLD_BOOK) ? [{ key: "world", title: "Around the World in 16 Boards", cover: WORLD_BOOK.cover, page: "/around-the-world/", url: WORLD_BOOK.ebookUrl, price: WORLD_BOOK.ebookPrice, paperbackUrl: WORLD_BOOK.paperbackUrl, paperbackPrice: WORLD_BOOK.paperbackPrice }] : []),
          { key: "plant", title: "15 Show-Stopping Plant-Based Boards", cover: PLANT_BOOK.cover, page: "/books/plant-based-charcuterie-boards/", url: PLANT_BOOK.ebookUrl, price: PLANT_BOOK.ebookPrice, paperbackUrl: PLANT_BOOK.paperbackUrl, paperbackPrice: PLANT_BOOK.paperbackPrice }
        ].filter((b) => b.url).map((b) => ({ ...b, n: boards.filter((x) => x.book === b.key).length })).filter((b) => b.n),
        packs: products.filter((p) => p.bundle && (p.boards || []).length).map((p) => ({ slug: p.slug, title: p.title, image: p.image, price: p.priceShort, save: p.save, separately: p.separately, url: p.url, names: [...(p.boards || []).map((n) => (BOOK_BOARDS.get(n) || {}).name).filter(Boolean).map((x) => x.replace(/^The /, "")), ...(p.contains || []).map((s) => (products.find((q) => q.slug === s) || {}).title).filter(Boolean)] })),
        sample: FUNNEL.sampleForm("boards-hub-sample", "boards_hub_sample", { compact: true }),
        planLook: PLAN_LOOKS.has("thanksgiving-charcuterie-board") ? "/images/plans/thanksgiving-charcuterie-board-look.webp" : ""
      }));
      if (boards.some((b) => b.book === "world")) {
        await mkdir(join(dist, "around-the-world"), { recursive: true });
        await writeFile(join(dist, "around-the-world", "index.html"), worldBookPage(boardHelpers, boards));
      }
      for (const cat of BOARD_CATEGORIES) {
        const inCat = boards.filter((b) => b.category === cat.slug);
        if (!inCat.length) continue;
        await mkdir(join(dist, "boards", cat.slug), { recursive: true });
        await writeFile(join(dist, "boards", cat.slug, "index.html"), boardCategoryPage({ ...boardHelpers, blogTitles, allBoards: boards }, cat, inCat));
      }
      for (const b of boards) {
        await mkdir(join(dist, "boards", b.slug), { recursive: true });
        await writeFile(join(dist, "boards", b.slug, "index.html"), boardPage(boardHelpers, b, { all: boards, bySlug, notes, blogTitles }));
      }
      console.log(`Board Library: ${boards.length} published boards`);
    }
    {
      // Party Planner: /party-planner/ + one page per guest count
      const libraryByNumber = new Map(boards.filter((b) => b.book === "main" && /^B1-\d\d$/.test(b.number || "")).map((b) => [Number(b.number.slice(3)), b]));
      const partyH = { ...boardHelpers, newsletterUrl };
      await mkdir(join(dist, "party-planner"), { recursive: true });
      await writeFile(join(dist, "party-planner", "index.html"), partyHub(partyH, { bookBoards: BOOK_BOARDS }));
      for (const n of PARTY_COUNTS) {
        await mkdir(join(dist, partyUrl(n).slice(1)), { recursive: true });
        await writeFile(join(dist, partyUrl(n).slice(1), "index.html"), partyPage(partyH, n, { bookBoards: BOOK_BOARDS, libraryByNumber, known: bySlug, builderLink }));
      }
      console.log(`Party Planner: hub + ${PARTY_COUNTS.length} guest-count pages`);
    }
    if (holidays.length) {
      const boardsBySlug = new Map(boards.map((b) => [b.slug, b]));
      const ingTitles = new Map(ingredients.map((i) => [i.slug, i.title]));
      const blogTitles2 = new Map(posts.map((post) => [post.slug, post.title]));
      await mkdir(join(dist, "holidays"), { recursive: true });
      await writeFile(join(dist, "holidays", "index.html"), holidaysHub(boardHelpers, holidays, { season: seasonRow(boardHelpers, holidays, boards, { kicker: "Coming up", link: false, id: "hol-season-h" }), posts, boards, bestCards: BEST_CARDS }));
      for (const hol of holidays) {
        await mkdir(join(dist, "holidays", hol.slug), { recursive: true });
        const pour = holidayPourBlock(boardHelpers, pairIdx, hol.slug);
        let holHtml = holidayPage(boardHelpers, hol, { boardsBySlug, known: ingTitles, blogTitles: blogTitles2, holidays });
        if (pour) {
          holHtml = holHtml
            .replace('<a href="#faq">Questions</a>', '<a href="#pour">What to pour</a><a href="#faq">Questions</a>')
            .replace('<section class="bl-section" id="faq"', `${pour}\n\n    <section class="bl-section" id="faq"`);
        }
        await writeFile(join(dist, "holidays", hol.slug, "index.html"), holHtml);
      }
      console.log(`Holiday Hub: ${holidays.length} holiday pages`);
    }
    if (pairIdx) {
      const pairSrc = join(root, "src", "pairings", "pairings.js");
      const pairScript = await readFile(pairSrc, "utf8");
      const pairJson = pairingsClientData(pairIdx, categoryArt, CATEGORY_ORDER);
      await writeFile(join(dist, "assets", "pairings.js"), pairScript);
      await writeFile(join(dist, "assets", "pairings-data.json"), pairJson);
      const pages = pairingPages(boardHelpers, pairIdx, {
        categoryArt,
        categories: CATEGORY_ORDER,
        boardsUsing,
        boardsBySlug: new Map(boards.map((b) => [b.slug, b])),
        scriptSrc: `/assets/pairings.js?v=${hash(pairScript)}`,
        dataSrc: `/assets/pairings-data.json?v=${hash(pairJson)}`,
        photos: new Set(await readdir(join(paths.public, "images", "pairings")).catch(() => []))
      });
      for (const pg of pages) {
        await mkdir(join(dist, dirname(pg.path)), { recursive: true });
        await writeFile(join(dist, pg.path), pg.html);
      }
      console.log(`Pairings Hub: ${pages.length} pages, ${pairIdx.drinks.length} drinks, ${pairIdx.foods.length} food guides, ${pairIdx.combos.length} combos, ${pairIdx.reasons.size} reasons`);
    }
    if (dietIdx) {
      const dietSrc = join(root, "src", "dietary", "dietary.js");
      const dietScript = await readFile(dietSrc, "utf8");
      const dietJson = dietaryClientData(dietIdx, CATEGORY_ORDER);
      await writeFile(join(dist, "assets", "dietary.js"), dietScript);
      await writeFile(join(dist, "assets", "dietary-data.json"), dietJson);
      const dietH = { ...boardHelpers, newsletterUrl, allBoards: boards, postSlugs: new Set(posts.map((p) => p.slug)) };
      const pages = dietaryPages(dietH, dietIdx, {
        categories: CATEGORY_ORDER,
        scriptSrc: `/assets/dietary.js?v=${hash(dietScript)}`,
        dataSrc: `/assets/dietary-data.json?v=${hash(dietJson)}`
      });
      for (const pg of pages) {
        await mkdir(join(dist, dirname(pg.path)), { recursive: true });
        await writeFile(join(dist, pg.path), pg.html);
      }
      console.log(`Dietary Hub: ${pages.length} pages, ${dietIdx.total} ingredients x 5 diets`);
    }
    console.log(`Board builder: ${builder.stats.items} ingredients, ${builder.stats.notes} pairing notes, ${builder.stats.prep} prep guides`);
  }

  // Topic hubs (12 Oct 2026): where one ingredient has an ingredient page plus
  // a pairing page, a buying guide or a blog deep dive, every one of those
  // pages carries the same "Everything on X" strip, so readers (and Google)
  // see the ingredient page as the hub and can move between the parts.
  if (ingredients.length) {
    const blogSet = new Set(posts.map((p) => p.slug));
    let strips = 0;
    for (const item of ingredients) {
      const parts = [[`/ingredients/${item.slug}/`, "Ingredient guide"]];
      if (existsSync(join(dist, "pairings", "food", item.slug, "index.html"))) parts.push([`/pairings/food/${item.slug}/`, "What goes with it"]);
      for (const g of new Set([...String(item.body || "").matchAll(/\/blog\/(best-[a-z0-9-]+)\//g)].map((m) => m[1]))) if (blogSet.has(g)) parts.push([`/blog/${g}/`, parts.some(([, l]) => l.startsWith("Best brands")) ? "More best buys" : "Best brands"]);
      const bp = String(item.board_post || item.boardPost || "").match(/^\/blog\/([^/]+)\//);
      if (bp && blogSet.has(bp[1]) && !/^best-/.test(bp[1])) parts.push([`/blog/${bp[1]}/`, /pairing/.test(bp[1]) ? "Signature pairing" : "Deep dive"]);
      if (blogSet.has(`${item.slug}-charcuterie-board`)) parts.push([`/blog/${item.slug}-charcuterie-board/`, "Board ideas"]);
      if (parts.length < 3) continue;
      for (const [path] of parts) {
        const file = join(dist, path, "index.html");
        if (!existsSync(file)) continue;
        let html = await readFile(file, "utf8");
        if (html.includes('class="topic-strip"')) continue;
        const strip = `<nav class="topic-strip" aria-label="Everything on ${escapeHtml(item.title)}"><span class="ts-k">Everything on ${escapeHtml(item.title)}</span>${parts.map(([href, label]) => (href === path ? `<span class="ts-cur" aria-current="page">${label}</span>` : `<a href="${href}">${label}</a>`)).join("")}</nav>`;
        let at = -1;
        if (path.startsWith("/blog/")) at = html.indexOf('<article class="post-body"');
        else { const hs = html.indexOf(path.startsWith("/ingredients/") ? '<header class="ing-header"' : '<header class="pr-food-hero"'); at = hs >= 0 ? html.indexOf("</header>", hs) + 9 : -1; }
        if (at < 9) continue;
        html = html.slice(0, at) + strip + html.slice(at);
        await writeFile(file, html);
        strips++;
      }
    }
    console.log(`Topic hubs: ${strips} strips`);
  }

  const feed = posts
    .map((post) => `- ${post.date} ${post.title} /blog/${post.slug}/`)
    .join("\n");
  await writeFile(join(dist, "blog-feed.txt"), `${feed}\n`);
}

// Site search. After everything is written, read every page's title,
// description and section from dist/ into one small JSON file that /search/
// filters in the browser. No server, no third-party search.
async function buildSearch() {
  const pages = [];
  const SECTION = { blog: "Article", ingredients: "Ingredient", boards: "Board", pairings: "Pairing", "party-planner": "Party Planner", holidays: "Holiday", printables: "Printable", "board-builder": "Tool", ebook: "Book", "around-the-world": "Book", books: "Book", shop: "Shop", about: "About", dietary: "Dietary", gifts: "Gift guide", newsletter: "Free printables" };
  // Names for the section front pages, the filter group of each section and a
  // picture for pages that have none of their own (2 Nov 2026).
  const HUBK = { boards: "Board Library", ingredients: "Ingredient library", pairings: "Pairings hub", holidays: "Holiday Hub", blog: "Blog", dietary: "Dietary hub", gifts: "Gift Guide", "party-planner": "Party Planner", shop: "Shop", newsletter: "Free printables", "board-builder": "Board Builder", about: "About", ebook: "Book", "around-the-world": "Book" };
  const CAT = { boards: "boards", ingredients: "ingredients", pairings: "pairings", blog: "guides", holidays: "holidays", gifts: "gifts", "party-planner": "planning", dietary: "planning", "board-builder": "planning", printables: "shop", shop: "shop", books: "shop", ebook: "shop", "around-the-world": "shop" };
  const FALLBACK = { boards: "/images/50-boards-01-classic-american-starter.webp", ingredients: "/images/ingredients/brie.jpg", pairings: "/images/wine-and-charcuterie-board.png", holidays: "/images/50-boards-20-thanksgiving.webp", gifts: "/images/50-boards-06-holiday-entertaining.webp", "party-planner": "/images/how-much-charcuterie-per-person.webp", dietary: "/images/50-boards-17-gluten-free.webp", newsletter: "/images/charcuterie-cheat-sheet.webp", blog: "/images/50-boards-29-book-club-afternoon.webp", "board-builder": "/images/50-boards-01-classic-american-starter.webp", about: "/images/50-boards-01-classic-american-starter.webp", shop: "/images/book-cover.jpg", ebook: "/images/book-cover.jpg", "around-the-world": "/images/book-cover.jpg" };
  async function walk(dir, rel) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (e.isDirectory()) {
        if (["assets", "images", "downloads", "search", "privacy", "thanks"].includes(e.name) && !rel) continue;
        await walk(join(dir, e.name), rel ? `${rel}/${e.name}` : e.name);
      } else if (e.name === "index.html" && rel) {
        const html = await readFile(join(dir, e.name), "utf8");
        if (/<meta name="robots" content="noindex/.test(html)) continue; // e.g. /pairings/list/ (15 Nov 2026)
        const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
        const h1 = ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || "").replace(/<[^>]+>/g, "").trim();
        const d = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
        const top = rel.split("/")[0];
        const kind = SECTION[top] || "Page";
        const hub = !rel.includes("/");
        const og = ((html.match(/<meta property="og:image" content="([^"]*)"/) || [])[1] || "").replace(/^https?:\/\/[^/]+/, "");
        const bookish = ["shop", "ebook", "books", "around-the-world", "printables"].includes(top);
        const ogOk = og && og.startsWith("/images/") && (bookish || !/book-cover\.jpg$/.test(og));
        const src = ogOk ? og : FALLBACK[top] || "";
        const img = src ? thumb(src, "s") : "";
        const collection = top === "boards" && !hub && !html.includes("<!--no-offers-->");
        const label = hub ? HUBK[top] || `${kind} hub` : collection ? "Board collection" : kind;
        pages.push({ ...(img ? { i: img } : {}), u: `/${rel}/`, t: (h1 || title).replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"'), d: d.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"'), k: label, c: CAT[top] || "more", ...(hub || collection ? { h: 1 } : {}) });
      }
    }
  }
  await walk(dist, "");
  // Outside /assets/ (2 Nov 2026): /assets/ is cached for a year, so returning
  // visitors kept searching an old copy. Here it is revalidated on every visit.
  await writeFile(join(dist, "search-index.json"), JSON.stringify(pages));
  await writeFile(join(dist, "llms.txt"), llmsTxt(pages));
  await mkdir(join(dist, "search"), { recursive: true });
  await writeFile(join(dist, "search", "index.html"), searchPage(pages.length));
  return pages.length;
}

// llms.txt (llmstxt.org): a plain-text map of the site for AI assistants,
// with the house standards stated once so answers quote them correctly.
function llmsTxt(pages) {
  const by = (u) => pages.find((p) => p.u === u);
  const line = (u, note = "") => { const p = by(u); return p ? `- [${p.t}](${siteUrl}${u})${note || (p.d ? `: ${p.d}` : "")}` : ""; };
  const guides = ["/blog/start-here/", "/blog/charcuterie-glossary/", "/blog/charcuterie-substitutions/", "/blog/whats-in-season/", "/blog/how-much-charcuterie-per-person/", "/blog/how-to-make-charcuterie-board/", "/blog/what-goes-on-charcuterie-board/", "/blog/best-cheese-charcuterie-board/", "/blog/wine-and-charcuterie-board/", "/blog/best-meats-charcuterie-board/", "/blog/what-bread-for-charcuterie-board/", "/blog/build-sequence/", "/blog/temperature-guide/", "/blog/how-long-charcuterie-board-last/", "/blog/make-charcuterie-board-night-before/", "/blog/grazing-table/", "/blog/charcuterie-board-for-large-group/", "/blog/salami-vs-pepperoni/", "/blog/pairing-by-contrast/"];
  return [
    "# Charcuterie Lab",
    "",
    `> Charcuterie boards built on purpose: what to buy, how much, the order to build it in, and why the pairings work. Written by ${AUTHOR_NAME}, author of the Charcuterie Lab books, who also runs a local charcuterie catering business.`,
    "",
    "House standards used on every page:",
    "- Amounts per guest, meat and cheese each: 2 oz before a meal, 3 oz when the board is the party food, 4 oz when it is dinner. Add 10% from 20 guests up.",
    "- Take cheese out before serving: aged hard 45-60 min, semi-firm 30-45 min, soft (brie, camembert) 20-30 min, fresh 15-20 min; cured meats about 20 min.",
    "- Food safety: perishable food out no more than 2 hours, 1 hour above 90°F (USDA).",
    "",
    "## Tools",
    line("/party-planner/"), line("/board-builder/"), line("/pairings/"), `- [Site search](${siteUrl}/search/): search every article, ingredient, board and pairing`,
    "",
    "## Core guides",
    ...guides.map((u) => line(u)).filter(Boolean),
    "",
    "## Sections",
    line("/ingredients/"), line("/boards/"), line("/holidays/"), line("/blog/"), line("/shop/"),
    "",
    "## Books",
    line("/ebook/"), line("/around-the-world/"), line("/books/keto-charcuterie-boards/"), line("/books/boards-for-two/"), line("/books/plant-based-charcuterie-boards/"),
    `- [Charcuterie gift guide](${siteUrl}/gifts/): board books, gifts under $25, stocking stuffers, white elephant, hostess and housewarming gifts, and gifts for cheese, wine, keto and vegan lovers`,
    "",
    "## About",
    line("/about/"),
    ""
  ].filter((x) => x !== undefined).join("\n");
}

// Where beehiiv sends a reader after the cheat sheet signup (set in the
// beehiiv form's Settings > Redirect to an external website). Not indexed.
// Newsletter landing (12 Oct 2026, trimmed 25 Oct): the signup freebies, what a
// weekly issue looks like, and the signup. The header "Free printables"
// button, the footer and social bio links point here.
const FREE_PRINTABLES = [
  ["/images/charcuterie-cheat-sheet.webp", "The Charcuterie Cheat Sheet", "How much to buy for 4 to 50 guests, the build order, fridge timing and four pairing rules.", "/downloads/charcuterie-cheat-sheet.pdf", "2 pages"],
  ["/images/book/look-shopping-list-sm.webp", "Board 01 from the book, free", "The Classic American Starter: shopping list with prices, timed build and swaps.", "/downloads/charcuterie-lab-free-board-01.pdf", "11 pages"]
];
// Big skim (25 Oct 2026): signup promises only the two above. The other lead
// PDFs (Top Picks, holiday countdown, pairing sheet, cheese card, board lists)
// stay as page-matched freebies via freebieFor() and go out one per issue,
// so they're no longer listed as a bundle here or on the thank-you page.

function newsletterPage() {
  const cards = FREE_PRINTABLES.map(([img, title, line, , size]) => `<li><img src="${img}" alt="" width="120" height="155" loading="lazy" decoding="async"><div><p class="nl-size">${escapeHtml(size)}</p><h3>${escapeHtml(title)}</h3><p>${escapeHtml(line)}</p></div></li>`).join("\n        ");
  return layout({
    title: "Free Charcuterie Printables and the Lab Report Newsletter",
    canonical: "/newsletter/",
    // Also had no JSON-LD. The page is the free-printables list plus the signup.
    head: [
      breadcrumbSchema([["Home", "/"], ["Newsletter", "/newsletter/"]]),
      collectionSchema(
        "/newsletter/",
        "Free charcuterie printables and the Lab Report",
        "The free Charcuterie Cheat Sheet and a full board plan from the book, plus one board idea, one pairing and one best buy every week.",
        FREE_PRINTABLES.map(([, title]) => [title, "/newsletter/"])
      )
    ].join("\n"),
    image: "/images/charcuterie-cheat-sheet.webp",
    description: "Get the free Charcuterie Cheat Sheet and a full board plan from the book, plus one board idea, one pairing and one best buy every week in the Lab Report.",
    body: `<main class="nl-page">
  <section class="nl-hero">
    <div class="nl-inner nl-hero-grid">
      <div>
        <p class="section-kicker">Free · weekly · leave any time</p>
        <h1>Free charcuterie printables, and one great board idea a week</h1>
        <p class="nl-lede">Join the Lab Report and get the Charcuterie Cheat Sheet straight away. Every week after that: one pairing that works and why, one board to build, the best buy of the week, and new printables the day they land.</p>
        <div class="nl-form" id="nl-top">${bhForm("nl-form-top", "newsletter_page_top")}</div>
        <p class="nl-fine">Free. No spam, no selling your address. <a href="/privacy/">Privacy</a>.</p>
      </div>
      <img class="nl-hero-img" src="/images/charcuterie-cheat-sheet.webp" alt="Page 1 of the Charcuterie Cheat Sheet" width="480" height="621" fetchpriority="high">
    </div>
  </section>
  <section class="nl-section">
    <div class="nl-inner">
      <h2>What you get when you sign up</h2>
      <p>Both are on the thank-you page the moment you join.</p>
      <ul class="nl-free">
        ${cards}
      </ul>
    </div>
  </section>
  <section class="nl-section nl-alt">
    <div class="nl-inner">
      <h2>What an issue looks like</h2>
      <p>One short email a week. Here's the shape of a typical issue:</p>
      <article class="nl-sample">
        <p class="nl-sample-subj"><strong>Subject:</strong> Why brie and honey work (and the $6 upgrade)</p>
        <h3>The pairing</h3>
        <p>Brie is rich and a little salty. Honey adds sweetness and a touch of acid, so each bite tastes lighter than either on its own. Warm the brie for 20 to 30 minutes first, or it tastes of almost nothing.</p>
        <h3>The board</h3>
        <p>A Friendsgiving board for 10: three cheeses, two meats, pears and candied pecans, with how much to buy and a 60-minute timeline.</p>
        <h3>The best buy</h3>
        <p>This week's pick from the buying guides, and the store-brand version that's nearly as good.</p>
        <h3>New this week</h3>
        <p>Some weeks, a free printable for subscribers only: a holiday countdown plan, a pairing card or a list to take to the store.</p>
      </article>
    </div>
  </section>
  <section class="nl-section">
    <div class="nl-inner nl-bottom">
      <h2>Get the cheat sheet now</h2>
      <div class="nl-form">${bhForm("nl-form-bottom", "newsletter_page_bottom")}</div>
      <details><summary>How often will you email me?</summary><p>Once a week, plus the odd note when a new printable or book lands.</p></details>
      <details><summary>Does it cost anything?</summary><p>No. The newsletter and the printables that come with it are free.</p></details>
      <details><summary>Can I leave?</summary><p>Yes. Every email has an unsubscribe link, and it works immediately.</p></details>
    </div>
  </section>
</main>`
  });
}

function cheatThanksPage() {
  return layout({
    title: "Your Cheat Sheet Is Ready | Charcuterie Lab",
    canonical: CHEAT_THANKS,
    description: "Download the free Charcuterie Cheat Sheet: how much to buy for 4 to 50 guests, the build order, fridge timing and four pairing rules.",
    head: `  <meta name="robots" content="noindex, follow">`,
    body: `<main class="ebook-page thanks-page">
  <section class="ebook-section">
    <div class="ebook-section-inner thanks-inner">
      <p class="section-kicker">You're in</p>
      <h1>Your cheat sheet is ready</h1>
      <div class="thanks-download">
        <img src="/images/charcuterie-cheat-sheet.webp" alt="Page 1 of the Charcuterie Cheat Sheet" width="480" height="621" decoding="async">
        <div>
          <p>Two printable pages: how much meat, cheese and crackers for 4 to 50 guests, the 7-step build order, when to take each cheese out of the fridge, and four pairing rules.</p>
          <p><a class="button primary" href="${CHEAT_PDF}" download>Download the cheat sheet (PDF)</a></p>
          <p class="thanks-extra" data-thanks-extra hidden><a class="button" href="#" download></a></p>
          <script>(function(){try{var x=JSON.parse(sessionStorage.getItem("cl-extra")||"null");if(!x||!x.u||x.u.charAt(0)!=="/")return;var p=document.querySelector("[data-thanks-extra]"),a=p.querySelector("a");a.href=x.u;a.textContent=x.l;p.hidden=false;sessionStorage.removeItem("cl-extra")}catch(e){}})();</script>
          <script>try{localStorage.setItem("cl-sub","1")}catch(e){}</script>
          <p class="thanks-note">A copy is on its way to your inbox too, with the first Lab Report. If it isn't there in a few minutes, check Promotions or Spam and drag it to your inbox so the next one lands.</p>
        </div>
      </div>
      <h2>Your bonus: a full board from the book</h2>
      <ul class="nl-free thanks-free">
        ${FREE_PRINTABLES.filter(([, , , href]) => href !== CHEAT_PDF).map(([img, title, line, href, size]) => `<li><img src="${img}" alt="" width="120" height="155" loading="lazy" decoding="async"><div><p class="nl-size">${escapeHtml(size)}</p><h3><a href="${href}"${href.endsWith(".pdf") ? " download" : ""}>${escapeHtml(title)}</a></h3><p>${escapeHtml(line)}</p></div></li>`).join("\n        ")}
      </ul>
      <h2>Next: one board, fully planned</h2>
      <p>The cheat sheet tells you how much. The book tells you exactly what: 50 boards, each with a shopping list, a timed build, placement steps and a swap for every ingredient. That's 28&cent; a board.</p>
      ${bookButtons("thanks_cheat")}
      <p class="thanks-note">Not sure yet? <a href="${SAMPLE_PDF}">Read board 01 free</a>, or plan your party with the <a href="/party-planner/">Party Planner</a>.</p>
    </div>
  </section>
</main>`
  });
}

// Netlify serves dist/404.html, with a 404 status, for any URL that doesn't
// exist. Not indexed. The search box is pre-filled from the missing URL's words.
function notFoundPage() {
  const links = [
    ["/blog/start-here/", "Start here", "New to boards? Five short lessons, from what to buy to your first board."],
    ["/boards/", "Board Library", "Boards for every occasion: how much to buy, a layout, the build steps and swaps, free."],
    ["/board-builder/", "Build a Board", "Pick your cheeses and meats; get a shopping list sized to your guest count."],
    ["/party-planner/", "Party Planner", "How much charcuterie for any number of guests, with a printable list."],
    ["/ingredients/", "Ingredients", "Every cheese, meat and extra: how it tastes, what to pair it with, what to buy."],
    ["/pairings/", "Pairings", "Wine, beer and food pairings for a charcuterie board."],
    ["/blog/", "All articles", "Board ideas, how-tos and the science of pairing."]
  ];
  return layout({
    title: "Page Not Found | Charcuterie Lab",
    canonical: "/",
    description: "That page has moved or doesn't exist. Search Charcuterie Lab or start from the Board Library, Board Builder or Party Planner.",
    head: `  <meta name="robots" content="noindex, follow">`,
    body: `<main class="search-main notfound-main">
  <section class="search-hero">
    <p class="section-kicker">404 · Page not found</p>
    <h1>That page isn't on the board</h1>
    <p>It may have moved, or the link has a typo. Search for what you were after, or start from one of these.</p>
    <form class="search-form" role="search" action="/search/" method="get">
      <label class="sr-only" for="nf-q">Search the site</label>
      <input id="nf-q" name="q" type="search" placeholder="Try brie, 20 people, what wine goes with gouda&hellip;" autocomplete="off">
      <button class="button primary" type="submit">Search</button>
    </form>
  </section>
  <section class="fx-p-free notfound-links" aria-label="Popular pages">
    <div class="fx-p-free-grid">
      ${links.map(([href, t, d]) => `<a class="fx-p-free-card" href="${href}"><div><h2>${escapeHtml(t)}</h2><p>${escapeHtml(d)}</p><span class="fx-more">Open &rarr;</span></div></a>`).join("\n      ")}
    </div>
  </section>
  <section class="notfound-book">
    <h2>Want every board fully planned?</h2>
    <p>The book has 50 boards, each with a shopping list, a timed build and a swap for every ingredient.</p>
    ${bookButtons("not_found")}
  </section>
</main>
<script>
(function(){try{var w=decodeURIComponent(location.pathname).replace(/\\.html?$/,"").split("/").pop()||decodeURIComponent(location.pathname).split("/").filter(Boolean).pop()||"";w=w.replace(/[-_]+/g," ").replace(/\\b(charcuterie|board|blog)\\b/gi," ").replace(/\\s+/g," ").trim();if(w)document.getElementById("nf-q").value=w}catch(e){}})();
</script>`
  });
}

function searchPage(count) {
  // Search page (2 Nov 2026): the engine is /assets/search.js (loaded on every
  // page for the header panel). This page adds filter buttons, "Show more",
  // a typo note and a browse page for before anyone types.
  const m = new Date().getMonth();
  const seasonal = m === 9 ? [["/holidays/halloween/", "Halloween boards"], ["/holidays/thanksgiving/", "Thanksgiving boards"]]
    : m === 10 ? [["/holidays/thanksgiving/", "Thanksgiving boards"], ["/gifts/", "Gift Guide"]]
    : m === 11 ? [["/holidays/christmas/", "Christmas boards"], ["/holidays/new-years-eve/", "New Year's Eve"]]
    : m === 0 ? [["/holidays/lunar-new-year/", "Lunar New Year boards"], ["/holidays/super-bowl/", "Super Bowl boards"], ["/holidays/valentines-day/", "Valentine's Day"]]
    : m === 1 ? [["/holidays/valentines-day/", "Valentine's Day"], ["/holidays/super-bowl/", "Super Bowl boards"]]
    : m <= 3 ? [["/holidays/easter/", "Easter boards"], ["/boards/", "Board Library"]]
    : [["/blog/charcuterie-board-ideas/", "Charcuterie board ideas"], ["/boards/", "Board Library"]];
  const popular = [...seasonal, ["/blog/how-much-charcuterie-per-person/", "How much per person"], ["/pairings/food/brie/", "What goes with brie"], ["/gifts/under-25/", "Gifts under $25"], ["/boards/for-two/", "Boards for two"], ["/boards/keto-low-carb/", "Keto boards"], ["/blog/best-costco-charcuterie-items/", "Costco picks"]];
  const sections = [
    ["/boards/", "Board Library", "155 boards with amounts, build steps and swaps", "/images/50-boards-01-classic-american-starter.webp"],
    ["/ingredients/", "Ingredients", `${INGREDIENT_COUNT} cheeses, meats and extras`, "/images/ingredients/brie.jpg"],
    ["/pairings/", "Pairings", "What goes with what, and why", "/images/wine-and-charcuterie-board.png"],
    ["/party-planner/", "Party Planner", "How much to buy for any crowd", "/images/how-much-charcuterie-per-person.webp"],
    ["/holidays/", "Holidays", "Every holiday, planned", "/images/50-boards-20-thanksgiving.webp"],
    ["/gifts/", "Gift Guide", "For every board lover", "/images/50-boards-06-holiday-entertaining.webp"],
    ["/blog/best-charcuterie-brands/", "Best buys", "The best brand of everything", "/images/50-boards-29-book-club-afternoon.webp"],
    ["/shop/", "Shop", "Books and printable plans", "/images/book-cover.jpg"]
  ];
  return layout({
    title: "Search Charcuterie Lab",
    canonical: "/search/",
    description: "Search every Charcuterie Lab article, ingredient, board, pairing and printable.",
    head: `  <meta name="robots" content="noindex, follow">`,
    body: `<main class="search-main">
  <section class="search-hero">
    <p class="section-kicker">Search</p>
    <h1>Find a board, ingredient or answer</h1>
    <form class="search-form" role="search" action="/search/" method="get" data-search-form>
      <label class="sr-only" for="q">Search the site</label>
      <input id="q" name="q" type="search" placeholder="Try brie, 20 people, what wine goes with gouda&hellip;" autocomplete="off" autofocus>
      <button class="button primary" type="submit">Search</button>
    </form>
    <p class="search-count" data-search-count data-default="${count} pages: boards, ingredients, pairings, guides and printables.">${count} pages: boards, ingredients, pairings, guides and printables.</p>
    <p class="search-fix" data-search-fix hidden></p>
    <div class="search-filters" data-search-filters role="group" aria-label="Filter results"></div>
  </section>
  <ol class="search-results" data-search-results></ol>
  <p class="bl-more-wrap"><button type="button" class="button bl-more" data-search-more hidden>Show more</button></p>
  <section class="search-empty" data-search-empty aria-label="Browse the site">
    <h2>Popular right now</h2>
    <div class="search-pop">${popular.map(([u, t]) => `<a href="${u}">${escapeHtml(t)}</a>`).join("")}</div>
    <h2>Browse by section</h2>
    <div class="search-sections">${sections.map(([u, t, d, img]) => `<a href="${u}"><img src="${escapeHtml(thumb(img, "s"))}" alt="" width="96" height="72" loading="lazy" decoding="async"><span><strong>${escapeHtml(t)}</strong><span>${escapeHtml(d)}</span></span></a>`).join("")}</div>
  </section>
</main>`
  });
}

await build();
{ const r = await OFFERS.inject(dist, OFFER_CTX); console.log(`Offers: ${r.n} pages (email box high on ${r.hi}, paid card under it on ${r.near}), ${Object.entries(r.counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")}`); }
console.log(`Search index: ${await buildSearch()} pages`);
{ const g = await injectGuideLinks(dist); console.log(`Guide links: ${g.links} ingredient pages link to their buying guide (${g.mapped} mapped)`); }
await injectDietaryBooks(dist);
{ const t = await injectTools(dist); console.log(`Tools boxes: ${t.boxes} pages, board tile linked on ${t.tiles}${t.missed.length ? `; missed: ${t.missed.join(", ")}` : ""}`); }
{ const b = await injectBookLines(dist); console.log(`Book lines: ${b.done.length} posts${b.missed.length ? `; missed: ${b.missed.join(", ")}` : ""}`); }
{
  const data = await loadBudget(root);
  const hub = await writeByPriceHub(dist, { layout, escapeHtml, jsonForScript, absoluteUrl, thumb: (x, z) => thumb(x, z) }, data);
  const r = await injectBudgetBoxes(dist, data);
  console.log(`Budget book: by-price hub ${hub ? "built" : "skipped"}, price box on ${r.pages} pages${r.missed.length ? `; missed: ${r.missed.join(", ")}` : ""}`);
}
{ const s = await injectBookShelf(dist, root, (x) => thumb(x, "s")); console.log(`Book shelf: ${s.pages} pages (${Object.entries(s.bySec).map(([k, v]) => `${k} ${v}`).join(", ")}); ${s.removed} older book promos replaced; first book ${Object.entries(s.counts).map(([k, v]) => `${k} ${v}`).join(", ")}${s.off.length ? `; outside 40-60%: ${s.off.length} (${s.off.slice(0, 8).join(", ")})` : ""}${s.none.length ? `; no spot: ${s.none.join(", ")}` : ""}`); }
{ const x = await injectExplainerBuys(dist); console.log(`What-to-buy boxes: ${x.done.length} explainers, ${x.picks} picks${x.missed.length ? `; missed: ${x.missed.join(", ")}` : ""}`); }
{ const x = await injectPartyBuys(dist); console.log(`Party Planner what-to-buy boxes: ${x.done.length} count pages, ${x.picks} picks`); }
{ const x = await injectIngredientBuys(dist); console.log(`Ingredient buy boxes: ${x.done.length} pages, ${x.picks} picks${x.none.length ? `; guide has no Amazon picks: ${x.none.length}` : ""}`); }
{ const x = await injectDietBuys(dist); console.log(`Dietary buy boxes: ${x.done.length} pages, ${x.picks} picks${x.missed.length ? `; missed: ${x.missed.join(", ")}` : ""}`); }
{ const x = await injectPairingBuys(dist); console.log(`Buy the pair: ${x.boxes} boxes (${x.drinkBoxes} on drink pages) on ${x.pages} food pairing pages, ${x.links} "Our picks" links${x.none.length ? `; no spot: ${x.none.join(", ")}` : ""}`); }
{ const a = await injectAffiliate(dist); console.log(`Amazon: ${a.tagged} tagged links on ${a.pages} pages, notice under the H1 on ${a.notes}${a.noH1.length ? `; no H1 for the notice: ${a.noH1.slice(0, 5).join(", ")}` : ""}`); }
{ const o = await outboundLinks(dist); console.log(`Outbound: ${o.moved} inline citations moved to Sources on ${o.pages} pages; OneLink on ${o.onelink} pages; 0 Amazon search links`); }
{ const q = await injectQuickSubscribe(dist); console.log(`Quick subscribe bar: under the H1 on ${q.pages} pages${q.noH1.length ? `; no H1: ${q.noH1.slice(0, 5).join(", ")}` : ""}`); }
{ const c = await calmHubs(dist); console.log(`Calm pages: ${c.join(", ")}`); }
{ const x = await injectBoardExtras(dist, root); console.log(`Board extras: holiday countdown on ${x.holiday} boards, Make it your own on ${x.swaps}`); }
{
  const covers = [
    { title: "50 Boards Built by Science", cover: "/images/book-cover.jpg", page: "/ebook/", price: ebookPrice },
    { title: IMPOSSIBLE_BOOK.title || "Impossible Boards", cover: IMPOSSIBLE_BOOK.cover, page: "/books/impossible-boards/", price: IMPOSSIBLE_BOOK.ebookPrice },
    ...(worldIsLive(WORLD_BOOK) ? [{ title: "Around the World in 16 Boards", cover: WORLD_BOOK.cover, page: "/around-the-world/", price: WORLD_BOOK.ebookPrice }] : []),
    ...(TWO_BOOK.ebookUrl ? [{ title: "Boards for Two", cover: TWO_BOOK.cover, page: "/books/boards-for-two/", price: TWO_BOOK.ebookPrice }] : []),
    ...(GUIDE_BOOK.ebookUrl ? [{ title: "The Ingredient Guide", cover: GUIDE_BOOK.cover, page: "/ingredients/", price: GUIDE_BOOK.ebookPrice }] : []),
    ...(KETO_BOOK.ebookUrl ? [{ title: "Keto & Low-Carb Boards", cover: KETO_BOOK.cover, page: "/books/keto-charcuterie-boards/", price: KETO_BOOK.ebookPrice }] : []),
    ...(PLANT_BOOK.ebookUrl ? [{ title: "15 Show-Stopping Plant-Based Boards", cover: PLANT_BOOK.cover, page: "/books/plant-based-charcuterie-boards/", price: PLANT_BOOK.ebookPrice }] : [])
  ].filter((c) => c.cover);
  const b = await injectBands(dist, { thumb });
  console.log(`Hub photo bands: ${b.join(", ")}`);
}
{ const g = await injectGiftLinks(dist); console.log(`Gift links: ${g.lines} pages point at their matching gift guides, ${g.boxes} gift posts carry a guide box${g.missing.length ? `; missing: ${g.missing.join(", ")}` : ""}`); }
{ const t = await injectTableLinks(dist); console.log(`Table links: ${t.names} product names in comparison tables now link to their pick on ${t.pages} pages; ${t.prices} Check price cells link to the product`); }
{ const t = await injectBestTables(dist, root); console.log(`Best Buys tables: ${t.table} of ${t.pages} guides get a comparison table, ${t.choose} get How to choose, ${t.oz} of ${t.food} food guides show a price per ounce${t.noOz.length ? `; none for: ${t.noOz.join(", ")}` : ""}${t.missed.length ? `; no spot for tips: ${t.missed.join(", ")}` : ""}`); }
{ const o = await injectOzBars(dist); console.log(`Price per ounce bars: ${o.pages} Best Buys tables`); }
{ const x = await injectCloseups(dist, root); console.log(`Comparison close-ups: ${x.done.length} posts${x.missed.length ? `; missed: ${x.missed.join(", ")}` : ""}`); }
{ const g = await injectGlossaryLinks(dist); console.log(`Glossary links: ${g.links} words on ${g.pages} pages link to their meaning`); }
{ const p = await pushLinks(dist); console.log(`Page-two pushes: ${p.links} body links on ${p.pages} pages (${p.report.filter(([, n]) => n < 3).map(([t, n]) => `${t} ${n}`).join(", ") || "every target 3+"})`); }
// The board ideas page (23 Nov 2026): fill the finder, stats and holiday
// mounts last, after every pass that rewrites body text.
if (IDEAS_DATA) {
  const f = join(dist, ...IDEAS_PATH.split("/").filter(Boolean), "index.html");
  const t = await readFile(f, "utf8");
  const u = boardIdeasHtml(t, { thumb }, IDEAS_DATA);
  if (u === t || /<div data-board-(ideas|stats|holidays|picks)><\/div>/.test(u)) throw new Error("Board ideas page: a mount was not filled");
  await writeFile(f, u);
  console.log(`Board ideas page: ${(u.match(/<li class="bi-card/g) || []).length} idea cards`);
}
// Links written as raw HTML (:::html blocks, generated hubs) skip resolveSiteLink,
// so a last pass points every link to a merged post straight at its survivor
// instead of through a 301 (10 Nov 2026).
{
  const merged = linkIndex.merged || {};
  const target = (v) => (v.startsWith("/") ? v : `/blog/${v}/`);
  const re = new RegExp(`href="(?:https://charcuterielab\\.com)?/blog/(${Object.keys(merged).map((k) => k.replace(/[-]/g, "\\-")).join("|")})/?(#[^"]*)?"`, "g");
  let n = 0;
  async function sweep(dir) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const f = join(dir, e.name);
      if (e.isDirectory()) await sweep(f);
      else if (e.name.endsWith(".html")) {
        const t = await readFile(f, "utf8");
        const u = t.replace(re, (m, slug, hash = "") => { n++; return `href="${target(merged[slug])}${hash}"`; });
        if (u !== t) await writeFile(f, u);
      }
    }
  }
  if (Object.keys(merged).length) await sweep(dist);
  console.log(`Merged-post links: ${n} pointed straight at the surviving page`);
}
if (missingThumbs.size) console.log(`Images with no thumbnail yet (${missingThumbs.size}), run: py scripts/make-thumbs.py -> ${[...missingThumbs].slice(0, 8).join(", ")}${missingThumbs.size > 8 ? " ..." : ""}`);
{
  const n = metaCutReport();
  if (n) console.log(`Meta descriptions cut: ${n} descriptions run over ${META_LIMIT} characters, so Google is shown an ellipsis mid-sentence`);
}
// Gumroad off the content pages (25 Nov 2026): printables stay on the shop,
// Party Planner, holiday and book pages only. Runs last, after every offer pass.
{
  const g = await injectGumroadOff(dist);
  console.log(`Gumroad off: ${g.pages} pages (${Object.entries(g.totals).map(([k, v]) => `${k} ${v}`).join(", ")})${g.left.length ? `; still linking Gumroad in the body: ${g.left.slice(0, 10).join(", ")}${g.left.length > 10 ? ` +${g.left.length - 10}` : ""}` : ""}`);
}
// Board-idea posts: the $3 plan of the board they're about (21 Dec 2026 test).
{ const x = await injectBoardPostPlans(dist); console.log(`Board plan cards on posts: ${x.done.length}${x.missed.length ? `; missed: ${x.missed.join(", ")}` : ""}`); }
// The book banner at the halfway point of every page (29 Dec 2026). Last, because every pass above changes page length.
{ const x = await centerShelves(dist); console.log(`Book banner centered: ${x.pages} pages; outside 40-60%: ${x.off.length}${x.off.length ? ` (${x.off.slice(0, 40).join(", ")})` : ""}${x.stuck.length ? `; not moved: ${x.stuck.join(", ")}` : ""}`); }
{ const s = await fixSchemas(dist); console.log(`Structured data: picture added to ${s.images} articles, ${s.dropped} questions not on their page dropped`); }
console.log("Built Charcuterie Lab into dist/");
