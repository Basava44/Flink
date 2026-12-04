import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../hooks/useTheme";
import { useAuth } from "../hooks/useAuth";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import { supabase } from "../lib/supabase";
import { trackProfileView, trackLinkClick } from "../lib/analytics";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Globe,
  Instagram,
  Twitter,
  Linkedin,
  Github,
  Youtube,
  Facebook,
  MessageCircle,
  Gamepad2,
  ExternalLink,
  Send,
  BookOpen,
  Music,
  Copy,
  Check,
  Share2,
  Link2,
  Star,
  PhoneCall,
  Download,
} from "lucide-react";
import WhatsAppIcon from "./icons/WhatsAppIcon";
import PremiumBadge from "./PremiumBadge";
import StorefrontSection from "./storefront/StorefrontSection";
import { parseWhatsAppInput } from "../utils/whatsapp";

const PLATFORM_META = {
  email: { icon: Mail, label: "Email", color: "from-blue-500 to-blue-600" },
  phone: { icon: Phone, label: "Phone", color: "from-green-500 to-green-600" },
  whatsapp: { icon: WhatsAppIcon, label: "WhatsApp", color: "from-emerald-500 to-emerald-600" },
  instagram: { icon: Instagram, label: "Instagram", color: "from-pink-500 to-rose-500" },
  twitter: { icon: Twitter, label: "Twitter/X", color: "from-sky-400 to-blue-500" },
  linkedin: { icon: Linkedin, label: "LinkedIn", color: "from-blue-600 to-blue-700" },
  github: { icon: Github, label: "GitHub", color: "from-gray-700 to-gray-900" },
  youtube: { icon: Youtube, label: "YouTube", color: "from-red-500 to-red-600" },
  facebook: { icon: Facebook, label: "Facebook", color: "from-blue-600 to-blue-800" },
  snapchat: { icon: MessageCircle, label: "Snapchat", color: "from-yellow-400 to-yellow-500" },
  discord: { icon: MessageCircle, label: "Discord", color: "from-indigo-500 to-indigo-600" },
  twitch: { icon: Gamepad2, label: "Twitch", color: "from-purple-500 to-purple-600" },
  telegram: { icon: Send, label: "Telegram", color: "from-cyan-400 to-cyan-500" },
  reddit: { icon: MessageCircle, label: "Reddit", color: "from-orange-500 to-orange-600" },
  spotify: { icon: Music, label: "Spotify", color: "from-green-500 to-green-600" },
  medium: { icon: BookOpen, label: "Medium", color: "from-gray-700 to-gray-800" },
  threads: { icon: Twitter, label: "Threads", color: "from-gray-800 to-black" },
};

const CONTACT_PLATFORMS = new Set(["email", "phone", "whatsapp", "telegram"]);
const FEATURED_PLATFORMS = new Set(["instagram", "twitter", "linkedin", "youtube", "facebook", "threads"]);

const formatUrlForClick = (url, platform) => {
  if (platform === "email") return `mailto:${url.replace(/^mailto:/, "")}`;
  if (platform === "phone") return url.startsWith("tel:") ? url : `tel:${url}`;
  if (platform === "whatsapp") {
    return parseWhatsAppInput(url) || "#";
  }
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const builders = {
    telegram: (u) => u.includes("t.me/") ? `https://${u}` : `https://t.me/${u.replace("@", "")}`,
    instagram: (u) => `https://instagram.com/${u.replace("@", "")}`,
    twitter: (u) => `https://twitter.com/${u.replace("@", "")}`,
    linkedin: (u) => u.includes("linkedin.com") ? `https://${u}` : `https://linkedin.com/in/${u}`,
    github: (u) => u.includes("github.com") ? `https://${u}` : `https://github.com/${u}`,
    youtube: (u) => u.includes("youtube.com") ? `https://${u}` : `https://youtube.com/@${u.replace("@", "")}`,
    facebook: (u) => u.includes("facebook.com") ? `https://${u}` : `https://facebook.com/${u}`,
    snapchat: (u) => `https://snapchat.com/add/${u.replace("@", "")}`,
    discord: (u) => `https://discord.com/users/${u}`,
    twitch: (u) => u.includes("twitch.tv") ? `https://${u}` : `https://twitch.tv/${u}`,
  };
  return builders[platform] ? builders[platform](url) : `https://${url}`;
};

