// The whole board on its page (29 Dec 2026, one-month test to 29 Jan 2027).
// Every board page now shows, free: each item with its amount at three group
// sizes, a placement map, the build steps, three swaps and the full timeline.
// The same thing as a printable is free for an email. Nothing on a board page
// sells the $3 plan. To go back: SELL_PLANS in this file, plus the git history
// of boards.mjs. Data: src/data/board-plans.json (from the books' own files).
import { readFileSync } from "node:fs";
import { shapedMap } from "./board-shapes.mjs";

export const SELL_PLANS = false;
const PLANS = JSON.parse(readFileSync(new URL("../src/data/board-plans.json", import.meta.url), "utf8"));
export const planOf = (slug) => PLANS[slug] || null;

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---------------------------------------------------------------- amounts
const FR = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };
const NUM = "(?:\\d+(?:\\.\\d+)?(?:\\s?[½¼¾⅓⅔⅛])?|[½¼¾⅓⅔⅛])";
const val = (t) => { t = t.trim(); const f = FR[t.slice(-1)]; return f ? (parseFloat(t.slice(0, -1)) || 0) + f : parseFloat(t); };
const glyph = (v) => {
  const w = Math.floor(v + 1e-6), r = v - w;
  const best = [[0, ""], [0.125, "⅛"], [0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"], [1, null]].reduce((a, x) => (Math.abs(x[0] - r) < Math.abs(a[0] - r) ? x : a));
  if (best[1] === null) return String(w + 1);
  return `${w || !best[1] ? w || (best[1] ? "" : "0") : ""}${best[1]}`;
};
const near = (v, step) => Math.round(v / step) * step;
const WHOLE = /^(pcs|pieces?|slices?|sticks?|leaves|sprigs?|figs?|dates|eggs?|berries|stalks|sheets?|links|rings|rounds?|wedges|petals|cherries|cubes|crackers|picks|skewers|spears|blooms|radish(es)?|limes?|wraps|naan|rotis|pitas?|kiwis?|fruits?|small cups|cloves)\b/;
const IRR = { leaf: "leaves", loaf: "loaves", radish: "radishes", box: "boxes", bunch: "bunches", peach: "peaches", mango: "mangoes", cherry: "cherries", berry: "berries", pcs: "pcs", oz: "oz", lb: "lb", tbsp: "tbsp", tsp: "tsp", ml: "ml", medium: "medium", large: "large", small: "small", naan: "naan", cup: "cups", each: "each" };
const SING = Object.fromEntries(Object.entries(IRR).map(([a, b]) => [b, a]));
function unitFor(u, v) {
  const m = /^((?:small|large|Honeycrisp|medium|red bell)\s+)?([A-Za-zé]+)([\s\S]*)$/.exec(u);
  if (!m) return u;
  let w = m[2];
  const one = SING[w] || (w.endsWith("s") && !IRR[w] && w.length > 3 ? w.slice(0, -1) : w);
  w = v > 1.0001 ? IRR[one] || (w.endsWith("s") ? w : `${one}s`) : one;
  return `${m[1] || ""}${w}${m[3]}`;
}
function one(v, f, u) {
  let x = v * f;
  if (/^oz\b/.test(u)) { x = x < 4 ? Math.max(0.5, near(x, 0.5)) : Math.round(x); return [x, u]; }
  if (/^lb\b/.test(u)) return [Math.max(0.25, near(x, 0.25)), u];
  if (/^cups?\b/.test(u)) { if (x < 0.2) return [near(x * 16, 1) || 1, u.replace(/^cups?/, "tbsp")]; return [x > 1.5 ? near(x, 0.25) : x, u]; }
  if (/^tbsp\b/.test(u)) { if (x < 0.5) return [near(x * 3, 0.5), u.replace("tbsp", "tsp")]; if (x >= 4 && near(x, 2) % 4 === 0) return [near(x, 2) / 16, u.replace("tbsp", "cup")]; return [near(x, 0.5), u]; }
  if (/^tsp\b/.test(u)) return x >= 3 ? [near(x / 3, 0.5), u.replace("tsp", "tbsp")] : [Math.max(0.25, near(x, 0.25)), u];
  if (!u || WHOLE.test(u)) return [Math.max(1, Math.ceil(x - 0.01)), u];
  return [Math.max(0.5, near(x, 0.5)), u];
}
export function scaleQty(q, f) {
  q = String(q || "").trim();
  if (!q || f === 1) return q;
  const about = /^about /.test(q) ? "about " : "";
  let s = q.replace(/^about /, "");
  // A named package: say how many, or that half of one is enough.
  let m = new RegExp(`^(${NUM}) (oz|lb|g|ml) (large |small )?(box|jar|tin|bottle|bag|tub)(.*)$`).exec(s);
  if (m) return f < 1 ? `half of a ${s}` : `${f} × ${s}`;
  m = new RegExp(`^(${NUM}) × (.*)$`).exec(s);
  if (m) { const v = Math.max(1, Math.ceil(val(m[1]) * f)); return v === 1 ? m[2] : `${v} × ${m[2]}`; }
  if (!/[\d½¼¾⅓⅔⅛]/.test(s)) {
    if (f < 1) return s;
    if (/^(a )?pinch|^dash/.test(s)) return `${Math.round(f)} pinches`;
    if (/^(small )?(bunch|handful|bowl)|^a handful/.test(s)) return s.replace(/^a /, "").replace(/^small /, "").replace(/^(bunch|handful|bowl)/, `${Math.round(f)} $1${/bunch/.test(s) ? "es" : "s"}`);
    return s;
  }
  return about + s.split(/( or | \+ )/).map((part) => {
    const r = new RegExp(`^(${NUM})(?:(\\s?[–-]\\s?| to )(${NUM}))?\\s*(.*)$`).exec(part);
    if (!r) return part;
    const u = r[4];
    if (r[3]) {
      const [a, ua] = one(val(r[1]), f, u), [b, ub] = one(val(r[3]), f, u);
      if (ua !== ub) return `${glyph(b)} ${unitFor(ub, b)}`;
      return a === b ? `${glyph(b)} ${unitFor(ub, b)}`.trim() : `${glyph(a)}–${glyph(b)} ${unitFor(ub, b)}`.trim();
    }
    const [v, uu] = one(val(r[1]), f, u);
    if (uu === "oz" && v >= 16 && v % 4 === 0) return `${glyph(v / 16)} lb`;
    return `${glyph(v)} ${unitFor(uu, v)}`.trim();
  }).join("");
}

const nums = (t) => (String(t || "").match(/\d+/g) || []).map(Number);
export function sizes(b, p) {
  const g = nums(p.guests).slice(0, 2);
  const lo = g[0] || 2, hi = g[1] || lo;
  const lab = (f) => { const a = Math.max(1, Math.round(lo * f)), z = Math.max(1, Math.round(hi * f)); return a === z ? `${a}` : `${a}–${z}`; };
  return hi <= 3 ? [[1, lab(1), "As written"], [2, lab(2), "Bigger"], [3, lab(3), "Party"]] : [[0.5, lab(0.5), "Smaller"], [1, lab(1), "As written"], [2, lab(2), "Bigger"]];
}
// Board size follows area, so it grows by the square root of the guest count.
function boardFor(b, f) {
  const n = nums(b.board_size).slice(0, 2);
  if (!n.length || f === 1) return "";
  const k = Math.sqrt(f), ev = (x) => Math.max(8, near(x * k, 2));
  if (/×| by /.test(b.board_size)) return n.length < 2 ? "" : `${ev(n[0])} × ${ev(n[1])} in`;
  return n.length > 1 ? `${ev(n[0])}–${ev(n[1])} in` : `${ev(n[0])} in`;
}
const OZ = (q) => { const m = new RegExp(`^(${NUM})(?:[–-](${NUM}))? (oz|lb)\\b`).exec(q || ""); if (!m) return null; const v = m[2] ? (val(m[1]) + val(m[2])) / 2 : val(m[1]); return m[3] === "lb" ? v * 16 : v; };
function perGuest(p) {
  const g = nums(p.guests).slice(0, 2), mid = g.length > 1 ? (g[0] + g[1]) / 2 : g[0];
  const out = [];
  for (const [k, re] of [["cheese", /chees/i], ["meat", /^(cured |premium )?meats?$|^charcuterie$/i]]) {
    const gs = p.groups.filter((x) => re.test(x.name) && !/spread|dip|extra|nut chees|vegan/i.test(x.name));
    const items = gs.flatMap((x) => x.items);
    if (!items.length) return null;
    const w = items.map((i) => OZ(i.qty));
    if (w.some((x) => x == null)) return null;
    out.push([k, w.reduce((a, x) => a + x, 0) / mid]);
  }
  return out;
}

export function amountsHtml(b, p, known) {
  const S = sizes(b, p), base = S.findIndex((x) => x[0] === 1);
  const n = p.groups.reduce((a, g) => a + g.items.length, 0);
  const row = (i) => {
    const name = i.slug && known.has(i.slug) ? `<a href="/ingredients/${i.slug}/">${esc(i.name)}</a>` : esc(i.name);
    const sub = [i.note, i.price && `${/^\$[\d.]+$/.test(i.price) ? "" : "about "}${i.price}`].filter(Boolean).join(" · ");
    return `<tr><th scope="row">${name}${sub ? `<small>${esc(sub)}</small>` : ""}</th>${S.map(([f], k) => `<td class="bq-${k}">${esc(scaleQty(i.qty, f)) || (i.qty === "" ? "as needed" : "")}</td>`).join("")}</tr>`;
  };
  const pg = perGuest(p);
  const avg = pg ? (pg[0][1] + pg[1][1]) / 2 : 0;
  const f1 = (x) => (Math.round(x * 2) / 2).toString().replace(/\.5$/, "½").replace(/^0½/, "½");
  const fit = !pg ? "" : ` As written, that's about ${f1(pg[0][1])} oz of cheese and ${f1(pg[1][1])} oz of meat a guest: ${avg < 2.6 ? "the right size before a meal. If the board is the meal, shop from the next size up" : avg < 3.6 ? "the right size for a party with no meal after. Before a dinner, buy about a third less" : "enough to be dinner. Before a meal, use the next size down"}.`;
  const bs = S.map(([f, g, k]) => (f === 1 ? "" : `<li><strong>${f < 1 ? "Make it smaller" : k === "Party" ? "Make it a party" : "Make it bigger"} (${g}):</strong> ${boardFor(b, f) ? `use a board about ${boardFor(b, f)}${f > 1 ? ", or two boards side by side" : ""}. ` : ""}${f < 1 ? (p.shape === "shaped" ? "Keep the shape and shrink the outline." : "Keep every cheese and meat, and cut each one down.") : p.shape === "shaped" ? "Making the same shape twice is easier than one giant one." : k === "Party" ? "" : "Repeat each bowl and cracker pile at both ends so nobody has to queue."}</li>`)).filter(Boolean);
  return `<section class="bl-section bl-on" aria-labelledby="bl-on">
      <h2 id="bl-on">What to buy</h2>
      <p class="bl-note">All ${n} items, with amounts for three group sizes.${fit}</p>
      <fieldset class="bq-pick"><legend>How many people?</legend>${S.map(([, g, k], i) => `<input type="radio" name="bq" id="bq${i}"${i === base ? " checked" : ""}><label for="bq${i}">${g}<small>${k}</small></label>`).join("")}
      <table class="bq"><thead><tr><th scope="col">Item</th>${S.map(([, g, k], i) => `<th scope="col" class="bq-${i}">${g} people<small>${k}</small></th>`).join("")}</tr></thead>
      ${p.groups.map((g) => `<tbody><tr class="bq-g"><th colspan="4" scope="rowgroup">${esc(g.name)}</th></tr>${g.items.map(row).join("")}</tbody>`).join("\n      ")}
      </table></fieldset>
      <ul class="bq-size">${bs.join("")}<li>Another number? The <a href="/party-planner/">Party Planner</a> works out totals for 2 to 100 people.</li></ul>
      ${p.groups.some((g) => g.items.some((i) => i.price)) ? `<p class="bq-foot">Prices are estimates for the size as written${p.store ? `, at ${esc(p.store)}` : ", at a regular US supermarket"}.</p>` : ""}
    </section>`;
}

// ------------------------------------------------------------------ the map
const words = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z]+/).filter((w) => w.length > 2 && !/^(and|the|with|for|fresh|sliced|small|large|good|dried|aged|extra|slices|optional|cut)$/.test(w)).map((w) => (w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.endsWith("oes") ? w.slice(0, -2) : w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));
const like = (a, b) => { const A = new Set(words(a)), Z = new Set(words(b)); if (!A.size || !Z.size) return 0; const c = [...A].filter((x) => Z.has(x)).length; return c / Math.min(A.size, Z.size) + (0.2 * c) / Math.max(A.size, Z.size); };
const BOWL = /bowl|ramekin|small dish|dish near|\bdish\b|\bjar\b|\bpot\b|crock/i;
const BOWLNAME = /\b(honey|jam|mustard|hummus|dip|sauce|chutney|tapenade|spread|preserve|pesto|salsa|guacamole|tzatziki|harissa|butter|relish|aioli|cream|curd|caramel|queso|labneh|balsamic|syrup|p[âa]t[ée]|mousse|olives|cornichons|pickle)\b/i;
function kindOf(cat, name, text) {
  if (/almond|walnut|pecan|pistachio|cashew|hazelnut|nuts\b|seeds\b|macadamia/i.test(name) && !/butter|cheese|cracker|brie|crisp|ricotta/i.test(name)) return "nut";
  if (cat === "cheese" && !BOWL.test(text)) return "cheese";
  if (cat === "meat" && !BOWL.test(text)) return "meat";
  if (BOWL.test(text) || (BOWLNAME.test(name) && !/butter (cracker|cookie)|buttered|butter lettuce/i.test(name) && !["bread", "cheese", "meat"].includes(cat))) return "bowl";
  if (cat === "bread") return "bread";
  if (cat === "garnish" || /rosemary|thyme|basil|mint|parsley|dill\b|cilantro|microgreen|flower|petal|sprig|watercress/i.test(name)) return "herb";
  return "fruit";
}
// Numbers follow the build order; an item met again keeps its number.
export function numbered(p) {
  if (p.shape === "shaped" || p._n) return p._n || [];
  const flat = p.groups.flatMap((g) => g.items);
  const out = [];
  p.steps.forEach((st, si) => (st.i || []).forEach((it) => {
    const [name, text] = it;
    let best = null, bv = 0;
    for (const f of flat) { const v = like(name, f.name); if (v > bv) { bv = v; best = f; } }
    if (bv < 0.55) { it[2] = 0; return; }
    let e = out.find((x) => x.item === best);
    if (!e) { e = { n: out.length + 1, item: best, name: best.name, kind: kindOf(best.cat, best.name, text), text, step: si + 1 }; out.push(e); }
    else if (!posOf(e.text) && posOf(text)) e.text = text;
    it[2] = e.n;
  }));
  Object.defineProperty(p, "_n", { value: out, enumerable: false });
  return out;
}
function posOf(t) {
  const s = String(t).toLowerCase().replace(/[-–]/g, " ");
  let x = null, y = null;
  const lead = s.split(/\.|;/).slice(0, 2).join(".").replace(/(near|beside|next to|by|against|between|opposite|behind) the [^.,]*/g, "");
  if (/far left/.test(lead)) x = -0.82; else if (/far right/.test(lead)) x = 0.82;
  else if (/\b(center|centre) left|left (of )?center/.test(lead)) x = -0.42; else if (/\b(center|centre) right|right (of )?center/.test(lead)) x = 0.42;
  else if (/\bleft\b/.test(lead)) x = -0.62; else if (/\bright\b/.test(lead)) x = 0.62;
  if (/\b(upper|top left|top right|top edge|across the top|at the top|back)\b/.test(lead)) y = -0.62; else if (/\b(lower|bottom|front)\b/.test(lead)) y = 0.62;
  if (/\b(center|centre|central|middle)\b/.test(lead)) { if (x === null) x = 0; if (y === null) y = 0; }
  if (x === null && y === null) return null;
  return [x === null ? 0 : x, y === null ? 0 : y];
}
const R = { cheese: 40, meat: 40, bread: 40, fruit: 32, bowl: 24, nut: 18, herb: 16 };
export function mapSvg(b, p) {
  if (p.shape === "shaped") return shapedMap(b.slug);
  const items = numbered(p);
  if (items.length < 4) return null;
  const round = p.shape === "round";
  const W = round ? 480 : 640, H = round ? 480 : 400, cx = W / 2, cy = H / 2;
  const rx = round ? 212 : 296, ry = round ? 212 : 176;
  const dots = [];
  const put = (e, x, y, w) => dots.push({ e, x, y, ax: x, ay: y, w, r: R[e.kind] });
  const at = (px, py) => (round ? [cx + px * rx * 0.86, cy + py * ry * 0.86] : [cx + px * rx * 0.9, cy + py * ry * 0.82]);
  let free = 0;
  const later = [];
  for (const e of items) {
    const q = posOf(e.text), t = e.text.toLowerCase();
    const many = /scatter|throughout|gaps|sprinkle|dot |tuck/.test(t), two = /two (small |loose |separate )?(clusters|spots|piles|places|groups|fans|rows|bowls|ramekins)|2 (small |loose )?(clusters|spots)|both (ends|edges|sides)|each end|opposite (corners|ends)/.test(t);
    const pair = /(upper|lower|top|bottom)[ -](left|right)[^.]{0,12}? and (?:the )?(upper|lower|top|bottom)[ -](left|right)/.exec(t);
    if (pair) { for (const [v, z] of [[pair[1], pair[2]], [pair[3], pair[4]]]) put(e, ...at(z === "left" ? -0.62 : 0.62, /upper|top/.test(v) ? -0.62 : 0.62), 1); }
    else if (q) { const [x, y] = at(...q); put(e, x, y, 1.6); } else later.push([e, many, two, t]);
  }
  for (const [e, many, two, t] of later) {
    const m = /(?:near|beside|next to|by|against|alongside|around|over|across from) (?:the |an? )?([^.,;]+)/.exec(t);
    const host = m && dots.find((d) => d.e !== e && like(m[1], d.e.name) >= 0.55);
    if (host && !many) { free++; const a = free * 2.4; put(e, host.x + Math.cos(a) * 62, host.y + Math.sin(a) * 50, 0.6); if (two) put(e, 2 * cx - host.x, 2 * cy - host.y, 0.4); continue; }
    const copies = two ? 2 : many && ["nut", "herb", "fruit"].includes(e.kind) ? 2 : 1;
    // the emptiest spot on the board
    for (let k = 0; k < copies; k++) {
      let best = [cx, cy], bd = -1;
      for (let i = 0; i < 160; i++) {
        const a = i * 2.399963, d = Math.sqrt((i + 0.5) / 160) * 0.9;
        const [x, y] = round ? [cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry] : at(((i * 0.618034) % 1) * 2 - 1, (((i * 0.754877) % 1) * 2 - 1));
        const g = Math.min(...dots.map((o) => Math.hypot(o.x - x, o.y - y) - o.r), 999);
        if (g > bd) { bd = g; best = [x, y]; }
      }
      put(e, ...best, 0.3);
    }
  }
  // Fit: scale every piece to cover about two thirds of the wood, then ease apart.
  const area = dots.reduce((a, d) => a + Math.PI * d.r * d.r, 0), wood = round ? Math.PI * rx * ry : 4 * rx * ry;
  const k = Math.min(1.6, Math.sqrt((0.6 * wood) / area));
  dots.forEach((d) => { d.r = Math.max(15, d.r * k); });
  for (let it = 0; it < 500; it++) {
    for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
      const a = dots[i], c = dots[j]; let dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
      if (d < 0.01) { dx = Math.cos(i + j); dy = Math.sin(i + j); d = 1; }
      const o = a.r + c.r + 3 - d;
      if (o > 0) { const ka = c.w / (a.w + c.w), u = o / d; a.x -= dx * u * ka; a.y -= dy * u * ka; c.x += dx * u * (1 - ka); c.y += dy * u * (1 - ka); }
    }
    for (const d of dots) {
      if (it < 380) { d.x += (d.ax - d.x) * 0.03 * d.w; d.y += (d.ay - d.y) * 0.03 * d.w; }
      if (round) { const q = Math.hypot(d.x - cx, d.y - cy), m = rx - d.r - 4; if (q > m) { d.x = cx + ((d.x - cx) / q) * m; d.y = cy + ((d.y - cy) / q) * m; } }
      else { d.x = Math.min(cx + rx - d.r - 4, Math.max(cx - rx + d.r + 4, d.x)); d.y = Math.min(cy + ry - d.r - 4, Math.max(cy - ry + d.r + 4, d.y)); }
    }
  }
  const n1 = (v) => Math.round(v * 10) / 10;
  const piece = (d) => {
    const { r } = d, x = n1(d.x), y = n1(d.y), c = `class="bm-${d.e.kind}"`;
    const body = d.e.kind === "cheese" ? `<rect ${c} x="${n1(x - r * 0.9)}" y="${n1(y - r * 0.8)}" width="${n1(r * 1.8)}" height="${n1(r * 1.6)}" rx="${n1(r * 0.28)}"/>`
      : d.e.kind === "bread" ? `<rect ${c} x="${n1(x - r * 0.98)}" y="${n1(y - r * 0.62)}" width="${n1(r * 1.96)}" height="${n1(r * 1.24)}" rx="${n1(r * 0.62)}" transform="rotate(${(d.e.n * 37) % 50 - 25} ${x} ${y})"/>`
      : d.e.kind === "bowl" ? `<circle ${c} cx="${x}" cy="${y}" r="${n1(r)}"/><circle class="bm-in" cx="${x}" cy="${y}" r="${n1(r * 0.76)}"/>`
      : d.e.kind === "meat" ? `<circle ${c} cx="${x}" cy="${y}" r="${n1(r)}"/><circle class="bm-fold" cx="${x}" cy="${y}" r="${n1(r * 0.68)}"/>`
      : `<circle ${c} cx="${x}" cy="${y}" r="${n1(r)}"/>`;
    return `${body}<circle class="bm-d" cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${n1(y + 5.5)}">${d.e.n}</text>`;
  };
  const wood_ = round ? `<circle class="bm-wood" cx="${cx}" cy="${cy}" r="${rx + 14}"/>` : `<rect class="bm-wood" x="10" y="12" width="${W - 20}" height="${H - 24}" rx="26"/>`;
  return { svg: `<svg class="bm" viewBox="0 0 ${W} ${H}" role="img" aria-label="Layout for a ${round ? "round" : "rectangular"} board: ${esc(items.map((e) => `${e.n} ${e.name}`).join(", "))}">${wood_}${dots.map(piece).join("")}</svg>`, legend: items.map((e) => [e.n, e.name, e.kind]) };
}

