import { useMemo, useState } from "react";
import { Plus, ShoppingBag } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";
import ProductRow from "./ProductRow";
import ProductForm from "./ProductForm";
import ConfirmDialog from "./ConfirmDialog";
import EmptyState from "./EmptyState";
import { createProduct, updateProduct, deleteProduct, reorder } from "../../lib/storefront";
import { moveItem } from "../../utils/storefront";

export default function ProductsTab({ userId, products, setProducts, setCollections, notify }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const [editing, setEditing] = useState(null); // null | "new" | product
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))].sort(),
    [products]
  );

  const handleSave = async (values) => {
    if (editing === "new") {
      const order = products.length ? Math.max(...products.map((p) => p.display_order)) + 1 : 0;
      const row = await createProduct(userId, values, order);
      setProducts((list) => [...list, row]);
      notify("success", "Product added");
    } else {
      const row = await updateProduct(editing.id, values);
      setProducts((list) => list.map((p) => (p.id === row.id ? row : p)));
      notify("success", "Product saved");
    }
  };

  const handleTogglePublish = async (product) => {
    setBusy(true);
    try {
      const row = await updateProduct(product.id, { is_published: !product.is_published });
      setProducts((list) => list.map((p) => (p.id === row.id ? row : p)));
      notify("success", row.is_published ? "Product published" : "Product unpublished");
    } catch {
      notify("error", "Couldn't update the product");
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (index, dir) => {
    const prev = products;
    const next = moveItem(products, index, dir).map((p, i) => ({ ...p, display_order: i }));
    setProducts(next);
    setBusy(true);
    try {
      await reorder("products", next.map((p) => p.id));
    } catch {
      setProducts(prev);
      notify("error", "Couldn't save the new order");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteProduct(deleting);
      setProducts((list) => list.filter((p) => p.id !== deleting.id));
      setCollections((list) => list.map((c) => ({ ...c, productIds: c.productIds.filter((id) => id !== deleting.id) })));
      notify("success", "Product deleted");
    } catch (err) {
      notify("error", "Couldn't delete the product");
      throw err;
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className={`text-sm ${s.muted}`}>{products.length} {products.length === 1 ? "product" : "products"}</p>
        <button onClick={() => setEditing("new")} className={`${s.primaryBtn} !py-2`}>
          <Plus className="w-4 h-4" />
          Add product
        </button>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No products yet"
          message="Add the things you use and love. Visitors can shop them straight from your Flink."
          action={<button onClick={() => setEditing("new")} className={s.primaryBtn}><Plus className="w-4 h-4" />Add your first product</button>}
        />
      ) : (
        <ul className="space-y-2">
          {products.map((p, i) => (
            <ProductRow key={p.id} product={p} index={i} count={products.length} busy={busy}
              onMove={handleMove} onTogglePublish={handleTogglePublish} onEdit={setEditing} onDelete={setDeleting} />
          ))}
        </ul>
      )}

      {editing && (
        <ProductForm product={editing === "new" ? null : editing} userId={userId} categories={categories}
          onSave={handleSave} onClose={() => setEditing(null)} />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete product?"
          message={`"${deleting.name}" will be removed from your store and all collections. Its click history is deleted too.`}
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