const formatDisplayUrl = (url, platform) => {
  const clean = url.replace(/^(mailto:|tel:)/, "").replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");

  // Extract username from full URLs
  const extractUsername = (str, domain) => {
    const match = str.match(new RegExp(`${domain}/(?:in/|@)?([^/?#]+)`));
    return match ? match[1] : str.replace(new RegExp(`.*${domain}/?`), "");
  };

  if (["instagram", "twitter", "telegram", "threads"].includes(platform)) {
    const username = clean.includes("/") ? clean.split("/").filter(Boolean).pop() : clean;
    return `@${username.replace(/^@/, "")}`;
  }
  if (platform === "linkedin") {
    const username = extractUsername(clean, "linkedin\\.com");
    return username || clean;
  }
  if (platform === "github") {
    const username = clean.includes("github.com") ? clean.split("github.com/")[1]?.split("/")[0] : clean;
    return username || clean;
  }
  if (platform === "youtube") {
    const username = clean.includes("youtube.com") ? clean.split("youtube.com/")[1]?.replace(/^@/, "") : clean;
    return username ? `@${username.replace(/^@/, "")}` : clean;
  }
  if (platform === "facebook") {
    const username = clean.includes("facebook.com") ? clean.split("facebook.com/")[1]?.split("/")[0] : clean;
    return username || clean;
  }
  if (platform === "reddit") {
    const username = clean.includes("reddit.com") ? clean.split("/").filter(Boolean).pop() : clean;
    return username.startsWith("u/") ? username : `u/${username}`;
  }
  return clean;
};

// Categorize links into sections, keeping same platforms grouped
const categorizeSocialLinks = (links) => {
  const contact = [];
  const featured = [];
  const elsewhere = [];

  // Track which section each platform was first placed in
  const platformSection = {};

  links.forEach((link) => {
    // Custom links always go to elsewhere
    if (link.platform === "custom") {
      elsewhere.push(link);
      return;
    }

    if (CONTACT_PLATFORMS.has(link.platform)) {
      contact.push(link);
      return;
    }

    // If this platform already has a section, put it there
    if (platformSection[link.platform]) {
      platformSection[link.platform].push(link);
      return;
    }

    // New platform - decide where it goes
    if (FEATURED_PLATFORMS.has(link.platform) && featured.length < 4) {
      featured.push(link);
      platformSection[link.platform] = featured;
    } else {
      elsewhere.push(link);
      platformSection[link.platform] = elsewhere;
    }
  });

  // Sort each section so same-platform links are adjacent (side by side in grid)
  const sortByPlatform = (arr) => arr.sort((a, b) => a.platform.localeCompare(b.platform));
  sortByPlatform(featured);
  sortByPlatform(contact);
  sortByPlatform(elsewhere);

  return { contact, featured, elsewhere };
};

// Group consecutive same-platform links together within a section
const _groupLinksByPlatform = (links) => {
  const groups = [];
  let i = 0;
  while (i < links.length) {
    const platform = links[i].platform;
    const group = [links[i]];
    while (i + 1 < links.length && links[i + 1].platform === platform) {
      i++;
      group.push(links[i]);
    }
    groups.push(group);
    i++;
  }
  return groups;
};

// Generate vCard string
const generateVCard = (profileData, socialLinks) => {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${profileData.name || ""}`,
  ];

  if (profileData.website) {
    const url = profileData.website.startsWith("http") ? profileData.website : `https://${profileData.website}`;
    lines.push(`URL:${url}`);
  }

  socialLinks.forEach((link) => {
    if (link.platform === "email") {
      const email = link.url.replace(/^mailto:/, "").trim();
      lines.push(`EMAIL:${email}`);
    }
    if (link.platform === "phone") {
      const phone = link.url.replace(/^tel:/, "").trim();
      lines.push(`TEL:${phone}`);
    }
  });

  if (profileData.profile_url) {
    lines.push(`PHOTO;VALUE=uri:${profileData.profile_url}`);
  }

  if (profileData.bio) {
    lines.push(`NOTE:${profileData.bio}`);
  }

  lines.push("END:VCARD");
  return lines.join("\r\n");
};

