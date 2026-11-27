import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Reveal from "../Reveal";

function FinalCta({ isDark }) {
  return (
    <section className="py-24 px-5">
      <Reveal className="mx-auto max-w-3xl">
        {/* 1px rotating conic gradient shows through as an animated border */}
        <div className="relative overflow-hidden rounded-3xl p-px">
          <div className="absolute -inset-[100%] bg-[conic-gradient(from_0deg,transparent_0deg,#ec4899_60deg,#a855f7_120deg,transparent_180deg)] motion-safe:animate-[spin_6s_linear_infinite]" />
          <div className={`relative overflow-hidden rounded-[calc(1.5rem-1px)] px-6 py-16 text-center sm:px-12 ${isDark ? "bg-zinc-950" : "bg-white"}`}>
            <div className={`pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full blur-3xl ${
              isDark ? "bg-purple-800/30" : "bg-purple-200/50"
            }`} />
            <h2 className="relative mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Your link, your{" "}
              <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">identity</span>
            </h2>
            <p className={`relative mb-8 text-base ${isDark ? "text-zinc-500" : "text-zinc-500"}`}>
              Join Flink and make connecting effortless.
            </p>
            <Link
              to="/login"
              className="group relative inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:scale-[1.02] hover:from-pink-600 hover:to-purple-600 hover:shadow-md active:scale-95"
            >
              Create your Flink
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <p className={`relative mt-4 text-xs ${isDark ? "text-zinc-600" : "text-zinc-400"}`}>Free · Takes about a minute</p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default FinalCta;
