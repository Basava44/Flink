import { useEffect, useState } from "react";
import { Instagram, Youtube, MessageCircle, Mail, ShoppingBag, Download } from "lucide-react";
import { SITE_DOMAIN } from "../../utils/constants";
import Reveal from "../Reveal";
import RotatingWord from "../RotatingWord";

const LINKS = [
  { icon: Instagram, label: "Instagram", sub: "@priya.creates", color: "from-pink-500 to-rose-500" },
  { icon: Youtube, label: "YouTube", sub: "Weekend food trails", color: "from-red-500 to-red-600" },
  { icon: MessageCircle, label: "WhatsApp", sub: "Collabs & bookings", color: "from-emerald-500 to-emerald-600" },
  { icon: ShoppingBag, label: "My kitchen picks", sub: "6 products", color: "from-amber-500 to-orange-500" },
  { icon: Mail, label: "Email", sub: "hello@priya.in", color: "from-blue-500 to-blue-600" },
];

const ACTIVITY = ["New visitor from Instagram", "Contact saved to phone", "Someone scanned your QR", "Product link clicked"];

function PhoneMockup({ isDark }) {
  // Simulates a visitor tapping through the links
  const [active, setActive] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setActive((i) => (i + 1) % LINKS.length), 1600);
    return () => clearInterval(id);
  }, []);

  const row = isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-100";
  const muted = isDark ? "text-zinc-500" : "text-zinc-400";

  return (
    <div className="relative mx-auto w-[272px]">
      {/* Floating activity toast */}
      <div className={`absolute -right-4 sm:-right-24 top-16 z-10 flex items-center gap-2 rounded-full border px-3 py-2 text-[11px] font-medium shadow-lg backdrop-blur-md motion-safe:animate-float ${
        isDark ? "bg-zinc-900/80 border-zinc-700/60 text-zinc-300" : "bg-white/80 border-zinc-200/80 text-zinc-700"
      }`}>
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 motion-safe:animate-ping" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
        </span>
        <RotatingWord words={ACTIVITY} />
      </div>

      {/* Floating mini analytics card */}
      <div className={`absolute -left-4 sm:-left-20 bottom-24 z-10 rounded-2xl border p-3 shadow-lg backdrop-blur-md motion-safe:animate-float [animation-delay:-1.5s] ${
        isDark ? "bg-zinc-900/80 border-zinc-700/60" : "bg-white/80 border-zinc-200/80"
      }`}>
        <p className={`text-[10px] mb-0.5 ${muted}`}>Profile views</p>
        <p className="text-sm font-bold mb-2">+24% <span className="text-[10px] font-medium text-green-500">this week</span></p>
        <div className="flex items-end gap-1 h-8">
          {["h-[30%]", "h-[45%]", "h-[35%]", "h-[60%]", "h-[50%]", "h-[80%]", "h-full"].map((h, i) => (
            <span key={i} className={`w-2 rounded-sm bg-gradient-to-t from-purple-500 to-pink-400 ${h}`} />
          ))}
        </div>
      </div>

      {/* Phone frame */}
      <div className={`rounded-[2.75rem] border p-2.5 shadow-2xl ${
        isDark ? "bg-zinc-900 border-zinc-700 shadow-purple-950/40" : "bg-zinc-900 border-zinc-800 shadow-zinc-400/40"
      }`}>
        <div className={`relative h-[540px] overflow-hidden rounded-[2.25rem] ${isDark ? "bg-zinc-950 text-zinc-100" : "bg-zinc-50 text-zinc-900"}`}>
          <div className={`absolute inset-x-0 top-0 h-48 ${
            isDark ? "bg-gradient-to-b from-purple-950/40 to-transparent" : "bg-gradient-to-b from-purple-100/70 via-pink-50/30 to-transparent"
          }`} />
          <div className="relative mx-auto mt-2.5 h-5 w-20 rounded-full bg-zinc-900" />

          <div className="relative px-4 pt-6 text-center">
            <div className="relative mx-auto mb-3 h-16 w-16">
              <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-pink-500 via-purple-500 to-violet-500 opacity-75 blur-sm motion-safe:animate-pulse" />
              <div className="relative flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-pink-500 text-xl font-bold text-white">
                P
              </div>
            </div>
            <p className="text-sm font-semibold">Priya Sharma</p>
            <p className={`text-[11px] ${muted}`}>Food & travel creator · Bengaluru</p>
            <span className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
              isDark ? "bg-white text-zinc-900" : "bg-zinc-900 text-white"
            }`}>
              <Download className="h-3 w-3" /> Save contact
            </span>
          </div>

          <div className="relative mt-5 space-y-2 px-4">
            {LINKS.map(({ icon: _Icon, label, sub, color }, i) => (
              <Reveal key={label} index={i}>
                <div className={`relative flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all duration-300 ${row} ${
                  active === i ? "scale-[1.03] shadow-md border-purple-300/70" : ""
                }`}>
                  <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${color}`}>
                    <_Icon className="h-4 w-4 text-white" />
                  </span>
                  <div className="min-w-0 text-left">
                    <p className="truncate text-xs font-semibold">{label}</p>
                    <p className={`truncate text-[10px] ${muted}`}>{sub}</p>
                  </div>
                  {active === i && (
                    <span className="absolute right-3 flex h-3 w-3">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75 motion-safe:animate-ping" />
                      <span className="relative inline-flex h-3 w-3 rounded-full bg-purple-500/80" />
                    </span>
                  )}
                </div>
              </Reveal>
            ))}
          </div>

          <p className={`absolute inset-x-0 bottom-4 text-center font-mono text-[10px] ${muted}`}>
            {SITE_DOMAIN}/priya.creates
          </p>
        </div>
      </div>
    </div>
  );
}

export default PhoneMockup;
