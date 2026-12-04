import { useEffect } from "react";
import { Check, AlertCircle } from "lucide-react";

// `toast` is { type: "success" | "error", message } or null; auto-dismisses
export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDismiss, toast.type === "error" ? 5000 : 2500);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  if (!toast) return null;
  const isError = toast.type === "error";

  return (
    <div className="fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4 pointer-events-none" role="status" aria-live="polite">
      <div className={`pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium shadow-lg backdrop-blur-xl animate-toast-in ${
        isError ? "bg-red-500/95 text-white" : "bg-zinc-900/95 text-white dark:bg-white/95 dark:text-zinc-900"
      }`}>
        {isError ? <AlertCircle className="w-4 h-4" /> : <Check className="w-4 h-4" />}
        {toast.message}
      </div>
    </div>
  );
}
