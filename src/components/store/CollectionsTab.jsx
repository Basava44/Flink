import { useState } from "react";
import { Plus, Layers, ChevronUp, ChevronDown, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";
import { Badge } from "./ProductRow";
import EmptyState from "./EmptyState";
import ConfirmDialog from "./ConfirmDialog";
import CollectionEditor from "./CollectionEditor";
import { createCollection, updateCollection, deleteCollection, setCollectionProducts, reorder } from "../../lib/storefront";
import { moveItem } from "../../utils/storefront";

export default function CollectionsTab({ userId, products, collections, setCollections, notify }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const [editing, setEditing] = useState(null); // null | "new" | collection
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleSave = async (values, productIds) => {
    if (editing === "new") {
      const order = collections.length ? Math.max(...collections.map((c) => c.display_order)) + 1 : 0;
      const row = await createCollection(userId, values, order);
      try {
        await setCollectionProducts(row.id, productIds);
      } catch (err) {
        // Keep the created collection visible so a retry edits it instead of duplicating
        setCollections((list) => [...list, { ...row, productIds: [] }]);
        setEditing({ ...row, productIds: [] });
        throw err;
      }
      setCollections((list) => [...list, { ...row, productIds }]);
      notify("success", "Collection created");
    } else {
      const row = await updateCollection(editing.id, values);
      await setCollectionProducts(row.id, productIds, editing.productIds);
      setCollections((list) => list.map((c) => (c.id === row.id ? { ...row, productIds } : c)));
      notify("success", "Collection saved");
    }
  };

  const run = async (fn, errorMessage) => {
    setBusy(true);
    try {
      await fn();
    } catch {
      notify("error", errorMessage);
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = (c) => run(async () => {
    const row = await updateCollection(c.id, { is_published: !c.is_published });
    setCollections((list) => list.map((x) => (x.id === row.id ? { ...x, ...row } : x)));
    notify("success", row.is_published ? "Collection published" : "Collection unpublished");
  }, "Couldn't update the collection");

  const move = (index, dir) => {
    const prev = collections;
    const next = moveItem(collections, index, dir).map((c, i) => ({ ...c, display_order: i }));
    setCollections(next);
    run(() => reorder("product_collections", next.map((c) => c.id)).catch((e) => { setCollections(prev); throw e; }),
      "Couldn't save the new order");
  };

  const handleDelete = async () => {
    try {
      await deleteCollection(deleting.id);
      setCollections((list) => list.filter((c) => c.id !== deleting.id));
      notify("success", "Collection deleted");
    } catch (err) {
      notify("error", "Couldn't delete the collection");
      throw err;
    }
  };

  const newButton = (
    <button onClick={() => setEditing("new")} disabled={products.length === 0} className={`${s.primaryBtn} !py-2`}>
      <Plus className="w-4 h-4" />New collection
    </button>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className={`text-sm ${s.muted}`}>{collections.length} {collections.length === 1 ? "collection" : "collections"}</p>
        {newButton}
      </div>

      {collections.length === 0 ? (
        <EmptyState icon={Layers} title="No collections yet"
          message={products.length === 0
            ? "Add a few products first, then group them into collections like \"Fitness Essentials\"."
            : "Group products into themes like \"My Favourite Gadgets\" or \"Travel Essentials\"."}
          action={products.length > 0 ? newButton : null} />
      ) : (
        <ul className="space-y-2">
          {collections.map((c, i) => (
            <li key={c.id} className={`flex items-center gap-3 p-3 rounded-xl animate-fade-in-up ${s.card}`} style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}>
              <div className="flex flex-col">
                <button onClick={() => move(i, -1)} disabled={busy || i === 0} aria-label={`Move ${c.name} up`} className={`${s.iconBtn} !p-1`}><ChevronUp className="w-4 h-4" /></button>
                <button onClick={() => move(i, 1)} disabled={busy || i === collections.length - 1} aria-label={`Move ${c.name} down`} className={`${s.iconBtn} !p-1`}><ChevronDown className="w-4 h-4" /></button>
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold truncate ${s.heading}`}>{c.name}</p>
                <p className={`text-xs mt-0.5 ${s.muted}`}>{c.productIds.length} {c.productIds.length === 1 ? "product" : "products"}</p>
                <div className="mt-1.5">{c.is_published ? <Badge tone="live">Live</Badge> : <Badge>Draft</Badge>}</div>
              </div>
              <button onClick={() => togglePublish(c)} disabled={busy} aria-label={c.is_published ? `Unpublish ${c.name}` : `Publish ${c.name}`} className={s.iconBtn}>
                {c.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button onClick={() => setEditing(c)} disabled={busy} aria-label={`Edit ${c.name}`} className={s.iconBtn}><Pencil className="w-4 h-4" /></button>
              <button onClick={() => setDeleting(c)} disabled={busy} aria-label={`Delete ${c.name}`} className={`${s.iconBtn} hover:!text-red-500`}><Trash2 className="w-4 h-4" /></button>
            </li>
          ))}
        </ul>
      )}

      {editing && <CollectionEditor collection={editing === "new" ? null : editing} products={products} onSave={handleSave} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog title="Delete collection?" message={`"${deleting.name}" will be deleted. The products in it stay in your store.`}
          onConfirm={handleDelete} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}
