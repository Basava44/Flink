import { Check } from "lucide-react";
import Reveal from "../Reveal";
import PhoneMockup from "./PhoneMockup";

const POINTS = [
  "Socials, contact details and websites on one page",
  "Visitors save your number to their phone in one tap",
  "See how many people view your page and click your links",
];

function LiveProfileSection({ isDark }) {
  return (
    <section className="overflow-hidden py-24 px-5">
      <div className="mx-auto grid max-w-5xl items-center gap-16 md:grid-cols-2">
        <div>
          <Reveal>
            <p className={`mb-3 text-xs font-medium uppercase tracking-widest ${isDark ? "text-zinc-600" : "text-zinc-400"}`}>
              See it live
            </p>
            <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
              A page that feels like{" "}
              <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">you</span>
            </h2>
            <p className={`mb-8 text-base leading-relaxed ${isDark ? "text-zinc-500" : "text-zinc-500"}`}>
              Your Flink is a clean, fast page that works on every phone. Put it in your bio and let people find
              everything about you in one place.
            </p>
          </Reveal>
          <ul className="space-y-4">
            {POINTS.map((point, i) => (
              <Reveal key={point} index={i + 1}>
                <li className="flex items-start gap-3 text-sm">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-purple-500">
                    <Check className="h-3 w-3 text-white" />
                  </span>
                  <span className={isDark ? "text-zinc-300" : "text-zinc-700"}>{point}</span>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
        <Reveal index={2}>
          <PhoneMockup isDark={isDark} />
        </Reveal>
      </div>
    </section>
  );
}

export default LiveProfileSection;
