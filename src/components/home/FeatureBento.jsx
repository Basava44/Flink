import { useRef } from "react";
import Reveal from "../Reveal";
import { OrbitVisual, ContactVisual, QrVisual, StatsVisual, StoreVisual } from "./BentoVisuals";

const FEATURES = [
  {
    title: "Every platform, one link",
    desc: "Instagram, YouTube, WhatsApp, LinkedIn, email, phone - all from one short URL.",
    Visual: OrbitVisual,
    span: "col-span-2",
  },
  { title: "Save as contact", desc: "Visitors download your details straight into their phone with one tap.", Visual: ContactVisual },
  { title: "QR code built in", desc: "Print it on cards, posters or packaging. It scans straight to your page.", Visual: QrVisual },
  { title: "See what works", desc: "Track profile views and link clicks so you know where your audience comes from.", Visual: StatsVisual },
  { title: "Your creator storefront", desc: "Showcase your products and affiliate picks right on your profile.", Visual: StoreVisual },
];

function BentoCard({ isDark, title, desc, Visual: _Visual, span = "", index }) {
  const ref = useRef(null);

  // Feeds the cursor position to the spotlight gradient via CSS variables
  const handleMove = (e) => {
    const rect = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--x", `${e.clientX - rect.left}px`);
    ref.current.style.setProperty("--y", `${e.clientY - rect.top}px`);
  };

  return (
    <Reveal index={index} className={span}>
      <div
        ref={ref}
        onMouseMove={handleMove}
        className={`group relative h-full overflow-hidden rounded-2xl border p-4 md:p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
          isDark
            ? "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
            : "bg-white border-zinc-100 hover:border-zinc-200 hover:shadow-zinc-200/50"
        }`}
      >
        <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 bg-[radial-gradient(320px_circle_at_var(--x)_var(--y),rgba(168,85,247,0.10),transparent_70%)]" />
        {/* Visuals are sized for desktop; scale them down on phones instead of resizing each one */}
        <div className="relative mb-3 flex h-28 items-center justify-center md:mb-6 md:h-44">
          <div className="scale-[0.65] md:scale-100">
            <_Visual isDark={isDark} />
          </div>
        </div>
        <h3 className="relative mb-1 text-sm font-semibold md:mb-2 md:text-base">{title}</h3>
        <p className={`relative text-xs leading-relaxed md:text-sm ${isDark ? "text-zinc-500" : "text-zinc-500"}`}>{desc}</p>
      </div>
    </Reveal>
  );
}

function FeatureBento({ isDark }) {
  return (
    <section className="py-16 px-4 md:py-24 md:px-5">
      <div className="mx-auto max-w-5xl">
        <Reveal className="mb-10 text-center md:mb-16">
          <h2 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Why{" "}
            <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">Flink</span>?
          </h2>
          <p className={`mx-auto max-w-lg text-base ${isDark ? "text-zinc-500" : "text-zinc-500"}`}>
            Everything you need to share your online identity
          </p>
        </Reveal>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {FEATURES.map((feature, i) => (
            <BentoCard key={feature.title} isDark={isDark} index={i % 3} {...feature} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeatureBento;
