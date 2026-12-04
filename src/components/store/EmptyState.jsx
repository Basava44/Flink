import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";

export default function EmptyState({ icon: _Icon, title, message, action }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  return (
    <div className={`text-center px-6 py-12 rounded-2xl animate-fade-in-up ${s.card}`}>
      <div className="w-12 h-12 mx-auto mb-4 rounded-2xl flex items-center justify-center bg-gradient-to-br from-pink-500/15 to-purple-500/15">
        <_Icon className="w-5 h-5 text-purple-500" />
      </div>
      <p className={`text-sm font-semibold ${s.heading}`}>{title}</p>
      <p className={`text-xs mt-1 mb-5 max-w-xs mx-auto leading-relaxed ${s.muted}`}>{message}</p>
      {action}
    </div>
  );
}
