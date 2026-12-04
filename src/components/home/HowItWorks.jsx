import { UserPlus, Link2, Share2 } from "lucide-react";
import Reveal from "../Reveal";
import { useInView } from "../../hooks/useInView";

const STEPS = [
  { icon: UserPlus, title: "Sign up", desc: "Free account with email or Google", gradient: "from-pink-500 to-rose-500" },
  { icon: Link2, title: "Add your links", desc: "Connect all your social profiles", gradient: "from-purple-500 to-indigo-500" },
  { icon: Share2, title: "Share your Flink", desc: "One link everywhere you go", gradient: "from-blue-500 to-cyan-500" },
];

function HowItWorks({ isDark }) {
  const [lineRef, lineVisible] = useInView();

  return (
    <section className={`py-24 px-5 ${isDark ? "bg-zinc-900/50" : "bg-zinc-50"}`}>
      <div className="mx-auto max-w-3xl">
        <Reveal className="mb-16 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Ready in 60 seconds</h2>
        </Reveal>

        <div ref={lineRef} className="relative grid gap-10 sm:grid-cols-3">
          {/* Track + gradient fill that draws across once the steps scroll into view */}
          <div className={`absolute left-[16.66%] right-[16.66%] top-6 hidden h-px sm:block ${isDark ? "bg-zinc-800" : "bg-zinc-200"}`}>
            <div className={`h-full origin-left bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 transition-transform duration-[1500ms] ease-out delay-300 ${
              lineVisible ? "scale-x-100" : "scale-x-0"
            }`} />
          </div>

          {STEPS.map(({ icon: _Icon, title, desc, gradient }, i) => (
            <Reveal key={title} index={i * 2} className="relative text-center">
              <div className="group relative mx-auto mb-4 h-12 w-12">
                <span className={`absolute inset-0 rounded-2xl bg-gradient-to-br opacity-40 blur-md motion-safe:animate-pulse ${gradient}`} />
                <span className={`relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-sm transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${gradient}`}>
                  <_Icon className="h-5 w-5" />
                </span>
                <span className={`absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold ${
                  isDark ? "bg-zinc-900 border-zinc-700 text-zinc-300" : "bg-white border-zinc-200 text-zinc-700"
                }`}>
                  {i + 1}
                </span>
              </div>
              <h3 className="mb-1 text-base font-semibold">{title}</h3>
              <p className={`text-sm ${isDark ? "text-zinc-500" : "text-zinc-500"}`}>{desc}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default HowItWorks;
