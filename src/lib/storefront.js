import { supabase } from "./supabase";
import { getVisitorId } from "./analytics";
import { MAX_IMAGE_UPLOAD_BYTES } from "../utils/storefront";

const BUCKET = "product-images";
const DEFAULT_SETTINGS = { is_enabled: false, title: "Store" };

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const byOrder = (a, b) => a.display_order - b.display_order || String(a.created_at).localeCompare(String(b.created_at));

// ---------- Settings ----------

export async function getStorefrontSettings(userId) {
  const data = unwrap(await supabase.from("storefront_settings").select("*").eq("user_id", userId).maybeSingle());
  return data || { user_id: userId, ...DEFAULT_SETTINGS };
}

export async function saveStorefrontSettings(userId, { is_enabled, title }) {
  return unwrap(
    await supabase
      .from("storefront_settings")
      .upsert({ user_id: userId, is_enabled, title: title?.trim() || "Store" }, { onConflict: "user_id" })
      .select()
      .single()
  );
}

// ---------- Products ----------

export async function listProducts(userId) {
  const rows = unwrap(await supabase.from("products").select("*").eq("user_id", userId).order("display_order"));
  return [...rows].sort(byOrder);
}

export async function createProduct(userId, values, displayOrder) {
  return unwrap(
    await supabase.from("products").insert({ ...values, user_id: userId, display_order: displayOrder }).select().single()
  );
}

export async function updateProduct(id, values) {
  return unwrap(await supabase.from("products").update(values).eq("id", id).select().single());
}

export async function deleteProduct(product) {
  unwrap(await supabase.from("products").delete().eq("id", product.id));
  // Best effort: the row is gone either way, an orphaned image is harmless
  if (product.image_path) await removeProductImage(product.image_path).catch(() => {});
}

// Persists the given order (array of ids) as display_order 0..n-1
export async function reorder(table, ids, extraFilter) {
  await Promise.all(
    ids.map((id, i) => {
      let q = supabase.from(table).update({ display_order: i });
      if (extraFilter) q = q.eq(extraFilter.col, extraFilter.val).eq("product_id", id);
      else q = q.eq("id", id);
      return q.then(unwrap);
    })
  );
}

// ---------- Images ----------

export const productImageUrl = (path) =>
  path ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null;

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("This file couldn't be read as an image")); };
    img.src = url;
  });

// Resizes to at most 1200px and re-encodes as WebP (JPEG where WebP encoding is unsupported)
export async function compressProductImage(file) {
  const img = await loadImage(file);
  const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

  for (const quality of [0.85, 0.7, 0.55]) {
    let blob = await new Promise((r) => canvas.toBlob(r, "image/webp", quality));
    if (!blob || blob.type !== "image/webp") blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (blob && blob.size <= MAX_IMAGE_UPLOAD_BYTES) return blob;
  }
  throw new Error("Image is too large even after compression - try a smaller one");
}

export async function uploadProductImage(userId, blob) {
  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  unwrap(await supabase.storage.from(BUCKET).upload(path, blob, { cacheControl: "31536000", upsert: false, contentType: blob.type }));
  return path;
}

export async function removeProductImage(path) {
  unwrap(await supabase.storage.from(BUCKET).remove([path]));
}

// ---------- Collections ----------

export async function listCollections(userId) {
  const collections = unwrap(
    await supabase.from("product_collections").select("*").eq("user_id", userId).order("display_order")
  );
  const ids = collections.map((c) => c.id);
  const items = ids.length
    ? unwrap(await supabase.from("collection_products").select("*").in("collection_id", ids))
    : [];
  return [...collections].sort(byOrder).map((c) => ({
    ...c,
    productIds: items.filter((i) => i.collection_id === c.id).sort(byOrder).map((i) => i.product_id),
  }));
}

export async function createCollection(userId, values, displayOrder) {
  return unwrap(
    await supabase.from("product_collections").insert({ ...values, user_id: userId, display_order: displayOrder }).select().single()
  );
}

export async function updateCollection(id, values) {
  return unwrap(await supabase.from("product_collections").update(values).eq("id", id).select().single());
}

export async function deleteCollection(id) {
  unwrap(await supabase.from("product_collections").delete().eq("id", id));
}

// Makes the collection contain exactly `productIds`, in that order
export async function setCollectionProducts(collectionId, productIds, previousIds = []) {
  const removed = previousIds.filter((id) => !productIds.includes(id));
  if (removed.length) {
    unwrap(await supabase.from("collection_products").delete().eq("collection_id", collectionId).in("product_id", removed));
  }
  if (productIds.length) {
    unwrap(
      await supabase
        .from("collection_products")
        .upsert(
          productIds.map((product_id, i) => ({ collection_id: collectionId, product_id, display_order: i })),
          { onConflict: "collection_id,product_id" }
        )
    );
  }
}

// ---------- Public storefront ----------

// RLS only returns rows when the store is enabled and the profile is public;
// the explicit published filters keep owners' previews identical to visitors'.
export async function getPublicStorefront(userId) {
  const settings = unwrap(
    await supabase.from("storefront_settings").select("*").eq("user_id", userId).eq("is_enabled", true).maybeSingle()
  );
  if (!settings) return null;

  const [products, collections] = await Promise.all([
    supabase.from("products").select("*").eq("user_id", userId).eq("is_published", true).order("display_order").then(unwrap),
    supabase.from("product_collections").select("*").eq("user_id", userId).eq("is_published", true).order("display_order").then(unwrap),
  ]);
  const ids = collections.map((c) => c.id);
  const items = ids.length
    ? unwrap(await supabase.from("collection_products").select("*").in("collection_id", ids))
    : [];
  const published = new Set(products.map((p) => p.id));

  return {
    settings,
    products: [...products].sort(byOrder),
    collections: [...collections]
      .sort(byOrder)
      .map((c) => ({
        ...c,
        productIds: items
          .filter((i) => i.collection_id === c.id && published.has(i.product_id))
          .sort(byOrder)
          .map((i) => i.product_id),
      }))
      .filter((c) => c.productIds.length > 0),
  };
}

export function trackStorefrontView(profileId) {
  let referrer = null;
  try {
    referrer = document.referrer ? new URL(document.referrer).hostname : null;
  } catch {
    // ignored
  }
  supabase
    .rpc("record_storefront_view", { p_profile_id: profileId, p_visitor_id: getVisitorId(), p_referrer: referrer })
    .then(() => {}, () => {});
}

export async function recordProductClick({ productId, collectionId, visitorId, source }) {
  const rows = unwrap(
    await supabase.rpc("record_product_click", {
      p_product_id: Number(productId),
      p_collection_id: collectionId ? Number(collectionId) : null,
      p_visitor_id: visitorId,
      p_referrer: source,
    })
  );
  return rows?.[0] || null;
}

// ---------- Analytics ----------

export async function getStorefrontAnalytics(start, end) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  return unwrap(
    await supabase.rpc("get_storefront_analytics", {
      p_start: start.toISOString(),
      p_end: end.toISOString(),
      p_tz: tz,
    })
  );
}
