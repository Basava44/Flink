// Class strings shared by the store dashboard, matching the zinc palette used
// across ProfilePage / AnalyticsPage.
export const storeStyles = (isDark) => ({
  page: isDark ? "bg-zinc-950" : "bg-zinc-50",
  card: isDark ? "bg-zinc-900/50 border border-zinc-800/60" : "bg-white border border-zinc-200/60 shadow-sm",
  heading: isDark ? "text-white" : "text-zinc-900",
  text: isDark ? "text-zinc-300" : "text-zinc-700",
  muted: isDark ? "text-zinc-500" : "text-zinc-400",
  skeleton: isDark ? "bg-zinc-800" : "bg-zinc-200",
  label: `block text-xs font-medium mb-1.5 ${isDark ? "text-zinc-400" : "text-zinc-500"}`,
  input: `w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-colors duration-150 border ${
    isDark
      ? "bg-zinc-900 border-zinc-800 text-white placeholder-zinc-600 focus:border-zinc-600"
      : "bg-white border-zinc-200 text-zinc-900 placeholder-zinc-400 focus:border-zinc-400"
  }`,
  inputError: "!border-red-500/70",
  primaryBtn: `inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${
    isDark ? "bg-white text-zinc-900 hover:bg-zinc-100" : "bg-zinc-900 text-white hover:bg-zinc-800"
  }`,
  ghostBtn: `inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 active:scale-[0.98] disabled:opacity-50 ${
    isDark ? "text-zinc-300 hover:bg-zinc-800 border border-zinc-800" : "text-zinc-600 hover:bg-zinc-100 border border-zinc-200"
  }`,
  iconBtn: `p-2 rounded-lg transition-all duration-200 active:scale-95 disabled:opacity-30 disabled:pointer-events-none ${
    isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-800" : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
  }`,
  pill: (active) =>
    `px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-150 active:scale-95 ${
      active
        ? isDark ? "bg-white text-zinc-900" : "bg-zinc-900 text-white"
        : isDark ? "text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800" : "text-zinc-500 hover:text-zinc-900 bg-white border border-zinc-200"
    }`,
});