const LinkCard = ({ link, isDark, index = 0, profileId }) => {
  const isCustom = link.platform === "custom";
  const meta = isCustom
    ? { icon: ExternalLink, label: link.label || "Link", color: "from-violet-500 to-purple-600" }
    : PLATFORM_META[link.platform] || {
        icon: ExternalLink,
        label: link.platform,
        color: "from-zinc-500 to-zinc-600",
      };
  const Icon = meta.icon;
  const clickUrl = isCustom
    ? (link.url.startsWith("http") ? link.url : `https://${link.url}`)
    : formatUrlForClick(link.url, link.platform);
  const isInternal = ["email", "phone", "whatsapp", "telegram"].includes(link.platform);
  const displayUrl = isCustom
    ? link.url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "")
    : formatDisplayUrl(link.url, link.platform);

  return (
    <a
      href={clickUrl}
      target={isInternal ? "_self" : "_blank"}
      rel={isInternal ? undefined : "noopener noreferrer"}
      onClick={() => profileId && trackLinkClick(link.id, profileId)}
      className={`group flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-200 active:scale-[0.98] hover:scale-[1.01] animate-fade-in-up ${
        isDark
          ? "hover:bg-zinc-800/60"
          : "hover:bg-zinc-50"
      }`}
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.color} flex items-center justify-center flex-shrink-0 shadow-sm`}>
        <Icon className="w-[18px] h-[18px] text-white" />
      </div>

      <div className="flex-1 min-w-0">
        <span className={`block font-semibold text-sm ${isDark ? "text-zinc-200" : "text-zinc-800"}`}>
          {meta.label}
        </span>
        <span className={`block text-xs truncate mt-0.5 ${isDark ? "text-zinc-500" : "text-zinc-400"}`}>
          {displayUrl}
        </span>
      </div>
    </a>
  );
};

const LinkGrid = ({ links, isDark, indexOffset = 0, profileId, singleColumn = false }) => {
  if (links.length === 0) return null;

  const renderCard = (link, i) => (
    <LinkCard
      key={link.id}
      link={link}
      isDark={isDark}
      index={indexOffset + i}
      profileId={profileId}
    />
  );

  if (singleColumn || links.length === 1) return <>{links.map(renderCard)}</>;

  const isOdd = links.length % 2 !== 0;
  const gridLinks = isOdd ? links.slice(0, -1) : links;
  const lastLink = isOdd ? links[links.length - 1] : null;

  return (
    <>
      <div className="grid grid-cols-2">
        {gridLinks.map(renderCard)}
      </div>
      {lastLink && renderCard(lastLink, gridLinks.length)}
    </>
  );
};

const Section = ({ icon: _SectionIcon, title, children, isDark }) => {
  if (!children || (Array.isArray(children) && children.length === 0)) return null;

  return (
    <div className={`rounded-2xl border overflow-hidden ${
      isDark ? "bg-zinc-900/50 border-zinc-800/60" : "bg-white border-zinc-200/60 shadow-sm"
    }`}>
      {/* Section header */}
      <div className="px-5 pt-4 pb-2 flex items-center gap-2">
        <_SectionIcon className={`w-4 h-4 ${isDark ? "text-zinc-500" : "text-zinc-400"}`} />
        <h3 className={`text-sm font-semibold ${isDark ? "text-zinc-300" : "text-zinc-700"}`}>
          {title}
        </h3>
      </div>

      {/* Links */}
      <div className="px-1.5 pb-1.5">
        {children}
      </div>
    </div>
  );
};

const PublicProfileView = ({ handle, isPreview = false, prefetchedProfile = null }) => {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { user } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [socialLinks, setSocialLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportStatus, setReportStatus] = useState(null); // null | 'sending' | 'sent' | 'error'

  const metaName = profileData?.name || handle;
  useDocumentMeta(
    profileData && !isPreview
      ? {
          title: `${metaName} (@${profileData.handle})`,
          description: profileData.bio || `Connect with ${metaName} - all their links in one place on Flink.`,
          path: `/${profileData.handle}`,
          ogImage: profileData.profile_url || undefined,
        }
      : null
  );

  // Read by the profile-load effect to decide whether to log a view. Held in a
  // ref so a viewer signing in doesn't re-trigger the whole profile fetch.
  const viewerRef = useRef({ userId: user?.id, isPreview });
  viewerRef.current = { userId: user?.id, isPreview };

  const handleReport = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/${handle}` } });
      return;
    }
    if (!reportReason) return;
    setReportStatus('sending');
    try {
      const { error: reportError } = await supabase
        .from('reports')
        .insert({
          reporter_id: user.id,
          reported_user_id: profileData?.user_id,
          reason: reportReason,
          details: reportDetails.trim() || null,
        });
      if (reportError) throw reportError;
      setReportStatus('sent');
    } catch {
      setReportStatus('error');
    }
  };

  useEffect(() => {
    const loadProfile = async () => {
      if (!handle) {
        setError("No profile handle provided");
        setLoading(false);
        return;
      }

      try {
        // Use prefetched profile from ProfilePage if available, otherwise fetch
        let profile = prefetchedProfile;
        if (!profile) {
          const { data, error: profileError } = await supabase
            .from("flink_profiles")
            .select("*")
            .eq("handle", handle.toLowerCase())
            .single();

          if (profileError || !data) {
            setError("Profile not found");
            setLoading(false);
            return;
          }
          profile = data;
        }

        // Fetch user data and social links in parallel
        const [{ data: userData }, { data: links }] = await Promise.all([
          supabase
            .from("users")
            .select("name, created_at, profile_url")
            .eq("id", profile.user_id)
            .single(),
          supabase
            .from("social_links")
            .select("*")
            .eq("user_id", profile.user_id)
            .order("display_order", { ascending: true })
            .order("created_at", { ascending: true }),
        ]);

        setProfileData({
          ...profile,
          name: userData?.name,
          created_at: userData?.created_at,
          profile_url: profile.profile_url || userData?.profile_url,
        });
        setSocialLinks(links || []);

        // Track profile view (skip for preview and own profile)
        const { userId, isPreview: viewingAsPreview } = viewerRef.current;
        if (!viewingAsPreview && userId !== profile.user_id) {
          trackProfileView(profile.id);
        }
      } catch {
        setError("Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [handle, prefetchedProfile]);

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/${handle}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/${handle}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${profileData.name} on Flink`, url });
      } catch { /* user cancelled */ }
    } else {
      handleCopyLink();
    }
  };

  const handleSaveContact = () => {
    if (!profileData) return;
    const vcard = generateVCard(profileData, socialLinks);
    const blob = new Blob([vcard], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${profileData.name || profileData.handle}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className={`min-h-screen ${isDark ? "bg-zinc-950" : "bg-zinc-50"}`}>
        <div className="max-w-md mx-auto px-5 pt-16 pb-8">
          <div className="flex flex-col items-center animate-pulse">
            <div className={`w-28 h-28 rounded-full ${isDark ? "bg-zinc-800" : "bg-zinc-200"}`} />
            <div className={`h-6 w-40 mt-5 rounded-lg ${isDark ? "bg-zinc-800" : "bg-zinc-200"}`} />
            <div className={`h-4 w-24 mt-2 rounded-lg ${isDark ? "bg-zinc-800" : "bg-zinc-200"}`} />
            <div className={`h-4 w-56 mt-3 rounded-lg ${isDark ? "bg-zinc-800" : "bg-zinc-200"}`} />
            <div className="w-full mt-10 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className={`h-20 rounded-2xl ${isDark ? "bg-zinc-800" : "bg-zinc-200"}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error / not found
  if (error || !profileData) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? "bg-zinc-950 text-white" : "bg-zinc-50 text-zinc-900"}`}>
        <div className="text-center px-4">
          <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 ${isDark ? "bg-zinc-800" : "bg-zinc-200"}`}>
            <User className="w-10 h-10 opacity-40" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Profile not found</h1>
          <p className={`mb-6 ${isDark ? "text-zinc-400" : "text-zinc-500"}`}>
            @{handle} doesn't exist or has been removed.
          </p>
          <button
            onClick={() => navigate("/")}
            className={`px-6 py-2.5 rounded-xl font-medium transition-all duration-200 active:scale-95 ${
              isDark
                ? "bg-white text-zinc-900 hover:bg-zinc-100"
                : "bg-zinc-900 text-white hover:bg-zinc-800"
            }`}
          >
            Go home
          </button>
        </div>
      </div>
    );
  }

  const initial = profileData.name?.charAt(0)?.toUpperCase() || "?";
  const { contact, featured, elsewhere } = categorizeSocialLinks(socialLinks);
  const hasContact = contact.length > 0;

  return (
    <div className={`min-h-screen ${isDark ? "bg-zinc-950" : "bg-zinc-50"}`}>
      {/* Subtle gradient header */}
      <div className={`absolute inset-x-0 top-0 h-72 ${
        isDark
          ? "bg-gradient-to-b from-purple-950/20 via-transparent to-transparent"
          : "bg-gradient-to-b from-purple-100/30 via-pink-50/10 to-transparent"
      }`} />

      {/* Soft halo centred behind the avatar, for depth without extra height */}
      <div
        aria-hidden="true"
        className={`absolute left-1/2 -translate-x-1/2 -top-16 w-[300px] h-[300px] rounded-full blur-3xl pointer-events-none ${
          isDark ? "bg-purple-600/15" : "bg-purple-300/25"
        }`}
      />

      {/* Preview banner */}
      {isPreview && (
        <div className={`relative z-10 border-b ${isDark ? "bg-zinc-900/90 border-zinc-800 backdrop-blur-sm" : "bg-white/90 border-zinc-200 backdrop-blur-sm"}`}>
          <div className="max-w-md mx-auto px-5 py-2.5 flex items-center justify-between">
            <span className={`text-xs font-medium ${isDark ? "text-zinc-400" : "text-zinc-500"}`}>
              Preview mode - this is how others see your profile
            </span>
            <button
              onClick={() => navigate(`/${handle}`, { replace: true })}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95 ${
                isDark
                  ? "bg-white text-zinc-900 hover:bg-zinc-200"
                  : "bg-zinc-900 text-white hover:bg-zinc-800"
              }`}
            >
              Exit preview
            </button>
          </div>
        </div>
      )}

      {/* Back button - only for logged in users viewing others */}
      {user && !isPreview && (
        <div className="relative max-w-md mx-auto px-5 pt-4">
          <button
            onClick={() => navigate(-1)}
            className={`p-2 -ml-2 rounded-xl transition-all duration-200 active:scale-95 ${
              isDark ? "text-zinc-400 hover:text-white hover:bg-white/5" : "text-zinc-500 hover:text-zinc-900 hover:bg-white/50"
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>
      )}

      <div className="relative max-w-md mx-auto px-5 pt-6 pb-8">
        {/* Profile header */}
        <div className="flex flex-col items-center text-center">
          {/* Avatar with gradient ring */}
          <div className="relative mb-3.5">
            {/* Gradient aurora ring is a premium-only treatment */}
            {profileData.is_premium && (
              <div className="absolute -inset-1 rounded-full opacity-75 blur-sm bg-gradient-to-br from-pink-500 via-purple-500 to-violet-500 animate-pulse" />
            )}
            <div className={`relative w-20 h-20 rounded-full ${
              profileData.is_premium
                ? isDark ? "ring-4 ring-zinc-950" : "ring-4 ring-zinc-100"
                : isDark ? "ring-1 ring-zinc-800" : "ring-1 ring-zinc-200"
            }`}>
              {profileData.profile_url ? (
                <img
                  src={profileData.profile_url}
                  alt={profileData.name}
                  className="w-20 h-20 rounded-full object-cover"
                  fetchpriority="high"
                  onError={(e) => {
                    e.target.style.display = "none";
                    e.target.nextSibling.style.display = "flex";
                  }}
                />
              ) : null}
              <div
                className={`w-20 h-20 rounded-full items-center justify-center text-2xl font-bold ${
                  profileData.profile_url ? "hidden" : "flex"
                } ${isDark ? "bg-zinc-800 text-zinc-300" : "bg-zinc-200 text-zinc-600"}`}
              >
                {initial}
              </div>
              {profileData.is_premium && (
                <div className="absolute bottom-0 right-0">
                  <PremiumBadge size="md" />
                </div>
              )}
            </div>
          </div>

          {/* Name */}
          <h1 className={`text-xl font-bold tracking-tight ${isDark ? "text-white" : "text-zinc-900"}`}>
            {profileData.name}
          </h1>

          {/* Handle */}
          <p className={`text-sm mt-0.5 font-medium ${isDark ? "text-zinc-500" : "text-zinc-400"}`}>
            @{profileData.handle}
          </p>

          {/* Bio */}
          {profileData.bio && (
            <p className={`mt-2 text-sm leading-relaxed max-w-xs line-clamp-2 ${isDark ? "text-zinc-400" : "text-zinc-600"}`}>
              {profileData.bio}
            </p>
          )}

          {/* Location & Website pills */}
          {(profileData.location || profileData.website) && (
            <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
              {profileData.location && (
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
                  isDark ? "bg-zinc-800/80 text-zinc-400" : "bg-white text-zinc-500 shadow-sm"
                }`}>
                  <MapPin className="w-3 h-3" />
                  {profileData.location}
                </span>
              )}
              {profileData.website && (
                <a
                  href={profileData.website.startsWith("http") ? profileData.website : `https://${profileData.website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${
                    isDark
                      ? "bg-zinc-800/80 text-zinc-400 hover:text-zinc-300"
                      : "bg-white text-zinc-500 hover:text-zinc-700 shadow-sm"
                  }`}
                >
                  <Globe className="w-3 h-3" />
                  {profileData.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </a>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-2 mt-5 w-full max-w-[280px]">
            {hasContact && (
              <button
                onClick={handleSaveContact}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 text-[13px] font-semibold whitespace-nowrap px-3.5 py-2 rounded-lg transition-all duration-200 active:scale-[0.97] ${
                  isDark
                    ? "bg-white text-zinc-900 hover:bg-zinc-100"
                    : "bg-zinc-900 text-white hover:bg-zinc-800"
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                Save contact
              </button>
            )}
            <button
              onClick={handleShare}
              className={`${hasContact ? "" : "flex-1"} inline-flex items-center justify-center gap-1.5 text-[13px] font-medium px-3.5 py-2 rounded-lg transition-all duration-200 active:scale-[0.97] ${
                isDark
                  ? "bg-zinc-800 text-zinc-300 hover:text-zinc-100 border border-zinc-700/50"
                  : "bg-white text-zinc-600 hover:text-zinc-800 border border-zinc-200 shadow-sm"
              }`}
            >
              <Share2 className="w-4 h-4" />
              Share profile
            </button>
          </div>
        </div>

        {/* Categorized sections */}
        <div className="mt-6 space-y-3">
          {/* Featured */}
          {featured.length > 0 && (
            <Section icon={Star} title="Featured" isDark={isDark}>
              <LinkGrid links={featured} isDark={isDark} indexOffset={0} profileId={profileData.id} />
            </Section>
          )}

          {/* Contact */}
          {contact.length > 0 && (
            <Section icon={PhoneCall} title="Contact" isDark={isDark}>
              <LinkGrid links={contact} isDark={isDark} indexOffset={featured.length} profileId={profileData.id} singleColumn />
            </Section>
          )}

          {/* Elsewhere */}
          {elsewhere.length > 0 && (
            <Section icon={Globe} title="Elsewhere" isDark={isDark}>
              <LinkGrid links={elsewhere} isDark={isDark} indexOffset={featured.length + contact.length} profileId={profileData.id} />
            </Section>
          )}

          {/* Store */}
          <StorefrontSection
            profile={profileData}
            isDark={isDark}
            trackViews={!isPreview && user?.id !== profileData.user_id}
          />

          {/* Empty state */}
          {socialLinks.length === 0 && (
            <div className={`text-center py-12 ${isDark ? "text-zinc-500" : "text-zinc-400"}`}>
              <p className="text-sm">No links added yet.</p>
            </div>
          )}
        </div>

        {/* Copy link - subtle */}
        <button
          onClick={handleCopyLink}
          className={`w-full mt-2 flex items-center justify-center gap-1.5 text-xs font-medium py-2 rounded-xl transition-all duration-200 active:scale-[0.98] ${
            copied
              ? "text-green-500"
              : isDark
                ? "text-zinc-600 hover:text-zinc-400"
                : "text-zinc-400 hover:text-zinc-600"
          }`}
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? "Link copied!" : `${window.location.host}/${handle}`}
        </button>

        {/* Footer */}
        <div className={`mt-4 text-center space-y-1.5 ${!user ? "pb-12" : ""}`}>
          <div className={`inline-flex items-center gap-1.5 text-xs ${isDark ? "text-zinc-600" : "text-zinc-400"}`}>
            <Link2 className="w-3 h-3" />
            <span>Powered by</span>
            <span className="font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
              Flink
            </span>
          </div>
          {!isPreview && (
            <div>
              <button
                onClick={() => {
                  if (user) setShowReportModal(true);
                  else navigate('/login', { state: { from: `/${handle}` } });
                }}
                className={`text-[11px] transition-colors ${isDark ? "text-zinc-700 hover:text-zinc-500" : "text-zinc-300 hover:text-zinc-500"}`}
              >
                {user ? 'Report this profile' : 'Sign in to report this profile'}
              </button>
            </div>
          )}
        </div>

        {/* Report Modal */}
        {showReportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowReportModal(false)}>
            <div
              className={`w-full max-w-sm rounded-2xl p-6 ${isDark ? "bg-zinc-900 border border-zinc-800" : "bg-white border border-zinc-200 shadow-xl"}`}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Report profile"
            >
              {reportStatus === 'sent' ? (
                <div className="text-center py-4">
                  <Check className={`w-8 h-8 mx-auto mb-3 text-green-500`} />
                  <p className={`text-sm font-medium ${isDark ? "text-white" : "text-zinc-900"}`}>Report submitted</p>
                  <p className={`text-xs mt-1 ${isDark ? "text-zinc-500" : "text-zinc-400"}`}>We'll review this profile. Thank you.</p>
                  <button
                    onClick={() => { setShowReportModal(false); setReportStatus(null); setReportReason(''); setReportDetails(''); }}
                    className={`mt-4 px-4 py-2 rounded-xl text-sm font-medium ${isDark ? "bg-zinc-800 text-zinc-300" : "bg-zinc-100 text-zinc-700"}`}
                  >
                    Close
                  </button>
                </div>
              ) : (
                <>
                  <h3 className={`text-base font-semibold mb-3 ${isDark ? "text-white" : "text-zinc-900"}`}>Report @{handle}</h3>
                  <div className="space-y-2 mb-4">
                    {[
                      { value: 'spam', label: 'Spam' },
                      { value: 'impersonation', label: 'Impersonation' },
                      { value: 'malicious_links', label: 'Malicious links' },
                      { value: 'harassment', label: 'Harassment' },
                      { value: 'other', label: 'Other' },
                    ].map((opt) => (
                      <label key={opt.value} className={`flex items-center gap-2 p-2.5 rounded-xl cursor-pointer transition-colors text-sm ${
                        reportReason === opt.value
                          ? isDark ? "bg-zinc-800 text-white" : "bg-zinc-100 text-zinc-900"
                          : isDark ? "text-zinc-400 hover:bg-zinc-800/50" : "text-zinc-600 hover:bg-zinc-50"
                      }`}>
                        <input
                          type="radio"
                          name="report-reason"
                          value={opt.value}
                          checked={reportReason === opt.value}
                          onChange={(e) => setReportReason(e.target.value)}
                          className="sr-only"
                        />
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          reportReason === opt.value
                            ? "border-red-500"
                            : isDark ? "border-zinc-600" : "border-zinc-300"
                        }`}>
                          {reportReason === opt.value && <div className="w-2 h-2 rounded-full bg-red-500" />}
                        </div>
                        {opt.label}
                      </label>
                    ))}
                  </div>
                  {reportReason && (
                    <textarea
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder="Additional details (optional)"
                      rows={2}
                      className={`w-full px-3 py-2 rounded-xl text-sm mb-4 outline-none ${
                        isDark ? "bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500" : "bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder-zinc-400"
                      }`}
                    />
                  )}
                  {reportStatus === 'error' && (
                    <p className="text-xs text-red-500 mb-3">Failed to submit report. Please try again.</p>
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setShowReportModal(false); setReportStatus(null); }}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-medium ${isDark ? "text-zinc-400 hover:bg-zinc-800" : "text-zinc-500 hover:bg-zinc-50"}`}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleReport}
                      disabled={!reportReason || reportStatus === 'sending'}
                      className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 transition-colors"
                    >
                      {reportStatus === 'sending' ? 'Submitting...' : 'Submit report'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sticky CTA for logged-out visitors */}
      {!user && (
        <div className={`fixed bottom-0 inset-x-0 z-20 border-t backdrop-blur-lg ${
          isDark ? "bg-zinc-950/90 border-zinc-800" : "bg-white/90 border-zinc-200"
        }`} style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
          <div className="max-w-md mx-auto px-5 py-3 flex items-center justify-between">
            <div className={`text-sm ${isDark ? "text-zinc-400" : "text-zinc-500"}`}>
              <span className="font-semibold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">Flink</span>
              <span className="ml-1.5">- All your socials. One link.</span>
            </div>
            <button
              onClick={() => navigate("/login")}
              className="text-sm font-semibold px-4 py-2 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90 transition-all duration-200 active:scale-95 whitespace-nowrap"
            >
              Get yours
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublicProfileView;
