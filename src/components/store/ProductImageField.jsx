import { useRef, useState } from "react";
import { ImagePlus, RefreshCw, Trash2, Loader2 } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import { validateImageFile, ALLOWED_IMAGE_TYPES } from "../../utils/storefront";
import { compressProductImage, uploadProductImage, productImageUrl } from "../../lib/storefront";
import { storeStyles } from "./styles";

// Uploads as soon as a file is picked and reports the new storage path via
// onChange(path). The parent decides what to clean up on save/cancel.
export default function ProductImageField({ userId, path, onChange, onUploadingChange }) {
  const { isDark } = useTheme();
  const s = storeStyles(isDark);
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const setBusy = (v) => {
    setUploading(v);
    onUploadingChange?.(v);
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const invalid = validateImageFile(file);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError("");
    setBusy(true);
    let blob;
    try {
      blob = await compressProductImage(file);
    } catch (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    try {
      onChange(await uploadProductImage(userId, blob));
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const url = productImageUrl(path);

  return (
    <div>
      <span className={s.label}>Product image</span>
      <div className="flex items-center gap-4">
        <div className={`relative w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center ${
          isDark ? "bg-zinc-800" : "bg-zinc-100"
        }`}>
          {url ? (
            <img src={url} alt="Product preview" className="w-full h-full object-cover" />
          ) : (
            <ImagePlus className={`w-6 h-6 ${s.muted}`} />
          )}
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm">
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} className={`${s.ghostBtn} !py-2 !px-3 !text-xs`}>
            {url ? <RefreshCw className="w-3.5 h-3.5" /> : <ImagePlus className="w-3.5 h-3.5" />}
            {uploading ? "Uploading..." : url ? "Replace" : "Upload image"}
          </button>
          {url && !uploading && (
            <button type="button" onClick={() => onChange(null)} className={`${s.ghostBtn} !py-2 !px-3 !text-xs !text-red-500`}>
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </button>
          )}
          <p className={`text-[11px] ${s.muted}`}>JPG, PNG or WebP, up to 5 MB</p>
        </div>
      </div>
      {error && <p className="text-xs text-red-500 mt-2" role="alert">{error}</p>}
      <input ref={inputRef} type="file" accept={ALLOWED_IMAGE_TYPES.join(",")} onChange={handleFile} className="sr-only" tabIndex={-1} aria-hidden="true" />
    </div>
  );
}
