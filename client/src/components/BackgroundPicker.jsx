import { useRef, useState } from "react";

export const BACKGROUND_PRESETS = [
  { id: "solid", label: "Solid" },
  { id: "aurora", label: "Soft Aurora" },
  { id: "mist", label: "Dusk Mist" },
  { id: "dots", label: "Dot Grid" },
  { id: "grid", label: "Graph Paper" }
];

export const FONT_SIZES = [
  { id: "sm", label: "S", title: "Small (14.5px)" },
  { id: "md", label: "M", title: "Default (16px)" },
  { id: "lg", label: "L", title: "Large (17.5px)" },
  { id: "xl", label: "XL", title: "Extra Large (19px)" }
];

function compressWallpaper(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      let width = img.naturalWidth;
      let height = img.naturalHeight;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = () => reject(new Error("Could not load that image."));
    img.src = dataUrl;
  });
}

export function BackgroundPicker({
  open,
  onClose,
  value,
  onChange,
  fontSize,
  onFontSizeChange
}) {
  const fileInputRef = useRef(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  if (!open) return null;

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (JPEG, PNG, or WebP).");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("Image is too large (max 15 MB).");
      return;
    }

    setError("");
    setUploading(true);
    try {
      const rawUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read file."));
        reader.readAsDataURL(file);
      });
      const compressed = await compressWallpaper(rawUrl);
      onChange({ ...value, mode: "custom", customImage: compressed });
    } catch (err) {
      setError(err.message || "Could not save background image.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleReset = () => {
    setError("");
    onChange({ mode: "solid", customImage: "", blur: 2, dim: 35 });
  };

  return (
    <aside className="bg-picker-panel" aria-label="Background appearance settings">
      <div className="bg-picker-card">
        <div className="timer-head">
          <div>
            <h3>Appearance</h3>
            <p className="timer-meta">Background &amp; text size</p>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={onClose}
            aria-label="Close background picker"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <div className="bg-preset-grid">
          {BACKGROUND_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`bg-preset-btn ${value.mode === preset.id ? "active" : ""}`}
              onClick={() => onChange({ ...value, mode: preset.id })}
            >
              <span className={`bg-swatch bg-swatch-${preset.id}`} aria-hidden="true" />
              <span>{preset.label}</span>
            </button>
          ))}

          <button
            type="button"
            className={`bg-preset-btn ${value.mode === "custom" ? "active" : ""}`}
            onClick={() =>
              value.customImage
                ? onChange({ ...value, mode: "custom" })
                : fileInputRef.current?.click()
            }
          >
            <span
              className="bg-swatch bg-swatch-custom"
              style={
                value.customImage
                  ? { backgroundImage: `url(${value.customImage})` }
                  : undefined
              }
              aria-hidden="true"
            >
              {!value.customImage && "+"}
            </span>
            <span>{value.customImage ? "Custom" : "Upload"}</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          onChange={handleUpload}
          hidden
        />

        <div className="bg-upload-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? "Processing..." : value.customImage ? "Change Wallpaper" : "Upload Wallpaper"}
          </button>
          {(value.mode !== "solid" || value.customImage) && (
            <button type="button" className="btn-ghost" onClick={handleReset}>
              Reset
            </button>
          )}
        </div>

        {value.mode === "custom" && value.customImage && (
          <div className="bg-sliders">
            <label className="bg-slider-row">
              <span>Soft Blur</span>
              <input
                type="range"
                min="0"
                max="12"
                step="1"
                value={value.blur}
                onChange={(e) => onChange({ ...value, blur: Number(e.target.value) })}
              />
              <span className="mono">{value.blur}px</span>
            </label>

            <label className="bg-slider-row">
              <span>Soft Tint</span>
              <input
                type="range"
                min="0"
                max="80"
                step="5"
                value={value.dim}
                onChange={(e) => onChange({ ...value, dim: Number(e.target.value) })}
              />
              <span className="mono">{value.dim}%</span>
            </label>
          </div>
        )}

        <div className="font-size-section">
          <div className="font-size-head">
            <span>Text Size</span>
            <span className="mono">{FONT_SIZES.find((s) => s.id === fontSize)?.title || "Default"}</span>
          </div>
          <div className="status-pills font-size-pills" role="group" aria-label="Text size">
            {FONT_SIZES.map((size) => (
              <button
                key={size.id}
                type="button"
                title={size.title}
                className={`pill-btn font-size-btn font-preview-${size.id} ${
                  fontSize === size.id ? "active" : ""
                }`}
                onClick={() => onFontSizeChange(size.id)}
              >
                {size.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
