import { useEffect, useMemo, useRef, useState } from "react";
import { ShoppingBag, RefreshCw } from "lucide-react";
import ProductCard from "./ProductCard";
import { getPublicStorefront, trackStorefrontView } from "../../lib/storefront";
import { getVisitorId } from "../../lib/analytics";

const ALL = "all";

// Store section of a public profile. Renders nothing when the creator has the
// store off or nothing published, so profiles without a store look unchanged.
export default function StorefrontSection({ profile, isDark, trackViews }) {
  const [state, setState] = useState({ loading: true, error: false, store: null });
  const [filter, setFilter] = useState(ALL);
  const [retry, setRetry] = useState(0);
  const tracked = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: false }));
    getPublicStorefront(profile.user_id)
      .then((store) => {
        if (cancelled) return;
        setState({ loading: false, error: false, store });
        if (store?.products.length && trackViews && !tracked.current) {
          tracked.current = true;
          trackStorefrontView(profile.id);
        }
      })
      .catch(() => !cancelled && setState({ loading: false, error: true, store: null }));
    return () => { cancelled = true; };
  }, [profile.user_id, profile.id, trackViews, retry]);

  const visitorId = useMemo(() => getVisitorId(), []);
  const source = useMemo(() => {
    try {
      return document.referrer ? new URL(document.referrer).hostname : undefined;
    } catch {
      return undefined;
    }
  }, []);

  const card = isDark ? "bg-zinc-900/50 border-zinc-800/60" : "bg-white border-zinc-200/60 shadow-sm";
  const muted = isDark ? "text-zinc-500" : "text-zinc-400";

  if (state.loading) {
    return (
      <div className={`rounded-2xl border p-4 animate-pulse ${card}`} aria-label="Loading store">
        <div className={`h-4 w-20 rounded mb-4 ${isDark ? "bg-zinc-800" : "bg-zinc-200"}`} />
        <div className="grid grid-cols-2 gap-2">
          {[0, 1].map((i) => <div key={i} className={`aspect-[3/4] rounded-xl ${isDark ? "bg-zinc-800" : "bg-zinc-100"}`} />)}
        </div>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className={`rounded-2xl border px-4 py-5 text-center ${card}`}>
        <p className={`text-xs ${muted}`}>Couldn't load the store.</p>
        <button onClick={() => setRetry((r) => r + 1)} className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${isDark ? "text-zinc-300" : "text-zinc-700"}`}>
          <RefreshCw className="w-3 h-3" />Try again
        </button>
      </div>
    );
  }

  const store = state.store;
  if (!store || store.products.length === 0) return null;

  const active = store.collections.find((c) => c.id === filter);
  const byId = new Map(store.products.map((p) => [p.id, p]));
  const visible = active ? active.productIds.map((id) => byId.get(id)).filter(Boolean) : store.products;
  const hasAffiliate = visible.some((p) => p.product_type === "affiliate");
  const chip = (on) => `px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-150 active:scale-95 ${
    on ? (isDark ? "bg-white text-zinc-900" : "bg-zinc-900 text-white")
      : isDark ? "bg-zinc-800/80 text-zinc-400 hover:text-zinc-200" : "bg-zinc-100 text-zinc-500 hover:text-zinc-800"
  }`;

  return (
    <section id="store" aria-labelledby="store-title" className={`rounded-2xl border overflow-hidden ${card}`}>
      <div className="px-5 pt-4 pb-3 flex items-center gap-2">
        <ShoppingBag className={`w-4 h-4 ${muted}`} />
        <h2 id="store-title" className={`text-sm font-semibold ${isDark ? "text-zinc-300" : "text-zinc-700"}`}>{store.settings.title}</h2>
        <span className={`ml-auto text-xs tabular-nums ${muted}`}>{visible.length}</span>
      </div>

      {store.collections.length > 0 && (
        <div className="flex gap-1.5 px-4 pb-3 overflow-x-auto" role="group" aria-label="Filter by collection">
          <button aria-pressed={!active} onClick={() => setFilter(ALL)} className={chip(!active)}>All</button>
          {store.collections.map((c) => (
            <button key={c.id} aria-pressed={active?.id === c.id} onClick={() => setFilter(c.id)} className={chip(active?.id === c.id)}>{c.name}</button>
          ))}
        </div>
      )}
      {active?.description && <p className={`px-5 pb-3 -mt-1 text-xs ${muted}`}>{active.description}</p>}

      <div key={filter} className="grid grid-cols-2 gap-2 px-2 pb-2">
        {visible.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} isDark={isDark} collectionId={active?.id} visitorId={visitorId} source={source} />
        ))}
      </div>

      {hasAffiliate && (
        <p className={`px-5 py-3 text-[11px] leading-relaxed border-t ${isDark ? "border-zinc-800/60 text-zinc-500" : "border-zinc-100 text-zinc-400"}`}>
          Some links are affiliate links. {profile.name || "This creator"} may earn a commission at no extra cost to you.
        </p>
      )}
    </section>
  );
}
