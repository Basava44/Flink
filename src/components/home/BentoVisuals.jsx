import { Link2, Instagram, Youtube, MessageCircle, Linkedin, Mail, Phone, Check, Download } from "lucide-react";
import QRCode from "../QRCode";
import { SITE_DOMAIN } from "../../utils/constants";
import { useInView } from "../../hooks/useInView";

// Each badge sits on the ring; the inner span counter-rotates so icons stay upright
const OUTER = [
  { icon: Instagram, color: "from-pink-500 to-rose-500", pos: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2" },
  { icon: Youtube, color: "from-red-500 to-red-600", pos: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2" },
  { icon: MessageCircle, color: "from-emerald-500 to-emerald-600", pos: "left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2" },
  { icon: Linkedin, color: "from-blue-600 to-blue-700", pos: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2" },
];
const INNER = [
  { icon: Mail, color: "from-blue-500 to-blue-600", pos: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2" },
  { icon: Phone, color: "from-green-500 to-green-600", pos: "left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2" },
];

function Ring({ items, size, badge, spin, counter, isDark }) {
  return (
    <div className={`absolute rounded-full border border-dashed ${size} ${spin} ${isDark ? "border-zinc-700" : "border-zinc-200"}`}>
      {items.map(({ icon: _Icon, color, pos }, i) => (
        <span key={i} className={`absolute ${pos}`}>
          <span className={`flex items-center justify-center rounded-xl bg-gradient-to-br shadow-sm ${badge} ${color} ${counter}`}>
            <_Icon className="h-3.5 w-3.5 text-white" />
          </span>
        </span>
      ))}
    </div>
  );
}

export function OrbitVisual({ isDark }) {
  return (
    <div className="relative flex h-44 w-44 items-center justify-center">
      <Ring items={OUTER} size="h-40 w-40" badge="h-9 w-9" spin="motion-safe:animate-orbit" counter="motion-safe:animate-orbit-reverse" isDark={isDark} />
      <Ring items={INNER} size="h-20 w-20" badge="h-7 w-7 rounded-lg" spin="motion-safe:animate-orbit-reverse" counter="motion-safe:animate-orbit" isDark={isDark} />
      <span className={`relative flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg ${isDark ? "bg-white text-zinc-900" : "bg-zinc-900 text-white"}`}>
        <Link2 className="h-5 w-5" />
      </span>
    </div>
  );
}

export function ContactVisual({ isDark }) {
  const line = isDark ? "bg-zinc-700" : "bg-zinc-200";
  return (
    <div className={`relative w-48 rounded-2xl border p-4 shadow-sm ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-zinc-50 border-zinc-100"}`}>
      <div className="mb-3 flex items-center gap-3">
        <span className="h-9 w-9 rounded-full bg-gradient-to-br from-amber-400 to-pink-500" />
        <div className="flex-1 space-y-1.5">
          <span className={`block h-2 w-20 rounded-full ${line}`} />
          <span className={`block h-2 w-14 rounded-full ${line}`} />
        </div>
      </div>
      <span className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold ${isDark ? "bg-white text-zinc-900" : "bg-zinc-900 text-white"}`}>
        <Download className="h-3 w-3 motion-safe:animate-bounce" /> Save contact
      </span>
      <span className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-green-500 shadow-md motion-safe:animate-pop-loop">
        <Check className="h-4 w-4 text-white" />
      </span>
    </div>
  );
}

export function QrVisual() {
  return (
    <div className="relative overflow-hidden rounded-xl bg-white p-2 shadow-sm">
      <QRCode value={`https://${SITE_DOMAIN}`} size={112} />
      {/* Full-height track moved by transform, so the line travels top to bottom */}
      <div className="pointer-events-none absolute inset-0 motion-safe:animate-scan">
        <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-purple-500 to-transparent shadow-[0_0_12px_2px_rgba(168,85,247,0.6)]" />
      </div>
    </div>
  );
}

const BARS = [
  ["h-[35%]", "delay-0"], ["h-[55%]", "delay-75"], ["h-[40%]", "delay-150"], ["h-[70%]", "delay-200"],
  ["h-[60%]", "delay-300"], ["h-[85%]", "delay-500"], ["h-full", "delay-700"],
];

export function StatsVisual({ isDark }) {
  const [ref, inView] = useInView();
  return (
    <div ref={ref} className="flex h-28 w-48 items-end gap-2">
      {BARS.map(([h, delay], i) => (
        <span
          key={i}
          className={`flex-1 origin-bottom rounded-md bg-gradient-to-t transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${h} ${delay} ${
            i === BARS.length - 1 ? "from-purple-500 to-pink-400" : isDark ? "from-zinc-800 to-zinc-700" : "from-zinc-200 to-zinc-100"
          } ${inView ? "scale-y-100" : "scale-y-0"}`}
        />
      ))}
    </div>
  );
}

const PRODUCTS = [
  { name: "Cast iron tawa", price: "₹1,299", tint: "from-amber-200 to-orange-300", tilt: "-rotate-6 group-hover:-rotate-12 group-hover:-translate-x-6" },
  { name: "Masala box", price: "₹499", tint: "from-pink-200 to-purple-300", tilt: "rotate-6 group-hover:rotate-12 group-hover:translate-x-6" },
];

export function StoreVisual({ isDark }) {
  return (
    <div className="relative h-32 w-32">
      {PRODUCTS.map(({ name, price, tint, tilt }) => (
        <div
          key={name}
          className={`absolute inset-0 rounded-xl border p-2 shadow-md transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${tilt} ${
            isDark ? "bg-zinc-950 border-zinc-800" : "bg-white border-zinc-100"
          }`}
        >
          <div className={`mb-2 h-16 rounded-lg bg-gradient-to-br ${tint}`} />
          <p className="truncate text-[10px] font-semibold">{name}</p>
          <p className={`text-[10px] ${isDark ? "text-zinc-500" : "text-zinc-400"}`}>{price}</p>
        </div>
      ))}
    </div>
  );
}
