// Christmas boards push (7 Dec 2026). The tree board post had no Google
// impressions in 28 days and the wreath post sits at position 25, while the
// pages below get Christmas traffic. Each gets one plain line pointing to both
// posts and the 25-idea hub, placed before its second section heading.
const PAGES = new Set([
  "/blog/best-store-bought-christmas-cookies/",
  "/blog/best-mulled-wine/",
  "/blog/mulled-wine-recipe/",
  "/blog/best-panettone/",
  "/blog/christmas-wine-and-cheese-pairing/",
]);
const LINE = `<p class="xm-boards"><strong>Building a Christmas board?</strong> Try a <a href="/blog/christmas-tree-charcuterie-board/">Christmas tree charcuterie board</a> (rows of cheese, salami and rosemary on a long board) or a <a href="/blog/christmas-wreath-charcuterie-board/">Christmas wreath charcuterie board</a> around a bowl of dip, or pick from <a href="/holidays/christmas/">25 Christmas charcuterie board ideas</a>.</p>`;

export function christmasUp(html, path) {
  if (!PAGES.has(path) || html.includes('class="xm-boards"')) return { html, n: 0 };
  const main = html.indexOf("<main");
  let at = html.indexOf("<h2", main);
  if (at < 0) return { html, n: 0 };
  at = html.indexOf("<h2", at + 3);
  if (at < 0) return { html, n: 0 };
  return { html: html.slice(0, at) + LINE + "\n" + html.slice(at), n: 1 };
}
