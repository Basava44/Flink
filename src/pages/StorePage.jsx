import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Package, Layers, BarChart3, Settings2, RefreshCw, ShoppingBag } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import { getStorefrontSettings, listProducts, listCollections } from "../lib/storefront";
import { storeStyles } from "../components/store/styles";
import ProductsTab from "../components/store/ProductsTab";
import CollectionsTab from "../components/store/CollectionsTab";
import StoreAnalyticsTab from "../components/store/StoreAnalyticsTab";
import StoreSettingsTab from "../components/store/StoreSettingsTab";
import EmptyState from "../components/store/EmptyState";
import Toast from "../components/store/Toast";

const TABS = [
  { id: "products", label: "Products", icon: Package },
  { id: "collections", label: "Collections", icon: Layers },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings2 },
];

function StorePage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, getProfileDetails } = useAuth();
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "products";

  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [handle, setHandle] = useState("");
  const [settings, setSettings] = useState(null);
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [toast, setToast] = useState(null);

  useDocumentMeta({ title: "My Store", path: "/store", noindex: true });

  const notify = useCallback((type, message) => setToast({ type, message }), []);
  const dismissToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setStatus("loading");
    try {
      const [profile, st, prods, cols] = await Promise.all([
        getProfileDetails(user.id),
        getStorefrontSettings(user.id),
        listProducts(user.id),
        listCollections(user.id),
      ]);
      setHandle(profile?.data?.handle || "");
      setSettings(st);
      setProducts(prods);
      setCollections(cols);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [user?.id, getProfileDetails]);

  useEffect(() => { load(); }, [load]);

  const shared = { userId: user?.id, products, setProducts, collections, setCollections, notify };

  return (
    <div className={`min-h-screen ${s.page}`}>
      <div className={`sticky top-0 z-20 backdrop-blur-xl border-b ${isDark ? "bg-zinc-950/80 border-zinc-800" : "bg-zinc-50/80 border-zinc-200"}`}>
        <div className="max-w-lg mx-auto px-4 pt-3">
          <div className="flex items-center gap-2">
            <button onClick={() => navigate(handle ? `/${handle}` : "/")} aria-label="Back to profile" className={`${s.iconBtn} -ml-2`}>
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className={`text-lg font-bold flex-1 ${s.heading}`}>My Store</h1>
            {settings && (
              <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
                settings.is_enabled ? "bg-emerald-500/10 text-emerald-600" : isDark ? "bg-zinc-800 text-zinc-400" : "bg-zinc-100 text-zinc-500"
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${settings.is_enabled ? "bg-emerald-500" : "bg-zinc-400"}`} />
                {settings.is_enabled ? "Live" : "Hidden"}
              </span>
            )}
          </div>
          <nav className="flex gap-1 mt-3 -mb-px overflow-x-auto" aria-label="Store sections">
            {TABS.map(({ id, label, icon: _Icon }) => (
              <button key={id} onClick={() => setParams(id === "products" ? {} : { tab: id }, { replace: true })}
                aria-current={tab === id ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors duration-150 ${
                  tab === id
                    ? isDark ? "border-white text-white" : "border-zinc-900 text-zinc-900"
                    : `border-transparent ${isDark ? "text-zinc-500 hover:text-zinc-300" : "text-zinc-400 hover:text-zinc-700"}`
                }`}>
                <_Icon className="hidden sm:block w-4 h-4" />{label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <main className="max-w-lg mx-auto px-4 pt-5 pb-16">
        {status === "loading" ? (
          <div className="space-y-2 animate-pulse" aria-label="Loading store">
            <div className={`h-9 w-32 ml-auto rounded-xl ${s.skeleton}`} />
            {[0, 1, 2].map((i) => <div key={i} className={`h-20 rounded-xl ${s.skeleton}`} />)}
          </div>
        ) : status === "error" ? (
          <EmptyState icon={ShoppingBag} title="Couldn't load your store" message="Check your connection and try again."
            action={<button onClick={load} className={s.ghostBtn}><RefreshCw className="w-4 h-4" />Retry</button>} />
        ) : (
          <div key={tab} className="animate-fade-in-up">
            {tab === "products" && <ProductsTab {...shared} />}
            {tab === "collections" && <CollectionsTab {...shared} />}
            {tab === "analytics" && <StoreAnalyticsTab products={products} collections={collections} />}
            {tab === "settings" && <StoreSettingsTab {...shared} handle={handle} settings={settings} setSettings={setSettings} />}
          </div>
        )}
      </main>

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

export default StorePage;
