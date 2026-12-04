import { useState } from "react";
import Modal from "./Modal";
import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";

export default function ConfirmDialog({ title, message, confirmLabel = "Delete", onConfirm, onClose }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch {
      setBusy(false); // caller reports the error
    }
  };

  return (
    <Modal title={title} onClose={busy ? () => {} : onClose} size="sm">
      <p className={`text-sm leading-relaxed mb-5 ${s.text}`}>{message}</p>
      <div className="flex gap-2">
        <button onClick={onClose} disabled={busy} className={`flex-1 ${s.ghostBtn}`}>Cancel</button>
        <button
          onClick={handleConfirm}
          disabled={busy}
          className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold bg-red-500 text-white hover:bg-red-600 transition-all duration-200 active:scale-[0.98] disabled:opacity-50"
        >
          {busy ? "Deleting..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