export function buildHtml(b, p, { builder = "" } = {}) {
  const m = mapSvg(b, p);
  const shape = p.shape === "round" ? "round board" : p.shape === "shaped" ? "finished shape" : "rectangular board";
  const fig = m ? `<figure class="bm-fig bm-${p.shape}" id="bl-map">${m.svg}<figcaption><strong>Where it goes${p.shape === "shaped" ? "" : ` on a ${shape}`}</strong>${p.shape === "shaped" ? "The parts, in the order they go down." : "Numbers follow the build order, seen from where you stand."}<ol class="bm-key">${m.legend.map(([n, t, k]) => `<li><b class="bm-k-${k || "z"}">${n}</b>${esc(t)}</li>`).join("")}</ol>${builder ? `<a class="bm-b" href="${esc(builder)}">Swap items in the Board Builder</a>` : ""}</figcaption></figure>` : "";
  const step = (s, k) => `<li id="build-${k + 1}"><h3>${esc(s.t)}</h3>${s.x ? `<p>${esc(s.x).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>")}</p>` : `<ul>${s.i.map(([n, t, c]) => `<li>${c ? `<b class="bm-c">${c}</b>` : ""}<strong>${esc(n)}:</strong> ${esc(t)}</li>`).join("")}</ul>`}</li>`;
  return `<section class="bl-section bl-build" aria-labelledby="bl-build">
      <h2 id="bl-build">Build it in ${p.steps.length} steps</h2>
      ${fig}
      <ol class="bs-steps">
        ${p.steps.map(step).join("\n        ")}
      </ol>
    </section>`;
}

export function swapsHtml(b, p, extra = []) {
  const LABEL = /^(Easy version|Budget swap|Smaller budget|Gluten-free|Spend less|Add a little|Alcohol-free|Vegetarian|Not sure)$/;
  const rows = p.swaps.map(([a, u, y]) => (LABEL.test(a) ? `<li><strong>${esc(a)}:</strong> ${esc(u)}${/\.$/.test(u) ? "" : "."}</li>` : `<li><strong>Out of ${esc(a)}?</strong> Use ${esc(u)}.${y ? ` ${esc(y)}` : ""}</li>`));
  const ex = extra.filter(([k]) => k !== "Cheaper").slice(0, 2);
  return `<section class="bl-section bl-swaps" aria-labelledby="bl-swaps">
      <h2 id="bl-swaps">Three swaps${ex.length ? ", plus diet changes" : ""}</h2>
      <ul class="bl-swap-list">
        ${rows.join("\n        ")}${ex.map(([k, t]) => `\n        <li><strong>${esc(k)}:</strong> ${esc(t)}</li>`).join("")}
      </ul>
    </section>`;
}
