// 28 Dec 2026 (visitor review round 9, fixes 7 and 8).
//  - Best Buys guides with 6+ picks show the table and the top 3 pick cards;
//    picks 4 and up sit behind one "Show picks 4 to N" button.
//  - Board hubs show the first 3 boards in each group, with "Show all N".
// Everything stays in the page (hidden="until-found", so find-in-page still
// reaches it), and a link or jump to anything inside opens it first.
const FOLD_JS = `<script data-cl-fold>(function(){function op(f){if(!f||!f.hasAttribute("hidden"))return;var g=f.getAttribute("data-cl-fold");document.querySelectorAll('[data-cl-fold="'+g+'"]').forEach(function(x){x.removeAttribute("hidden")});var b=document.querySelector('[data-cl-fold-btn="'+g+'"]');if(b){b.setAttribute("aria-expanded","true");b.parentNode.hidden=true}}function at(id){if(!id)return;var e=document.getElementById(id);if(!e)return;var f=e.closest("[data-cl-fold]");if(f&&f.hasAttribute("hidden")){op(f);setTimeout(function(){e.scrollIntoView()},0)}}document.addEventListener("click",function(ev){var b=ev.target.closest&&ev.target.closest("[data-cl-fold-btn]");if(b){op(document.querySelector('[data-cl-fold="'+b.getAttribute("data-cl-fold-btn")+'"]'));return}var a=ev.target.closest&&ev.target.closest('a[href*="#"]');if(!a)return;var u=new URL(a.href,location.href);if(u.pathname===location.pathname)at(decodeURIComponent(u.hash.slice(1)))});document.querySelectorAll("[data-cl-fold]").forEach(function(f){f.addEventListener("beforematch",function(){op(f)})});at(decodeURIComponent(location.hash.slice(1)));addEventListener("hashchange",function(){at(decodeURIComponent(location.hash.slice(1)))})})();</script>`;
const addJs = (html) => (html.includes("data-cl-fold>") || html.includes("data-cl-fold>(") ? html : html.replace(/<\/main>/, `${FOLD_JS}\n</main>`));
const btn = (g, label) => `<p class="pg-more cl-fold-more"><button type="button" class="button" data-cl-fold-btn="${g}" aria-expanded="false">${label}</button></p>`;

// article ranges: [start, end) of each top-level <article ...> matching re
function articles(html, open) {
  const out = [];
  let i = 0;
  while ((i = html.indexOf(open, i)) >= 0) {
    // articles here don't nest, so the next </article> closes it
    const e = html.indexOf("</article>", i);
    if (e < 0) break;
    out.push([i, e + "</article>".length]);
    i = e;
  }
  return out;
}

export function bestFold(html, path) {
  if (!/^\/blog\/best-/.test(path) || html.includes("data-cl-fold-btn")) return { html, n: 0 };
  const cards = articles(html, '<article class="sk-card" id="pick-');
  if (cards.length < 6) return { html, n: 0 };
  // only the contiguous run in the picks list
  for (let k = 1; k < cards.length; k++) if (!/^\s*$/.test(html.slice(cards[k - 1][1], cards[k][0]))) return { html, n: 0 };
  let out = html;
  for (let k = cards.length - 1; k >= 3; k--) {
    const [s] = cards[k];
    out = out.slice(0, s) + out.slice(s).replace('<article class="sk-card"', '<article class="sk-card" data-cl-fold="picks" hidden="until-found"');
  }
  // recompute the end of the last card in the edited html
  const last = articles(out, '<article class="sk-card" id="pick-').pop();
  out = out.slice(0, last[1]) + "\n" + btn("picks", `Show picks 4 to ${cards.length}`) + out.slice(last[1]);
  return { html: addJs(out), n: 1 };
}

export function hubFold(html, path) {
  if (!/^\/boards\/[^/]+\/$/.test(path) || !html.includes('<div class="bi-group">') || html.includes("data-cl-fold-btn")) return { html, n: 0 };
  const starts = [];
  let i = 0;
  while ((i = html.indexOf('<div class="bi-group">', i)) >= 0) { starts.push(i); i += 10; }
  let out = html;
  let n = 0;
  // last group first so offsets before it stay valid
  for (let g = starts.length - 1; g >= 0; g--) {
    const s = starts[g];
    const e = g + 1 < starts.length ? starts[g + 1] : out.length;
    let seg = out.slice(s, e);
    const arts = articles(seg, '<article class="bi-idea"');
    if (arts.length < 5) continue;
    const key = `g${g + 1}`;
    const title = ((/<h2\b[^>]*>([\s\S]*?)<\/h2>/.exec(seg) || [])[1] || "").replace(/<[^>]+>/g, "").trim();
    for (let k = arts.length - 1; k >= 3; k--) {
      const [a] = arts[k];
      seg = seg.slice(0, a) + seg.slice(a).replace('<article class="bi-idea"', `<article class="bi-idea" data-cl-fold="${key}" hidden="until-found"`);
    }
    const lastEnd = articles(seg, '<article class="bi-idea"').pop()[1];
    seg = seg.slice(0, lastEnd) + "\n" + btn(key, `Show all ${arts.length} boards`) + seg.slice(lastEnd);
    out = out.slice(0, s) + seg + out.slice(e);
    n++;
  }
  return { html: n ? addJs(out) : html, n };
}
