import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";

// Ranked rows with a thin magnitude bar; numbers stay in text colour
export default function RankedList({ title, rows, emptyText }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const max = Math.max(...rows.map((r) => r.clicks), 1);

  return (
    <div className={`rounded-2xl p-4 ${s.card}`}>
      <div className="flex items-baseline justify-between mb-3">
        <h3 className={`text-sm font-semibold ${s.text}`}>{title}</h3>
        <span className={`text-[11px] ${s.muted}`}>clicks / unique</span>
      </div>
      {rows.length === 0 ? (
        <p className={`text-xs py-2 ${s.muted}`}>{emptyText}</p>
      ) : (
        <ol className="space-y-3">
          {rows.slice(0, 10).map((r) => (
            <li key={r.id}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className={`truncate ${s.text}`}>{r.name}</span>
                <span className={`tabular-nums flex-shrink-0 ${s.heading}`}>
                  {r.clicks}<span className={`text-xs ml-1 ${s.muted}`}>/ {r.unique}</span>
                </span>
              </div>
              <div className={`mt-1.5 h-1.5 rounded-full ${isDark ? "bg-zinc-800" : "bg-zinc-100"}`} aria-hidden="true">
                <div className={`h-full rounded-full ${isDark ? "bg-purple-400" : "bg-purple-600"}`} style={{ width: `${(r.clicks / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
