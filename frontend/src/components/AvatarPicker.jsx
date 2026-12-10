import React, { useEffect, useRef, useState } from "react";
import { Camera, Loader2, X, UserRound, Building2 } from "lucide-react";
import { makeAvatarFile } from "../utils/image.js";

// Circular profile photo picker on the Register page. Cropped to square and resized right here;
// actual upload happens immediately after account creation (once the auth token is available).
export default function AvatarPicker({
    file = null,
    onChange,
    onError,
    disabled = false,
    required = false,
    size = 112
}) {
    const inputRef = useRef(null);
    const [preview, setPreview] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!file) {
            setPreview("");
            return undefined;
        }
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    const handlePick = async e => {
        const picked = e.target.files?.[0];
        e.target.value = ""; // Allow re-selecting the same image
        if (!picked) return;
        setBusy(true);
        onError?.("");
        try {
            onChange?.(await makeAvatarFile(picked));
        } catch (err) {
            onError?.(err.message || "Could not use this image");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className={`sync-avatar-picker${required ? " is-business" : ""}`}>
            <div
                className={`sync-avatar-picker-ring${file ? " has-file" : ""}${required && !file ? " is-required" : ""}`}
                style={{ width: size, height: size }}
            >
                <button
                    type="button"
                    className="sync-avatar-picker-btn"
                    onClick={() => inputRef.current?.click()}
                    disabled={disabled || busy}
                    aria-label={
                        file
                            ? required
                                ? "Change business logo"
                                : "Change profile photo"
                            : required
                              ? "Add business logo (required)"
                              : "Add profile photo"
                    }
                >
                    {preview ? (
                        <img
                            src={preview}
                            alt={
                                required
                                    ? "Your business logo preview"
                                    : "Your profile photo preview"
                            }
                        />
                    ) : required ? (
                        <Building2 size={Math.round(size * 0.4)} />
                    ) : (
                        <UserRound size={Math.round(size * 0.42)} />
                    )}
                    {busy && (
                        <span className="sync-avatar-picker-busy">
                            <Loader2 size={22} className="spin" />
                        </span>
                    )}
                </button>

                <span className="sync-avatar-picker-badge" aria-hidden="true">
                    <Camera size={15} />
                </span>

                {file && !busy && (
                    <button
                        type="button"
                        className="sync-avatar-picker-remove"
                        onClick={() => onChange?.(null)}
                        disabled={disabled}
                        aria-label="Remove profile photo"
                    >
                        <X size={13} />
                    </button>
                )}
            </div>

            <p
                className={`sync-avatar-picker-hint${required && !file ? " is-required" : ""}`}
            >
                {file
                    ? required
                        ? "Business logo ready! Tap to change"
                        : "Looks great! Tap to change"
                    : required
                      ? "Add your business logo or photo (required)"
                      : "Add a profile photo (optional)"}
            </p>

            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handlePick}
            />
        </div>
    );
}
