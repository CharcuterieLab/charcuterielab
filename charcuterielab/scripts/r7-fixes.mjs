// Visitor review round 7 fixes (6 Dec 2026), as a post-build pass.
// 1. Dates that pass: notes on the Hanukkah, wine advent calendar and
//    personalized board guides switch by the visitor's date (data-cl-when),
//    the same way the Christmas shipping line does. The build-day text is in
//    the HTML for search engines; the script swaps it on load.
// 6. The second email ask moves down on comparison posts (/blog/*-vs-*/),
//    holiday hubs (/holidays/<x>/) and the boards hub, so the two asks are no
//    longer about one screen apart.

const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
const long = (d) => new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
const attr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// steps: [[lastDay, html], ...] in date order; after the last day the element hides
export function when(tag, cls, steps) {
  const cur = steps.find(([d]) => d >= TODAY);
  const html = cur ? cur[1] : "";
  return `<${tag} class="${cls}" data-cl-when="${attr(JSON.stringify(steps))}"${html ? "" : " hidden"}>${html}</${tag}>`;
}
export const WHEN_JS = `<script data-cl-when-js>(function(){try{var t=new Date(),d=t.getFullYear()+"-"+("0"+(t.getMonth()+1)).slice(-2)+"-"+("0"+t.getDate()).slice(-2);document.querySelectorAll("[data-cl-when]").forEach(function(e){var S=JSON.parse(e.getAttribute("data-cl-when")),h="";for(var i=0;i<S.length;i++){if(S[i][0]>=d){h=S[i][1];break}}if(h){e.innerHTML=h;e.hidden=false}else{e.hidden=true}})}catch(x){}})();</script>`;

const HANUKKAH = [
  ["2026-11-30", "<strong>Order by:</strong> Hanukkah 2026 starts the evening of Friday, Dec 4. Order by about Nov 30 so gifts arrive before the first night."],
  ["2026-12-03", "<strong>Order by:</strong> Hanukkah starts Friday evening, Dec 4. Standard shipping is too slow for the first night now, so pick two-day shipping, a local cheese shop, or an instant ebook."],
  ["2026-12-12", "<strong>Hanukkah is on:</strong> it runs through Saturday, Dec 12, so there are nights left. Two-day shipping still lands for the later nights, a local cheese shop works today, and an ebook is instant."]
];
const ADVENT = [
  ["2026-11-30", ""],
  ["2026-12-24", "<strong>Already December?</strong> A calendar that starts late still works: open one bottle a night from the day it arrives, or two a night to catch up. A 12-day calendar can start as late as Dec 13. Popular calendars sell out, so check stock before you order."],
  ["2027-01-31", "<strong>The 2026 calendars are done.</strong> We'll update this page when the 2027 calendars come out."]
];
const ENGRAVE = [
  ["2026-11-26", ""],
  ["2026-12-24", "<strong>Ordering now?</strong> Engraving adds days before a board ships, so check each maker's Christmas cutoff on the product page before you order. Past it? Give a printed note that the board is on its way, and order it after the holidays."]
];
const HANUKKAH_FAQ_OLD = "Order gifts that ship by about Nov 30 so they arrive before the first night.";
const HANUKKAH_FAQ_NEW = "For the first night, order about a week ahead (by Nov 30 in 2026). For the later nights, two-day shipping or a local cheese shop still works.";

function bumpDate(html, d) {
  return html
    .replace(/(<p class="gf-byline"><span class="byline">By <a href="\/about\/">Jimmy Wilson<\/a> · Updated )[^<]*/, `$1${long(d)}`)
    .replace(/"dateModified":"[^"]*"/g, `"dateModified":"${d}"`);
}

function gifts(html, path) {
  let n = 0;
  if (path === "/gifts/hanukkah/") {
    html = html.replace(/<p class="gf-ship"><strong>Order by:<\/strong>[^<]*<\/p>/, () => { n++; return when("p", "gf-ship", HANUKKAH); });
    html = html.split(HANUKKAH_FAQ_OLD).join(HANUKKAH_FAQ_NEW);
    html = bumpDate(html, "2026-12-06");
  }
  if (path === "/gifts/wine-advent-calendars/" || path === "/gifts/personalized-boards/") {
    const steps = path.includes("advent") ? ADVENT : ENGRAVE;
    html = html.replace('<p class="gf-ship" data-gf-ship', () => { n++; return `${when("p", "gf-ship gf-when", steps)}\n<p class="gf-ship" data-gf-ship`; });
    html = bumpDate(html, path.includes("advent") ? "2026-12-08" : "2026-12-06"); // advent refreshed 8 Dec (gift hub audit v3)
  }
  return { html, n };
}

// the whole element starting at `at` (balanced on tag name)
function elementAt(html, at, tag) {
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "g");
  re.lastIndex = at;
  let depth = 0;
  for (let m; (m = re.exec(html));) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(at, m.index + m[0].length);
  }
  return "";
}

// move `box` so it sits before the opening tag found by `findAt` (searched after the box)
function moveBefore(html, box, findAt) {
  const from = html.indexOf(box);
  if (from < 0) return null;
  const rest = html.slice(0, from) + html.slice(from + box.length);
  const at = findAt(rest, from);
  if (at == null || at <= from) return null;
  return rest.slice(0, at) + box + "\n" + rest.slice(at);
}

function asks(html, path) {
  // comparison posts: before the second section heading below the box
  if (/^\/blog\/[^/]+-vs-[^/]+\/$/.test(path) && html.includes('<aside class="fx-hi"')) {
    const box = elementAt(html, html.indexOf('<aside class="fx-hi"'), "aside");
    const out = moveBefore(html, box, (s, from) => {
      let at = from;
      for (let k = 0; k < 2; k++) { at = s.indexOf("<h2", at + 1); if (at < 0) return null; }
      return at;
    });
    if (out) return { html: out, n: 1 };
  }
  // holiday hubs: after the board ideas section
  if (/^\/holidays\/[^/]+\/$/.test(path) && html.includes('<aside class="fx-hi"')) {
    const box = elementAt(html, html.indexOf('<aside class="fx-hi"'), "aside");
    const out = moveBefore(html, box, (s, from) => {
      const ideas = s.indexOf('aria-labelledby="ideas-h"', from);
      if (ideas < 0) return null;
      const st = s.lastIndexOf("<section", ideas);
      return st + elementAt(s, st, "section").length;
    });
    if (out) return { html: out, n: 1 };
  }
  // boards hub: after the "boards for the season" row
  if (path === "/boards/" && html.includes('<section class="bl-section bl-signup"')) {
    const box = elementAt(html, html.indexOf('<section class="bl-section bl-signup"'), "section");
    const out = moveBefore(html, box, (s, from) => {
      const st = s.indexOf('<section class="season-row"', from);
      if (st < 0) return null;
      return st + elementAt(s, st, "section").length;
    });
    if (out) return { html: out, n: 1 };
  }
  return { html, n: 0 };
}

export function r7Fixes(html, path) {
  let n = 0;
  let r = gifts(html, path); html = r.html; n += r.n;
  r = asks(html, path); html = r.html; n += r.n;
  if (html.includes("data-cl-when=") && !html.includes("data-cl-when-js")) html = html.replace(/<\/main>/, `${WHEN_JS}\n</main>`);
  return { html, n };
}
