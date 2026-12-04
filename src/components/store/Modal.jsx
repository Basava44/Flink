import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";

// Bottom sheet on mobile, centred dialog on larger screens. Portalled to <body>
// because animated (transformed) ancestors would otherwise capture `fixed`.
export default function Modal({ title, onClose, children, size = "md" }) {
  const { isDark } = useTheme();

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${size === "sm" ? "sm:max-w-sm" : "sm:max-w-lg"} max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl animate-scale-in ${
          isDark ? "bg-zinc-900 border border-zinc-800" : "bg-white border border-zinc-200 shadow-xl"
        }`}
      >
        <div className={`sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b backdrop-blur-xl ${
          isDark ? "bg-zinc-900/90 border-zinc-800" : "bg-white/90 border-zinc-100"
        }`}>
          <h2 className={`text-base font-semibold ${isDark ? "text-white" : "text-zinc-900"}`}>{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className={`p-1.5 rounded-lg transition-colors ${isDark ? "text-zinc-500 hover:text-white hover:bg-zinc-800" : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100"}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
