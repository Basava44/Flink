import { useState } from "react";
import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";

const fmtLabel = (key) => {
  // "2026-03" (month) or "2026-03-14" (day)
  const d = new Date(key.length === 7 ? `${key}-01T00:00:00` : `${key}T00:00:00`);
  return key.length === 7
    ? d.toLocaleDateString(undefined, { month: "short", year: "2-digit" })
    : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

// Single-series bar chart: one hue, rounded data-ends on the baseline, a hover
// readout, and a screen-reader table with the same numbers.
export default function TrendChart({ title, points, valueKey, labelKey }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const [active, setActive] = useState(null);
  const values = points.map((p) => p[valueKey]);
  const max = Math.max(...values, 1);
  const total = values.reduce((a, b) => a + b, 0);

  return (
    <div className={`rounded-2xl p-4 ${s.card}`}>
      <div className="flex items-baseline justify-between mb-3">
        <h3 className={`text-sm font-semibold ${s.text}`}>{title}</h3>
        <p className={`text-xs tabular-nums ${s.muted}`}>
          {active !== null
            ? `${fmtLabel(points[active][labelKey])}: ${points[active][valueKey]}`
            : `${total} total`}
        </p>
      </div>

      <div className="relative h-28 flex items-end gap-[2px]" role="img" aria-label={`${title}: ${total} total over ${points.length} ${labelKey === "month" ? "months" : "days"}`}>
        {/* Recessive gridline at the max */}
        <div className={`absolute inset-x-0 top-0 border-t border-dashed ${isDark ? "border-zinc-800" : "border-zinc-200"}`} />
        {points.map((p, i) => {
          const v = p[valueKey];
          return (
            <div key={p[labelKey]} aria-hidden="true"
              onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}
              className="relative flex-1 min-w-0 h-full flex items-end cursor-default">
              <div
                className={`w-full rounded-t-[4px] transition-all duration-200 ${
                  isDark ? "bg-purple-400" : "bg-purple-600"
                } ${active === null || active === i ? "opacity-100" : "opacity-40"}`}
                style={{ height: v > 0 ? `${Math.max((v / max) * 100, 3)}%` : "0%" }}
              />
            </div>
          );
        })}
      </div>

      <div className={`flex justify-between mt-2 text-[10px] tabular-nums ${s.muted}`}>
        <span>{points.length ? fmtLabel(points[0][labelKey]) : ""}</span>
        <span>{points.length > 1 ? fmtLabel(points[points.length - 1][labelKey]) : ""}</span>
      </div>

      <table className="sr-only">
        <caption>{title}</caption>
        <thead><tr><th>{labelKey === "month" ? "Month" : "Day"}</th><th>{title}</th></tr></thead>
        <tbody>{points.map((p) => <tr key={p[labelKey]}><td>{p[labelKey]}</td><td>{p[valueKey]}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
