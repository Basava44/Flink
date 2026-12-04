import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";

// Label + input/textarea + error/hint, wired for screen readers
export function FormField({ id, label, error, hint, multiline, className = "", ...props }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const Tag = multiline ? "textarea" : "input";
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className={s.label}>{label}</label>
      <Tag
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${s.input} ${error ? s.inputError : ""} ${multiline ? "resize-none" : ""}`}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="text-xs text-red-500 mt-1">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className={`text-[11px] mt-1 ${s.muted}`}>{hint}</p>
      ) : null}
    </div>
  );
}

export function Toggle({ id, label, description, checked, onChange }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  return (
    <label htmlFor={id} className="flex items-center justify-between gap-4 cursor-pointer">
      <span>
        <span className={`block text-sm font-medium ${s.heading}`}>{label}</span>
        {description && <span className={`block text-xs mt-0.5 ${s.muted}`}>{description}</span>}
      </span>
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only peer" />
      <span
        aria-hidden="true"
        className={`relative w-10 h-6 flex-shrink-0 rounded-full transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-purple-500 ${
          checked ? "bg-gradient-to-r from-pink-500 to-purple-500" : isDark ? "bg-zinc-700" : "bg-zinc-300"
        }`}
      >
        <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          checked ? "translate-x-4" : ""
        }`} />
      </span>
    </label>
  );
}
