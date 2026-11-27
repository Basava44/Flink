import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { HOME_FAQ } from "../seo/faq";
import Reveal from "./Reveal";

function HomeFaq({ isDark }) {
  const [open, setOpen] = useState(0);

  return (
    <section className="py-24 px-5">
      <div className="max-w-2xl mx-auto">
        <Reveal>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-center mb-12">
            Frequently asked questions
          </h2>
        </Reveal>
        <div className={`divide-y border-y ${isDark ? "divide-zinc-800 border-zinc-800" : "divide-zinc-100 border-zinc-100"}`}>
          {HOME_FAQ.map(({ q, a }, i) => (
            <div key={q}>
              <h3>
                <button
                  onClick={() => setOpen(open === i ? -1 : i)}
                  aria-expanded={open === i}
                  className={`w-full flex items-center justify-between gap-4 py-6 text-left text-base font-semibold transition-colors ${
                    isDark ? "hover:text-white" : "hover:text-zinc-600"
                  }`}
                >
                  {q}
                  <ChevronDown className={`w-4 h-4 flex-shrink-0 transition-transform duration-300 ${open === i ? "rotate-180" : ""} ${
                    isDark ? "text-zinc-500" : "text-zinc-400"
                  }`} />
                </button>
              </h3>
              {/* Answer stays in the DOM (crawlable); grid-rows animates the height */}
              <div className={`grid transition-all duration-300 ease-out ${open === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                <div className="overflow-hidden">
                  <p className={`pb-6 text-sm leading-relaxed ${isDark ? "text-zinc-400" : "text-zinc-500"}`}>{a}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default HomeFaq;
