/* global process */
// GET /go/:id - records a storefront product click and redirects to the
// product's stored destination. The destination is only ever read from the
// database (record_product_click) and re-validated here, so this endpoint
// can't be used as an open redirect.
import { createHash, randomBytes } from "node:crypto";
import { isSafeRedirectUrl, parseGoParams } from "../src/utils/storefront.js";

// Without a configured salt, use a per-instance random one: visitor hashes then
// can't be reversed to an IP, at the cost of weaker dedupe across instances.
const FALLBACK_SALT = randomBytes(16).toString("hex");

function anonymousVisitorId(req) {
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const ua = String(req.headers["user-agent"] || "");
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.CLICK_HASH_SALT || FALLBACK_SALT;
  return "s_" + createHash("sha256").update(`${ip}|${ua}|${day}|${salt}`).digest("hex").slice(0, 32);
}

function sendPage(res, status, message) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.status(status).send(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="robots" content="noindex, nofollow"><title>Flink</title></head>` +
    `<body style="font-family:-apple-system,sans-serif;text-align:center;padding:4rem 1rem;color:#18181b">` +
    `<p>${message}</p><p><a href="/" style="color:#a855f7">Go to Flink</a></p></body></html>`
  );
}

export default async function handler(req, res) {
  const params = parseGoParams(req.query || {});
  if (!params) return sendPage(res, 404, "This product link isn't valid.");

  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return sendPage(res, 503, "Shopping links are temporarily unavailable.");

  let row;
  try {
    const resp = await fetch(`${url}/rest/v1/rpc/record_product_click`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_product_id: Number(params.productId),
        p_collection_id: params.collectionId ? Number(params.collectionId) : null,
        p_visitor_id: params.visitorId || anonymousVisitorId(req),
        p_referrer: params.source,
      }),
    });
    if (!resp.ok) throw new Error(`Supabase ${resp.status}`);
    [row] = await resp.json();
  } catch (err) {
    console.error("Product redirect failed", err);
    return sendPage(res, 503, "Shopping links are temporarily unavailable. Please try again.");
  }

  if (!row || !isSafeRedirectUrl(row.redirect_url)) {
    return sendPage(res, 404, "This product is no longer available.");
  }

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Location", row.redirect_url);
  res.status(302).end();
}
