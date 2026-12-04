import { ChevronUp, ChevronDown, Pencil, Trash2, Eye, EyeOff, Package } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";
import { formatPrice } from "../../utils/storefront";
import { productImageUrl } from "../../lib/storefront";

export function Badge({ children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-zinc-500/10 text-zinc-500",
    affiliate: "bg-purple-500/10 text-purple-500",
    live: "bg-emerald-500/10 text-emerald-600",
  };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${tones[tone]}`}>{children}</span>;
}

export default function ProductRow({ product, index, count, busy, onMove, onTogglePublish, onEdit, onDelete }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const img = productImageUrl(product.image_path);

  return (
    <li className={`flex items-center gap-3 p-3 rounded-xl animate-fade-in-up ${s.card}`} style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}>
      <div className="flex flex-col">
        <button onClick={() => onMove(index, -1)} disabled={busy || index === 0} aria-label={`Move ${product.name} up`} className={`${s.iconBtn} !p-1`}>
          <ChevronUp className="w-4 h-4" />
        </button>
        <button onClick={() => onMove(index, 1)} disabled={busy || index === count - 1} aria-label={`Move ${product.name} down`} className={`${s.iconBtn} !p-1`}>
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      <div className={`w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center ${isDark ? "bg-zinc-800" : "bg-zinc-100"}`}>
        {img ? <img src={img} alt="" loading="lazy" className="w-full h-full object-cover" /> : <Package className={`w-5 h-5 ${s.muted}`} />}
      </div>

      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold truncate ${s.heading}`}>{product.name}</p>
        <p className={`text-xs mt-0.5 ${s.text}`}>
          {formatPrice(product.price, product.currency)}
          {product.original_price && <span className={`ml-1.5 line-through ${s.muted}`}>{formatPrice(product.original_price, product.currency)}</span>}
        </p>
        <div className="flex flex-wrap gap-1 mt-1.5">
          {product.is_published ? <Badge tone="live">Live</Badge> : <Badge>Draft</Badge>}
          {product.product_type === "affiliate" && <Badge tone="affiliate">Affiliate</Badge>}
          {product.category && <Badge>{product.category}</Badge>}
        </div>
      </div>

      <div className="flex items-center">
        <button onClick={() => onTogglePublish(product)} disabled={busy} aria-label={product.is_published ? `Unpublish ${product.name}` : `Publish ${product.name}`}
          title={product.is_published ? "Unpublish" : "Publish"} className={s.iconBtn}>
          {product.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
        <button onClick={() => onEdit(product)} disabled={busy} aria-label={`Edit ${product.name}`} title="Edit" className={s.iconBtn}>
          <Pencil className="w-4 h-4" />
        </button>
        <button onClick={() => onDelete(product)} disabled={busy} aria-label={`Delete ${product.name}`} title="Delete" className={`${s.iconBtn} hover:!text-red-500`}>
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </li>
  );
}
