import { useState } from "react";
import { ArrowUpRight, Package } from "lucide-react";
import { formatPrice, discountPercent, buildProductLink } from "../../utils/storefront";
import { productImageUrl } from "../../lib/storefront";

export default function ProductCard({ product, collectionId, visitorId, source, index, isDark }) {
  const [imgFailed, setImgFailed] = useState(false);
  const img = productImageUrl(product.image_path);
  const discount = discountPercent(product.price, product.original_price);
  const isAffiliate = product.product_type === "affiliate";

  return (
    <a
      href={buildProductLink(product.id, { collectionId, visitorId, source })}
      target="_blank"
      rel={isAffiliate ? "sponsored nofollow noopener noreferrer" : "nofollow noopener noreferrer"}
      aria-label={`${product.name}, ${formatPrice(product.price, product.currency)}${isAffiliate ? ", affiliate link" : ""}`}
      className={`group flex flex-col rounded-xl overflow-hidden transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] animate-fade-in-up ${
        isDark ? "bg-zinc-900 hover:bg-zinc-800/80" : "bg-zinc-50 hover:bg-zinc-100/80"
      }`}
      style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
    >
      <div className={`relative aspect-square ${isDark ? "bg-zinc-800" : "bg-zinc-100"}`}>
        {img && !imgFailed ? (
          <img src={img} alt={product.name} loading={index < 4 ? "eager" : "lazy"} decoding="async" width="400" height="400"
            onError={() => setImgFailed(true)} className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <Package className={`absolute inset-0 m-auto w-8 h-8 ${isDark ? "text-zinc-700" : "text-zinc-300"}`} />
        )}
        {discount && (
          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md text-[10px] font-bold text-white bg-gradient-to-r from-pink-500 to-purple-500">
            {discount}% off
          </span>
        )}
      </div>

      <div className="flex-1 flex flex-col p-3">
        {product.category && (
          <span className={`text-[10px] font-semibold uppercase tracking-wide ${isDark ? "text-zinc-500" : "text-zinc-400"}`}>{product.category}</span>
        )}
        <h3 className={`text-sm font-semibold leading-snug line-clamp-2 mt-0.5 ${isDark ? "text-zinc-100" : "text-zinc-900"}`}>{product.name}</h3>
        {product.description && (
          <p className={`text-xs leading-relaxed line-clamp-2 mt-1 ${isDark ? "text-zinc-400" : "text-zinc-500"}`}>{product.description}</p>
        )}
        <div className="flex items-end justify-between gap-2 mt-auto pt-2">
          <p className="leading-tight">
            <span className={`text-sm font-bold tabular-nums ${isDark ? "text-white" : "text-zinc-900"}`}>{formatPrice(product.price, product.currency)}</span>
            {discount && (
              <span className={`block text-[11px] line-through tabular-nums ${isDark ? "text-zinc-600" : "text-zinc-400"}`}>
                {formatPrice(product.original_price, product.currency)}
              </span>
            )}
          </p>
          <span className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
            isDark ? "bg-white text-zinc-900" : "bg-zinc-900 text-white"
          }`} aria-hidden="true">
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </a>
  );
}
