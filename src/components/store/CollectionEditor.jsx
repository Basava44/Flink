import { useState } from "react";
import { ChevronUp, ChevronDown, X, Plus } from "lucide-react";
import Modal from "./Modal";
import { FormField, Toggle } from "./FormField";
import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";
import { validateCollection, moveItem, formatPrice } from "../../utils/storefront";

// onSave(values, productIds) persists and must throw on failure
export default function CollectionEditor({ collection, products, onSave, onClose }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const [form, setForm] = useState({
    name: collection?.name || "",
    description: collection?.description || "",
    is_published: collection?.is_published ?? false,
  });
  const [selected, setSelected] = useState(collection?.productIds || []);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const byId = new Map(products.map((p) => [p.id, p]));
  const available = products.filter((p) => !selected.includes(p.id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { errors: errs, values } = validateCollection(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setSaveError("");
    try {
      await onSave(values, selected);
      onClose();
    } catch (err) {
      setSaveError(err?.code === "23505" ? "You already have a collection with this name" : "Couldn't save the collection. Please try again.");
      setSaving(false);
    }
  };

  const row = "flex items-center gap-2 px-3 py-2 rounded-lg text-sm";

  return (
    <Modal title={collection ? "Edit collection" : "New collection"} onClose={saving ? () => {} : onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField id="c-name" label="Collection name" value={form.name} maxLength={60} error={errors.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Travel Essentials" />
        <FormField id="c-desc" label="Description (optional)" multiline rows={2} maxLength={300} value={form.description} error={errors.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="What ties these together" />
        <Toggle id="c-published" label="Published" description="Show this collection on your store"
          checked={form.is_published} onChange={(v) => setForm((f) => ({ ...f, is_published: v }))} />

        <div>
          <span className={s.label}>In this collection ({selected.length})</span>
          {selected.length === 0 ? (
            <p className={`text-xs py-3 ${s.muted}`}>Add products from the list below.</p>
          ) : (
            <ul className={`rounded-xl p-1 ${isDark ? "bg-zinc-950/60" : "bg-zinc-50"}`}>
              {selected.map((id, i) => (
                <li key={id} className={row}>
                  <span className={`flex-1 truncate ${s.text}`}>{byId.get(id)?.name}</span>
                  <button type="button" onClick={() => setSelected(moveItem(selected, i, -1))} disabled={i === 0} aria-label="Move up" className={`${s.iconBtn} !p-1`}><ChevronUp className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setSelected(moveItem(selected, i, 1))} disabled={i === selected.length - 1} aria-label="Move down" className={`${s.iconBtn} !p-1`}><ChevronDown className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setSelected(selected.filter((x) => x !== id))} aria-label={`Remove ${byId.get(id)?.name}`} className={`${s.iconBtn} !p-1`}><X className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {available.length > 0 && (
          <div>
            <span className={s.label}>Add products</span>
            <ul className="max-h-48 overflow-y-auto">
              {available.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setSelected([...selected, p.id])}
                    className={`${row} w-full text-left transition-colors ${isDark ? "hover:bg-zinc-800" : "hover:bg-zinc-100"}`}>
                    <Plus className={`w-4 h-4 ${s.muted}`} />
                    <span className={`flex-1 truncate ${s.text}`}>{p.name}</span>
                    <span className={`text-xs ${s.muted}`}>{p.is_published ? formatPrice(p.price, p.currency) : "Draft"}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {saveError && <p className="text-xs text-red-500" role="alert">{saveError}</p>}
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} disabled={saving} className={`flex-1 ${s.ghostBtn}`}>Cancel</button>
          <button type="submit" disabled={saving} className={`flex-1 ${s.primaryBtn}`}>{saving ? "Saving..." : collection ? "Save changes" : "Create collection"}</button>
        </div>
      </form>
    </Modal>
  );
}
