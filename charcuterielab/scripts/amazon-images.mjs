// Amazon product images for gift picks, through Amazon's Creators API
// (1 Dec 2026). PA-API 5 was retired in 2026; SiteStripe image links ended in
// 2023, so the API is the only allowed way to show an Amazon product photo.
//
// Runs at build time on Netlify. The credentials live ONLY in Netlify's
// environment variables (Site configuration > Environment variables):
//   AMAZON_CREATORS_ID      Credential ID     (amzn1.application-oa2-client...)
//   AMAZON_CREATORS_SECRET  Credential secret (amzn1.oa2-cs.v1...)
// Never put them in this repo. Version 3.1 = North America, Login with Amazon.
//
// With no credentials, or if Amazon refuses (the account needs 10 qualifying
// sales in the last 30 days for catalog access), this returns an empty map and
// every pick renders exactly as before.
//
// Amazon's rules this follows: image URLs come straight from the API (never
// downloaded or re-hosted), every image links to its product page with our
// tag, and a fresh build re-fetches them. Keep a daily Netlify build hook
// running so the images never go more than 24 hours without a refresh.

const TOKEN_URL = "https://api.amazon.com/auth/o2/token";
const ITEMS_URL = "https://creatorsapi.amazon/catalog/v1/getItems";

async function post(url, body, headers = {}, ms = 15000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: ctl.signal });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { ok: r.ok, status: r.status, json, text: text.slice(0, 300) };
  } finally {
    clearTimeout(t);
  }
}

// Read the primary image off an item, whichever casing the API uses.
function primaryImage(item) {
  const imgs = item.images || item.Images || {};
  const pr = imgs.primary || imgs.Primary || {};
  const big = pr.large || pr.Large || pr.medium || pr.Medium;
  if (!big) return null;
  const url = big.url || big.URL;
  if (!url || !/^https:\/\/m\.media-amazon\.com\//.test(url)) return null;
  return { url, w: big.width || big.Width || 500, h: big.height || big.Height || 500 };
}

export async function fetchAmazonImages(asins, partnerTag, log = console.log) {
  const id = process.env.AMAZON_CREATORS_ID, secret = process.env.AMAZON_CREATORS_SECRET;
  const out = {};
  if (!id || !secret) {
    log("Amazon images: skipped (no AMAZON_CREATORS_ID / AMAZON_CREATORS_SECRET in the environment)");
    return out;
  }
  const list = [...new Set(asins.filter(Boolean))];
  try {
    const tok = await post(TOKEN_URL, { grant_type: "client_credentials", client_id: id, client_secret: secret, scope: "creatorsapi::default" });
    const token = tok.json && tok.json.access_token;
    if (!token) { log(`Amazon images: token refused (HTTP ${tok.status}): ${tok.json?.error || tok.text}`); return out; }
    const headers = { Authorization: `Bearer ${token}`, "x-marketplace": "www.amazon.com" };
    for (let i = 0; i < list.length; i += 10) {
      const batch = list.slice(i, i + 10);
      const r = await post(ITEMS_URL, { itemIds: batch, partnerTag, marketplace: "www.amazon.com", resources: ["images.primary.large"] }, headers);
      if (!r.ok) { log(`Amazon images: getItems refused (HTTP ${r.status}): ${r.text}`); break; }
      const items = r.json?.itemsResult?.items || r.json?.ItemsResult?.Items || [];
      for (const it of items) {
        const asin = it.asin || it.ASIN;
        const img = primaryImage(it);
        if (asin && img) out[asin] = img;
      }
      await new Promise((res) => setTimeout(res, 1100)); // stay under 1 request a second
    }
    log(`Amazon images: ${Object.keys(out).length} of ${list.length} products have a photo`);
  } catch (e) {
    log(`Amazon images: failed (${e.name}: ${e.message}); picks render without photos`);
  }
  return out;
}
