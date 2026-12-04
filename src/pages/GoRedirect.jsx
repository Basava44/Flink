import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PackageX } from "lucide-react";
import { useTheme } from "../hooks/useTheme";
import { recordProductClick } from "../lib/storefront";
import { getVisitorId } from "../lib/analytics";
import { isSafeRedirectUrl, parseGoParams } from "../utils/storefront";

// Client fallback for /go/:id. In production Vercel serves /go/* from
// api/go.js before the SPA loads; this covers local dev and mock mode with the
// same RPC and the same destination check.
export default function GoRedirect() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const params = parseGoParams({ id, c: search.get("c"), v: search.get("v"), s: search.get("s") });
    if (!params) {
      setFailed(true);
      return;
    }
    recordProductClick({ ...params, visitorId: params.visitorId || getVisitorId() })
      .then((row) => {
        if (row && isSafeRedirectUrl(row.redirect_url)) window.location.replace(row.redirect_url);
        else setFailed(true);
      })
      .catch(() => setFailed(true));
  }, [id, search]);

  return (
    <div className={`min-h-screen flex items-center justify-center px-6 ${isDark ? "bg-zinc-950" : "bg-zinc-50"}`}>
      {failed ? (
        <div className="text-center animate-fade-in-up">
          <PackageX className={`w-8 h-8 mx-auto mb-3 ${isDark ? "text-zinc-600" : "text-zinc-300"}`} />
          <p className={`text-sm font-medium ${isDark ? "text-white" : "text-zinc-900"}`}>This product is no longer available</p>
          <button onClick={() => navigate(-1)} className={`mt-4 text-sm font-medium px-4 py-2 rounded-xl transition-all duration-200 active:scale-95 ${
            isDark ? "bg-white text-zinc-900 hover:bg-zinc-100" : "bg-zinc-900 text-white hover:bg-zinc-800"
          }`}>
            Go back
          </button>
        </div>
      ) : (
        <div className={`w-8 h-8 border-2 rounded-full animate-spin ${isDark ? "border-zinc-700 border-t-white" : "border-zinc-200 border-t-zinc-900"}`} aria-label="Opening product" />
      )}
    </div>
  );
}
