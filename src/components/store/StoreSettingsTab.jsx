import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ExternalLink, Info } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import { storeStyles } from "./styles";
import { FormField, Toggle } from "./FormField";
import { saveStorefrontSettings } from "../../lib/storefront";

export default function StoreSettingsTab({ userId, handle, settings, setSettings, products, notify }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const navigate = useNavigate();
  const [title, setTitle] = useState(settings.title || "Store");
  const [saving, setSaving] = useState(false);

  const save = async (patch) => {
    setSaving(true);
    try {
      const row = await saveStorefrontSettings(userId, { ...settings, title, ...patch });
      setSettings(row);
      setTitle(row.title);
      notify("success", "is_enabled" in patch ? (row.is_enabled ? "Store is live on your profile" : "Store hidden") : "Settings saved");
    } catch {
      notify("error", "Couldn't save store settings");
    } finally {
      setSaving(false);
    }
  };

  const published = products.filter((p) => p.is_published).length;
  const titleError = title.trim().length > 40 ? "Keep it under 40 characters" : "";

  return (
    <div className="space-y-3">
      <div className={`p-4 rounded-2xl ${s.card}`}>
        <Toggle id="store-enabled" label="Show store on my profile"
          description={settings.is_enabled ? "Visitors can see your published products" : "Your store is hidden from visitors"}
          checked={settings.is_enabled} onChange={(v) => !saving && save({ is_enabled: v })} />
        {settings.is_enabled && published === 0 && (
          <p className="flex items-start gap-1.5 text-xs mt-3 text-amber-600">
            <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            You have no published products yet, so visitors won't see a store section.
          </p>
        )}
      </div>

      <form className={`p-4 rounded-2xl space-y-3 ${s.card}`} onSubmit={(e) => { e.preventDefault(); if (!titleError) save({}); }}>
        <FormField id="store-title" label="Section title" value={title} maxLength={40} error={titleError}
          onChange={(e) => setTitle(e.target.value)} hint={'Shown above your products, e.g. "Shop my picks"'} />
        <button type="submit" disabled={saving || !title.trim() || title.trim() === settings.title} className={`${s.primaryBtn} !py-2`}>
          {saving ? "Saving..." : "Save"}
        </button>
      </form>

      <div className={`p-4 rounded-2xl ${s.card}`}>
        <p className={`text-sm font-medium ${s.heading}`}>Preview</p>
        <p className={`text-xs mt-0.5 mb-3 ${s.muted}`}>See your profile and store exactly as visitors do.</p>
        <button onClick={() => navigate(`/${handle}?preview=true`)} disabled={!handle} className={`${s.ghostBtn} !py-2`}>
          <ExternalLink className="w-4 h-4" />Preview profile
        </button>
      </div>

      <p className={`text-[11px] leading-relaxed px-1 ${s.muted}`}>
        When affiliate products are visible, your store shows a disclosure: "Some links are affiliate links. [Your name] may earn a commission at no extra cost to you."
      </p>
    </div>
  );
}
