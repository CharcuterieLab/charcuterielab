// 28 Dec 2026 (visitor review round 9, fix 5): the last 21 posts with 150+
// words of plain paragraphs in a row get a subhead at a natural turn. The
// words stay the same; each entry names the paragraph the subhead goes before
// (by its opening words) and the subhead. Level: h3 under an h2, h4 under an h3.
const BREAKS = {
  "/blog/blue-cheese-charcuterie-board/": [["Cambozola (Germany", "Three more worth finding"]],
  "/blog/aged-cheddar-charcuterie-board/": [["Prosciutto or bresaola:", "Meat, honey and chutney"]],
  "/blog/brie-charcuterie-board/": [["The rind is what makes brie brie", "Why the rind matters"]],
  "/blog/cocktail-party-board/": [["This changes the design rules", "The new design rules"]],
  "/blog/capicola/": [["American capicola is typically seasoned", "American capicola vs Italian coppa"], ["On the board, fold slices loosely", "How to fold and arrange it"]],
  "/blog/nduja-charcuterie-board/": [["The flavor profile:", "What it tastes like"], ["Amount: 2", "How much to serve"], ["Young Pecorino Romano", "Other cheeses, and what to avoid"]],
  "/blog/charcuterie-unhealthy/": [["A 2 oz appetizer serving", "What that means for a board"]],
  "/blog/wine-only/": [["Bourbon and aged Gouda", "Whiskey matches"], ["Calvados (apple brandy)", "Brandy and port matches"]],
  "/blog/temperature-guide/": [["Fat needs to soften", "The fat effect"], ["What you're waiting for", "Signs it's ready"]],
  "/blog/charcuterie-board-appetizer/": [["The clearing of the appetizer board", "Why clearing it matters"]],
  "/blog/cheese-advent-calendar-uk/": [["Two things to know. Ocado", "Two things to know"], ["A rough British shopping list", "A twelve-night shopping list"]],
  "/blog/types-of-cured-meat/": [["In the US, these words usually mean", "What \u201cuncured\u201d means"]],
  "/blog/charcuterie-board-chocolate/": [["It only works with dark chocolate", "Which chocolate and which cheese"]],
  "/blog/brie/": [["The one science fact that surprises", "Yes, you eat the rind"]],
  "/blog/charcuterie-vs-cheese-board/": [["If cheese is your anchor", "Build around your anchor"]],
  "/blog/pairing-by-contrast/": [["This is a practical argument for contrast", "What it means for your board"]],
  "/blog/bresaola/": [["How it's made: lean top round", "How bresaola is made"]],
  "/blog/castelvetrano/": [["The mild bitterness from the olive", "Bitterness as a palate cleanser"]],
  "/blog/aged-cheddar/": [["The crystalline white deposits", "What the crunchy crystals are"], ["Temperature: Remove aged cheddar", "Temperature and quantity"]],
  "/blog/charcuterie-board-crackers/": [["The two-category approach ensures", "Why two kinds"]],
  "/blog/texture-contrast/": [["A second effect works across the whole board", "Why variety keeps you eating"]],
};
const plain = (s) => s.replace(/<[^>]+>/g, "").replace(/&#39;|&rsquo;|&#x27;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

export function wallBreaks(html, path) {
  const list = BREAKS[path];
  if (!list || html.includes('class="wall-h"')) return { html, n: 0 };
  let n = 0;
  for (const [start, head] of list) {
    const re = /<p>((?:(?!<\/p>)[\s\S])*?)<\/p>/g;
    let m;
    while ((m = re.exec(html))) {
      if (!plain(m[1]).replace(/[\u2018\u2019]/g, "'").startsWith(start)) continue;
      const before = html.slice(0, m.index);
      const lastH = [...before.matchAll(/<h([234])[\s>]/g)].pop();
      const lv = lastH && lastH[1] === "3" ? 4 : 3;
      html = before + `<h${lv} class="wall-h">${head}</h${lv}>\n` + html.slice(m.index);
      n++;
      break;
    }
  }
  return { html, n };
}
export const WALL_PAGES = Object.keys(BREAKS);
