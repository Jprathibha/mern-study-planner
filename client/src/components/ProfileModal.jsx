import { useEffect, useRef, useState } from "react";

const CROP_VIEW = 220;
const OUTPUT_SIZE = 256;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getBounds(imgSize, zoom) {
  if (!imgSize) return { maxX: 0, maxY: 0, drawW: CROP_VIEW, drawH: CROP_VIEW };
  const baseScale = Math.max(CROP_VIEW / imgSize.w, CROP_VIEW / imgSize.h);
  const scale = baseScale * zoom;
  const drawW = imgSize.w * scale;
  const drawH = imgSize.h * scale;
  return {
    drawW,
    drawH,
    maxX: Math.max(0, (drawW - CROP_VIEW) / 2),
    maxY: Math.max(0, (drawH - CROP_VIEW) / 2)
  };
}

function getInitials(name) {
  return (name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function ProfileModal({ open, user, onClose, onSave, onLogout }) {
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [cropSrc, setCropSrc] = useState("");
  const [imgSize, setImgSize] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fileInputRef = useRef(null);
  const cropImgRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    if (!open || !user) return;
    setName(user.name || "");
    setBio(user.bio || "");
    setAvatar(user.avatar || "");
    setCropSrc("");
    setImgSize(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError("");
    setSaving(false);
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !user) return null;

  const bounds = getBounds(imgSize, zoom);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPEG, PNG, or WebP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Image file is too large (max 10 MB before cropping).");
      return;
    }

    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        setCropSrc(result);
      };
      img.onerror = () => {
        setError("Could not load that image. Please try another file.");
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleZoomChange = (nextZoom) => {
    const next = Number(nextZoom);
    setZoom(next);
    const nextBounds = getBounds(imgSize, next);
    setOffset((prev) => ({
      x: clamp(prev.x, -nextBounds.maxX, nextBounds.maxX),
      y: clamp(prev.y, -nextBounds.maxY, nextBounds.maxY)
    }));
  };

  const handlePointerDown = (e) => {
    if (!cropSrc) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset({
      x: clamp(dragRef.current.originX + dx, -bounds.maxX, bounds.maxX),
      y: clamp(dragRef.current.originY + dy, -bounds.maxY, bounds.maxY)
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const renderCroppedAvatar = () => {
    if (!cropSrc || !cropImgRef.current || !imgSize) return avatar;
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext("2d");
    const k = OUTPUT_SIZE / CROP_VIEW;
    const x = (CROP_VIEW / 2 - bounds.drawW / 2 + offset.x) * k;
    const y = (CROP_VIEW / 2 - bounds.drawH / 2 + offset.y) * k;
    ctx.drawImage(cropImgRef.current, x, y, bounds.drawW * k, bounds.drawH * k);
    return canvas.toDataURL("image/jpeg", 0.86);
  };

  const handleCancelCrop = () => {
    setCropSrc("");
    setImgSize(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleRemovePhoto = () => {
    handleCancelCrop();
    setAvatar("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Name cannot be empty.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const nextAvatar = cropSrc ? renderCroppedAvatar() : avatar;
      await onSave({
        name: trimmedName,
        bio: bio.trim(),
        avatar: nextAvatar
      });
      onClose();
    } catch (err) {
      setError(err.message || "Failed to update profile.");
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card profile-modal-card">
        <div className="modal-head">
          <h2 id="profile-modal-title">Your Profile</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close profile modal"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          {error && <div className="alert alert-error" role="alert">{error}</div>}

          <div className="profile-photo-section">
            {cropSrc ? (
              <div className="cropper-box">
                <div
                  className="crop-stage"
                  style={{ width: CROP_VIEW, height: CROP_VIEW }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                >
                  <img
                    ref={cropImgRef}
                    src={cropSrc}
                    alt="Crop preview"
                    draggable={false}
                    className="crop-image"
                    style={{
                      width: bounds.drawW,
                      height: bounds.drawH,
                      transform: `translate(${offset.x}px, ${offset.y}px)`
                    }}
                  />
                  <div className="crop-circle-mask" aria-hidden="true" />
                </div>

                <p className="field-hint">Drag photo to reposition, then adjust zoom</p>

                <div className="crop-zoom-row">
                  <span>Zoom</span>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => handleZoomChange(e.target.value)}
                    aria-label="Zoom profile photo"
                  />
                  <span className="mono">{zoom.toFixed(1)}×</span>
                </div>

                <div className="crop-buttons">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleCancelCrop}
                  >
                    Cancel Crop
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose Another
                  </button>
                </div>
              </div>
            ) : (
              <div className="avatar-display-row">
                <div className="profile-avatar-lg">
                  {avatar ? (
                    <img src={avatar} alt={user.name} />
                  ) : (
                    <span>{getInitials(name || user.name)}</span>
                  )}
                </div>

                <div className="avatar-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {avatar ? "Change Photo" : "Upload Photo"}
                  </button>
                  {avatar && (
                    <button
                      type="button"
                      className="btn-ghost btn-danger-ghost"
                      onClick={handleRemovePhoto}
                    >
                      Remove Photo
                    </button>
                  )}
                  <span className="field-hint">JPEG, PNG, or WebP · cropped to square</span>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/*"
              onChange={handleFileChange}
              hidden
            />
          </div>

          <div className="field">
            <label htmlFor="profile-name">Display Name *</label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="profile-bio">Bio / Study Focus</label>
            <textarea
              id="profile-bio"
              rows={2}
              placeholder="e.g., Computer Engineering Undergraduate · E/23/167"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={200}
            />
          </div>

          <div className="field">
            <label htmlFor="profile-email">Email</label>
            <input
              id="profile-email"
              type="email"
              value={user.email}
              disabled
              className="input-readonly"
            />
          </div>

          <div className="profile-modal-footer">
            <button
              type="button"
              className="btn-ghost btn-danger-ghost"
              onClick={() => {
                onClose();
                onLogout();
              }}
            >
              Sign out
            </button>

            <div className="modal-actions" style={{ marginTop: 0 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
