import { SITE_DOMAIN } from "../utils/constants";

const EXAMPLES = [
  { handle: "priya.creates", gradient: "from-pink-500 to-rose-500" },
  { handle: "rahul.films", gradient: "from-purple-500 to-indigo-500" },
  { handle: "chai.and.code", gradient: "from-amber-500 to-orange-500" },
  { handle: "ananya.draws", gradient: "from-blue-500 to-cyan-500" },
  { handle: "foodie.mumbai", gradient: "from-red-500 to-pink-500" },
  { handle: "arjun.fit", gradient: "from-green-500 to-emerald-500" },
  { handle: "meera.sings", gradient: "from-fuchsia-500 to-purple-500" },
  { handle: "tech.with.dev", gradient: "from-sky-500 to-blue-600" },
];

function HandleMarquee({ isDark }) {
  return (
    <div className="group relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_15%,black_85%,transparent)]">
      {/* List is doubled so translating by -50% loops seamlessly */}
      <div className="flex w-max gap-3 motion-safe:animate-marquee group-hover:[animation-play-state:paused]">
        {[...EXAMPLES, ...EXAMPLES].map(({ handle, gradient }, i) => (
          <div
            key={i}
            aria-hidden={i >= EXAMPLES.length}
            className={`flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full border text-xs font-mono ${
              isDark ? "bg-zinc-900 border-zinc-800 text-zinc-400" : "bg-white border-zinc-200 text-zinc-500"
            }`}
          >
            <span className={`w-6 h-6 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-[10px] font-sans font-bold text-white uppercase`}>
              {handle[0]}
            </span>
            {SITE_DOMAIN}/<span className={isDark ? "text-zinc-200" : "text-zinc-800"}>{handle}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default HandleMarquee;
