// Visitor review round 9 (28 Dec 2026): Christmas lines that outlive Christmas.
// 40 pages still said "Planning Christmas?" after Dec 25: the closing banner on
// holiday posts, the holiday notes on drink pages (which also still showed
// Thanksgiving), and a paragraph in 9 Best Buys guides. Each now switches by the
// visitor's date with the same data-cl-when script as the round 7 notes:
// Christmas until Dec 25, New Year's Eve until Dec 31, then the Super Bowl and
// Valentine's Day (both Sun, Feb 14, 2027), hidden until next autumn.
import { when, WHEN_JS } from "./r7-fixes.mjs";

const NYE = "/holidays/new-years-eve/";
const SB = "/holidays/super-bowl/";
const VD = "/holidays/valentines-day/";

const BANNER_NYE = `<a class="bl-banner hol-post-link" href="${NYE}"><span class="bl-banner-k">Planning New Year's Eve?</span> <strong>See the New Year's Eve hub</strong> <span>board ideas, a countdown plan and how much to buy &rarr;</span></a>`;
const BANNER_FEB = `<a class="bl-banner hol-post-link" href="${SB}"><span class="bl-banner-k">Feb 14: the Super Bowl and Valentine's Day</span> <strong>See the game-day boards</strong> <span>snack boards, how much food and a date-night board for the same day &rarr;</span></a>`;

const NOTE_NYE = `Planning New Year's Eve? <a href="${NYE}">See the full board plan</a>.`;
const NOTE_FEB = `The Super Bowl and Valentine's Day are both on Feb 14. <a href="${SB}">See the game-day boards</a> or <a href="${VD}">the Valentine's boards</a>.`;

const PARA_NYE = `<strong>Planning New Year's Eve?</strong> Round it out with our <a href="/blog/new-years-eve-appetizers/">New Year's Eve appetizers</a>, and everything else is on the <a href="${NYE}">New Year's Eve page</a>.`;
const PARA_FEB = `<strong>Hosting on Feb 14?</strong> The Super Bowl and Valentine's Day fall on the same day this year: see the <a href="${SB}">game-day boards</a> and the <a href="${VD}">Valentine's boards</a>.`;

// [lastDay, html]: shown through lastDay; "" hides it for that stretch.
const steps = (xmas, nye, feb) => [["2026-12-25", xmas], ["2026-12-31", nye], ["2027-02-14", feb], ["2027-10-31", ""], ["2027-12-25", xmas]];

export function seasonHandoff(html, path) {
  let n = 0;
  // 1. Closing banner on holiday posts
  html = html.replace(/<a class="bl-banner hol-post-link" href="\/holidays\/christmas\/">[\s\S]*?<\/a>/g, (m) => { n++; return when("div", "cl-season", steps(m, BANNER_NYE, BANNER_FEB)); });
  // 2. Holiday notes on drink pages
  html = html.replace(/<p class="bl-note">(Planning Christmas &amp; Holiday Parties\? <a href="\/holidays\/christmas\/">[^<]*<\/a>\.)<\/p>/g, (m, inner) => { n++; return when("p", "bl-note", steps(inner, NOTE_NYE, NOTE_FEB)); });
  html = html.replace(/<p class="bl-note">(Planning Thanksgiving &amp; Friendsgiving\? <a href="\/holidays\/thanksgiving\/">[^<]*<\/a>\.)<\/p>/g, (m, inner) => { n++; return when("p", "bl-note", [["2027-09-30", ""], ["2027-11-25", inner]]); });
  // 3. "Planning Christmas?" paragraph in the Christmas buying guides
  html = html.replace(/<p>(<strong>Planning Christmas\?<\/strong>[\s\S]*?)<\/p>/g, (m, inner) => { n++; return when("p", "cl-season-p", steps(inner, PARA_NYE, PARA_FEB)); });
  if (n && !html.includes("data-cl-when-js")) html = html.replace(/<\/main>/, `${WHEN_JS}\n</main>`);
  return { html, n };
}
