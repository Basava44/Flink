// Storefront helpers shared by the app, the /go redirect function (api/go.js)
// and tests. Keep this file free of browser/Vite-only APIs.

export const CURRENCIES = ["INR", "USD", "EUR", "GBP"];
export const PRODUCT_TYPES = ["regular", "affiliate"];
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_INPUT_BYTES = 5 * 1024 * 1024; // before compression
export const MAX_IMAGE_UPLOAD_BYTES = 2 * 1024 * 1024; // bucket limit

const LIMITS = { name: 120, description: 1000, category: 40, collectionName: 60, collectionDescription: 300 };
const MAX_PRICE = 9999999999.99;
// Mirrors the CHECK constraint on products.product_url / affiliate_url
const HOSTNAME_RE = /^[a-z0-9.-]+\.[a-z]{2,}$/i;

// Strict check for a stored destination: absolute http(s), real hostname,
// no user-info. Used right before redirecting, so it never adds a scheme.
export function isSafeRedirectUrl(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const u = new URL(value);
    return (u.protocol === "https:" || u.protocol === "http:")
      && !u.username && !u.password
      && HOSTNAME_RE.test(u.hostname);
  } catch {
    return false;
  }
}

// Normalises what a creator typed ("amzn.in/d/abc") into a safe absolute URL, or null
export function normalizeProductUrl(input) {
  const raw = String(input ?? "").trim();
  if (!raw) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^https?:\/\//i.test(raw)) return null; // javascript:, mailto:, ...
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const href = new URL(withScheme).href;
    return isSafeRedirectUrl(href) ? href : null;
  } catch {
    return null;
  }
}

export function parsePrice(input) {
  const raw = String(input ?? "").replace(/,/g, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const n = Number(raw);
  return n <= MAX_PRICE ? n : null;
}

const clean = (v) => {
  const s = String(v ?? "").trim();
  return s || null;
};

// Returns { errors, values }; `values` is the DB payload when errors is empty
export function validateProduct(form) {
  const errors = {};
  const name = clean(form.name);
  const description = clean(form.description);
  const category = clean(form.category);
  const productType = PRODUCT_TYPES.includes(form.product_type) ? form.product_type : "regular";
  const currency = CURRENCIES.includes(form.currency) ? form.currency : null;
  const price = parsePrice(form.price);
  const originalPrice = clean(form.original_price) ? parsePrice(form.original_price) : null;
  const productUrl = clean(form.product_url) ? normalizeProductUrl(form.product_url) : null;
  const affiliateUrl = clean(form.affiliate_url) ? normalizeProductUrl(form.affiliate_url) : null;

  if (!name) errors.name = "Product name is required";
  else if (name.length > LIMITS.name) errors.name = `Keep it under ${LIMITS.name} characters`;
  if (description && description.length > LIMITS.description) errors.description = `Keep it under ${LIMITS.description} characters`;
  if (category && category.length > LIMITS.category) errors.category = `Keep it under ${LIMITS.category} characters`;
  if (!currency) errors.currency = "Choose a currency";
  if (price === null) errors.price = "Enter a valid price, e.g. 499 or 499.50";
  if (clean(form.original_price) && originalPrice === null) errors.original_price = "Enter a valid price";
  else if (originalPrice !== null && price !== null && originalPrice <= price) {
    errors.original_price = "Original price must be higher than the selling price";
  }
  if (clean(form.product_url) && !productUrl) errors.product_url = "Enter a valid http(s) link";
  if (clean(form.affiliate_url) && !affiliateUrl) errors.affiliate_url = "Enter a valid http(s) link";
  if (productType === "regular" && !clean(form.product_url)) errors.product_url = "Product link is required";
  if (productType === "affiliate" && !clean(form.affiliate_url)) errors.affiliate_url = "Affiliate link is required for affiliate products";

  return {
    errors,
    values: {
      name,
      description,
      category,
      price,
      original_price: originalPrice,
      currency,
      product_url: productUrl,
      affiliate_url: affiliateUrl,
      product_type: productType,
      is_published: Boolean(form.is_published),
    },
  };
}

export function validateCollection(form) {
  const errors = {};
  const name = clean(form.name);
  const description = clean(form.description);
  if (!name) errors.name = "Collection name is required";
  else if (name.length > LIMITS.collectionName) errors.name = `Keep it under ${LIMITS.collectionName} characters`;
  if (description && description.length > LIMITS.collectionDescription) {
    errors.description = `Keep it under ${LIMITS.collectionDescription} characters`;
  }
  return { errors, values: { name, description, is_published: Boolean(form.is_published) } };
}

export function validateImageFile(file) {
  if (!file) return "No file selected";
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return "Use a JPG, PNG or WebP image";
  if (file.size > MAX_IMAGE_INPUT_BYTES) return "Image must be under 5 MB";
  return null;
}

// The URL a visitor is sent to for a product
export function productDestination(product) {
  return product.product_type === "affiliate" ? product.affiliate_url : product.product_url;
}

export function formatPrice(amount, currency = "INR") {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "";
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function discountPercent(price, originalPrice) {
  const p = Number(price);
  const o = Number(originalPrice);
  if (!originalPrice || !(o > p) || p < 0) return null;
  return Math.round(((o - p) / o) * 100);
}

// Returns a copy of `list` with the item at `index` moved one step in `dir` (-1 / 1)
export function moveItem(list, index, dir) {
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(index + dir, 0, item);
  return next;
}

// Tracked outbound link; the destination itself is looked up server-side
export function buildProductLink(productId, { collectionId, visitorId, source } = {}) {
  const params = new URLSearchParams();
  if (collectionId) params.set("c", String(collectionId));
  if (visitorId) params.set("v", visitorId);
  if (source) params.set("s", source);
  const qs = params.toString();
  return `/go/${encodeURIComponent(productId)}${qs ? `?${qs}` : ""}`;
}

// Parses /go params; returns null for anything malformed
export function parseGoParams({ id, c, v, s }) {
  const productId = /^\d{1,18}$/.test(String(id ?? "")) ? String(id) : null;
  if (!productId) return null;
  return {
    productId,
    collectionId: /^\d{1,18}$/.test(String(c ?? "")) ? String(c) : null,
    visitorId: /^[A-Za-z0-9_-]{4,64}$/.test(String(v ?? "")) ? String(v) : null,
    source: /^[a-z0-9.-]{1,253}$/i.test(String(s ?? "")) ? String(s).toLowerCase() : null,
  };
}

// ---------- Analytics helpers ----------

const pad = (n) => String(n).padStart(2, "0");
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Fills gaps so charts show zero days; `daily` is [{ day, views, clicks }]
export function fillDailySeries(daily, startDay, endDay) {
  const byDay = new Map((daily || []).map((d) => [d.day, d]));
  const out = [];
  const cur = new Date(`${startDay}T00:00:00`);
  const end = new Date(`${endDay}T00:00:00`);
  while (cur <= end) {
    const key = isoDay(cur);
    const row = byDay.get(key);
    out.push({ day: key, views: Number(row?.views || 0), clicks: Number(row?.clicks || 0) });
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

export function toMonthlySeries(daily) {
  const months = new Map();
  for (const d of daily || []) {
    const key = d.day.slice(0, 7);
    const m = months.get(key) || { month: key, views: 0, clicks: 0 };
    m.views += Number(d.views || 0);
    m.clicks += Number(d.clicks || 0);
    months.set(key, m);
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}

// Click-through rate as a percentage with one decimal, or null with no views
export function clickThroughRate(clicks, views) {
  if (!views) return null;
  return Math.round((clicks / views) * 1000) / 10;
}

export { isoDay };
