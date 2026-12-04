import { useRef, useState } from "react";
import Modal from "./Modal";
import ProductImageField from "./ProductImageField";
import { FormField, Toggle } from "./FormField";
import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";
import { CURRENCIES, validateProduct } from "../../utils/storefront";
import { removeProductImage } from "../../lib/storefront";

const toForm = (p) => ({
  name: p?.name || "",
  description: p?.description || "",
  category: p?.category || "",
  price: p?.price != null ? String(p.price) : "",
  original_price: p?.original_price != null ? String(p.original_price) : "",
  currency: p?.currency || "INR",
  product_url: p?.product_url || "",
  affiliate_url: p?.affiliate_url || "",
  product_type: p?.product_type || "regular",
  is_published: p?.is_published ?? false,
});

// onSave(values) persists the row and must throw on failure
export default function ProductForm({ product, userId, categories, onSave, onClose }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const [form, setForm] = useState(() => toForm(product));
  const [imagePath, setImagePath] = useState(product?.image_path || null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saveError, setSaveError] = useState("");
  // Images uploaded in this session that may need cleaning up
  const uploaded = useRef([]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e?.target ? e.target.value : e }));
  const handleImage = (path) => {
    if (path) uploaded.current.push(path);
    setImagePath(path);
  };
  const cleanup = (keep) => {
    const stale = [...uploaded.current, product?.image_path].filter((p) => p && p !== keep);
    stale.forEach((p) => removeProductImage(p).catch(() => {}));
  };

  const handleCancel = () => {
    // Discard new uploads but never the image the saved product still uses
    uploaded.current.filter((p) => p !== product?.image_path).forEach((p) => removeProductImage(p).catch(() => {}));
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { errors: errs, values } = validateProduct(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setSaveError("");
    try {
      await onSave({ ...values, image_path: imagePath });
      cleanup(imagePath);
      onClose();
    } catch {
      setSaveError("Couldn't save the product. Please try again.");
      setSaving(false);
    }
  };

  const isAffiliate = form.product_type === "affiliate";

  return (
    <Modal title={product ? "Edit product" : "Add product"} onClose={saving ? () => {} : handleCancel}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <ProductImageField userId={userId} path={imagePath} onChange={handleImage} onUploadingChange={setUploading} />
        <FormField id="p-name" label="Product name" value={form.name} onChange={set("name")} error={errors.name} maxLength={120} placeholder="Noise-cancelling headphones" />
        <FormField id="p-desc" label="Description (optional)" multiline rows={3} value={form.description} onChange={set("description")} error={errors.description} maxLength={1000} placeholder="Why you love it" />

        <div>
          <span className={s.label}>Product type</span>
          <div role="radiogroup" aria-label="Product type" className="grid grid-cols-2 gap-2">
            {[["regular", "Regular"], ["affiliate", "Affiliate"]].map(([value, label]) => (
              <button key={value} type="button" role="radio" aria-checked={form.product_type === value}
                onClick={() => set("product_type")(value)} className={`${s.pill(form.product_type === value)} !py-2 !rounded-xl`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FormField id="p-price" label="Selling price" inputMode="decimal" value={form.price} onChange={set("price")} error={errors.price} placeholder="499" />
          <div>
            <label htmlFor="p-currency" className={s.label}>Currency</label>
            <select id="p-currency" value={form.currency} onChange={set("currency")} className={s.input}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <FormField id="p-original" label="Original price (optional)" inputMode="decimal" value={form.original_price} onChange={set("original_price")} error={errors.original_price} placeholder="999" />
          <FormField id="p-category" label="Category (optional)" list="p-categories" value={form.category} onChange={set("category")} error={errors.category} maxLength={40} placeholder="Tech" />
          <datalist id="p-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </div>

        <FormField id="p-url" label={isAffiliate ? "Regular product link (optional)" : "Product link"} type="url" inputMode="url" value={form.product_url} onChange={set("product_url")} error={errors.product_url} placeholder="https://www.myntra.com/..." />
        <FormField id="p-aff" label={isAffiliate ? "Affiliate link" : "Affiliate link (optional)"} type="url" inputMode="url" value={form.affiliate_url} onChange={set("affiliate_url")} error={errors.affiliate_url}
          placeholder="https://amzn.to/..." hint={isAffiliate ? "Visitors are sent here. Paste the exact link your affiliate program gave you." : "Only used if you switch this product to Affiliate."} />

        <Toggle id="p-published" label="Published" description="Visible on your public store" checked={form.is_published} onChange={set("is_published")} />

        {saveError && <p className="text-xs text-red-500" role="alert">{saveError}</p>}
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={handleCancel} disabled={saving} className={`flex-1 ${s.ghostBtn}`}>Cancel</button>
          <button type="submit" disabled={saving || uploading} className={`flex-1 ${s.primaryBtn}`}>
            {saving ? "Saving..." : product ? "Save changes" : "Add product"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
