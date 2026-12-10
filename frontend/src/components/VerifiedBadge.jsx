import React from "react";

/**
 * Verified SVG badge (never a keyboard checkmark or emoji):
 *  - variant="group"        -> Green verified tick (for the official Sync group)
 *  - variant="official"     -> Blue verified tick (for the official Sync personal account)
 *  - variant="business"     -> Gold verified tick (for Admin-approved Business accounts)
 *  - variant="email_sender" -> Indigo envelope seal (for app messages sent via the Email Sender platform)
 */
export default function VerifiedBadge({
    variant = "group",
    size = 16,
    title,
    className = ""
}) {
    const mode =
        variant === "official"
            ? "official"
            : variant === "business"
              ? "business"
              : variant === "email_sender"
                ? "email_sender"
                : "group";

    const label =
        title ||
        (mode === "official"
            ? "Verified Official Sync Account"
            : mode === "business"
              ? "Verified Sync Business"
              : mode === "email_sender"
                ? "Delivered via Email Sender"
                : "Verified Official Sync Group");

    return (
        <span
            className={`sync-verified-badge sync-verified-badge--${mode} ${className}`.trim()}
            title={label}
            role="img"
            aria-label={label}
            style={{ width: size, height: size }}
        >
            <svg
                viewBox="0 0 24 24"
                width={size}
                height={size}
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
            >
                {/* Scalloped verified seal background */}
                <path
                    className="sync-verified-seal"
                    d="M12 1.75l2.37 1.78 2.95-.28 1.24 2.7 2.7 1.24-.28 2.95L22.25 12l-1.78 2.37.28 2.95-2.7 1.24-1.24 2.7-2.95-.28L12 22.25l-2.37-1.78-2.95.28-1.24-2.7-2.7-1.24.28-2.95L1.75 12l1.78-2.37-.28-2.95 2.7-1.24 1.24-2.7 2.95.28L12 1.75z"
                />
                {mode === "email_sender" ? (
                    /* Dedicated white envelope SVG icon for Email Sender */
                    <g
                        stroke="#ffffff"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <rect x="6.8" y="8.2" width="10.4" height="7.6" rx="1.6" />
                        <path d="M7.4 9.1l4.6 3.5 4.6-3.5" />
                    </g>
                ) : (
                    /* Crisp inner white SVG checkmark */
                    <path
                        className="sync-verified-check"
                        d="M8.4 12.25l2.35 2.35 4.95-5.15"
                        stroke="#ffffff"
                        strokeWidth="2.35"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                )}
            </svg>
        </span>
    );
}
