import { useEffect, useMemo, useState } from "react";
import { Eye, Users, MousePointerClick, Percent, BarChart3, RefreshCw } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";
import TrendChart from "./TrendChart";
import RankedList from "./RankedList";
import EmptyState from "./EmptyState";
import { getStorefrontAnalytics } from "../../lib/storefront";
import { fillDailySeries, toMonthlySeries, clickThroughRate, isoDay } from "../../utils/storefront";

const PRESETS = [7, 30, 90];
const MAX_CUSTOM_DAYS = 366;

const daysAgo = (n) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};

export default function StoreAnalyticsTab({ products, collections }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const [period, setPeriod] = useState(30); // number | "custom"
  const [custom, setCustom] = useState({ from: isoDay(daysAgo(29)), to: isoDay(daysAgo(0)) });
  const [granularity, setGranularity] = useState("day");
  const [state, setState] = useState({ loading: true, error: false, data: null });
  const [retry, setRetry] = useState(0);

  const range = useMemo(() => {
    if (period !== "custom") return { from: isoDay(daysAgo(period - 1)), to: isoDay(daysAgo(0)) };
    return custom;
  }, [period, custom]);
  const spanDays = Math.round((new Date(range.to) - new Date(range.from)) / 86400000) + 1;
  const rangeError = spanDays < 1 ? "Start date must be before end date" : spanDays > MAX_CUSTOM_DAYS ? "Pick a range of a year or less" : "";

  useEffect(() => {
    if (rangeError) return;
    let cancelled = false;
    setState((st) => ({ ...st, loading: true, error: false }));
    const start = new Date(`${range.from}T00:00:00`);
    const end = new Date(`${range.to}T00:00:00`);
    end.setDate(end.getDate() + 1);
    getStorefrontAnalytics(start, end)
      .then((data) => !cancelled && setState({ loading: false, error: false, data }))
      .catch(() => !cancelled && setState({ loading: false, error: true, data: null }));
    return () => { cancelled = true; };
  }, [range, rangeError, retry]);

  const d = state.data;
  const daily = useMemo(() => (d ? fillDailySeries(d.daily, range.from, range.to) : []), [d, range]);
  const series = granularity === "month" ? toMonthlySeries(daily) : daily;
  const labelKey = granularity === "month" ? "month" : "day";
  const ctr = d ? clickThroughRate(d.unique_clickers, d.unique_visitors) : null;
  const productNames = new Map(products.map((p) => [p.id, p.name]));
  const collectionNames = new Map(collections.map((c) => [c.id, c.name]));

  const tiles = d && [
    { icon: Eye, label: "Store views", value: d.total_views },
    { icon: Users, label: "Unique visitors", value: d.unique_visitors },
    { icon: MousePointerClick, label: "Product clicks", value: d.total_clicks },
    { icon: Percent, label: "Click-through", value: ctr === null ? "-" : `${ctr}%`, hint: "Visitors who clicked a product" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((n) => <button key={n} onClick={() => setPeriod(n)} aria-pressed={period === n} className={s.pill(period === n)}>Last {n} days</button>)}
        <button onClick={() => setPeriod("custom")} aria-pressed={period === "custom"} className={s.pill(period === "custom")}>Custom</button>
      </div>
      {period === "custom" && (
        <div className="flex flex-wrap items-end gap-2">
          {["from", "to"].map((k) => (
            <label key={k} className="flex-1 min-w-[140px]">
              <span className={s.label}>{k === "from" ? "From" : "To"}</span>
              <input type="date" value={custom[k]} max={isoDay(daysAgo(0))} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, [k]: e.target.value }))} className={s.input} />
            </label>
          ))}
          {rangeError && <p className="w-full text-xs text-red-500" role="alert">{rangeError}</p>}
        </div>
      )}

      {state.loading ? (
        <div className="space-y-3 animate-pulse" aria-label="Loading analytics">
          <div className="grid grid-cols-2 gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className={`h-20 rounded-2xl ${s.skeleton}`} />)}</div>
          <div className={`h-44 rounded-2xl ${s.skeleton}`} />
          <div className={`h-44 rounded-2xl ${s.skeleton}`} />
        </div>
      ) : state.error ? (
        <EmptyState icon={BarChart3} title="Couldn't load analytics" message="Check your connection and try again."
          action={<button onClick={() => setRetry((r) => r + 1)} className={s.ghostBtn}><RefreshCw className="w-4 h-4" />Retry</button>} />
      ) : d && d.total_views === 0 && d.total_clicks === 0 ? (
        <EmptyState icon={BarChart3} title="No store activity in this period"
          message="Share your Flink link with your store switched on. Views and product clicks show up here." />
      ) : d && (
        <>
          <div className="grid grid-cols-2 gap-2">
            {tiles.map(({ icon: _Icon, label, value, hint }) => (
              <div key={label} className={`rounded-2xl p-4 ${s.card}`} title={hint}>
                <div className={`flex items-center gap-1.5 text-xs font-medium ${s.muted}`}><_Icon className="w-3.5 h-3.5" />{label}</div>
                <p className={`text-2xl font-bold tabular-nums mt-1 ${s.heading}`}>{value}</p>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-1">
            {[["day", "Daily"], ["month", "Monthly"]].map(([v, l]) => (
              <button key={v} onClick={() => setGranularity(v)} aria-pressed={granularity === v} className={s.pill(granularity === v)}>{l}</button>
            ))}
          </div>
          <TrendChart title="Store views" points={series} valueKey="views" labelKey={labelKey} />
          <TrendChart title="Product clicks" points={series} valueKey="clicks" labelKey={labelKey} />

          <RankedList title="Most popular products" emptyText="No product clicks yet"
            rows={d.products.map((p) => ({ id: p.product_id, name: productNames.get(p.product_id) || "Deleted product", clicks: p.clicks, unique: p.unique_clicks }))} />
          <RankedList title="Collection engagement" emptyText="No clicks from collections yet"
            rows={d.collections.map((c) => ({ id: c.collection_id, name: collectionNames.get(c.collection_id) || "Deleted collection", clicks: c.clicks, unique: c.unique_clicks }))} />
        </>
      )}
    </div>
  );
}
