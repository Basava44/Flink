import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import HomeFaq from "../components/HomeFaq";
import Reveal from "../components/Reveal";
import RotatingWord from "../components/RotatingWord";
import HandleMarquee from "../components/HandleMarquee";
import LiveProfileSection from "../components/home/LiveProfileSection";
import FeatureBento from "../components/home/FeatureBento";
import HowItWorks from "../components/home/HowItWorks";
import FinalCta from "../components/home/FinalCta";
import { useTypingPlaceholder } from "../hooks/useTypingPlaceholder";
import { supabase } from "../lib/supabase";
import { RESERVED_HANDLES, SITE_DOMAIN } from "../utils/constants";
import {
  Check,
  X,
  Instagram,
  Twitter,
  Github,
  Linkedin,
  Youtube,
  Mail,
  Phone,
  MessageCircle,
  Sun,
  Moon,
} from "lucide-react";

const PLACEHOLDERS = ["yourname", "priya.creates", "rahul.films", "chai.and.code"];

function Home() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  useDocumentMeta({ path: "/" });
  const [handleInput, setHandleInput] = useState("");
  const [handleStatus, setHandleStatus] = useState(null);
  const checkTimeout = useRef(null);
  const placeholder = useTypingPlaceholder(PLACEHOLDERS);

  useEffect(() => {
    const redirectToProfile = async () => {
      if (user?.id && !loading) {
        try {
          const { data: profileData } = await supabase
            .from("flink_profiles")
            .select("handle")
            .eq("user_id", user.id)
            .single();
          navigate(profileData?.handle ? `/${profileData.handle}` : `/${user.id}`, { replace: true });
        } catch {
          navigate(`/${user.id}`, { replace: true });
        }
      }
    };
    redirectToProfile();
  }, [user?.id, loading, navigate]);

  const checkHandle = (value) => {
    const clean = value.toLowerCase().replace(/[^a-z0-9._-]/g, "");
    setHandleInput(clean);
    if (checkTimeout.current) clearTimeout(checkTimeout.current);
    if (clean.length < 3) { setHandleStatus(null); return; }
    if (RESERVED_HANDLES.has(clean)) { setHandleStatus("taken"); return; }
    setHandleStatus("checking");
    checkTimeout.current = setTimeout(async () => {
      try {
        const { data } = await supabase.from("flink_profiles").select("id").eq("handle", clean).maybeSingle();
        setHandleStatus(data ? "taken" : "available");
      } catch { setHandleStatus(null); }
    }, 400);
  };

  const handleClaim = () => {
    navigate("/login", { state: { claimedHandle: handleInput } });
  };

  if (loading || user) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? "bg-zinc-950" : "bg-white"}`}>
        <div className={`w-6 h-6 border-2 rounded-full animate-spin ${isDark ? "border-zinc-700 border-t-zinc-400" : "border-zinc-200 border-t-zinc-600"}`} />
      </div>
    );
  }

  return (
    <div className={`relative isolate min-h-screen ${isDark ? "bg-zinc-950 text-zinc-100" : "bg-white text-zinc-900"}`}>
      {/* Nav */}
      <nav className="relative max-w-5xl mx-auto px-4 sm:px-5 py-4 sm:py-5 flex items-center justify-between">
        <span className="text-xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
          Flink
        </span>
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className={`p-2 rounded-lg transition-colors ${
              isDark ? "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800" : "text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100"
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link
            to="/login"
            className={`text-sm font-medium px-3 sm:px-4 py-2 rounded-lg border transition-colors ${
              isDark ? "text-zinc-400 hover:text-white border-zinc-700" : "text-zinc-600 hover:text-zinc-900 border-zinc-200"
            }`}
          >
            Log in
          </Link>
          <Link
            to="/login"
            className={`text-sm font-semibold px-3 sm:px-4 py-2 rounded-lg transition-all duration-200 active:scale-95 ${
              isDark
                ? "bg-white text-zinc-900 hover:bg-zinc-200"
                : "bg-zinc-900 text-white hover:bg-zinc-800"
            }`}
          >
            Sign up
          </Link>
        </div>
      </nav>

      {/* Subtle gradient wave BG */}
      <div className="absolute top-0 inset-x-0 h-[600px] overflow-hidden pointer-events-none -z-10">
        <div className={`absolute inset-0 ${
          isDark
            ? "bg-gradient-to-b from-purple-950/20 via-transparent to-transparent"
            : "bg-gradient-to-b from-purple-100/30 via-pink-50/10 to-transparent"
        }`} />
        <div className={`absolute -top-32 left-[10%] w-[28rem] h-[28rem] rounded-full blur-3xl motion-safe:animate-drift ${
          isDark ? "bg-purple-800/25" : "bg-purple-300/40"
        }`} />
        <div className={`absolute -top-20 right-[10%] w-[24rem] h-[24rem] rounded-full blur-3xl motion-safe:animate-drift-reverse ${
          isDark ? "bg-pink-900/20" : "bg-pink-200/40"
        }`} />
      </div>

      {/* Hero */}
      <section className="relative max-w-3xl mx-auto px-4 sm:px-5 pt-20 sm:pt-32 pb-16 sm:pb-20 text-center">
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight leading-[1.1] mb-5 sm:mb-6 motion-safe:animate-fade-up">
          All your socials.
          <br />
          <span className="bg-gradient-to-r from-pink-500 via-purple-500 to-pink-500 bg-[length:200%_auto] bg-clip-text text-transparent motion-safe:animate-shimmer">
            One link.
          </span>
        </h1>

        <p className={`text-base sm:text-xl max-w-xl mx-auto mb-10 sm:mb-12 leading-relaxed motion-safe:animate-fade-up [animation-delay:100ms] ${
          isDark ? "text-zinc-500" : "text-zinc-500"
        }`}>
          Stop sharing 10 different usernames. Create your Flink - a single link
          to all your social profiles, contact info, and more.
        </p>

        {/* Handle claim input */}
        <div className="max-w-md mx-auto motion-safe:animate-fade-up [animation-delay:200ms]">
          <div className={`flex items-center rounded-xl p-1.5 ${
            isDark
              ? "bg-zinc-900 border border-zinc-800"
              : "bg-zinc-50 border border-zinc-200"
          }`}>
            <span className={`pl-3 sm:pl-4 pr-0.5 text-xs sm:text-sm font-mono flex-shrink-0 ${isDark ? "text-zinc-600" : "text-zinc-400"}`}>
              {SITE_DOMAIN}/
            </span>
            <input
              type="text"
              value={handleInput}
              onChange={(e) => checkHandle(e.target.value)}
              placeholder={placeholder}
              className={`flex-1 min-w-0 px-1 py-3 text-sm bg-transparent outline-none ${
                isDark ? "text-white placeholder-zinc-700" : "text-zinc-900 placeholder-zinc-400"
              }`}
            />
            <button
              onClick={handleInput.length >= 3 && handleStatus === "available" ? handleClaim : () => navigate("/login")}
              className={`px-4 sm:px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 active:scale-95 flex-shrink-0 ${
                isDark
                  ? "bg-white text-zinc-900 hover:bg-zinc-200"
                  : "bg-zinc-900 text-white hover:bg-zinc-800"
              }`}
            >
              Claim
            </button>
          </div>
          <div className="h-6 mt-2">
            {handleStatus === "checking" && (
              <p className={`text-xs ${isDark ? "text-zinc-600" : "text-zinc-400"}`}>Checking...</p>
            )}
            {handleStatus === "available" && (
              <p className="text-xs text-green-500 flex items-center justify-center gap-1">
                <Check className="w-3 h-3" />
                {SITE_DOMAIN}/{handleInput} is available
              </p>
            )}
            {handleStatus === "taken" && (
              <p className="text-xs text-red-500 flex items-center justify-center gap-1">
                <X className="w-3 h-3" />
                {SITE_DOMAIN}/{handleInput} is taken
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Platform icons */}
      <section className="pb-20 sm:pb-24 px-4 sm:px-5">
        <div className="max-w-2xl mx-auto text-center motion-safe:animate-fade-up [animation-delay:300ms]">
          <p className={`text-xs font-medium uppercase tracking-widest mb-4 sm:mb-5 ${isDark ? "text-zinc-700" : "text-zinc-400"}`}>
            Works with{" "}
            <RotatingWord
              words={["Instagram", "YouTube", "WhatsApp", "LinkedIn", "GitHub", "Email", "everything"]}
              className={isDark ? "text-zinc-400" : "text-zinc-600"}
            />
          </p>
          <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
            {[
              { icon: Instagram, color: "from-pink-500 to-rose-500", enter: "[animation-delay:400ms]", delay: "[animation-delay:0ms]" },
              { icon: Twitter, color: "from-sky-400 to-blue-500", enter: "[animation-delay:450ms]", delay: "[animation-delay:-500ms]" },
              { icon: Github, color: "from-gray-600 to-gray-800", enter: "[animation-delay:500ms]", delay: "[animation-delay:-1000ms]" },
              { icon: Linkedin, color: "from-blue-600 to-blue-700", enter: "[animation-delay:550ms]", delay: "[animation-delay:-1500ms]" },
              { icon: Youtube, color: "from-red-500 to-red-600", enter: "[animation-delay:600ms]", delay: "[animation-delay:-2000ms]" },
              { icon: Mail, color: "from-blue-500 to-blue-600", enter: "[animation-delay:650ms]", delay: "[animation-delay:-2500ms]" },
              { icon: Phone, color: "from-green-500 to-green-600", enter: "[animation-delay:700ms]", delay: "[animation-delay:-3000ms]" },
              { icon: MessageCircle, color: "from-emerald-500 to-emerald-600", enter: "[animation-delay:750ms]", delay: "[animation-delay:-3500ms]" },
            ].map(({ icon: _Icon, color, enter, delay }, i) => (
              // Outer layer: pop-in + hover lift; inner layer: continuous float (separate transforms)
              <div
                key={i}
                className={`transition-transform duration-200 hover:-translate-y-1 hover:scale-110 motion-safe:animate-pop-in ${enter}`}
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-sm motion-safe:animate-float ${delay}`}>
                  <_Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-white" />
                </div>
              </div>
            ))}
            <span className={`text-xs font-medium ml-1 ${isDark ? "text-zinc-600" : "text-zinc-400"}`}>
              +10 more
            </span>
          </div>
        </div>
        <div className="max-w-3xl mx-auto mt-12 sm:mt-14 motion-safe:animate-fade-up [animation-delay:800ms]">
          <HandleMarquee isDark={isDark} />
        </div>
      </section>

      {/* Divider */}
      <div className={`max-w-5xl mx-auto border-t ${isDark ? "border-zinc-900" : "border-zinc-100"}`} />

      <LiveProfileSection isDark={isDark} />

      <FeatureBento isDark={isDark} />

      <HowItWorks isDark={isDark} />

      <HomeFaq isDark={isDark} />

      <FinalCta isDark={isDark} />

      {/* Footer */}
      <footer className={`py-10 px-5 border-t ${isDark ? "border-zinc-800" : "border-zinc-100"}`}>
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">Flink</span>
            <span className={`text-sm ${isDark ? "text-zinc-600" : "text-zinc-400"}`}>
              - All your socials, one link
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/about"
              className={`text-xs transition-colors ${isDark ? "text-zinc-600 hover:text-zinc-400" : "text-zinc-400 hover:text-zinc-600"}`}
            >
              About
            </Link>
            <Link
              to="/linktree-alternative"
              className={`text-xs transition-colors ${isDark ? "text-zinc-600 hover:text-zinc-400" : "text-zinc-400 hover:text-zinc-600"}`}
            >
              Flink vs Linktree
            </Link>
            <Link
              to="/privacy"
              className={`text-xs transition-colors ${isDark ? "text-zinc-600 hover:text-zinc-400" : "text-zinc-400 hover:text-zinc-600"}`}
            >
              Privacy
            </Link>
            <Link
              to="/terms"
              className={`text-xs transition-colors ${isDark ? "text-zinc-600 hover:text-zinc-400" : "text-zinc-400 hover:text-zinc-600"}`}
            >
              Terms
            </Link>
            <p className={`text-xs ${isDark ? "text-zinc-700" : "text-zinc-400"}`}>
              &copy; {new Date().getFullYear()} Flink
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
