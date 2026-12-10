import React from "react";

/* ==========================================================================
   Sync — Complete Story & Chat Reaction Icons (230 Custom 3D-Glossy SVGs)
   - High-quality custom SVGs for all 230 Story and Chat reaction emojis
   - The database/server still stores standard emoji characters (e.g. "❤️")
   - Mounting <ReactionDefs /> once in AppLayout.jsx enables all SVGs
   ========================================================================== */

export function ReactionDefs() {
    return (
        <svg
            width="0"
            height="0"
            style={{ position: "absolute", pointerEvents: "none" }}
            aria-hidden="true"
            focusable="false"
        >
            <defs>
                <radialGradient
                    id="srx-face"
                    cx="38%"
                    cy="28%"
                    r="72%"
                    fx="34%"
                    fy="24%"
                >
                    <stop offset="0%" stopColor="#FFF7B2" />
                    <stop offset="38%" stopColor="#FFD93B" />
                    <stop offset="78%" stopColor="#FFB01F" />
                    <stop offset="100%" stopColor="#E88200" />
                </radialGradient>
                <radialGradient id="srx-face-rim" cx="50%" cy="52%" r="52%">
                    <stop offset="70%" stopColor="#B85600" stopOpacity="0" />
                    <stop
                        offset="100%"
                        stopColor="#9C3F00"
                        stopOpacity="0.28"
                    />
                </radialGradient>
                <radialGradient id="srx-blush" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FF5277" stopOpacity="0.72" />
                    <stop offset="55%" stopColor="#FF6B8B" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#FF6B8B" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="srx-angry" cx="38%" cy="26%" r="74%">
                    <stop offset="0%" stopColor="#FFB088" />
                    <stop offset="40%" stopColor="#FF5436" />
                    <stop offset="82%" stopColor="#D91E2A" />
                    <stop offset="100%" stopColor="#990C1B" />
                </radialGradient>
                <radialGradient id="srx-hot" cx="38%" cy="26%" r="74%">
                    <stop offset="0%" stopColor="#FFD478" />
                    <stop offset="45%" stopColor="#FF6B2B" />
                    <stop offset="85%" stopColor="#E02424" />
                    <stop offset="100%" stopColor="#A81018" />
                </radialGradient>
                <radialGradient id="srx-cold" cx="38%" cy="28%" r="74%">
                    <stop offset="0%" stopColor="#E0F7FF" />
                    <stop offset="42%" stopColor="#7DD3FC" />
                    <stop offset="82%" stopColor="#2563EB" />
                    <stop offset="100%" stopColor="#1E3A8A" />
                </radialGradient>
                <radialGradient id="srx-devil" cx="38%" cy="28%" r="74%">
                    <stop offset="0%" stopColor="#E9B8FF" />
                    <stop offset="45%" stopColor="#A855F7" />
                    <stop offset="85%" stopColor="#6D28D9" />
                    <stop offset="100%" stopColor="#4C1D95" />
                </radialGradient>
                <radialGradient id="srx-fear" cx="50%" cy="22%" r="78%">
                    <stop offset="0%" stopColor="#93C5FD" />
                    <stop offset="32%" stopColor="#60A5FA" />
                    <stop offset="62%" stopColor="#FFD84D" />
                    <stop offset="100%" stopColor="#F59E0B" />
                </radialGradient>
                <radialGradient id="srx-pale" cx="38%" cy="28%" r="74%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="55%" stopColor="#F1F5F9" />
                    <stop offset="90%" stopColor="#CBD5E1" />
                    <stop offset="100%" stopColor="#94A3B8" />
                </radialGradient>
                <radialGradient id="srx-mouth" cx="50%" cy="25%" r="75%">
                    <stop offset="0%" stopColor="#6E1E12" />
                    <stop offset="100%" stopColor="#3B0B06" />
                </radialGradient>
                <linearGradient id="srx-tongue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF85A1" />
                    <stop offset="100%" stopColor="#E11D48" />
                </linearGradient>
                <linearGradient id="srx-tear" x1="0.2" y1="0" x2="0.8" y2="1">
                    <stop offset="0%" stopColor="#BAE6FD" />
                    <stop offset="45%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>
                <radialGradient id="srx-skin" cx="35%" cy="25%" r="80%">
                    <stop offset="0%" stopColor="#FFF0A8" />
                    <stop offset="45%" stopColor="#FFD24C" />
                    <stop offset="88%" stopColor="#F7A71C" />
                    <stop offset="100%" stopColor="#DC8108" />
                </radialGradient>
                <radialGradient id="srx-skin-d" cx="35%" cy="25%" r="80%">
                    <stop offset="0%" stopColor="#FFE182" />
                    <stop offset="50%" stopColor="#F9B928" />
                    <stop offset="100%" stopColor="#CF7606" />
                </radialGradient>
                <linearGradient id="srx-sleeve-b" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#60A5FA" />
                    <stop offset="100%" stopColor="#1D4ED8" />
                </linearGradient>
                <linearGradient id="srx-sleeve-d" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#94A3B8" />
                    <stop offset="100%" stopColor="#334155" />
                </linearGradient>
                <radialGradient id="srx-h-red" cx="34%" cy="26%" r="76%">
                    <stop offset="0%" stopColor="#FF8FA3" />
                    <stop offset="32%" stopColor="#FF2A55" />
                    <stop offset="78%" stopColor="#D90429" />
                    <stop offset="100%" stopColor="#8D021F" />
                </radialGradient>
                <radialGradient id="srx-h-orange" cx="34%" cy="26%" r="76%">
                    <stop offset="0%" stopColor="#FFD08A" />
                    <stop offset="35%" stopColor="#FF7E1D" />
                    <stop offset="80%" stopColor="#EA580C" />
                    <stop offset="100%" stopColor="#9A3412" />
                </radialGradient>
                <radialGradient id="srx-h-yellow" cx="34%" cy="26%" r="76%">
                    <stop offset="0%" stopColor="#FFF9B0" />
                    <stop offset="38%" stopColor="#FACC15" />
                    <stop offset="82%" stopColor="#EAB308" />
                    <stop offset="100%" stopColor="#A16207" />
                </radialGradient>
                <radialGradient id="srx-h-green" cx="34%" cy="26%" r="76%">
                    <stop offset="0%" stopColor="#86EFAC" />
                    <stop offset="38%" stopColor="#22C55E" />
                    <stop offset="82%" stopColor="#15803D" />
                    <stop offset="100%" stopColor="#14532D" />
                </radialGradient>
                <radialGradient id="srx-h-blue" cx="34%" cy="26%" r="76%">
                    <stop offset="0%" stopColor="#93C5FD" />
                    <stop offset="38%" stopColor="#3B82F6" />
                    <stop offset="82%" stopColor="#1D4ED8" />
                    <stop offset="100%" stopColor="#1E3A8A" />
                </radialGradient>
                <radialGradient id="srx-h-purple" cx="34%" cy="26%" r="76%">
                    <stop offset="0%" stopColor="#E9D5FF" />
                    <stop offset="38%" stopColor="#A855F7" />
                    <stop offset="82%" stopColor="#7E22CE" />
                    <stop offset="100%" stopColor="#581C87" />
                </radialGradient>
                <radialGradient id="srx-h-pink" cx="34%" cy="26%" r="76%">
                    <stop offset="0%" stopColor="#FBCFE8" />
                    <stop offset="38%" stopColor="#F472B6" />
                    <stop offset="82%" stopColor="#DB2777" />
                    <stop offset="100%" stopColor="#9D174D" />
                </radialGradient>
                <radialGradient id="srx-h-black" cx="34%" cy="26%" r="76%">
                    <stop offset="0%" stopColor="#64748B" />
                    <stop offset="40%" stopColor="#334155" />
                    <stop offset="82%" stopColor="#0F172A" />
                    <stop offset="100%" stopColor="#020617" />
                </radialGradient>
                <radialGradient id="srx-h-white" cx="34%" cy="26%" r="76%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="55%" stopColor="#F1F5F9" />
                    <stop offset="88%" stopColor="#CBD5E1" />
                    <stop offset="100%" stopColor="#94A3B8" />
                </radialGradient>
                <radialGradient id="srx-h-brown" cx="34%" cy="26%" r="76%">
                    <stop offset="0%" stopColor="#C49A6C" />
                    <stop offset="40%" stopColor="#8B5A2B" />
                    <stop offset="82%" stopColor="#5C3A21" />
                    <stop offset="100%" stopColor="#3B2314" />
                </radialGradient>
                <linearGradient
                    id="srx-fire-out"
                    x1="0.5"
                    y1="0"
                    x2="0.5"
                    y2="1"
                >
                    <stop offset="0%" stopColor="#FF9E1B" />
                    <stop offset="48%" stopColor="#FF4500" />
                    <stop offset="100%" stopColor="#C8102E" />
                </linearGradient>
                <linearGradient
                    id="srx-fire-mid"
                    x1="0.5"
                    y1="0"
                    x2="0.5"
                    y2="1"
                >
                    <stop offset="0%" stopColor="#FFE66D" />
                    <stop offset="55%" stopColor="#FF8C00" />
                    <stop offset="100%" stopColor="#EA580C" />
                </linearGradient>
                <linearGradient
                    id="srx-fire-in"
                    x1="0.5"
                    y1="0"
                    x2="0.5"
                    y2="1"
                >
                    <stop offset="0%" stopColor="#FFFBEB" />
                    <stop offset="100%" stopColor="#FDE047" />
                </linearGradient>
                <linearGradient id="srx-gold" x1="0.15" y1="0" x2="0.85" y2="1">
                    <stop offset="0%" stopColor="#FFF6A9" />
                    <stop offset="42%" stopColor="#FFD43B" />
                    <stop offset="85%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#B45309" />
                </linearGradient>
                <linearGradient id="srx-silver" x1="0.1" y1="0" x2="0.9" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="45%" stopColor="#CBD5E1" />
                    <stop offset="100%" stopColor="#64748B" />
                </linearGradient>
                <linearGradient id="srx-leaf" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#86EFAC" />
                    <stop offset="55%" stopColor="#22C55E" />
                    <stop offset="100%" stopColor="#15803D" />
                </linearGradient>
                <linearGradient id="srx-wood" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#D4A373" />
                    <stop offset="55%" stopColor="#9C6644" />
                    <stop offset="100%" stopColor="#582F0E" />
                </linearGradient>
                <linearGradient id="srx-pink-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FBCFE8" />
                    <stop offset="50%" stopColor="#F472B6" />
                    <stop offset="100%" stopColor="#DB2777" />
                </linearGradient>
                <linearGradient id="srx-sky" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#BAE6FD" />
                    <stop offset="55%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>
                <linearGradient id="srx-purple" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#DDD6FE" />
                    <stop offset="55%" stopColor="#8B5CF6" />
                    <stop offset="100%" stopColor="#5B21B6" />
                </linearGradient>
                <linearGradient id="srx-red" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FCA5A5" />
                    <stop offset="45%" stopColor="#EF4444" />
                    <stop offset="100%" stopColor="#991B1B" />
                </linearGradient>
                <linearGradient id="srx-orange" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FED7AA" />
                    <stop offset="48%" stopColor="#FB923C" />
                    <stop offset="100%" stopColor="#C2410C" />
                </linearGradient>
                <linearGradient id="srx-dark" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#475569" />
                    <stop offset="50%" stopColor="#1E293B" />
                    <stop offset="100%" stopColor="#0F172A" />
                </linearGradient>
                <linearGradient
                    id="srx-fur-brown"
                    x1="0.2"
                    y1="0"
                    x2="0.8"
                    y2="1"
                >
                    <stop offset="0%" stopColor="#D6A266" />
                    <stop offset="55%" stopColor="#A66B36" />
                    <stop offset="100%" stopColor="#6D411D" />
                </linearGradient>
                <linearGradient
                    id="srx-fur-fox"
                    x1="0.2"
                    y1="0"
                    x2="0.8"
                    y2="1"
                >
                    <stop offset="0%" stopColor="#FFB36B" />
                    <stop offset="55%" stopColor="#F97316" />
                    <stop offset="100%" stopColor="#C2410C" />
                </linearGradient>
                <linearGradient
                    id="srx-fur-gray"
                    x1="0.2"
                    y1="0"
                    x2="0.8"
                    y2="1"
                >
                    <stop offset="0%" stopColor="#E2E8F0" />
                    <stop offset="55%" stopColor="#94A3B8" />
                    <stop offset="100%" stopColor="#475569" />
                </linearGradient>
                <linearGradient id="srx-cream" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFFDF5" />
                    <stop offset="100%" stopColor="#FDE68A" />
                </linearGradient>
            </defs>
        </svg>
    );
}

const ICONS = {
    "😀": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <ellipse cx="21.5" cy="25.5" rx="3.2" ry="4.2" fill="#432208" />
            <ellipse cx="42.5" cy="25.5" rx="3.2" ry="4.2" fill="#432208" />
            <circle cx="20.4" cy="24.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="24.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <ellipse
                cx="14.5"
                cy="36"
                rx="6.2"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.45"
            />
            <ellipse
                cx="49.5"
                cy="36"
                rx="6.2"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.45"
            />
            <path
                d="M15.5 36.0 Q32 39.2 48.5 36.0 C48.5 53.5 15.5 53.5 15.5 36.0Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M17.7 37.0 Q32 39.8 46.3 37.0 L44.9 41.3 Q32 43.6 19.1 41.3Z"
                fill="#FFFFFF"
            />
            <path
                d="M24.1 49.3 Q32 44.3 39.9 49.3 Q32 54.7 24.1 49.3Z"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "😃": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <ellipse cx="21.5" cy="24.5" rx="3.6" ry="5.2" fill="#432208" />
            <ellipse cx="42.5" cy="24.5" rx="3.6" ry="5.2" fill="#432208" />
            <circle cx="20.4" cy="23.0" r="1.5" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="23.0" r="1.5" fill="#FFFFFF" opacity="0.92" />
            <ellipse
                cx="14.5"
                cy="36"
                rx="6.5"
                ry="4.0"
                fill="url(#srx-blush)"
                opacity="0.5"
            />
            <ellipse
                cx="49.5"
                cy="36"
                rx="6.5"
                ry="4.0"
                fill="url(#srx-blush)"
                opacity="0.5"
            />
            <path
                d="M15.0 36.5 Q32 39.7 49.0 36.5 C49.0 54.5 15.0 54.5 15.0 36.5Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M17.2 37.5 Q32 40.3 46.8 37.5 L45.4 41.8 Q32 44.1 18.6 41.8Z"
                fill="#FFFFFF"
            />
            <path
                d="M23.8 50.3 Q32 45.3 40.2 50.3 Q32 55.7 23.8 50.3Z"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "😄": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15.7 27 Q21.2 19.5 26.7 27"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M37.3 27 Q42.8 19.5 48.3 27"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="36.5"
                rx="6.8"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.55"
            />
            <ellipse
                cx="49.5"
                cy="36.5"
                rx="6.8"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.55"
            />
            <path
                d="M15.2 36.5 Q32 39.7 48.8 36.5 C48.8 54.0 15.2 54.0 15.2 36.5Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M17.4 37.5 Q32 40.3 46.6 37.5 L45.2 41.8 Q32 44.1 18.8 41.8Z"
                fill="#FFFFFF"
            />
            <path
                d="M23.9 49.8 Q32 44.8 40.1 49.8 Q32 55.2 23.9 49.8Z"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "😁": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15.7 26.5 Q21.2 19.0 26.7 26.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <path
                d="M37.3 26.5 Q42.8 19.0 48.3 26.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="35.5"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.6"
            />
            <ellipse
                cx="49.5"
                cy="35.5"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.6"
            />
            <path
                d="M15.5 36.5 Q32 39.8 48.5 36.5 C49.5 47.5 42.5 52.5 32 52.5 C21.5 52.5 14.5 47.5 15.5 36.5Z"
                fill="#FFFFFF"
                stroke="#5C2D0C"
                strokeWidth="2.1"
                strokeLinejoin="round"
            />
            <path
                d="M16.5 43.8 Q32 46.2 47.5 43.8"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1.3"
            />
            <path
                d="M24 38.2 V49.5 M32 39 V51.2 M40 38.2 V49.5"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1.2"
            />
        </>
    ),
    "😆": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14.5 21.5 L25.5 26.5 L14.5 31.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M49.5 21.5 L38.5 26.5 L49.5 31.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <ellipse
                cx="14.5"
                cy="36.5"
                rx="6.5"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.55"
            />
            <ellipse
                cx="49.5"
                cy="36.5"
                rx="6.5"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.55"
            />
            <path
                d="M15.0 36.5 Q32 39.7 49.0 36.5 C49.0 54.0 15.0 54.0 15.0 36.5Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M17.2 37.5 Q32 40.3 46.8 37.5 L45.4 41.8 Q32 44.1 18.6 41.8Z"
                fill="#FFFFFF"
            />
            <path
                d="M23.8 49.8 Q32 44.8 40.2 49.8 Q32 55.2 23.8 49.8Z"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "😅": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M16.0 27.5 Q21.5 20.0 27.0 27.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M37.0 27.5 Q42.5 20.0 48.0 27.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="36.5"
                rx="6.5"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.45"
            />
            <ellipse
                cx="49.5"
                cy="36.5"
                rx="6.5"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.45"
            />
            <path
                d="M15.5 36.5 Q32 39.7 48.5 36.5 C48.5 53.5 15.5 53.5 15.5 36.5Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M17.7 37.5 Q32 40.3 46.3 37.5 L44.9 41.8 Q32 44.1 19.1 41.8Z"
                fill="#FFFFFF"
            />
            <path
                d="M24.1 49.3 Q32 44.3 39.9 49.3 Q32 54.7 24.1 49.3Z"
                fill="url(#srx-tongue)"
            />
            <path
                d="M50 8 C53.5 14.5 57.5 19.5 57.5 23.5 C57.5 27.6 54.2 30.5 50 30.5 C45.8 30.5 42.5 27.6 42.5 23.5 C42.5 19.5 46.5 14.5 50 8Z"
                fill="url(#srx-tear)"
                stroke="#0284C7"
                strokeWidth="0.7"
            />
            <path
                d="M48 18 Q46.2 22.5 47.5 26"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.72"
            />
        </>
    ),
    "🤣": (
        <>
            <g transform="rotate(-22 32 32)">
                <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
                <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
                <circle
                    cx="32"
                    cy="32"
                    r="27.8"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="1.2"
                    opacity="0.65"
                />
                <ellipse
                    cx="22.5"
                    cy="14"
                    rx="11.5"
                    ry="5.2"
                    fill="#FFFFFF"
                    opacity="0.38"
                    transform="rotate(-22 22.5 14)"
                />
                <ellipse
                    cx="14.5"
                    cy="21"
                    rx="2.6"
                    ry="1.4"
                    fill="#FFFFFF"
                    opacity="0.28"
                    transform="rotate(-35 14.5 21)"
                />
                <path
                    d="M14 21 L25.5 26.2 L14 31.5"
                    fill="none"
                    stroke="#432208"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M50 21 L38.5 26.2 L50 31.5"
                    fill="none"
                    stroke="#432208"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M15.0 36.5 Q32 39.7 49.0 36.5 C49.0 54.0 15.0 54.0 15.0 36.5Z"
                    fill="url(#srx-mouth)"
                />
                <path
                    d="M17.2 37.5 Q32 40.3 46.8 37.5 L45.4 41.8 Q32 44.1 18.6 41.8Z"
                    fill="#FFFFFF"
                />
                <path
                    d="M23.8 49.8 Q32 44.8 40.2 49.8 Q32 55.2 23.8 49.8Z"
                    fill="url(#srx-tongue)"
                />
                <path
                    d="M11 29.5 C3.5 34.5 1.5 41.5 5.2 44.5 C8.8 47.2 14.5 43.2 14.2 35.5Z"
                    fill="url(#srx-tear)"
                    stroke="#0284C7"
                    strokeWidth="0.7"
                />
                <path
                    d="M6.5 37 Q5.5 40 7.2 41.5"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    opacity="0.72"
                />
                <path
                    d="M53 29.5 C60.5 34.5 62.5 41.5 58.8 44.5 C55.2 47.2 49.5 43.2 49.8 35.5Z"
                    fill="url(#srx-tear)"
                    stroke="#0284C7"
                    strokeWidth="0.7"
                />
                <path
                    d="M57.5 37 Q58.5 40 56.8 41.5"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    opacity="0.72"
                />
            </g>
        </>
    ),
    "😂": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 20.5 Q20 15.5 25.5 18.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M50 20.5 Q44 15.5 38.5 18.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M15.7 28.5 Q21.2 21.0 26.7 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <path
                d="M37.3 28.5 Q42.8 21.0 48.3 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <path
                d="M15.2 36.8 Q32 40.0 48.8 36.8 C48.8 54.3 15.2 54.3 15.2 36.8Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M17.4 37.8 Q32 40.6 46.6 37.8 L45.2 42.1 Q32 44.4 18.8 42.1Z"
                fill="#FFFFFF"
            />
            <path
                d="M23.9 50.1 Q32 45.1 40.1 50.1 Q32 55.5 23.9 50.1Z"
                fill="url(#srx-tongue)"
            />
            <path
                d="M11.5 30.5 C3.5 35.2 1.2 42.5 5.2 45.5 C9.2 48.2 15 43.8 14.5 36.2Z"
                fill="url(#srx-tear)"
                stroke="#0284C7"
                strokeWidth="0.7"
            />
            <path
                d="M6.8 38.2 Q5.8 41.2 7.5 42.6"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.72"
            />
            <path
                d="M52.5 30.5 C60.5 35.2 62.8 42.5 58.8 45.5 C54.8 48.2 49 43.8 49.5 36.2Z"
                fill="url(#srx-tear)"
                stroke="#0284C7"
                strokeWidth="0.7"
            />
            <path
                d="M57.2 38.2 Q58.2 41.2 56.5 42.6"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.72"
            />
        </>
    ),
    "🙂": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <ellipse cx="21.5" cy="26.5" rx="3.2" ry="4.2" fill="#432208" />
            <ellipse cx="42.5" cy="26.5" rx="3.2" ry="4.2" fill="#432208" />
            <circle cx="20.4" cy="25.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="25.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <ellipse
                cx="14.5"
                cy="37"
                rx="6.2"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.45"
            />
            <ellipse
                cx="49.5"
                cy="37"
                rx="6.2"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.45"
            />
            <path
                d="M21 40 Q32 48.5 43 40"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
        </>
    ),
    "😉": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14.5 18.5 Q20.5 15 26 17.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.3"
                strokeLinecap="round"
            />
            <path
                d="M38.5 20.5 Q44 17.5 49.5 20.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.3"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="27.5" rx="3.4" ry="4.6" fill="#432208" />
            <circle cx="20.4" cy="25.8" r="1.4" fill="#FFFFFF" />
            <path
                d="M37.5 28.5 Q43 22 48.5 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="37.5"
                rx="6.5"
                ry="4"
                fill="url(#srx-blush)"
                opacity="0.55"
            />
            <ellipse
                cx="49.5"
                cy="37.5"
                rx="6.5"
                ry="4"
                fill="url(#srx-blush)"
                opacity="0.55"
            />
            <path
                d="M20.5 40 Q32 50 43.5 40"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
        </>
    ),
    "😊": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15.5 28.5 Q21.0 21.0 26.5 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <path
                d="M37.5 28.5 Q43.0 21.0 48.5 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="38.5"
                rx="8.2"
                ry="5.2"
                fill="url(#srx-blush)"
                opacity="0.9"
            />
            <ellipse
                cx="49.5"
                cy="38.5"
                rx="8.2"
                ry="5.2"
                fill="url(#srx-blush)"
                opacity="0.9"
            />
            <path
                d="M21.5 40.5 Q32 49.5 42.5 40.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
        </>
    ),
    "😇": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M16.0 29.5 Q21.5 22.0 27.0 29.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M37.0 29.5 Q42.5 22.0 48.0 29.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="39"
                rx="7"
                ry="4.4"
                fill="url(#srx-blush)"
                opacity="0.7"
            />
            <ellipse
                cx="49.5"
                cy="39"
                rx="7"
                ry="4.4"
                fill="url(#srx-blush)"
                opacity="0.7"
            />
            <path
                d="M22 41.5 Q32 49.5 42 41.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <ellipse
                cx="32"
                cy="8.2"
                rx="19.5"
                ry="5.5"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="4.2"
                opacity="0.92"
            />
            <ellipse
                cx="32"
                cy="7.5"
                rx="19.5"
                ry="5.2"
                fill="none"
                stroke="#BAE6FD"
                strokeWidth="1.6"
            />
        </>
    ),
    "🥰": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15.7 29 Q21.2 21.5 26.7 29"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M37.3 29 Q42.8 21.5 48.3 29"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <ellipse
                cx="15.0"
                cy="39"
                rx="8.2"
                ry="5.2"
                fill="url(#srx-blush)"
                opacity="0.9"
            />
            <ellipse
                cx="49.0"
                cy="39"
                rx="8.2"
                ry="5.2"
                fill="url(#srx-blush)"
                opacity="0.9"
            />
            <path
                d="M22 41 Q32 49.5 42 41"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <g transform="translate(10 15) rotate(-14) scale(1.35)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-red)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
            <g transform="translate(54 14) rotate(15) scale(1.2)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-pink)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
            <g transform="translate(51 49) rotate(10) scale(1.15)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-red)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
        </>
    ),
    "😍": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <g transform="translate(20.5 27) rotate(-8) scale(1.75)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-red)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
            <g transform="translate(43.5 27) rotate(8) scale(1.75)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-red)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
            <ellipse
                cx="14.5"
                cy="38"
                rx="6.5"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.5"
            />
            <ellipse
                cx="49.5"
                cy="38"
                rx="6.5"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.5"
            />
            <path
                d="M16.5 37.5 Q32 40.7 47.5 37.5 C47.5 54.0 16.5 54.0 16.5 37.5Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M18.7 38.5 Q32 41.3 45.3 38.5 L43.9 42.8 Q32 45.1 20.1 42.8Z"
                fill="#FFFFFF"
            />
            <path
                d="M24.6 49.8 Q32 44.8 39.4 49.8 Q32 55.2 24.6 49.8Z"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "🤩": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <polygon
                points="19.5,15.3 23.0,22.4 30.8,22.1 25.2,27.6 27.8,35.0 20.9,31.3 14.7,36.1 16.1,28.4 9.6,24.0 17.4,22.9"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <polygon
                points="44.5,15.3 46.6,22.9 54.4,24.0 47.9,28.4 49.3,36.1 43.1,31.3 36.2,35.0 38.8,27.6 33.2,22.1 41.0,22.4"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <polygon
                points="20.0,21.0 21.7,24.4 25.6,24.4 22.8,27.0 24.1,30.7 20.7,28.9 17.7,31.2 18.3,27.4 15.1,25.3 18.9,24.7"
                fill="#FFFFFF"
                opacity="0.55"
            />
            <polygon
                points="44.0,21.0 45.1,24.7 48.9,25.3 45.7,27.4 46.3,31.2 43.3,28.9 39.9,30.7 41.2,27.0 38.4,24.4 42.3,24.4"
                fill="#FFFFFF"
                opacity="0.55"
            />
            <path
                d="M16.0 38.0 Q32 41.2 48.0 38.0 C48.0 54.5 16.0 54.5 16.0 38.0Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M18.2 39.0 Q32 41.8 45.8 39.0 L44.4 43.3 Q32 45.6 19.6 43.3Z"
                fill="#FFFFFF"
            />
            <path
                d="M24.3 50.3 Q32 45.3 39.7 50.3 Q32 55.7 24.3 50.3Z"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "😘": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <ellipse cx="21" cy="26.5" rx="3.5" ry="4.7" fill="#432208" />
            <circle cx="19.8" cy="24.8" r="1.4" fill="#FFFFFF" />
            <path
                d="M37.5 27.5 Q43 21.5 48.5 27.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="37"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.65"
            />
            <ellipse
                cx="49.5"
                cy="37"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.65"
            />
            <path
                d="M29.5 39.5 C34.5 38.5 36.5 41.8 32 43.2 C36.5 44.5 34.5 48.5 29.5 47.2"
                fill="none"
                stroke="#432208"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <g transform="translate(48.5 45.5) rotate(14) scale(1.55)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-red)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
        </>
    ),
    "😗": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <ellipse cx="21.5" cy="26" rx="3.3" ry="4.3" fill="#432208" />
            <ellipse cx="42.5" cy="26" rx="3.3" ry="4.3" fill="#432208" />
            <circle cx="20.4" cy="24.5" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="24.5" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <ellipse
                cx="14.5"
                cy="37.5"
                rx="6.8"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.55"
            />
            <ellipse
                cx="49.5"
                cy="37.5"
                rx="6.8"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.55"
            />
            <path
                d="M29.5 39.5 C34.5 38.5 36.5 41.8 32 43.2 C36.5 44.5 34.5 48.5 29.5 47.2"
                fill="none"
                stroke="#432208"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </>
    ),
    "😋": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15.7 27.5 Q21.2 20.0 26.7 27.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M37.3 27.5 Q42.8 20.0 48.3 27.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="37"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.65"
            />
            <ellipse
                cx="49.5"
                cy="37"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.65"
            />
            <path
                d="M19 39.5 Q32 49.5 45 39.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M36 44.2 C39 54 49 52.5 47 43.5 C44.5 42 40 42.8 36 44.2Z"
                fill="url(#srx-tongue)"
                stroke="#BE123C"
                strokeWidth="1.2"
            />
            <path
                d="M40.5 44.8 Q43.5 47.5 44.5 49.5"
                fill="none"
                stroke="#FDA4AF"
                strokeWidth="1.3"
                strokeLinecap="round"
            />
        </>
    ),
    "😛": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <ellipse cx="21.5" cy="25.5" rx="3.4" ry="4.5" fill="#432208" />
            <ellipse cx="42.5" cy="25.5" rx="3.4" ry="4.5" fill="#432208" />
            <circle cx="20.4" cy="24.0" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="24.0" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <ellipse
                cx="14.5"
                cy="36.5"
                rx="6.2"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.45"
            />
            <ellipse
                cx="49.5"
                cy="36.5"
                rx="6.2"
                ry="3.8"
                fill="url(#srx-blush)"
                opacity="0.45"
            />
            <path
                d="M17.5 38 Q32 46 46.5 38"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M24.5 41.5 V50.5 C24.5 55.2 27.8 58 32 58 C36.2 58 39.5 55.2 39.5 50.5 V41.5 Z"
                fill="url(#srx-tongue)"
                stroke="#BE123C"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M32 43.5 V53"
                fill="none"
                stroke="#9F1239"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.6"
            />
        </>
    ),
    "😜": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14.5 27.5 Q20.5 21 26.5 27.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <ellipse cx="43" cy="26.5" rx="3.7" ry="4.8" fill="#432208" />
            <circle cx="41.8" cy="24.8" r="1.5" fill="#FFFFFF" />
            <ellipse
                cx="14.5"
                cy="37"
                rx="6.8"
                ry="4"
                fill="url(#srx-blush)"
                opacity="0.55"
            />
            <ellipse
                cx="49.5"
                cy="37"
                rx="6.8"
                ry="4"
                fill="url(#srx-blush)"
                opacity="0.55"
            />
            <path
                d="M17.5 38 Q32 46.5 46.5 38"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M24.5 41.5 V50.5 C24.5 55.2 27.8 58 32 58 C36.2 58 39.5 55.2 39.5 50.5 V41.5 Z"
                fill="url(#srx-tongue)"
                stroke="#BE123C"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M32 43.5 V53"
                fill="none"
                stroke="#9F1239"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.6"
            />
        </>
    ),
    "🤪": (
        <>
            <g transform="rotate(11 32 32)">
                <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
                <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
                <circle
                    cx="32"
                    cy="32"
                    r="27.8"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="1.2"
                    opacity="0.65"
                />
                <ellipse
                    cx="22.5"
                    cy="14"
                    rx="11.5"
                    ry="5.2"
                    fill="#FFFFFF"
                    opacity="0.38"
                    transform="rotate(-22 22.5 14)"
                />
                <ellipse
                    cx="14.5"
                    cy="21"
                    rx="2.6"
                    ry="1.4"
                    fill="#FFFFFF"
                    opacity="0.28"
                    transform="rotate(-35 14.5 21)"
                />
                <circle
                    cx="20.5"
                    cy="26.5"
                    r="7.2"
                    fill="#FFFFFF"
                    stroke="#E2B14B"
                    strokeWidth="1.2"
                />
                <circle cx="21.5" cy="25.5" r="3.2" fill="#432208" />
                <circle cx="20.5" cy="24.3" r="1.1" fill="#FFFFFF" />
                <circle
                    cx="43.5"
                    cy="24"
                    r="5.2"
                    fill="#FFFFFF"
                    stroke="#E2B14B"
                    strokeWidth="1.2"
                />
                <circle cx="42.5" cy="25" r="2.4" fill="#432208" />
                <circle cx="41.8" cy="24" r="0.9" fill="#FFFFFF" />
                <ellipse
                    cx="14.5"
                    cy="37.5"
                    rx="6.2"
                    ry="3.8"
                    fill="url(#srx-blush)"
                    opacity="0.55"
                />
                <ellipse
                    cx="49.5"
                    cy="37.5"
                    rx="6.2"
                    ry="3.8"
                    fill="url(#srx-blush)"
                    opacity="0.55"
                />
                <path
                    d="M17 38.5 Q32 45 47 38.5 C46 47 40 50.5 32 50.5 C24 50.5 18 47 17 38.5Z"
                    fill="url(#srx-mouth)"
                />
                <path
                    d="M27.5 43.5 C27 52.5 31 58.5 36.5 57.5 C41.5 56.5 42.5 51 40.5 43.2Z"
                    fill="url(#srx-tongue)"
                    stroke="#BE123C"
                    strokeWidth="1.2"
                />
                <path
                    d="M34 45.5 L35.5 53.5"
                    fill="none"
                    stroke="#9F1239"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    opacity="0.6"
                />
            </g>
        </>
    ),
    "😎": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M6.5 23 C6.5 20.5 9 19.5 13 19.5 H25.5 C29.5 19.5 30.5 22 30.5 25.5 C30.5 32.5 25.5 36.5 18.5 36.5 C11.5 36.5 7 32 6.5 23Z"
                fill="url(#srx-dark)"
                stroke="#020617"
                strokeWidth="1.4"
            />
            <path
                d="M57.5 23 C57.5 20.5 55 19.5 51 19.5 H38.5 C34.5 19.5 33.5 22 33.5 25.5 C33.5 32.5 38.5 36.5 45.5 36.5 C52.5 36.5 57 32 57.5 23Z"
                fill="url(#srx-dark)"
                stroke="#020617"
                strokeWidth="1.4"
            />
            <path
                d="M29.5 23 Q32 21.5 34.5 23"
                fill="none"
                stroke="#0F172A"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M11 23.5 L18 23.5 M10.5 27.5 L14.5 27.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.45"
            />
            <path
                d="M38 23.5 L45 23.5 M37.5 27.5 L41.5 27.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.45"
            />
            <path
                d="M21 44.5 Q32 52.5 43 44.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
        </>
    ),
    "🤓": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <circle
                cx="20.5"
                cy="27"
                r="9.5"
                fill="#FFFFFF"
                fillOpacity="0.32"
                stroke="#1E293B"
                strokeWidth="2.8"
            />
            <circle
                cx="43.5"
                cy="27"
                r="9.5"
                fill="#FFFFFF"
                fillOpacity="0.32"
                stroke="#1E293B"
                strokeWidth="2.8"
            />
            <path
                d="M30 26.5 H34"
                stroke="#1E293B"
                strokeWidth="2.8"
                strokeLinecap="round"
            />
            <path
                d="M5.5 25 L11 26 M58.5 25 L53 26"
                stroke="#1E293B"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <ellipse cx="20.5" cy="27" rx="2.9" ry="3.8" fill="#432208" />
            <ellipse cx="43.5" cy="27" rx="2.9" ry="3.8" fill="#432208" />
            <circle cx="19.4" cy="25.5" r="1.2" fill="#FFFFFF" opacity="0.92" />
            <circle cx="42.4" cy="25.5" r="1.2" fill="#FFFFFF" opacity="0.92" />
            <path
                d="M20 42.5 Q32 51.5 44 42.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
            <rect
                x="26.5"
                y="45"
                width="5.2"
                height="5.5"
                rx="1.2"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="0.9"
            />
            <rect
                x="32.3"
                y="45"
                width="5.2"
                height="5.5"
                rx="1.2"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="0.9"
            />
        </>
    ),
    "🥳": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M16.0 32.5 Q21.5 25.0 27.0 32.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M37.0 32.5 Q42.5 25.0 48.0 32.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="41"
                rx="6.8"
                ry="4"
                fill="url(#srx-blush)"
                opacity="0.65"
            />
            <ellipse
                cx="49.5"
                cy="41"
                rx="6.8"
                ry="4"
                fill="url(#srx-blush)"
                opacity="0.65"
            />
            <path
                d="M24 44.5 Q30 49.5 34.5 45"
                fill="none"
                stroke="#432208"
                strokeWidth="3"
                strokeLinecap="round"
            />
            <path
                d="M13 21 L26 2.5 L42 18.5 Q27 25.5 13 21Z"
                fill="url(#srx-pink-grad)"
                stroke="#BE185D"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M18 15.5 Q27 19.5 36.5 14"
                fill="none"
                stroke="#FDE047"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <circle cx="26" cy="3" r="4" fill="url(#srx-gold)" />
            <path
                d="M34 45.5 L53 41 L55 48 L35.5 48.5Z"
                fill="#38BDF8"
                stroke="#0284C7"
                strokeWidth="1.1"
                strokeLinejoin="round"
            />
            <path
                d="M40 44.5 L41.5 48 M46 43 L47.5 48"
                stroke="#FFFFFF"
                strokeWidth="1.6"
            />
            <circle cx="54" cy="15" r="2.6" fill="#3B82F6" />
            <circle cx="9" cy="11" r="2.2" fill="#22C55E" />
            <rect
                x="49"
                y="25"
                width="6.5"
                height="3"
                rx="1.3"
                fill="#FACC15"
                transform="rotate(-25 52 26.5)"
            />
            <rect
                x="6"
                y="28"
                width="6"
                height="2.8"
                rx="1.2"
                fill="#FF4D6D"
                transform="rotate(30 9 29.5)"
            />
        </>
    ),
    "🤗": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M16.0 25.5 Q21.5 18.0 27.0 25.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M37.0 25.5 Q42.5 18.0 48.0 25.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="34.5"
                rx="7.5"
                ry="4.5"
                fill="url(#srx-blush)"
                opacity="0.75"
            />
            <ellipse
                cx="49.5"
                cy="34.5"
                rx="7.5"
                ry="4.5"
                fill="url(#srx-blush)"
                opacity="0.75"
            />
            <path
                d="M22.5 36.5 Q32 44.5 41.5 36.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M8 42 C5.5 42 4 45 5.5 49 L9 57 C11 60.5 17 61 21.5 58 C24.5 56 26.5 51.5 25 48 C24 45.8 21.5 46 20 48 L18.5 42 C17.5 39 14.5 39.5 14 42.5 L12.5 40 C11 38 8.5 39.5 8 42Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <path
                d="M56 42 C58.5 42 60 45 58.5 49 L55 57 C53 60.5 47 61 42.5 58 C39.5 56 37.5 51.5 39 48 C40 45.8 42.5 46 44 48 L45.5 42 C46.5 39 49.5 39.5 50 42.5 L51.5 40 C53 38 55.5 39.5 56 42Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
        </>
    ),
    "🤔": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 21.5 Q20.5 20.5 26 22"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M37.5 17.5 Q43.5 12.5 50 17.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="27.5" rx="3.2" ry="4.1" fill="#432208" />
            <ellipse cx="42.5" cy="27.5" rx="3.2" ry="4.1" fill="#432208" />
            <circle cx="20.4" cy="26.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="26.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <path
                d="M23.5 43.5 Q29 41 34 42.5 Q38 43.5 41.5 41.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3"
                strokeLinecap="round"
            />
            <path
                d="M16 49.5 C16 46 20 44.5 23 47 L28.5 51.5 C31.5 47.5 36 47.5 36.5 51.5 C37 55.5 33.5 60.5 26.5 61.5 C20 62 15.5 57.5 16 49.5Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <path
                d="M22 52.5 Q26 55 31 54"
                fill="none"
                stroke="#C97510"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.6"
            />
        </>
    ),
    "🤭": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15.7 25.5 Q21.2 18.0 26.7 25.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M37.3 25.5 Q42.8 18.0 48.3 25.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="34.5"
                rx="7.5"
                ry="4.5"
                fill="url(#srx-blush)"
                opacity="0.8"
            />
            <ellipse
                cx="49.5"
                cy="34.5"
                rx="7.5"
                ry="4.5"
                fill="url(#srx-blush)"
                opacity="0.8"
            />
            <path
                d="M22 45 C22 39 27 36.5 32 36.5 C37 36.5 42 39 42 45 L41 55.5 C40.5 59.5 36.5 61.5 32 61.5 C27.5 61.5 23.5 59.5 23 55.5Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <path
                d="M27.5 38.5 V48 M32 37.5 V48.5 M36.5 38.5 V48"
                fill="none"
                stroke="#C97510"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.6"
            />
        </>
    ),
    "🫡": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <ellipse cx="21.5" cy="27.5" rx="3.2" ry="4.1" fill="#432208" />
            <ellipse cx="42.5" cy="27.5" rx="3.2" ry="4.1" fill="#432208" />
            <circle cx="20.4" cy="26.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="26.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <path
                d="M24 43 Q32 45.5 40 43"
                fill="none"
                stroke="#432208"
                strokeWidth="3"
                strokeLinecap="round"
            />
            <path
                d="M37 14 C37 11.5 40 10.5 43.5 11.5 L57.5 16 C60.5 17 61 20.5 58.5 22.5 L45 27.5 C41.5 28.5 38.5 26.5 39 23.5 L43 20.5 L38.5 18.5 C36.5 17.5 36.5 15.5 37 14Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <path
                d="M43 16 L54 19.5"
                fill="none"
                stroke="#C97510"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.55"
            />
        </>
    ),
    "😏": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 20.5 Q21 16.5 27 20"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M37 18 Q43.5 14 50 18.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M15 27.5 Q21 24 27 27.5 Q21 31.5 15 27.5Z"
                fill="#FFFFFF"
            />
            <path
                d="M37 27.5 Q43 24 49 27.5 Q43 31.5 37 27.5Z"
                fill="#FFFFFF"
            />
            <circle cx="23.5" cy="27.5" r="2.7" fill="#432208" />
            <circle cx="45.5" cy="27.5" r="2.7" fill="#432208" />
            <path
                d="M23 44.5 Q35 46.5 44.5 39.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
        </>
    ),
    "😒": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M13.5 21.5 L26.5 23.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <path
                d="M37.5 23.5 L50.5 21.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <path
                d="M15.5 28.5 H27 C27 32.2 24.5 34.5 21.2 34.5 C18 34.5 15.5 32.2 15.5 28.5Z"
                fill="#FFFFFF"
            />
            <path
                d="M37 28.5 H48.5 C48.5 32.2 46 34.5 42.8 34.5 C39.5 34.5 37 32.2 37 28.5Z"
                fill="#FFFFFF"
            />
            <circle cx="23.5" cy="31" r="2.6" fill="#432208" />
            <circle cx="45" cy="31" r="2.6" fill="#432208" />
            <path
                d="M22.5 45.5 Q32 41 41.5 45.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
        </>
    ),
    "🙄": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <circle
                cx="21"
                cy="26.5"
                r="7.2"
                fill="#FFFFFF"
                stroke="#E2B14B"
                strokeWidth="1.2"
            />
            <circle
                cx="43"
                cy="26.5"
                r="7.2"
                fill="#FFFFFF"
                stroke="#E2B14B"
                strokeWidth="1.2"
            />
            <circle cx="21" cy="22.8" r="3.1" fill="#432208" />
            <circle cx="20" cy="21.8" r="1.1" fill="#FFFFFF" />
            <circle cx="43" cy="22.8" r="3.1" fill="#432208" />
            <circle cx="42" cy="21.8" r="1.1" fill="#FFFFFF" />
            <path
                d="M24 44.5 Q32 42.5 40 44.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
        </>
    ),
    "😬": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <ellipse cx="21.5" cy="25" rx="3.3" ry="4.3" fill="#432208" />
            <ellipse cx="42.5" cy="25" rx="3.3" ry="4.3" fill="#432208" />
            <circle cx="20.4" cy="23.5" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="23.5" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <rect
                x="14.5"
                y="37"
                width="35"
                height="12.5"
                rx="6.2"
                fill="#FFFFFF"
                stroke="#432208"
                strokeWidth="2.2"
            />
            <path
                d="M15.5 43.2 H48.5 M22.5 37.5 V49 M29 37.5 V49 M35 37.5 V49 M41.5 37.5 V49"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1.3"
            />
        </>
    ),
    "😌": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15 20 Q20.5 17 26 20"
                fill="none"
                stroke="#432208"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
            <path
                d="M38 20 Q43.5 17 49 20"
                fill="none"
                stroke="#432208"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
            <path
                d="M15.5 28.5 Q21 34 26.5 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M37.5 28.5 Q43 34 48.5 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="38.5"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.65"
            />
            <ellipse
                cx="49.5"
                cy="38.5"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.65"
            />
            <path
                d="M23.5 43 Q32 49 40.5 43"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
        </>
    ),
    "😔": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 23 Q20.5 21 26 17.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.3"
                strokeLinecap="round"
            />
            <path
                d="M50 23 Q43.5 21 38 17.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.3"
                strokeLinecap="round"
            />
            <path
                d="M15.5 29.5 Q21 34.5 26.5 29.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M37.5 29.5 Q43 34.5 48.5 29.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M24 45.5 Q32 42 40 45.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3"
                strokeLinecap="round"
            />
        </>
    ),
    "😴": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15.5 28.5 Q21 34 26.5 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M37.5 28.5 Q43 34 48.5 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <ellipse
                cx="32"
                cy="44.5"
                rx="4.8"
                ry="5.6"
                fill="url(#srx-mouth)"
            />
            <path
                d="M44 10 H52 L44 18 H52"
                fill="none"
                stroke="#2563EB"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M53 4 H59 L53 10 H59"
                fill="none"
                stroke="#3B82F6"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </>
    ),
    "🤤": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15.5 26.5 Q21 21 26.5 26.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M37.5 26.5 Q43 21 48.5 26.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <ellipse
                cx="14.5"
                cy="35.5"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.7"
            />
            <ellipse
                cx="49.5"
                cy="35.5"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.7"
            />
            <path
                d="M22.5 41.5 Q32 47.5 41.5 41.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
            <path
                d="M36 44.5 C36 53.5 39.5 60 42.5 59.5 C45.5 59 45.5 53 42.5 43.5Z"
                fill="url(#srx-tear)"
                stroke="#0284C7"
                strokeWidth="0.7"
            />
            <path
                d="M40 48 V54"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.72"
            />
        </>
    ),
    "😷": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15 26 Q21 21 26.5 26"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
            <path
                d="M37.5 26 Q43 21 49 26"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
            <path
                d="M7 33 L18 36 M57 33 L46 36 M9 47 L18 48 M55 47 L46 48"
                stroke="#E2E8F0"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <rect
                x="15.5"
                y="34.5"
                width="33"
                height="19"
                rx="6"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1.5"
            />
            <path
                d="M19 40.5 H45 M19 45 H45 M19 49.5 H45"
                stroke="#BAE6FD"
                strokeWidth="1.4"
                strokeLinecap="round"
            />
        </>
    ),
    "🤒": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 22 L25.5 18"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M50 22 L38.5 18"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="28" rx="3.1" ry="4" fill="#432208" />
            <ellipse cx="42.5" cy="28" rx="3.1" ry="4" fill="#432208" />
            <circle cx="20.4" cy="26.5" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="26.5" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <ellipse
                cx="14.5"
                cy="36"
                rx="7.5"
                ry="4.5"
                fill="url(#srx-blush)"
                opacity="0.8"
            />
            <ellipse
                cx="49.5"
                cy="36"
                rx="7.5"
                ry="4.5"
                fill="url(#srx-blush)"
                opacity="0.8"
            />
            <path
                d="M23 44.5 Q32 40.5 41 44.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
            <g transform="rotate(-24 44 46)">
                <rect
                    x="33"
                    y="42.5"
                    width="24"
                    height="5.5"
                    rx="2.7"
                    fill="#FFFFFF"
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                />
                <rect
                    x="35"
                    y="44.2"
                    width="14"
                    height="2.2"
                    rx="1.1"
                    fill="#EF4444"
                />
                <circle cx="53.5" cy="45.2" r="2.2" fill="#EF4444" />
            </g>
        </>
    ),
    "🤯": (
        <>
            <path
                d="M12 24 C4 20 5 10 14 10 C15 3 25 1 32 6 C39 1 49 3 50 10 C59 10 60 20 52 24Z"
                fill="url(#srx-orange)"
                stroke="#C2410C"
                strokeWidth="1.2"
            />
            <path
                d="M18 22 C13 18 16 11 23 12 C26 6 38 6 41 12 C48 11 51 18 46 22Z"
                fill="#FEF08A"
            />
            <g transform="translate(32 40) scale(0.76) translate(-32 -32)">
                <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
                <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
                <circle
                    cx="32"
                    cy="32"
                    r="27.8"
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="1.2"
                    opacity="0.65"
                />
                <ellipse
                    cx="22.5"
                    cy="14"
                    rx="11.5"
                    ry="5.2"
                    fill="#FFFFFF"
                    opacity="0.38"
                    transform="rotate(-22 22.5 14)"
                />
                <ellipse
                    cx="14.5"
                    cy="21"
                    rx="2.6"
                    ry="1.4"
                    fill="#FFFFFF"
                    opacity="0.28"
                    transform="rotate(-35 14.5 21)"
                />
                <circle
                    cx="21"
                    cy="26"
                    r="7.5"
                    fill="#FFFFFF"
                    stroke="#E2B14B"
                    strokeWidth="1.2"
                />
                <circle
                    cx="43"
                    cy="26"
                    r="7.5"
                    fill="#FFFFFF"
                    stroke="#E2B14B"
                    strokeWidth="1.2"
                />
                <circle cx="21" cy="26" r="3" fill="#432208" />
                <circle cx="43" cy="26" r="3" fill="#432208" />
                <ellipse
                    cx="32"
                    cy="45"
                    rx="7.2"
                    ry="8.5"
                    fill="url(#srx-mouth)"
                />
            </g>
        </>
    ),
    "🥵": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-hot)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#B91C1C"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 21 L26 18"
                fill="none"
                stroke="#450A0A"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <path
                d="M50 21 L38 18"
                fill="none"
                stroke="#450A0A"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="27.5" rx="3.2" ry="4" fill="#450A0A" />
            <ellipse cx="42.5" cy="27.5" rx="3.2" ry="4" fill="#450A0A" />
            <circle cx="20.4" cy="26.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="26.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <path
                d="M21 43 Q32 37.5 43 43 Q38 49 32 49 Q26 49 21 43Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M25.5 44.5 V53 C25.5 57.5 28.5 59.5 32 59.5 C35.5 59.5 38.5 57.5 38.5 53 V44.5Z"
                fill="url(#srx-tongue)"
                stroke="#9F1239"
                strokeWidth="1.2"
            />
            <path
                d="M52 12 C55 17 57.5 20.5 57.5 23.5 C57.5 26.5 55 28.5 52 28.5 C49 28.5 46.5 26.5 46.5 23.5 C46.5 20.5 49 17 52 12Z"
                fill="url(#srx-tear)"
                stroke="#0284C7"
                strokeWidth="0.7"
            />
        </>
    ),
    "🥶": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-cold)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#1E40AF"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 21 L26 18"
                fill="none"
                stroke="#1E3A8A"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <path
                d="M50 21 L38 18"
                fill="none"
                stroke="#1E3A8A"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="27.5" rx="3.2" ry="4" fill="#1E3A8A" />
            <ellipse cx="42.5" cy="27.5" rx="3.2" ry="4" fill="#1E3A8A" />
            <circle cx="20.4" cy="26.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="26.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <rect
                x="16"
                y="38.5"
                width="32"
                height="11"
                rx="5.5"
                fill="#FFFFFF"
                stroke="#1E3A8A"
                strokeWidth="2"
            />
            <path
                d="M17 44 H47 M24 39 V49 M32 39 V49 M40 39 V49"
                stroke="#93C5FD"
                strokeWidth="1.3"
            />
            <path
                d="M12 52 L15 61 L19 54 L23 62 L27 56"
                fill="#E0F2FE"
                stroke="#38BDF8"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M41 55 L45 62 L49 54 L53 60 L55 51"
                fill="#E0F2FE"
                stroke="#38BDF8"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
        </>
    ),
    "😱": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-fear)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#B45309"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <ellipse
                cx="21"
                cy="26"
                rx="5.5"
                ry="7.2"
                fill="#FFFFFF"
                stroke="#1E3A8A"
                strokeWidth="1.2"
            />
            <ellipse
                cx="43"
                cy="26"
                rx="5.5"
                ry="7.2"
                fill="#FFFFFF"
                stroke="#1E3A8A"
                strokeWidth="1.2"
            />
            <circle cx="21" cy="27" r="2.2" fill="#432208" />
            <circle cx="43" cy="27" r="2.2" fill="#432208" />
            <ellipse
                cx="32"
                cy="45.5"
                rx="7.2"
                ry="10.5"
                fill="url(#srx-mouth)"
            />
            <path
                d="M8 38 C5 43 6 53 12 57 C16 59 19 55 18 49 L15 39 C13.5 36 9.5 35.5 8 38Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.4"
            />
            <path
                d="M56 38 C59 43 58 53 52 57 C48 59 45 55 46 49 L49 39 C50.5 36 54.5 35.5 56 38Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.4"
            />
        </>
    ),
    "😨": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-fear)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#B45309"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M13 20 Q20 15 26 16.5"
                fill="none"
                stroke="#1E3A8A"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M51 20 Q44 15 38 16.5"
                fill="none"
                stroke="#1E3A8A"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="27.5" rx="3.4" ry="4.5" fill="#432208" />
            <ellipse cx="42.5" cy="27.5" rx="3.4" ry="4.5" fill="#432208" />
            <circle cx="20.4" cy="26.0" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="26.0" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <path
                d="M21 48.5 C21 41.5 26 38.5 32 38.5 C38 38.5 43 41.5 43 48.5 Q32 45 21 48.5Z"
                fill="url(#srx-mouth)"
            />
        </>
    ),
    "😰": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-fear)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#B45309"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M13 21 L25 16.5"
                fill="none"
                stroke="#1E3A8A"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M51 21 L39 16.5"
                fill="none"
                stroke="#1E3A8A"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="28.5" rx="3.3" ry="4.3" fill="#432208" />
            <ellipse cx="42.5" cy="28.5" rx="3.3" ry="4.3" fill="#432208" />
            <circle cx="20.4" cy="27.0" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="27.0" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <path
                d="M22 48 C22 42 26.5 39.5 32 39.5 C37.5 39.5 42 42 42 48 Q32 45.5 22 48Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M52 13 C55 18 57.5 22 57.5 25 C57.5 28 55 30 52 30 C49 30 46.5 28 46.5 25 C46.5 22 49 18 52 13Z"
                fill="url(#srx-tear)"
                stroke="#0284C7"
                strokeWidth="0.7"
            />
            <path
                d="M50.5 21 Q49.5 24 50.5 26"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.72"
            />
        </>
    ),
    "😥": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 22 L26 17.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M50 22 L38 17.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="28.5" rx="3.2" ry="4.2" fill="#432208" />
            <ellipse cx="42.5" cy="28.5" rx="3.2" ry="4.2" fill="#432208" />
            <circle cx="20.4" cy="27.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="27.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <path
                d="M23 46.5 Q32 40 41 46.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M13.5 32.5 C10 38.5 8 42.5 8 45.5 C8 48.8 10.5 51 13.5 51 C16.5 51 19 48.8 19 45.5 C19 42.5 17 38.5 13.5 32.5Z"
                fill="url(#srx-tear)"
                stroke="#0284C7"
                strokeWidth="0.7"
            />
            <path
                d="M11.8 41.5 Q10.8 44.5 12 46.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.72"
            />
        </>
    ),
    "😢": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 22 L26.5 17.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M50 22 L37.5 17.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="28.5" rx="3.3" ry="4.3" fill="#432208" />
            <ellipse cx="42.5" cy="28.5" rx="3.3" ry="4.3" fill="#432208" />
            <circle cx="20.4" cy="27.0" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="27.0" r="1.4" fill="#FFFFFF" opacity="0.92" />
            <path
                d="M22.5 47 Q32 39.5 41.5 47"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M18.5 34.5 C15 40.5 13.2 44.2 13.2 47 C13.2 50 15.6 52.2 18.5 52.2 C21.4 52.2 23.8 50 23.8 47 C23.8 44.2 22 40.5 18.5 34.5Z"
                fill="url(#srx-tear)"
                stroke="#0284C7"
                strokeWidth="0.7"
            />
            <path
                d="M16.8 43 Q15.8 46 17 48"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.72"
            />
        </>
    ),
    "😭": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 20 L25.5 16.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M50 20 L38.5 16.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M14.5 29 H25.5 V55 C22 57.5 18 56 14.5 52.5Z"
                fill="url(#srx-tear)"
                opacity="0.9"
            />
            <path
                d="M38.5 29 H49.5 V52.5 C46 56 42 57.5 38.5 55Z"
                fill="url(#srx-tear)"
                opacity="0.9"
            />
            <path
                d="M18 33 V51 M42 33 V51"
                stroke="#FFFFFF"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.5"
            />
            <path
                d="M14 28.5 Q20 33 26 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M38 28.5 Q44 33 50 28.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M22.5 49.5 C22.5 41.5 27 38 32 38 C37 38 41.5 41.5 41.5 49.5 Q32 52.5 22.5 49.5Z"
                fill="url(#srx-mouth)"
            />
            <path
                d="M26.5 49.5 Q32 45.5 37.5 49.5 Q32 52 26.5 49.5Z"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "😤": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 21 L27 27"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M50 21 L37 27"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M15 31 Q21 26.5 26.5 31"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
            <path
                d="M37.5 31 Q43 26.5 49 31"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
            <path
                d="M24 44.5 Q32 39.5 40 44.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
            <path
                d="M27 38 C21 43 12 45 11 52 C10 57 18 59 23 54 C26 51 26 45 27 38Z"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1.2"
            />
            <path
                d="M37 38 C43 43 52 45 53 52 C54 57 46 59 41 54 C38 51 38 45 37 38Z"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1.2"
            />
        </>
    ),
    "😡": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-angry)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#991B1B"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M13 20.5 L27.5 27"
                fill="none"
                stroke="#450A0A"
                strokeWidth="3.6"
                strokeLinecap="round"
            />
            <path
                d="M51 20.5 L36.5 27"
                fill="none"
                stroke="#450A0A"
                strokeWidth="3.6"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="31" rx="3.1" ry="3.9" fill="#450A0A" />
            <ellipse cx="42.5" cy="31" rx="3.1" ry="3.9" fill="#450A0A" />
            <circle cx="20.4" cy="29.5" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="29.5" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <path
                d="M21 48.5 Q32 40 43 48.5"
                fill="none"
                stroke="#450A0A"
                strokeWidth="3.6"
                strokeLinecap="round"
            />
        </>
    ),
    "🤬": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-angry)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#991B1B"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M13 19.5 L27.5 26"
                fill="none"
                stroke="#450A0A"
                strokeWidth="3.5"
                strokeLinecap="round"
            />
            <path
                d="M51 19.5 L36.5 26"
                fill="none"
                stroke="#450A0A"
                strokeWidth="3.5"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="29.5" rx="3" ry="3.8" fill="#450A0A" />
            <ellipse cx="42.5" cy="29.5" rx="3" ry="3.8" fill="#450A0A" />
            <circle cx="20.4" cy="28.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="28.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <rect
                x="13"
                y="39"
                width="38"
                height="13"
                rx="3.5"
                fill="#1E293B"
                stroke="#0F172A"
                strokeWidth="1.4"
            />
            <text
                x="32"
                y="49"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="10.5"
                fontWeight="800"
                fontFamily="system-ui,sans-serif"
            >
                #@%!
            </text>
        </>
    ),
    "😈": (
        <>
            <path
                d="M13 18 C7 13 6 6 9 4 C13 8 18 11 22 12Z"
                fill="url(#srx-devil)"
                stroke="#4C1D95"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M51 18 C57 13 58 6 55 4 C51 8 46 11 42 12Z"
                fill="url(#srx-devil)"
                stroke="#4C1D95"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-devil)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#5B21B6"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 21.5 L27 26.5"
                fill="none"
                stroke="#2E1065"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <path
                d="M50 21.5 L37 26.5"
                fill="none"
                stroke="#2E1065"
                strokeWidth="3.3"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="30.5" rx="3.1" ry="3.9" fill="#2E1065" />
            <ellipse cx="42.5" cy="30.5" rx="3.1" ry="3.9" fill="#2E1065" />
            <circle cx="20.4" cy="29.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="29.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <path
                d="M20 42.5 Q32 51.5 44 42.5"
                fill="none"
                stroke="#2E1065"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
        </>
    ),
    "💀": (
        <>
            <path
                d="M32 6 C16 6 9 17 9 29 C9 37 13 42.5 18 45.5 V54 C18 57 20.5 58.5 23.5 58.5 H40.5 C43.5 58.5 46 57 46 54 V45.5 C51 42.5 55 37 55 29 C55 17 48 6 32 6Z"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            <ellipse
                cx="22"
                cy="15"
                rx="9"
                ry="4"
                fill="#FFFFFF"
                opacity="0.65"
                transform="rotate(-18 22 15)"
            />
            <ellipse cx="21.5" cy="31" rx="6.5" ry="7.5" fill="#1E293B" />
            <ellipse cx="42.5" cy="31" rx="6.5" ry="7.5" fill="#1E293B" />
            <path
                d="M32 37.5 L28.5 44 H35.5 Z"
                fill="#1E293B"
                stroke="#1E293B"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M25 49.5 V57.5 M32 49.5 V57.5 M39 49.5 V57.5"
                stroke="#64748B"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
        </>
    ),
    "🤡": (
        <>
            <circle cx="9.5" cy="21" r="7" fill="#EF4444" />
            <circle cx="7" cy="27" r="6" fill="#DC2626" />
            <circle cx="54.5" cy="21" r="7" fill="#EF4444" />
            <circle cx="57" cy="27" r="6" fill="#DC2626" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-pale)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M16 19 Q21 15 26 19"
                fill="none"
                stroke="#3B82F6"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M38 19 Q43 15 48 19"
                fill="none"
                stroke="#3B82F6"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="26.5" rx="3" ry="4" fill="#1E293B" />
            <ellipse cx="42.5" cy="26.5" rx="3" ry="4" fill="#1E293B" />
            <circle cx="20.4" cy="25.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="25.0" r="1.3" fill="#FFFFFF" opacity="0.92" />
            <ellipse
                cx="14.5"
                cy="36.5"
                rx="7"
                ry="4.5"
                fill="url(#srx-blush)"
                opacity="0.75"
            />
            <ellipse
                cx="49.5"
                cy="36.5"
                rx="7"
                ry="4.5"
                fill="url(#srx-blush)"
                opacity="0.75"
            />
            <circle cx="32" cy="34.5" r="5.5" fill="url(#srx-h-red)" />
            <circle cx="30.2" cy="32.5" r="1.6" fill="#FFFFFF" opacity="0.65" />
            <path
                d="M18.5 43 Q32 54.5 45.5 43"
                fill="none"
                stroke="#DC2626"
                strokeWidth="4.2"
                strokeLinecap="round"
            />
        </>
    ),
    "🥺": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M13.5 19.5 L25.5 15.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M50.5 19.5 L38.5 15.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <circle cx="20.5" cy="29.5" r="8.2" fill="#432208" />
            <circle cx="43.5" cy="29.5" r="8.2" fill="#432208" />
            <circle cx="17.8" cy="26.2" r="3.3" fill="#FFFFFF" />
            <circle cx="23.2" cy="32.5" r="1.6" fill="#FFFFFF" opacity="0.85" />
            <circle cx="40.8" cy="26.2" r="3.3" fill="#FFFFFF" />
            <circle cx="46.2" cy="32.5" r="1.6" fill="#FFFFFF" opacity="0.85" />
            <ellipse
                cx="14.5"
                cy="40.5"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.7"
            />
            <ellipse
                cx="49.5"
                cy="40.5"
                rx="7"
                ry="4.2"
                fill="url(#srx-blush)"
                opacity="0.7"
            />
            <path
                d="M26.5 46.5 Q32 42 37.5 46.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3"
                strokeLinecap="round"
            />
        </>
    ),
    "😳": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 16.5 Q20.5 12.5 26 15.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.3"
                strokeLinecap="round"
            />
            <path
                d="M50 16.5 Q43.5 12.5 38 15.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.3"
                strokeLinecap="round"
            />
            <circle
                cx="20.5"
                cy="27.5"
                r="7.5"
                fill="#FFFFFF"
                stroke="#E2B14B"
                strokeWidth="1.2"
            />
            <circle
                cx="43.5"
                cy="27.5"
                r="7.5"
                fill="#FFFFFF"
                stroke="#E2B14B"
                strokeWidth="1.2"
            />
            <circle cx="20.5" cy="27.5" r="3.1" fill="#432208" />
            <circle cx="19.5" cy="26.3" r="1.1" fill="#FFFFFF" />
            <circle cx="43.5" cy="27.5" r="3.1" fill="#432208" />
            <circle cx="42.5" cy="26.3" r="1.1" fill="#FFFFFF" />
            <ellipse
                cx="15.0"
                cy="38.5"
                rx="9"
                ry="5.5"
                fill="url(#srx-blush)"
                opacity="0.95"
            />
            <ellipse
                cx="49.0"
                cy="38.5"
                rx="9"
                ry="5.5"
                fill="url(#srx-blush)"
                opacity="0.95"
            />
            <path
                d="M27 46 H37"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
        </>
    ),
    "😮": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14.5 17.5 Q20.5 13 26.5 16.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <path
                d="M49.5 17.5 Q43.5 13 37.5 16.5"
                fill="none"
                stroke="#432208"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
            <ellipse cx="21.5" cy="26.5" rx="3.6" ry="4.7" fill="#432208" />
            <ellipse cx="42.5" cy="26.5" rx="3.6" ry="4.7" fill="#432208" />
            <circle cx="20.4" cy="25.0" r="1.5" fill="#FFFFFF" opacity="0.92" />
            <circle cx="41.4" cy="25.0" r="1.5" fill="#FFFFFF" opacity="0.92" />
            <ellipse cx="32" cy="45" rx="6.2" ry="8.2" fill="url(#srx-mouth)" />
            <ellipse
                cx="32"
                cy="49.8"
                rx="3.8"
                ry="2.6"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "😲": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M13 15 Q20 9.5 27 14"
                fill="none"
                stroke="#432208"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <path
                d="M51 15 Q44 9.5 37 14"
                fill="none"
                stroke="#432208"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <circle
                cx="20.5"
                cy="26.5"
                r="7.5"
                fill="#FFFFFF"
                stroke="#E2B14B"
                strokeWidth="1.2"
            />
            <circle
                cx="43.5"
                cy="26.5"
                r="7.5"
                fill="#FFFFFF"
                stroke="#E2B14B"
                strokeWidth="1.2"
            />
            <circle cx="20.5" cy="26.5" r="3.4" fill="#432208" />
            <circle cx="19.4" cy="25.2" r="1.2" fill="#FFFFFF" />
            <circle cx="43.5" cy="26.5" r="3.4" fill="#432208" />
            <circle cx="42.4" cy="25.2" r="1.2" fill="#FFFFFF" />
            <ellipse cx="32" cy="46" rx="7.2" ry="9.2" fill="url(#srx-mouth)" />
            <path
                d="M27.5 39.2 Q32 41 36.5 39.2 L36 42.2 Q32 43.2 28 42.2Z"
                fill="#FFFFFF"
            />
            <ellipse
                cx="32"
                cy="51.2"
                rx="4.2"
                ry="2.8"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "🫠": (
        <>
            <path
                d="M32 6 C16.5 6 5 17 5 31.5 C5 41 11 47.5 11 52 C11 56 4 57 4 59.5 C4 62 15 62.5 32 62.5 C49 62.5 60 62 60 59 C60 56 52 55 52 50 C52 45 59 40 59 31.5 C59 17 47.5 6 32 6Z"
                fill="url(#srx-face)"
                stroke="#D97706"
                strokeWidth="1.2"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11"
                ry="4.8"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-20 22.5 14)"
            />
            <ellipse cx="21" cy="26.5" rx="3.2" ry="4.4" fill="#432208" />
            <circle cx="20" cy="24.8" r="1.3" fill="#FFFFFF" />
            <ellipse cx="43" cy="31.5" rx="3.2" ry="4.4" fill="#432208" />
            <circle cx="42" cy="29.8" r="1.3" fill="#FFFFFF" />
            <path
                d="M20 40.5 Q31 48 44 45"
                fill="none"
                stroke="#432208"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
        </>
    ),
    "🥹": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M14 19.5 L25.5 16"
                fill="none"
                stroke="#432208"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M50 19.5 L38.5 16"
                fill="none"
                stroke="#432208"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <circle cx="20.5" cy="28.5" r="7.5" fill="#432208" />
            <circle cx="43.5" cy="28.5" r="7.5" fill="#432208" />
            <path
                d="M14 31.5 Q20.5 37 27 31.5 Q20.5 34.5 14 31.5Z"
                fill="#BAE6FD"
                opacity="0.9"
            />
            <path
                d="M37 31.5 Q43.5 37 50 31.5 Q43.5 34.5 37 31.5Z"
                fill="#BAE6FD"
                opacity="0.9"
            />
            <circle cx="18" cy="25.5" r="3" fill="#FFFFFF" />
            <circle cx="41" cy="25.5" r="3" fill="#FFFFFF" />
            <ellipse
                cx="14.5"
                cy="40"
                rx="7.2"
                ry="4.4"
                fill="url(#srx-blush)"
                opacity="0.75"
            />
            <ellipse
                cx="49.5"
                cy="40"
                rx="7.2"
                ry="4.4"
                fill="url(#srx-blush)"
                opacity="0.75"
            />
            <path
                d="M24 44.5 Q32 49.5 40 44.5"
                fill="none"
                stroke="#432208"
                strokeWidth="3.1"
                strokeLinecap="round"
            />
        </>
    ),
    "😵": (
        <>
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face)" />
            <circle cx="32" cy="32" r="28.5" fill="url(#srx-face-rim)" />
            <circle
                cx="32"
                cy="32"
                r="27.8"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.2"
                opacity="0.65"
            />
            <ellipse
                cx="22.5"
                cy="14"
                rx="11.5"
                ry="5.2"
                fill="#FFFFFF"
                opacity="0.38"
                transform="rotate(-22 22.5 14)"
            />
            <ellipse
                cx="14.5"
                cy="21"
                rx="2.6"
                ry="1.4"
                fill="#FFFFFF"
                opacity="0.28"
                transform="rotate(-35 14.5 21)"
            />
            <path
                d="M15.5 21.5 L26 32 M26 21.5 L15.5 32"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <path
                d="M38 21.5 L48.5 32 M48.5 21.5 L38 32"
                fill="none"
                stroke="#432208"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <ellipse cx="32" cy="46" rx="6.5" ry="7.8" fill="url(#srx-mouth)" />
            <ellipse
                cx="32"
                cy="50.5"
                rx="3.8"
                ry="2.4"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "👍": (
        <>
            <rect
                x="5"
                y="29"
                width="12.5"
                height="27"
                rx="4.2"
                fill="url(#srx-sleeve-b)"
                stroke="#1E40AF"
                strokeWidth="1.2"
            />
            <circle cx="11.5" cy="50" r="1.8" fill="#BFDBFE" />
            <path
                d="M18 31 C22 25 27 17 29.5 11.5 C31.5 7 37 6.5 39.5 10.5 C41.5 13.5 39.5 19.5 37.5 24.5 H51.5 C55.5 24.5 58 27 58 30.2 C58 32.5 56.5 34.5 54.5 35.2 C56.8 36.2 58 38.2 57.5 40.8 C57 43 55.2 44.5 53 45 C55 46 56 48 55.2 50.5 C54.5 52.8 52.5 54 50 54.2 C51 56.8 49 58.5 45.5 58.5 H25 C20 58.5 18 55.5 18 50.5Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M41 35.2 H53.5 M40 45 H52 M39 54.2 H49.5"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.65"
            />
            <path
                d="M29 19 Q32 12 36 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.55"
            />
        </>
    ),
    "👎": (
        <>
            <g transform="translate(0 64) scale(1 -1)">
                <rect
                    x="5"
                    y="29"
                    width="12.5"
                    height="27"
                    rx="4.2"
                    fill="url(#srx-sleeve-b)"
                    stroke="#1E40AF"
                    strokeWidth="1.2"
                />
                <circle cx="11.5" cy="50" r="1.8" fill="#BFDBFE" />
                <path
                    d="M18 31 C22 25 27 17 29.5 11.5 C31.5 7 37 6.5 39.5 10.5 C41.5 13.5 39.5 19.5 37.5 24.5 H51.5 C55.5 24.5 58 27 58 30.2 C58 32.5 56.5 34.5 54.5 35.2 C56.8 36.2 58 38.2 57.5 40.8 C57 43 55.2 44.5 53 45 C55 46 56 48 55.2 50.5 C54.5 52.8 52.5 54 50 54.2 C51 56.8 49 58.5 45.5 58.5 H25 C20 58.5 18 55.5 18 50.5Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
                <path
                    d="M41 35.2 H53.5 M40 45 H52 M39 54.2 H49.5"
                    fill="none"
                    stroke="#B5620A"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    opacity="0.65"
                />
                <path
                    d="M29 19 Q32 12 36 12.5"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    opacity="0.55"
                />
            </g>
        </>
    ),
    "👏": (
        <>
            <path
                d="M26 5 L28 11 M16 10 L21 15 M38 6 L37 12"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.8"
                strokeLinecap="round"
            />
            <g transform="rotate(-18 28 48)">
                <path
                    d="M15 24 C15 19 20 18 21.5 22 L24 14 C25.5 10.5 30.5 12 29.5 16 L28.5 22 L32 15.5 C34 12.5 38.5 14.5 36.5 18.5 L33 26.5 C37 24.5 40.5 27.5 38 32 L31 46 C28 52 20 53 15 48 C10.5 43.5 11.5 34 15 24Z"
                    fill="url(#srx-skin-d)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
            </g>
            <g transform="rotate(14 38 48)">
                <path
                    d="M26 24 C26 19 31 18 32.5 22 L35 14 C36.5 10.5 41.5 12 40.5 16 L39.5 22 L43 15.5 C45 12.5 49.5 14.5 47.5 18.5 L44 26.5 C48 24.5 51.5 27.5 49 32 L42 46 C39 52 31 53 26 48 C21.5 43.5 22.5 34 26 24Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
                <path
                    d="M34 26 L38 18"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.5"
                />
            </g>
        </>
    ),
    "🙌": (
        <>
            <path
                d="M32 5 V12 M23 8 L26 13 M41 8 L38 13"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.8"
                strokeLinecap="round"
            />
            <g transform="rotate(-10 17 48)">
                <path
                    d="M6 25 C6 22 10 21.5 10.5 24.5 L11.5 18 C12 14.5 16.5 14.5 16.5 18 L17 24 L18.5 17 C19.5 13.8 24 14.5 23.5 18.2 L23 26 L26 22 C28.5 19.5 31.5 22 29.5 26 L26.5 39 C25.5 46 21 51 15 51 C9 51 5.5 46 5.5 38 Z"
                    fill="url(#srx-skin-d)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
            </g>
            <g transform="rotate(10 47 48)">
                <path
                    d="M58 25 C58 22 54 21.5 53.5 24.5 L52.5 18 C52 14.5 47.5 14.5 47.5 18 L47 24 L45.5 17 C44.5 13.8 40 14.5 40.5 18.2 L41 26 L38 22 C35.5 19.5 32.5 22 34.5 26 L37.5 39 C38.5 46 43 51 49 51 C55 51 58.5 46 58.5 38 Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
            </g>
        </>
    ),
    "🤝": (
        <>
            <rect
                x="2"
                y="21"
                width="12"
                height="23"
                rx="3.5"
                fill="url(#srx-sleeve-b)"
                stroke="#1E40AF"
                strokeWidth="1.2"
            />
            <rect
                x="50"
                y="21"
                width="12"
                height="23"
                rx="3.5"
                fill="url(#srx-sleeve-d)"
                stroke="#1E293B"
                strokeWidth="1.2"
            />
            <path
                d="M14 25 L26 20 C31 18.5 36 20 40 23 L50 25 V42 L40 50 C34.5 54 27.5 54 22 50 L14 43 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M22 28 C28 24 35 25.5 40 30 M24 46 C26.5 49.5 31 49 32 45.5 C34.5 49 39 48.5 40 44.5"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.6"
                strokeLinecap="round"
            />
            <path
                d="M21 26 Q28 22 35 23.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    ),
    "🙏": (
        <>
            <path
                d="M14 52 H50 L48 61 H16 Z"
                fill="url(#srx-sleeve-b)"
                stroke="#1E40AF"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M32 6 C27.5 6 25 10.5 23.5 16 L15.5 42 C13.5 49.5 18 54 25 54 H32 Z"
                fill="url(#srx-skin-d)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M32 6 C36.5 6 39 10.5 40.5 16 L48.5 42 C50.5 49.5 46 54 39 54 H32 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path d="M32 7 V54" stroke="#C97510" strokeWidth="1.6" />
            <path
                d="M32 18 L26 22 M32 27 L24.5 32 M32 18 L38 22 M32 27 L39.5 32"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.6"
            />
            <path
                d="M37 14 L42 30"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.45"
            />
        </>
    ),
    "💪": (
        <>
            <path
                d="M18 11 C13 11 9.5 14.5 9.5 19.5 C9.5 23 11.5 25.5 14 26.5 L12 45 C11.5 53.5 17 58 25.5 58 H47 C54 58 58.5 53.5 58.5 46.5 C58.5 39.5 53 33 45 33 C39.5 33 35.5 35.5 33 38.5 L26 38.5 L27.5 24 C30.5 22.5 31.5 19 30.5 15.5 C29.5 12 24.5 11 18 11Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M15 15.5 V21 M20 14.5 V20.5 M25 15.5 V20.5"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.6"
            />
            <path
                d="M31 39.5 C36 33.5 46.5 33.5 51.5 40.5"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.65"
            />
            <path
                d="M36 36.5 Q43 34 49 37.5 M16 32 L15 47"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.3"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    ),
    "👌": (
        <>
            <path
                d="M31 9 C31 5.8 37 5.8 37 9 V27 C39.5 20 43 13 45 12 C48 11 51 14 49 18 L43 30 C47 24 51 21 53.5 23 C56 25 55 29 52 33 L46.5 44 C43.5 53.5 36.5 58.5 27.5 58.5 C17.5 58.5 11 51.5 11 41.5 C11 33 16 26.5 24 25.5 C27 25 29.5 26 31 27.5 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <circle
                cx="23.5"
                cy="39"
                r="6.8"
                fill="#FFFFFF"
                fillOpacity="0.92"
                stroke="#C97510"
                strokeWidth="1.6"
            />
            <path
                d="M33.5 11 V22"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.9"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    ),
    "🤌": (
        <>
            <path
                d="M26 11 C28 7.5 34 7.5 36 11 L44 27 C49 34 49 46 43 53 C38.5 58 25.5 58 21 53 C15 46 15 34 20 27 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M27 14 L25 32 M32 12 V34 M37 14 L39 32"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.6"
            />
            <path
                d="M23 32 Q22 42 25 48"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.45"
            />
        </>
    ),
    "✌": (
        <>
            <g transform="rotate(-11 26 35)">
                <path
                    d="M21 6.5 C21 3.5 28.5 3.5 28.5 6.5 V35 H21 Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
            </g>
            <g transform="rotate(11 38 35)">
                <path
                    d="M35.5 6.5 C35.5 3.5 43 3.5 43 6.5 V35 H35.5 Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
            </g>
            <path
                d="M16.5 37 C16.5 32.5 21 31 25 31 H44 C48.5 31 51.5 34.5 51.5 39.5 V46.5 C51.5 55 44.5 59.5 35.5 59.5 H28.5 C19.5 59.5 14 54.5 14 46 C14 41.5 15 39 16.5 37Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M13 42.5 C10 38.5 14.5 34.5 19.5 36.5 L26 40.5 C29 42.5 28.5 47.5 24.5 48.5 L16 46.5 C14.5 46 13.5 44 13 42.5Z"
                fill="url(#srx-skin-d)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M36 33 V42 M43 34 V42"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.6"
            />
        </>
    ),
    "🤞": (
        <>
            <g transform="rotate(13 28 38)">
                <path
                    d="M23 6.5 C23 3.5 30.5 3.5 30.5 6.5 V38 H23 Z"
                    fill="url(#srx-skin-d)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
            </g>
            <g transform="rotate(-13 36 38)">
                <path
                    d="M33.5 6.5 C33.5 3.5 41 3.5 41 6.5 V38 H33.5 Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
            </g>
            <path
                d="M17 39 C17 34.5 21.5 33 25.5 33 H44 C48.5 33 51.5 36.5 51.5 41 V47 C51.5 55 44.5 59.5 35.5 59.5 H28.5 C19.5 59.5 14.5 54.5 14.5 46.5Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M14 43.5 C11 39.5 15.5 36 20 38 L26 41.5 C29 43.5 28.5 48 24.5 49 L16.5 47Z"
                fill="url(#srx-skin-d)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </>
    ),
    "🤟": (
        <>
            <path
                d="M18 11 C18 7.5 24.5 7.5 24.5 11 V30 C27.5 29 31 30 31.5 33 C34.5 31.5 38.5 32.5 39 35.5 L42 15 C42.5 11.5 48.5 12 48 16 L45.5 36 L50 37 C54 38 55 42.5 52 46 L46 53 C42.5 57.5 36.5 59.5 29.5 59.5 H25 C17.5 59.5 13 54 13 46.5 V41 L6.5 36.5 C3.5 34.5 5.5 29.5 9.5 30.5 L18 33.5 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M25 34.5 Q32 39 39 36.5"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.65"
            />
        </>
    ),
    "🤘": (
        <>
            <path
                d="M17 10 C17 6.5 23.5 6.5 23.5 10 V31 C26.5 29.5 30.5 30.5 31 33.5 C34 32 38 33 38.5 36 L41 13 C41.5 9.5 47.5 10 47 14 L45 38 V46 C45 54.5 39 59.5 30.5 59.5 H26 C18 59.5 14 54 14 46 V34 C14 31.5 15.5 30 17 30 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M19 39 C22 36 33 36.5 35.5 40.5 C37 43 35 46.5 31 46.5 H22 C18.5 46.5 17 41.5 19 39Z"
                fill="url(#srx-skin-d)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </>
    ),
    "🤙": (
        <>
            <path
                d="M11 22 C7.5 19.5 11 14 15.5 16 L27 22.5 C31 20 37 21 40 25.5 C43.5 27.5 45 32.5 43.5 37 L54.5 43.5 C58 45.5 55.5 51 51 49.5 L40 45.5 C35 50 27 50.5 21.5 46 C16 41.5 15.5 33.5 19 28.5 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M27 28 C30 26 35 28 36 32 M25 34 C28 32.5 33 34 34 38"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.6"
            />
        </>
    ),
    "👋": (
        <>
            <path
                d="M9 19 C7 14 9 9 13 7 M4 24 C2 19 3 13 6 9"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <g transform="rotate(14 34 40)">
                <path
                    d="M18 28 L16 14 C15.5 10.5 21 10 21.5 13.5 L24 26 L25 9.5 C25 6 31 6 31 9.5 L31.5 25 L35 10.5 C35.8 7 41.5 8 40.5 11.8 L38.5 26.5 L44 16 C45.8 12.8 50.8 15 49 18.8 L43 35 C45 34 49 35 49 38.5 C49 43 44 49.5 38 53 C32 56.5 24 56 19.5 51 C15.5 46.5 15.5 38 18 28Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
            </g>
        </>
    ),
    "🫶": (
        <>
            <path
                d="M32 54 C14 45 6 34.5 7 23 C8 13.5 17 9 25 14.5 C28.5 17 31 20.5 32 23.5 C33 20.5 35.5 17 39 14.5 C47 9 56 13.5 57 23 C58 34.5 50 45 32 54Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M13 22 Q16 16 22 17 M16 30 Q18 24 24 24 M51 22 Q48 16 42 17 M48 30 Q46 24 40 24"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.6"
            />
            <g transform="translate(32 33) scale(2.05)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-red)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
        </>
    ),
    "🫰": (
        <>
            <g transform="translate(34 14) rotate(8) scale(1.55)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-red)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
            <path
                d="M20 34 C19 29 24 26 27 29 L33 22 C35.5 19.5 40 21.5 38.5 25.5 L34 34 C39 33 44.5 34.5 46 39 C47.5 43.5 46.5 51.5 41.5 56 C36.5 60 26.5 60 21.5 55.5 C17 51.5 16.5 43 20 34Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M22 36 L34 27 C37 25 40.5 28 38.5 31.5 L28 40.5 C25 42.5 20.5 39 22 36Z"
                fill="url(#srx-skin-d)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </>
    ),
    "☝": (
        <>
            <path
                d="M27 8 C27 5 33 5 33 8 V28 C36 26.5 40 27.5 40.5 31 C43.5 30 47 31.5 47 35 C49.5 34.5 52 36.5 52 40 V46 C52 54.5 45.5 59.5 36.5 59.5 H28.5 C20 59.5 14.5 54 14.5 45.5 V37 C14.5 33 17.5 30.5 21 31.5 V26 C21 23 24 21.5 27 23 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M33 28 V36 M40.5 31 V37.5 M47 35 V40"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.6"
            />
            <path
                d="M29.2 11 V22"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    ),
    "👆": (
        <>
            <path
                d="M27 8 C27 5 33 5 33 8 V28 C36 26.5 40 27.5 40.5 31 C43.5 30 47 31.5 47 35 C49.5 34.5 52 36.5 52 40 V46 C52 54.5 45.5 59.5 36.5 59.5 H28.5 C20 59.5 14.5 54 14.5 45.5 V37 C14.5 33 17.5 30.5 21 31.5 V26 C21 23 24 21.5 27 23 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M33 28 V36 M40.5 31 V37.5 M47 35 V40"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.6"
            />
            <path
                d="M29.2 11 V22"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.5"
            />
            <path
                d="M22 44 Q32 41 42 44"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    ),
    "👇": (
        <>
            <g transform="rotate(180 32 32)">
                <path
                    d="M27 8 C27 5 33 5 33 8 V28 C36 26.5 40 27.5 40.5 31 C43.5 30 47 31.5 47 35 C49.5 34.5 52 36.5 52 40 V46 C52 54.5 45.5 59.5 36.5 59.5 H28.5 C20 59.5 14.5 54 14.5 45.5 V37 C14.5 33 17.5 30.5 21 31.5 V26 C21 23 24 21.5 27 23 Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
                <path
                    d="M33 28 V36 M40.5 31 V37.5 M47 35 V40"
                    fill="none"
                    stroke="#B5620A"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    opacity="0.6"
                />
                <path
                    d="M29.2 11 V22"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.5"
                />
            </g>
        </>
    ),
    "👈": (
        <>
            <g transform="rotate(-90 32 32)">
                <path
                    d="M27 8 C27 5 33 5 33 8 V28 C36 26.5 40 27.5 40.5 31 C43.5 30 47 31.5 47 35 C49.5 34.5 52 36.5 52 40 V46 C52 54.5 45.5 59.5 36.5 59.5 H28.5 C20 59.5 14.5 54 14.5 45.5 V37 C14.5 33 17.5 30.5 21 31.5 V26 C21 23 24 21.5 27 23 Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
                <path
                    d="M33 28 V36 M40.5 31 V37.5 M47 35 V40"
                    fill="none"
                    stroke="#B5620A"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    opacity="0.6"
                />
                <path
                    d="M29.2 11 V22"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.5"
                />
            </g>
        </>
    ),
    "👉": (
        <>
            <g transform="rotate(90 32 32)">
                <path
                    d="M27 8 C27 5 33 5 33 8 V28 C36 26.5 40 27.5 40.5 31 C43.5 30 47 31.5 47 35 C49.5 34.5 52 36.5 52 40 V46 C52 54.5 45.5 59.5 36.5 59.5 H28.5 C20 59.5 14.5 54 14.5 45.5 V37 C14.5 33 17.5 30.5 21 31.5 V26 C21 23 24 21.5 27 23 Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
                <path
                    d="M33 28 V36 M40.5 31 V37.5 M47 35 V40"
                    fill="none"
                    stroke="#B5620A"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    opacity="0.6"
                />
                <path
                    d="M29.2 11 V22"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.5"
                />
            </g>
        </>
    ),
    "✊": (
        <>
            <path
                d="M15 24 C15 17.5 21 15.5 24 18 C25.5 15 31.5 15 33.5 18 C35.5 15.5 41.5 16 43 19.5 C46 18.5 50.5 21 50.5 26 V42 C50.5 52 43.5 58 32.5 58 C21.5 58 14 51.5 14 41.5 V26 C14 25 14.5 24.5 15 24Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M15 34 C15 30 19.5 28 24 29 L36 31 C40 31.8 40.5 37.5 36.5 39 L22 40.5 C17.5 41 15 37.5 15 34Z"
                fill="url(#srx-skin-d)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M24 19 V29 M33.5 18.5 V29.5 M43 20 V31"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.6"
            />
        </>
    ),
    "👊": (
        <>
            <path
                d="M13 24 C13 17.5 19.5 16 23 18.5 C25 15.5 31.5 15.5 33.5 18.5 C36 16 42.5 16.5 44 20 C47.5 19 52 22 52 27.5 V39 C52 48.5 44 55 32.5 55 C20.5 55 12 48 12 38.5 V26.5Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M23 19 V36 M33.5 18.5 V36.5 M44 20 V36"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.65"
            />
            <path
                d="M16 41 C18 36.5 26 35.5 33 37.5 C38 39 38.5 45.5 33 47 C26 49 14.5 46.5 16 41Z"
                fill="url(#srx-skin-d)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </>
    ),
    "🤛": (
        <>
            <rect
                x="50"
                y="21"
                width="10"
                height="23"
                rx="3.2"
                fill="url(#srx-sleeve-b)"
                stroke="#1E40AF"
                strokeWidth="1.2"
            />
            <path
                d="M16 17 H42 C47 17 50 20.5 50 25.5 V40.5 C50 45.5 46 49 41 49 H19 C12.5 49 9 44.5 9 38 V24.5 C9 19.5 12 17 16 17Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M11 26.5 H26 M10.5 34.5 H26 M12 42 H25"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.65"
            />
        </>
    ),
    "🤜": (
        <>
            <g transform="translate(64 0) scale(-1 1)">
                <rect
                    x="50"
                    y="21"
                    width="10"
                    height="23"
                    rx="3.2"
                    fill="url(#srx-sleeve-b)"
                    stroke="#1E40AF"
                    strokeWidth="1.2"
                />
                <path
                    d="M16 17 H42 C47 17 50 20.5 50 25.5 V40.5 C50 45.5 46 49 41 49 H19 C12.5 49 9 44.5 9 38 V24.5 C9 19.5 12 17 16 17Z"
                    fill="url(#srx-skin)"
                    stroke="#C97510"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />
                <path
                    d="M11 26.5 H26 M10.5 34.5 H26 M12 42 H25"
                    fill="none"
                    stroke="#B5620A"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
        </>
    ),
    "🖐": (
        <>
            <path
                d="M18 35 L11 19 C9.5 15.8 14.5 13.8 16 17 L23 30 L21.5 10.5 C21.2 7 26.8 6.5 27.2 10 L29.5 28 L33 8.5 C33.5 5 39 5.5 38.5 9.2 L36.5 28.5 L44.5 14 C46.2 10.8 51.2 13 49.5 16.5 L42.5 33 L51.5 29 C55 27.5 57.5 31.5 54.5 34.5 L45 45 C42 54.5 36.5 58.5 29 58.5 C20.5 58.5 15 52.5 15 43.5 C15 39.5 16.5 37 18 35Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </>
    ),
    "✋": (
        <>
            <path
                d="M18 34 V15 C18 11.5 23.5 11.5 23.5 15 V28 V10 C23.5 6.5 29.5 6.5 29.5 10 V27 V9.5 C29.5 6 35.5 6 35.5 9.5 V28 V14.5 C35.5 11 41 11 41 14.5 V34 L46.5 28.5 C49.5 25.8 53.5 29 51 32.5 L44 45 C41.5 54 36 58.5 28.5 58.5 C20 58.5 15 52.5 15 43.5 V36 C15 34.8 16.2 34 18 34Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M23.5 28 V33 M29.5 27 V33 M35.5 28 V33"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.55"
            />
        </>
    ),
    "🫵": (
        <>
            <path
                d="M15 26 C15 18 22 14 32 14 C42 14 49 19 49 28 V42 C49 52 42 57.5 32 57.5 C21 57.5 14 51 14 41.5 V30 C14 28 14.5 27 15 26Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d="M22 28 C22 21 26.5 17 32 17 C37.5 17 42 21 42 28 C42 35 37.5 39 32 39 C26.5 39 22 35 22 28Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <ellipse
                cx="32"
                cy="24.5"
                rx="5.5"
                ry="4.5"
                fill="#FFF7D6"
                stroke="#D97706"
                strokeWidth="1.1"
            />
            <path
                d="M18 42 Q32 47 46 42"
                fill="none"
                stroke="#B5620A"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.6"
            />
        </>
    ),
    "🧠": (
        <>
            <path
                d="M31 12 C23 11 16 15 15 22 C10 23 7.5 29 10 35 C8 40 11 47 17.5 48 C19.5 53 27 55 31 51 Z"
                fill="url(#srx-pink-grad)"
                stroke="#BE185D"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <path
                d="M33 12 C41 11 48 15 49 22 C54 23 56.5 29 54 35 C56 40 53 47 46.5 48 C44.5 53 37 55 33 51 Z"
                fill="url(#srx-pink-grad)"
                stroke="#BE185D"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <path
                d="M23 20 Q18 24 23 28 M17 34 Q22 32 25 37 M20 43 Q25 42 27 46 M41 20 Q46 24 41 28 M47 34 Q42 32 39 37 M44 43 Q39 42 37 46"
                fill="none"
                stroke="#9D174D"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.65"
            />
            <path
                d="M32 14 V50"
                stroke="#9D174D"
                strokeWidth="1.6"
                strokeLinecap="round"
            />
        </>
    ),
    "👀": (
        <>
            <ellipse
                cx="18.5"
                cy="32"
                rx="13.5"
                ry="18.5"
                fill="#FFFFFF"
                stroke="#94A3B8"
                strokeWidth="1.8"
            />
            <ellipse
                cx="45.5"
                cy="32"
                rx="13.5"
                ry="18.5"
                fill="#FFFFFF"
                stroke="#94A3B8"
                strokeWidth="1.8"
            />
            <ellipse cx="14.5" cy="34" rx="6.8" ry="9" fill="#3B2314" />
            <ellipse cx="41.5" cy="34" rx="6.8" ry="9" fill="#3B2314" />
            <ellipse cx="14" cy="34" rx="3.8" ry="5.2" fill="#0F172A" />
            <ellipse cx="41" cy="34" rx="3.8" ry="5.2" fill="#0F172A" />
            <circle cx="12.2" cy="30" r="2.3" fill="#FFFFFF" />
            <circle cx="39.2" cy="30" r="2.3" fill="#FFFFFF" />
        </>
    ),
    "👁": (
        <>
            <path
                d="M5 32 C12 18 22 14 32 14 C42 14 52 18 59 32 C52 46 42 50 32 50 C22 50 12 46 5 32Z"
                fill="#FFFFFF"
                stroke="#64748B"
                strokeWidth="2"
                strokeLinejoin="round"
            />
            <circle
                cx="32"
                cy="32"
                r="12.5"
                fill="url(#srx-sky)"
                stroke="#0369A1"
                strokeWidth="1.2"
            />
            <circle cx="32" cy="32" r="6.2" fill="#0F172A" />
            <circle cx="28" cy="27.5" r="3.2" fill="#FFFFFF" opacity="0.9" />
            <circle cx="35.5" cy="35.5" r="1.4" fill="#FFFFFF" opacity="0.7" />
        </>
    ),
    "🫂": (
        <>
            <circle cx="23" cy="19" r="9.5" fill="url(#srx-sky)" />
            <path
                d="M9 54 C9 40 15 33 23 33 C31 33 36 40 36 54 Z"
                fill="url(#srx-sky)"
            />
            <circle cx="41" cy="21" r="9.5" fill="url(#srx-purple)" />
            <path
                d="M28 54 C28 41 33 34 41 34 C49 34 55 41 55 54 Z"
                fill="url(#srx-purple)"
            />
            <path
                d="M16 40 Q32 48 48 39"
                fill="none"
                stroke="#E0E7FF"
                strokeWidth="3.6"
                strokeLinecap="round"
            />
        </>
    ),
    "💅": (
        <>
            <path
                d="M16 56 L22 33 C23 29 28 29 28.5 33 L32 23 C33.5 19.5 38.5 20.5 38 24.5 L37.5 32 L43 26 C45.5 23.5 49.5 26 48 29.5 L42 56 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <ellipse
                cx="25.2"
                cy="31.5"
                rx="2.6"
                ry="3.6"
                fill="url(#srx-h-pink)"
            />
            <ellipse
                cx="35"
                cy="22.5"
                rx="2.8"
                ry="4"
                fill="url(#srx-h-pink)"
            />
            <ellipse
                cx="45.5"
                cy="27.5"
                rx="2.5"
                ry="3.5"
                fill="url(#srx-h-pink)"
            />
            <path
                d="M35 8 L39 20"
                stroke="#1E293B"
                strokeWidth="3.5"
                strokeLinecap="round"
            />
            <rect x="30" y="3" width="10" height="8" rx="2" fill="#0F172A" />
            <path d="M38 19 L40 24 L36 24 Z" fill="#EC4899" />
        </>
    ),
    "🙋": (
        <>
            <path
                d="M16 58 C16 45 22 40 32 40 C42 40 48 45 48 58 Z"
                fill="url(#srx-purple)"
            />
            <path
                d="M44 43 L50 18 C51 14 56 15.5 55 19.5 L49 46 Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.2"
            />
            <circle
                cx="30"
                cy="24"
                r="12.5"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.2"
            />
            <path
                d="M17.5 22 C18 12 24 9 30 9 C36 9 42 12 42.5 22 C39 17 34 15.5 30 15.5 C26 15.5 21 17 17.5 22Z"
                fill="#582F0E"
            />
            <circle cx="25.5" cy="24.5" r="1.8" fill="#432208" />
            <circle cx="34.5" cy="24.5" r="1.8" fill="#432208" />
            <path
                d="M26.5 30 Q30 33 33.5 30"
                fill="none"
                stroke="#432208"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </>
    ),
    "🤦": (
        <>
            <path
                d="M14 58 C14 46 21 41 32 41 C43 41 50 46 50 58 Z"
                fill="url(#srx-sleeve-b)"
            />
            <circle
                cx="32"
                cy="25"
                r="12.5"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.2"
            />
            <path
                d="M19.5 23 C20 13 26 10 32 10 C38 10 44 13 44.5 23 C41 18 36 16.5 32 16.5 C28 16.5 23 18 19.5 23Z"
                fill="#582F0E"
            />
            <path
                d="M26 20 C27 17 31 17.5 32 20.5 L35 19 C37.5 18 40 20.5 38.5 24 L35.5 35 C34 38 29 38.5 27 35.5 L25 25 C24.5 22.5 25 21 26 20Z"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.45"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </>
    ),
    "🤷": (
        <>
            <path
                d="M16 58 C16 46 22 41 32 41 C42 41 48 46 48 58 Z"
                fill="url(#srx-leaf)"
            />
            <circle
                cx="32"
                cy="25"
                r="11.5"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.2"
            />
            <path
                d="M20.5 23 C21 14 26 11 32 11 C38 11 43 14 43.5 23 C40 18.5 35.5 17 32 17 C28.5 17 24 18.5 20.5 23Z"
                fill="#582F0E"
            />
            <circle cx="28" cy="25.5" r="1.7" fill="#432208" />
            <circle cx="36" cy="25.5" r="1.7" fill="#432208" />
            <path
                d="M29 31 Q32 29.5 35 31"
                fill="none"
                stroke="#432208"
                strokeWidth="2"
                strokeLinecap="round"
            />
            <path
                d="M17 47 L9 36 C7 33.5 11 30.5 13.5 33 L19 41 M47 47 L55 36 C57 33.5 53 30.5 50.5 33 L45 41"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
        </>
    ),
    "🙇": (
        <>
            <path
                d="M14 58 C14 45 21 40 32 40 C43 40 50 45 50 58 Z"
                fill="url(#srx-sleeve-b)"
            />
            <circle
                cx="32"
                cy="29"
                r="12.5"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1.2"
            />
            <path
                d="M19.5 29 C19.5 18 25 14 32 14 C39 14 44.5 18 44.5 29 C40 23 36 22 32 22 C28 22 24 23 19.5 29Z"
                fill="#451A03"
            />
            <path
                d="M25.5 31.5 Q28 33.5 30 31.5 M34 31.5 Q36 33.5 38.5 31.5"
                fill="none"
                stroke="#432208"
                strokeWidth="1.8"
                strokeLinecap="round"
            />
            <path
                d="M22 10 L25 14 M32 7 V12 M42 10 L39 14"
                stroke="#F59E0B"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
        </>
    ),
    "💃": (
        <>
            <circle
                cx="34"
                cy="13.5"
                r="6.2"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1"
            />
            <path
                d="M28 13 C28 7.5 33 6 37 7.5 C40 9 40.5 13.5 39.5 16.5 C38 13 35 11.5 32 11.5 C30 11.5 28.5 12.2 28 13Z"
                fill="#451A03"
            />
            <path
                d="M28 24 L17 18 M37 24 L48 31"
                stroke="#F7A71C"
                strokeWidth="3.6"
                strokeLinecap="round"
            />
            <path
                d="M28 22 H37 L39 36 L50 52 C42 56 26 56 17 51 L26 36 Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.1"
                strokeLinejoin="round"
            />
            <path
                d="M27 52 L24 60 M38 52 L42 60"
                stroke="#D97706"
                strokeWidth="3"
                strokeLinecap="round"
            />
        </>
    ),
    "🕺": (
        <>
            <circle
                cx="31"
                cy="13"
                r="6.2"
                fill="url(#srx-skin)"
                stroke="#C97510"
                strokeWidth="1"
            />
            <path
                d="M25 12 C25.5 7 30.5 6 35 7.5 C37 8.5 37.5 11 37 13 C34.5 10.5 28.5 10.5 25 12Z"
                fill="#1E293B"
            />
            <path
                d="M26 24 L13 13 M36 24 L46 33"
                stroke="#7C3AED"
                strokeWidth="4.2"
                strokeLinecap="round"
            />
            <path d="M25 22 H37 L38 40 H24 Z" fill="url(#srx-purple)" />
            <path d="M28 22 L31 28 L34 22" fill="#FFFFFF" />
            <path
                d="M26 40 L20 59 M35 40 L44 58"
                stroke="#4C1D95"
                strokeWidth="5"
                strokeLinecap="round"
            />
        </>
    ),
    "❤": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-red)"
                stroke="rgba(0,0,0,0.14)"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
        </>
    ),
    "🧡": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-orange)"
                stroke="rgba(0,0,0,0.14)"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
        </>
    ),
    "💛": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-yellow)"
                stroke="rgba(0,0,0,0.14)"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
        </>
    ),
    "💚": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-green)"
                stroke="rgba(0,0,0,0.14)"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
        </>
    ),
    "💙": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-blue)"
                stroke="rgba(0,0,0,0.14)"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
        </>
    ),
    "💜": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-purple)"
                stroke="rgba(0,0,0,0.14)"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
        </>
    ),
    "🖤": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-black)"
                stroke="#020617"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
        </>
    ),
    "🤍": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-white)"
                stroke="#94A3B8"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
        </>
    ),
    "🤎": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-brown)"
                stroke="rgba(0,0,0,0.14)"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
        </>
    ),
    "💔": (
        <>
            <path
                d="M30 56 C27 53.5 7 38.5 7 21.8 C7 12.6 14 6.5 22 6.5 C26.5 6.5 29.8 9 31.5 12.2 L26 23 L33 29 L25 40 L30 56Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M34 56 C37 53.5 57 38.5 57 21.8 C57 12.6 50 6.5 42 6.5 C37.5 6.5 34.8 9 33.5 12.2 L30 22 L37.5 28.5 L30.5 40.5 L34 56Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M14 18 C16 12.5 21.5 11 25 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    ),
    "❤‍🔥": (
        <>
            <path
                d="M32 3 C37 12 52 16 55 31 C57 42 48 56 32 59 C16 56 7 42 9 31 C12 18 20 14 23 7 C25 14 28 16 30 14 C31 9 30 6 32 3Z"
                fill="url(#srx-fire-out)"
            />
            <path
                d="M32 14 C39 20 49 26 49 38 C49 48 41 56 32 58 C23 56 15 48 15 38 C15 27 25 22 32 14Z"
                fill="url(#srx-fire-mid)"
            />
            <g transform="translate(32 37) scale(0.68) translate(-32 -32)">
                <path
                    d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                    fill="url(#srx-h-red)"
                    stroke="rgba(0,0,0,0.14)"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                />
                <path
                    d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    opacity="0.55"
                />
                <circle
                    cx="13.5"
                    cy="24.5"
                    r="2.1"
                    fill="#FFFFFF"
                    opacity="0.5"
                />
            </g>
        </>
    ),
    "💕": (
        <>
            <g transform="translate(22 26) rotate(-12) scale(2.35)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-pink)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
            <g transform="translate(43 44) rotate(14) scale(1.85)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-red)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
        </>
    ),
    "💞": (
        <>
            <path
                d="M12 36 C8 22 18 10 34 10 C45 10 53 16 55 24"
                fill="none"
                stroke="#F472B6"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="5 3"
            />
            <path
                d="M52 28 C56 42 46 54 30 54 C19 54 11 48 9 40"
                fill="none"
                stroke="#EC4899"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="5 3"
            />
            <g transform="translate(21 23) rotate(-10) scale(2.0)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-pink)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
            <g transform="translate(43 43) rotate(10) scale(2.0)">
                <path
                    d="M0 4.5 C-1.8 1.2 -7 0.2 -7 -3.6 C-7 -6.8 -2.5 -8.2 0 -4.8 C2.5 -8.2 7 -6.8 7 -3.6 C7 0.2 1.8 1.2 0 4.5Z"
                    fill="url(#srx-h-red)"
                />
                <path
                    d="M-4.6 -4.6 Q-3.2 -6.2 -1.6 -5.2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.65"
                />
            </g>
        </>
    ),
    "💓": (
        <>
            <path
                d="M8 14 C4 20 4 28 8 34 M56 14 C60 20 60 28 56 34"
                fill="none"
                stroke="#F472B6"
                strokeWidth="2.8"
                strokeLinecap="round"
            />
            <path
                d="M12 18 C9.5 22 9.5 26 12 30 M52 18 C54.5 22 54.5 26 52 30"
                fill="none"
                stroke="#EC4899"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <g transform="translate(32 34) scale(0.76) translate(-32 -32)">
                <path
                    d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                    fill="url(#srx-h-pink)"
                    stroke="rgba(0,0,0,0.14)"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                />
                <path
                    d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    opacity="0.55"
                />
                <circle
                    cx="13.5"
                    cy="24.5"
                    r="2.1"
                    fill="#FFFFFF"
                    opacity="0.5"
                />
            </g>
        </>
    ),
    "💗": (
        <>
            <g transform="translate(32 33) scale(0.98) translate(-32 -32)">
                <path
                    d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                    fill="#FBCFE8"
                    opacity="0.65"
                />
            </g>
            <g transform="translate(32 33) scale(0.78) translate(-32 -32)">
                <path
                    d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                    fill="#F472B6"
                    opacity="0.82"
                />
            </g>
            <g transform="translate(32 33) scale(0.56) translate(-32 -32)">
                <path
                    d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                    fill="url(#srx-h-red)"
                    stroke="rgba(0,0,0,0.14)"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                />
                <path
                    d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    opacity="0.55"
                />
                <circle
                    cx="13.5"
                    cy="24.5"
                    r="2.1"
                    fill="#FFFFFF"
                    opacity="0.5"
                />
            </g>
        </>
    ),
    "💖": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-pink)"
                stroke="rgba(0,0,0,0.14)"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
            <path
                d="M14 6.0 Q14 15 23.0 15 Q14 15 14 24.0 Q14 15 5.0 15 Q14 15 14 6.0Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="0.9"
            />
            <path
                d="M51 35.0 Q51 43 59.0 43 Q51 43 51 51.0 Q51 43 43.0 43 Q51 43 51 35.0Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="0.9"
            />
            <path
                d="M49 7.5 Q49 13 54.5 13 Q49 13 49 18.5 Q49 13 43.5 13 Q49 13 49 7.5Z"
                fill="#FEF08A"
            />
        </>
    ),
    "💘": (
        <>
            <path
                d="M7 55 L20 42"
                stroke="#D97706"
                strokeWidth="3.6"
                strokeLinecap="round"
            />
            <path
                d="M5 57 L12 56 L14 49 L7 50 Z"
                fill="#FDE047"
                stroke="#D97706"
                strokeWidth="1"
            />
            <g transform="translate(32 33) scale(0.84) translate(-32 -32)">
                <path
                    d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                    fill="url(#srx-h-pink)"
                    stroke="rgba(0,0,0,0.14)"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                />
                <path
                    d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    opacity="0.55"
                />
                <circle
                    cx="13.5"
                    cy="24.5"
                    r="2.1"
                    fill="#FFFFFF"
                    opacity="0.5"
                />
            </g>
            <path
                d="M42 22 L56 8"
                stroke="#D97706"
                strokeWidth="3.6"
                strokeLinecap="round"
            />
            <path
                d="M58 6 L47 9 L55 17 Z"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1"
                strokeLinejoin="round"
            />
        </>
    ),
    "💝": (
        <>
            <path
                d="M32 56.5 C29.6 54.6 7 39.2 7 21.8 C7 12.6 14.1 6.5 22.1 6.5 C26.9 6.5 30.2 9.1 32 12.4 C33.8 9.1 37.1 6.5 41.9 6.5 C49.9 6.5 57 12.6 57 21.8 C57 39.2 34.4 54.6 32 56.5Z"
                fill="url(#srx-h-pink)"
                stroke="rgba(0,0,0,0.14)"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 18 C16.5 12 22.5 10.5 26 12.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                opacity="0.55"
            />
            <circle cx="13.5" cy="24.5" r="2.1" fill="#FFFFFF" opacity="0.5" />
            <path
                d="M29 12 V54.5 M10 28 H54"
                fill="none"
                stroke="url(#srx-gold)"
                strokeWidth="6"
            />
            <path
                d="M29 28 C21 20 15 26 22 31 L29 29 Z M29 28 C37 20 43 26 36 31 L29 29 Z"
                fill="#FDE047"
                stroke="#D97706"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <circle
                cx="29"
                cy="28.5"
                r="3.4"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1"
            />
        </>
    ),
    "💯": (
        <>
            <g
                fill="none"
                stroke="#991B1B"
                strokeWidth="5.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                transform="translate(0 2.5)"
            >
                <path d="M8 22 L14.5 16 V42" />
                <rect x="22" y="16" width="13.5" height="26" rx="6.7" />
                <rect x="42" y="16" width="13.5" height="26" rx="6.7" />
                <path d="M9 51 H55" />
                <path d="M14 58 H50" />
            </g>
            <g
                fill="none"
                stroke="url(#srx-red)"
                strokeWidth="5.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M8 22 L14.5 16 V42" />
                <rect x="22" y="16" width="13.5" height="26" rx="6.7" />
                <rect x="42" y="16" width="13.5" height="26" rx="6.7" />
                <path d="M9 51 H55" />
                <path d="M14 58 H50" />
            </g>
            <path
                d="M25 23 V31 M45 23 V31"
                stroke="#FFFFFF"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    ),
    "💢": (
        <>
            <g
                fill="none"
                stroke="url(#srx-red)"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M12 24 C22 24 24 22 24 12" />
                <path d="M52 24 C42 24 40 22 40 12" />
                <path d="M12 40 C22 40 24 42 24 52" />
                <path d="M52 40 C42 40 40 42 40 52" />
            </g>
            <g
                fill="none"
                stroke="#FCA5A5"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.65"
            >
                <path d="M14 23 C21 23 23 21 23 14" />
                <path d="M50 23 C43 23 41 21 41 14" />
            </g>
        </>
    ),
    "💥": (
        <>
            <polygon
                points="36.1,2.8 38.4,19.0 52.5,10.8 44.8,25.2 61.1,26.9 46.4,34.0 58.5,44.9 42.4,42.1 45.8,58.0 34.5,46.3 27.9,61.2 25.6,45.0 11.5,53.2 19.2,38.8 2.9,37.1 17.6,30.0 5.5,19.1 21.6,21.9 18.2,6.0 29.5,17.7"
                fill="url(#srx-fire-out)"
                stroke="#C2410C"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <polygon
                points="34.9,11.7 36.4,23.0 46.2,17.3 40.8,27.3 52.2,28.4 41.9,33.4 50.4,41.0 39.2,38.9 41.6,50.1 33.7,41.8 29.1,52.3 27.6,41.0 17.8,46.7 23.2,36.7 11.8,35.6 22.1,30.6 13.6,23.0 24.8,25.1 22.4,13.9 30.3,22.2"
                fill="url(#srx-fire-mid)"
            />
            <polygon
                points="33.6,20.6 34.4,27.1 40.0,23.7 36.9,29.4 43.3,30.0 37.4,32.8 42.3,37.0 36.0,35.8 37.4,42.2 33.0,37.4 30.4,43.4 29.6,36.9 24.0,40.3 27.1,34.6 20.7,34.0 26.6,31.2 21.7,27.0 28.0,28.2 26.6,21.8 31.0,26.6"
                fill="url(#srx-fire-in)"
            />
        </>
    ),
    "💫": (
        <>
            <path
                d="M51 16 C59 24 54 44 36 52 C20 59 7 50 9 36 C10 29 15 24 22 21"
                fill="none"
                stroke="url(#srx-gold)"
                strokeWidth="4.5"
                strokeLinecap="round"
            />
            <polygon
                points="22.0,7.5 25.6,17.0 35.8,17.5 27.9,23.9 30.5,33.7 22.0,28.2 13.5,33.7 16.1,23.9 8.2,17.5 18.4,17.0"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <polygon
                points="22.0,15.5 23.6,19.7 28.2,20.0 24.7,22.9 25.8,27.3 22.0,24.8 18.2,27.3 19.3,22.9 15.8,20.0 20.4,19.7"
                fill="#FFFFFF"
                opacity="0.55"
            />
        </>
    ),
    "✨": (
        <>
            <path
                d="M26 13.0 Q26 36 49.0 36 Q26 36 26 59.0 Q26 36 3.0 36 Q26 36 26 13.0Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M49 2.5 Q49 15 61.5 15 Q49 15 49 27.5 Q49 15 36.5 15 Q49 15 49 2.5Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.1"
                strokeLinejoin="round"
            />
            <path
                d="M51 39.5 Q51 49 60.5 49 Q51 49 51 58.5 Q51 49 41.5 49 Q51 49 51 39.5Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1"
                strokeLinejoin="round"
            />
            <circle cx="26" cy="36" r="3.6" fill="#FFFFFF" opacity="0.85" />
        </>
    ),
    "⭐": (
        <>
            <polygon
                points="32.0,6.5 39.2,24.1 58.2,25.5 43.6,37.8 48.2,56.2 32.0,46.2 15.8,56.2 20.4,37.8 5.8,25.5 24.8,24.1"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="2"
                strokeLinejoin="round"
            />
            <polygon
                points="32.0,20.0 35.6,29.0 45.3,29.7 37.9,35.9 40.2,45.3 32.0,40.2 23.8,45.3 26.1,35.9 18.7,29.7 28.4,29.0"
                fill="#FFFFFF"
                opacity="0.35"
            />
            <path
                d="M30 13 L28 22"
                stroke="#FFFFFF"
                strokeWidth="2.6"
                strokeLinecap="round"
                opacity="0.7"
            />
        </>
    ),
    "🌟": (
        <>
            <path
                d="M32 3 V9 M32 55 V61 M3 32 H9 M55 32 H61 M11 11 L15.5 15.5 M48.5 48.5 L53 53 M53 11 L48.5 15.5 M15.5 48.5 L11 53"
                stroke="#FACC15"
                strokeWidth="3"
                strokeLinecap="round"
            />
            <polygon
                points="32.0,11.0 37.4,24.6 52.0,25.5 40.7,34.8 44.3,49.0 32.0,41.2 19.7,49.0 23.3,34.8 12.0,25.5 26.6,24.6"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.6"
                strokeLinejoin="round"
            />
            <polygon
                points="32.0,22.0 34.6,28.4 41.5,28.9 36.2,33.4 37.9,40.1 32.0,36.4 26.1,40.1 27.8,33.4 22.5,28.9 29.4,28.4"
                fill="#FFFFFF"
                opacity="0.45"
            />
        </>
    ),
    "⚡": (
        <>
            <path
                d="M37 4 L14 35 H30 L24 60 L50 27 H34 Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.6"
                strokeLinejoin="round"
            />
            <path
                d="M34 11 L20 31 H31"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.65"
            />
        </>
    ),
    "🔥": (
        <>
            <path
                d="M33 4 C35 16 51 22 51 39 C51 51.5 42.5 60 32 60 C21 60 13 51.5 13 40 C13 31 18 26 22.5 18.5 C23.5 25 27 28 29 25.5 C31.5 17 29.5 10.5 33 4Z"
                fill="url(#srx-fire-out)"
            />
            <path
                d="M33.5 21 C38 29 44 35 44 44.5 C44 52.5 38.5 58.5 32 58.5 C25 58.5 20 53 20 46 C20 39.5 25.5 36.5 28 28.5 C30 31.5 32 28.5 33.5 21Z"
                fill="url(#srx-fire-mid)"
            />
            <path
                d="M32 36 C36 41.5 39 45 39 50 C39 54.8 35.8 57.8 32 57.8 C28.2 57.8 25 54.8 25 50.5 C25 45.5 29.5 43 32 36Z"
                fill="url(#srx-fire-in)"
            />
        </>
    ),
    "🎉": (
        <>
            <path
                d="M7 57 L19 22 L42 45 Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <path
                d="M13 41 L28 31 M9.5 51 L35 38"
                stroke="#EF4444"
                strokeWidth="3"
                strokeLinecap="round"
            />
            <ellipse
                cx="30.5"
                cy="33.5"
                rx="6"
                ry="15"
                transform="rotate(-45 30.5 33.5)"
                fill="#B45309"
            />
            <path
                d="M33 23 Q37 13 46 13 M42 29 Q52 27 56 20 M37 36 Q47 38 51 46"
                fill="none"
                stroke="#EC4899"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <circle cx="48" cy="11" r="3.2" fill="#3B82F6" />
            <circle cx="29" cy="11" r="2.6" fill="#22C55E" />
            <circle cx="56" cy="33" r="2.8" fill="#FACC15" />
            <rect
                x="42"
                y="19"
                width="7"
                height="3.2"
                rx="1.4"
                fill="#A855F7"
                transform="rotate(32 45.5 20.6)"
            />
            <rect
                x="19"
                y="12"
                width="6.5"
                height="3"
                rx="1.3"
                fill="#EF4444"
                transform="rotate(-25 22 13.5)"
            />
        </>
    ),
    "🎊": (
        <>
            <path
                d="M32 6 V16"
                stroke="#D97706"
                strokeWidth="2.8"
                strokeLinecap="round"
            />
            <path
                d="M12 31 C12 20 21 15 32 15 C43 15 52 20 52 31 L32 39 Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M12 31 L32 39 L52 31"
                fill="none"
                stroke="#EF4444"
                strokeWidth="2.4"
            />
            <path
                d="M19 37 Q15 48 11 55 M28 39 Q27 50 25 58 M36 39 Q38 50 41 58 M45 37 Q49 48 53 55"
                fill="none"
                stroke="#EC4899"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <circle cx="17" cy="46" r="2.8" fill="#3B82F6" />
            <circle cx="32" cy="48" r="2.8" fill="#22C55E" />
            <circle cx="48" cy="45" r="2.8" fill="#A855F7" />
            <rect
                x="20"
                y="54"
                width="6.5"
                height="3"
                rx="1.2"
                fill="#FACC15"
                transform="rotate(-20 23 55.5)"
            />
            <rect
                x="40"
                y="52"
                width="6.5"
                height="3"
                rx="1.2"
                fill="#38BDF8"
                transform="rotate(25 43 53.5)"
            />
        </>
    ),
    "🏆": (
        <>
            <path
                d="M17 12 H8 C7.5 27 16 32 21 31 M47 12 H56 C56.5 27 48 32 43 31"
                fill="none"
                stroke="#D97706"
                strokeWidth="4.4"
                strokeLinecap="round"
            />
            <path
                d="M16 7 H48 V25 C48 37.5 40.5 43.5 32 43.5 C23.5 43.5 16 37.5 16 25 Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <path
                d="M21.5 11 V25 C21.5 32 24.5 36.5 28 38.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.6"
            />
            <polygon
                points="33.0,15.3 34.8,20.0 39.8,20.3 35.9,23.5 37.2,28.3 33.0,25.6 28.8,28.3 30.1,23.5 26.2,20.3 31.2,20.0"
                fill="#FFFFFF"
                opacity="0.88"
            />
            <rect x="27.5" y="43" width="9" height="8.5" fill="#D97706" />
            <rect
                x="18"
                y="50.5"
                width="28"
                height="8.5"
                rx="3"
                fill="url(#srx-wood)"
                stroke="#451A03"
                strokeWidth="1.2"
            />
            <rect
                x="24"
                y="53"
                width="16"
                height="3.5"
                rx="1.2"
                fill="url(#srx-gold)"
            />
        </>
    ),
    "🐶": (
        <>
            <path
                d="M16 18 C7 19 5 34 11 40 C15 43 19 37 19 28 Z"
                fill="#78350F"
                stroke="#451A03"
                strokeWidth="1.2"
            />
            <path
                d="M48 18 C57 19 59 34 53 40 C49 43 45 37 45 28 Z"
                fill="#78350F"
                stroke="#451A03"
                strokeWidth="1.2"
            />
            <ellipse
                cx="32"
                cy="34"
                rx="21"
                ry="20"
                fill="url(#srx-cream)"
                stroke="#D97706"
                strokeWidth="1.2"
            />
            <ellipse
                cx="22"
                cy="29"
                rx="8"
                ry="7.5"
                fill="#B45309"
                opacity="0.35"
            />
            <circle cx="22.5" cy="30" r="3.2" fill="#1E293B" />
            <circle cx="41.5" cy="30" r="3.2" fill="#1E293B" />
            <circle cx="21.5" cy="28.9" r="1.2" fill="#FFFFFF" />
            <circle cx="40.5" cy="28.9" r="1.2" fill="#FFFFFF" />
            <ellipse cx="32" cy="38.5" rx="5" ry="3.5" fill="#1E293B" />
            <path
                d="M32 42 V46 M26 45 Q32 49.5 38 45"
                fill="none"
                stroke="#451A03"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
            <path
                d="M29 47 V52 C29 55 35 55 35 52 V47 Z"
                fill="url(#srx-tongue)"
            />
        </>
    ),
    "🐱": (
        <>
            <path
                d="M13 26 L10 8 L26 17 Z"
                fill="url(#srx-face)"
                stroke="#D97706"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M51 26 L54 8 L38 17 Z"
                fill="url(#srx-face)"
                stroke="#D97706"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path d="M14 23 L13 12 L22 18 Z" fill="#FDA4AF" />
            <path d="M50 23 L51 12 L42 18 Z" fill="#FDA4AF" />
            <ellipse
                cx="32"
                cy="36"
                rx="22"
                ry="19"
                fill="url(#srx-face)"
                stroke="#D97706"
                strokeWidth="1.3"
            />
            <path
                d="M28 18 V24 M32 17 V24 M36 18 V24"
                stroke="#B45309"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
            <circle cx="22.5" cy="33" r="3.2" fill="#1E293B" />
            <circle cx="41.5" cy="33" r="3.2" fill="#1E293B" />
            <circle cx="21.5" cy="31.9" r="1.2" fill="#FFFFFF" />
            <circle cx="40.5" cy="31.9" r="1.2" fill="#FFFFFF" />
            <path d="M29.5 39 L32 41.5 L34.5 39 Z" fill="#F43F5E" />
            <path
                d="M26 43.5 Q29 46.5 32 43.5 Q35 46.5 38 43.5"
                fill="none"
                stroke="#451A03"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
            <path
                d="M7 35 H17 M7 40 H17 M47 35 H57 M47 40 H57"
                stroke="#92400E"
                strokeWidth="1.6"
                strokeLinecap="round"
            />
        </>
    ),
    "🐭": (
        <>
            <circle
                cx="15"
                cy="18"
                r="11"
                fill="url(#srx-fur-gray)"
                stroke="#64748B"
                strokeWidth="1.2"
            />
            <circle cx="15" cy="18" r="6.5" fill="#FBCFE8" />
            <circle
                cx="49"
                cy="18"
                r="11"
                fill="url(#srx-fur-gray)"
                stroke="#64748B"
                strokeWidth="1.2"
            />
            <circle cx="49" cy="18" r="6.5" fill="#FBCFE8" />
            <path
                d="M14 34 C14 22 22 17 32 17 C42 17 50 22 50 34 C50 45 41 54 32 54 C23 54 14 45 14 34Z"
                fill="url(#srx-fur-gray)"
                stroke="#64748B"
                strokeWidth="1.2"
            />
            <circle cx="23.5" cy="32" r="3" fill="#1E293B" />
            <circle cx="40.5" cy="32" r="3" fill="#1E293B" />
            <circle cx="22.5" cy="30.9" r="1.1" fill="#FFFFFF" />
            <circle cx="39.5" cy="30.9" r="1.1" fill="#FFFFFF" />
            <ellipse cx="32" cy="42" rx="4.2" ry="3" fill="#F472B6" />
            <path
                d="M9 38 H18 M10 43 H18 M46 38 H55 M46 43 H54"
                stroke="#475569"
                strokeWidth="1.5"
                strokeLinecap="round"
            />
        </>
    ),
    "🐹": (
        <>
            <circle
                cx="16"
                cy="16"
                r="7.5"
                fill="url(#srx-orange)"
                stroke="#C2410C"
                strokeWidth="1.2"
            />
            <circle cx="16" cy="16" r="4" fill="#FBCFE8" />
            <circle
                cx="48"
                cy="16"
                r="7.5"
                fill="url(#srx-orange)"
                stroke="#C2410C"
                strokeWidth="1.2"
            />
            <circle cx="48" cy="16" r="4" fill="#FBCFE8" />
            <ellipse
                cx="32"
                cy="36"
                rx="23"
                ry="20"
                fill="url(#srx-orange)"
                stroke="#C2410C"
                strokeWidth="1.2"
            />
            <path
                d="M13 40 C13 31 22 30 32 30 C42 30 51 31 51 40 C51 50 43 56 32 56 C21 56 13 50 13 40Z"
                fill="#FFFDF5"
            />
            <circle cx="19" cy="42" r="5" fill="#FDA4AF" opacity="0.55" />
            <circle cx="45" cy="42" r="5" fill="#FDA4AF" opacity="0.55" />
            <circle cx="23" cy="31" r="3.1" fill="#1E293B" />
            <circle cx="41" cy="31" r="3.1" fill="#1E293B" />
            <circle cx="22.0" cy="29.9" r="1.2" fill="#FFFFFF" />
            <circle cx="40.0" cy="29.9" r="1.2" fill="#FFFFFF" />
            <ellipse cx="32" cy="38" rx="3.4" ry="2.4" fill="#F43F5E" />
            <path
                d="M27 42.5 Q32 46 37 42.5"
                fill="none"
                stroke="#78350F"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </>
    ),
    "🐰": (
        <>
            <ellipse
                cx="22"
                cy="17"
                rx="5.5"
                ry="14"
                transform="rotate(-8 22 17)"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.2"
            />
            <ellipse
                cx="22"
                cy="18"
                rx="2.8"
                ry="9"
                transform="rotate(-8 22 18)"
                fill="#FBCFE8"
            />
            <ellipse
                cx="42"
                cy="17"
                rx="5.5"
                ry="14"
                transform="rotate(8 42 17)"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.2"
            />
            <ellipse
                cx="42"
                cy="18"
                rx="2.8"
                ry="9"
                transform="rotate(8 42 18)"
                fill="#FBCFE8"
            />
            <ellipse
                cx="32"
                cy="40"
                rx="20"
                ry="17"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.2"
            />
            <circle cx="18" cy="44" r="4" fill="#FDA4AF" opacity="0.55" />
            <circle cx="46" cy="44" r="4" fill="#FDA4AF" opacity="0.55" />
            <circle cx="23.5" cy="37" r="3" fill="#1E293B" />
            <circle cx="40.5" cy="37" r="3" fill="#1E293B" />
            <circle cx="22.5" cy="35.9" r="1.1" fill="#FFFFFF" />
            <circle cx="39.5" cy="35.9" r="1.1" fill="#FFFFFF" />
            <ellipse cx="32" cy="43" rx="3.2" ry="2.2" fill="#F472B6" />
            <path
                d="M28 47 Q32 50 36 47"
                fill="none"
                stroke="#475569"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </>
    ),
    "🦊": (
        <>
            <path
                d="M12 28 L11 8 L27 18 Z"
                fill="url(#srx-fur-fox)"
                stroke="#9A3412"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M52 28 L53 8 L37 18 Z"
                fill="url(#srx-fur-fox)"
                stroke="#9A3412"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path d="M14 23 L13.5 13 L23 19 Z" fill="#1E293B" />
            <path d="M50 23 L50.5 13 L41 19 Z" fill="#1E293B" />
            <path
                d="M10 34 C10 21 20 15 32 15 C44 15 54 21 54 34 C54 44 41 55 32 57 C23 55 10 44 10 34Z"
                fill="url(#srx-fur-fox)"
                stroke="#9A3412"
                strokeWidth="1.2"
            />
            <path
                d="M10 34 C16 33 24 38 32 57 C22 55 10 44 10 34Z"
                fill="#FFFDF5"
            />
            <path
                d="M54 34 C48 33 40 38 32 57 C42 55 54 44 54 34Z"
                fill="#FFFDF5"
            />
            <circle cx="22.5" cy="32" r="3.1" fill="#1E293B" />
            <circle cx="41.5" cy="32" r="3.1" fill="#1E293B" />
            <circle cx="21.5" cy="30.9" r="1.2" fill="#FFFFFF" />
            <circle cx="40.5" cy="30.9" r="1.2" fill="#FFFFFF" />
            <ellipse cx="32" cy="49" rx="4.2" ry="3.2" fill="#1E293B" />
        </>
    ),
    "🐻": (
        <>
            <circle
                cx="15"
                cy="17"
                r="8.5"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <circle cx="15" cy="17" r="4.5" fill="#D6A266" />
            <circle
                cx="49"
                cy="17"
                r="8.5"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <circle cx="49" cy="17" r="4.5" fill="#D6A266" />
            <circle
                cx="32"
                cy="35"
                r="22"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.3"
            />
            <ellipse cx="32" cy="42" rx="10.5" ry="8.5" fill="#FDE68A" />
            <circle cx="22.5" cy="30" r="3.1" fill="#1E293B" />
            <circle cx="41.5" cy="30" r="3.1" fill="#1E293B" />
            <circle cx="21.5" cy="28.9" r="1.2" fill="#FFFFFF" />
            <circle cx="40.5" cy="28.9" r="1.2" fill="#FFFFFF" />
            <ellipse cx="32" cy="39" rx="4.4" ry="3" fill="#2B1506" />
            <path
                d="M32 42 V46 M27 45.5 Q32 49 37 45.5"
                fill="none"
                stroke="#2B1506"
                strokeWidth="2.1"
                strokeLinecap="round"
            />
        </>
    ),
    "🐼": (
        <>
            <circle cx="15" cy="17" r="8.5" fill="#1E293B" />
            <circle cx="49" cy="17" r="8.5" fill="#1E293B" />
            <circle
                cx="32"
                cy="35"
                r="22"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.3"
            />
            <ellipse
                cx="21.5"
                cy="32"
                rx="6.5"
                ry="8"
                transform="rotate(-18 21.5 32)"
                fill="#1E293B"
            />
            <ellipse
                cx="42.5"
                cy="32"
                rx="6.5"
                ry="8"
                transform="rotate(18 42.5 32)"
                fill="#1E293B"
            />
            <circle cx="22.5" cy="31" r="2.2" fill="#FFFFFF" />
            <circle cx="41.5" cy="31" r="2.2" fill="#FFFFFF" />
            <ellipse cx="32" cy="41.5" rx="4.5" ry="3.2" fill="#1E293B" />
            <path
                d="M27 46.5 Q32 50 37 46.5"
                fill="none"
                stroke="#1E293B"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
        </>
    ),
    "🐨": (
        <>
            <circle
                cx="12"
                cy="24"
                r="10.5"
                fill="url(#srx-fur-gray)"
                stroke="#64748B"
                strokeWidth="1.2"
            />
            <circle cx="12" cy="24" r="5.5" fill="#F1F5F9" />
            <circle
                cx="52"
                cy="24"
                r="10.5"
                fill="url(#srx-fur-gray)"
                stroke="#64748B"
                strokeWidth="1.2"
            />
            <circle cx="52" cy="24" r="5.5" fill="#F1F5F9" />
            <ellipse
                cx="32"
                cy="35"
                rx="20"
                ry="19"
                fill="url(#srx-fur-gray)"
                stroke="#64748B"
                strokeWidth="1.2"
            />
            <circle cx="22" cy="32" r="3" fill="#1E293B" />
            <circle cx="42" cy="32" r="3" fill="#1E293B" />
            <circle cx="21.0" cy="30.9" r="1.1" fill="#FFFFFF" />
            <circle cx="41.0" cy="30.9" r="1.1" fill="#FFFFFF" />
            <ellipse cx="32" cy="38.5" rx="5.5" ry="8.2" fill="#1E293B" />
            <ellipse
                cx="30.5"
                cy="35.5"
                rx="1.6"
                ry="2.2"
                fill="#FFFFFF"
                opacity="0.35"
            />
        </>
    ),
    "🐯": (
        <>
            <circle
                cx="15"
                cy="17"
                r="7.5"
                fill="url(#srx-fur-fox)"
                stroke="#9A3412"
                strokeWidth="1.2"
            />
            <circle cx="15" cy="17" r="3.8" fill="#FEF08A" />
            <circle
                cx="49"
                cy="17"
                r="7.5"
                fill="url(#srx-fur-fox)"
                stroke="#9A3412"
                strokeWidth="1.2"
            />
            <circle cx="49" cy="17" r="3.8" fill="#FEF08A" />
            <ellipse
                cx="32"
                cy="35"
                rx="22"
                ry="20"
                fill="url(#srx-fur-fox)"
                stroke="#9A3412"
                strokeWidth="1.2"
            />
            <path
                d="M27 16 L32 23 L37 16 M12 31 L19 33 M12 37 L18 38 M52 31 L45 33 M52 37 L46 38"
                fill="none"
                stroke="#1E293B"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <ellipse cx="32" cy="43" rx="11" ry="8.5" fill="#FFFDF5" />
            <circle cx="22.5" cy="31" r="3.1" fill="#1E293B" />
            <circle cx="41.5" cy="31" r="3.1" fill="#1E293B" />
            <circle cx="21.5" cy="29.9" r="1.2" fill="#FFFFFF" />
            <circle cx="40.5" cy="29.9" r="1.2" fill="#FFFFFF" />
            <path d="M28.5 39 L32 42.5 L35.5 39 Z" fill="#1E293B" />
            <path
                d="M27 46 Q32 49.5 37 46"
                fill="none"
                stroke="#1E293B"
                strokeWidth="2.1"
                strokeLinecap="round"
            />
        </>
    ),
    "🦁": (
        <>
            <circle
                cx="32"
                cy="33"
                r="27"
                fill="#B45309"
                stroke="#78350F"
                strokeWidth="1.4"
            />
            <circle cx="13" cy="21" r="6.5" fill="#B45309" />
            <circle cx="51" cy="21" r="6.5" fill="#B45309" />
            <circle
                cx="32"
                cy="34"
                r="18.5"
                fill="url(#srx-face)"
                stroke="#D97706"
                strokeWidth="1.2"
            />
            <circle cx="24" cy="31" r="2.9" fill="#1E293B" />
            <circle cx="40" cy="31" r="2.9" fill="#1E293B" />
            <circle cx="23.0" cy="29.9" r="1.1" fill="#FFFFFF" />
            <circle cx="39.0" cy="29.9" r="1.1" fill="#FFFFFF" />
            <path d="M28.5 38 L32 41.5 L35.5 38 Z" fill="#78350F" />
            <path
                d="M26 44 Q32 48 38 44"
                fill="none"
                stroke="#78350F"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
        </>
    ),
    "🐮": (
        <>
            <path
                d="M16 17 C11 12 13 6 18 8 C19 11 20 14 21 16Z"
                fill="#FEF08A"
                stroke="#CA8A04"
                strokeWidth="1.1"
            />
            <path
                d="M48 17 C53 12 51 6 46 8 C45 11 44 14 43 16Z"
                fill="#FEF08A"
                stroke="#CA8A04"
                strokeWidth="1.1"
            />
            <ellipse
                cx="11"
                cy="24"
                rx="7"
                ry="4.5"
                transform="rotate(-15 11 24)"
                fill="#1E293B"
            />
            <ellipse
                cx="53"
                cy="24"
                rx="7"
                ry="4.5"
                transform="rotate(15 53 24)"
                fill="#1E293B"
            />
            <ellipse
                cx="32"
                cy="33"
                rx="20"
                ry="18"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.2"
            />
            <ellipse
                cx="22"
                cy="25"
                rx="7"
                ry="6"
                fill="#1E293B"
                opacity="0.85"
            />
            <circle cx="23" cy="29" r="2.8" fill="#1E293B" />
            <circle cx="41" cy="29" r="2.8" fill="#1E293B" />
            <circle cx="22.0" cy="27.9" r="1.1" fill="#FFFFFF" />
            <circle cx="40.0" cy="27.9" r="1.1" fill="#FFFFFF" />
            <ellipse
                cx="32"
                cy="45"
                rx="16.5"
                ry="11"
                fill="#FBCFE8"
                stroke="#F472B6"
                strokeWidth="1.2"
            />
            <circle cx="25" cy="44" r="2.4" fill="#9D174D" />
            <circle cx="39" cy="44" r="2.4" fill="#9D174D" />
        </>
    ),
    "🐷": (
        <>
            <path
                d="M13 24 L11 10 L25 16 Z"
                fill="#F472B6"
                stroke="#DB2777"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M51 24 L53 10 L39 16 Z"
                fill="#F472B6"
                stroke="#DB2777"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <circle
                cx="32"
                cy="35"
                r="22"
                fill="url(#srx-pink-grad)"
                stroke="#DB2777"
                strokeWidth="1.2"
            />
            <circle cx="22.5" cy="30" r="3" fill="#1E293B" />
            <circle cx="41.5" cy="30" r="3" fill="#1E293B" />
            <circle cx="21.5" cy="28.9" r="1.1" fill="#FFFFFF" />
            <circle cx="40.5" cy="28.9" r="1.1" fill="#FFFFFF" />
            <ellipse
                cx="32"
                cy="41.5"
                rx="11.5"
                ry="8"
                fill="#FBCFE8"
                stroke="#DB2777"
                strokeWidth="1.2"
            />
            <ellipse cx="28" cy="41.5" rx="2.3" ry="3.4" fill="#9D174D" />
            <ellipse cx="36" cy="41.5" rx="2.3" ry="3.4" fill="#9D174D" />
        </>
    ),
    "🐸": (
        <>
            <circle
                cx="19"
                cy="20"
                r="9.5"
                fill="url(#srx-leaf)"
                stroke="#15803D"
                strokeWidth="1.2"
            />
            <circle
                cx="45"
                cy="20"
                r="9.5"
                fill="url(#srx-leaf)"
                stroke="#15803D"
                strokeWidth="1.2"
            />
            <circle cx="19" cy="20" r="5.5" fill="#FFFFFF" />
            <circle cx="45" cy="20" r="5.5" fill="#FFFFFF" />
            <circle cx="19" cy="20" r="2.8" fill="#0F172A" />
            <circle cx="45" cy="20" r="2.8" fill="#0F172A" />
            <ellipse
                cx="32"
                cy="39"
                rx="25"
                ry="17"
                fill="url(#srx-leaf)"
                stroke="#15803D"
                strokeWidth="1.2"
            />
            <path
                d="M16 42 Q32 51 48 42"
                fill="none"
                stroke="#14532D"
                strokeWidth="3"
                strokeLinecap="round"
            />
            <circle cx="28" cy="36" r="1.4" fill="#14532D" />
            <circle cx="36" cy="36" r="1.4" fill="#14532D" />
        </>
    ),
    "🐵": (
        <>
            <circle
                cx="11"
                cy="30"
                r="8"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <circle cx="11" cy="30" r="4.5" fill="#FDE68A" />
            <circle
                cx="53"
                cy="30"
                r="8"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <circle cx="53" cy="30" r="4.5" fill="#FDE68A" />
            <circle
                cx="32"
                cy="32"
                r="22"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.3"
            />
            <path
                d="M16 32 C16 21 24 19 32 23 C40 19 48 21 48 32 C48 45 41 52 32 52 C23 52 16 45 16 32Z"
                fill="#FDE68A"
            />
            <circle cx="24" cy="30" r="2.8" fill="#1E293B" />
            <circle cx="40" cy="30" r="2.8" fill="#1E293B" />
            <circle cx="23.0" cy="28.9" r="1.1" fill="#FFFFFF" />
            <circle cx="39.0" cy="28.9" r="1.1" fill="#FFFFFF" />
            <path
                d="M26 42 Q32 46.5 38 42"
                fill="none"
                stroke="#582F0E"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
        </>
    ),
    "🙈": (
        <>
            <circle
                cx="11"
                cy="30"
                r="8"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <circle cx="11" cy="30" r="4.5" fill="#FDE68A" />
            <circle
                cx="53"
                cy="30"
                r="8"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <circle cx="53" cy="30" r="4.5" fill="#FDE68A" />
            <circle
                cx="32"
                cy="32"
                r="22"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.3"
            />
            <path
                d="M16 32 C16 21 24 19 32 23 C40 19 48 21 48 32 C48 45 41 52 32 52 C23 52 16 45 16 32Z"
                fill="#FDE68A"
            />
            <circle cx="24" cy="30" r="2.8" fill="#1E293B" />
            <circle cx="40" cy="30" r="2.8" fill="#1E293B" />
            <circle cx="23.0" cy="28.9" r="1.1" fill="#FFFFFF" />
            <circle cx="39.0" cy="28.9" r="1.1" fill="#FFFFFF" />
            <path
                d="M26 42 Q32 46.5 38 42"
                fill="none"
                stroke="#582F0E"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M14 25 C12 21 16 18 20 20 L29 27 C31 29 30 34 26 35 L16 32 C14 31 13 28 14 25Z"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <path
                d="M50 25 C52 21 48 18 44 20 L35 27 C33 29 34 34 38 35 L48 32 C50 31 51 28 50 25Z"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
        </>
    ),
    "🙉": (
        <>
            <circle
                cx="11"
                cy="30"
                r="8"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <circle cx="11" cy="30" r="4.5" fill="#FDE68A" />
            <circle
                cx="53"
                cy="30"
                r="8"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <circle cx="53" cy="30" r="4.5" fill="#FDE68A" />
            <circle
                cx="32"
                cy="32"
                r="22"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.3"
            />
            <path
                d="M16 32 C16 21 24 19 32 23 C40 19 48 21 48 32 C48 45 41 52 32 52 C23 52 16 45 16 32Z"
                fill="#FDE68A"
            />
            <circle cx="24" cy="30" r="2.8" fill="#1E293B" />
            <circle cx="40" cy="30" r="2.8" fill="#1E293B" />
            <circle cx="23.0" cy="28.9" r="1.1" fill="#FFFFFF" />
            <circle cx="39.0" cy="28.9" r="1.1" fill="#FFFFFF" />
            <path
                d="M26 42 Q32 46.5 38 42"
                fill="none"
                stroke="#582F0E"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <ellipse
                cx="11"
                cy="31"
                rx="6.5"
                ry="9"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.3"
            />
            <ellipse
                cx="53"
                cy="31"
                rx="6.5"
                ry="9"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.3"
            />
        </>
    ),
    "🙊": (
        <>
            <circle
                cx="11"
                cy="30"
                r="8"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <circle cx="11" cy="30" r="4.5" fill="#FDE68A" />
            <circle
                cx="53"
                cy="30"
                r="8"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <circle cx="53" cy="30" r="4.5" fill="#FDE68A" />
            <circle
                cx="32"
                cy="32"
                r="22"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.3"
            />
            <path
                d="M16 32 C16 21 24 19 32 23 C40 19 48 21 48 32 C48 45 41 52 32 52 C23 52 16 45 16 32Z"
                fill="#FDE68A"
            />
            <circle cx="24" cy="30" r="2.8" fill="#1E293B" />
            <circle cx="40" cy="30" r="2.8" fill="#1E293B" />
            <circle cx="23.0" cy="28.9" r="1.1" fill="#FFFFFF" />
            <circle cx="39.0" cy="28.9" r="1.1" fill="#FFFFFF" />
            <path
                d="M26 42 Q32 46.5 38 42"
                fill="none"
                stroke="#582F0E"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <ellipse
                cx="27"
                cy="44"
                rx="7.5"
                ry="6"
                transform="rotate(-15 27 44)"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
            <ellipse
                cx="37"
                cy="44"
                rx="7.5"
                ry="6"
                transform="rotate(15 37 44)"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.2"
            />
        </>
    ),
    "🐔": (
        <>
            <path
                d="M24 14 C23 7 30 6 32 11 C35 6 42 8 40 15 Z"
                fill="url(#srx-red)"
                stroke="#991B1B"
                strokeWidth="1.1"
            />
            <circle
                cx="32"
                cy="36"
                r="21"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.3"
            />
            <circle cx="23" cy="32" r="3.1" fill="#1E293B" />
            <circle cx="41" cy="32" r="3.1" fill="#1E293B" />
            <circle cx="22.0" cy="30.9" r="1.2" fill="#FFFFFF" />
            <circle cx="40.0" cy="30.9" r="1.2" fill="#FFFFFF" />
            <path
                d="M27 38 L32 45 L37 38 Z"
                fill="url(#srx-orange)"
                stroke="#C2410C"
                strokeWidth="1.1"
                strokeLinejoin="round"
            />
            <ellipse cx="32" cy="48.5" rx="4" ry="5" fill="url(#srx-red)" />
        </>
    ),
    "🐧": (
        <>
            <ellipse
                cx="32"
                cy="34"
                rx="22"
                ry="23"
                fill="url(#srx-dark)"
                stroke="#020617"
                strokeWidth="1.3"
            />
            <path
                d="M16 35 C16 24 23 21 32 25 C41 21 48 24 48 35 C48 47 41 55 32 55 C23 55 16 47 16 35Z"
                fill="#FFFFFF"
            />
            <circle cx="23.5" cy="32" r="3" fill="#1E293B" />
            <circle cx="40.5" cy="32" r="3" fill="#1E293B" />
            <circle cx="22.5" cy="30.9" r="1.1" fill="#FFFFFF" />
            <circle cx="39.5" cy="30.9" r="1.1" fill="#FFFFFF" />
            <path
                d="M26 39 L32 46 L38 39 Q32 36 26 39Z"
                fill="url(#srx-orange)"
                stroke="#C2410C"
                strokeWidth="1.1"
            />
        </>
    ),
    "🐦": (
        <>
            <path
                d="M14 40 C14 23 24 14 36 14 C46 14 52 21 52 30 C52 44 41 54 27 54 C19 54 14 48 14 40Z"
                fill="url(#srx-sky)"
                stroke="#0369A1"
                strokeWidth="1.3"
            />
            <path
                d="M24 34 C29 28 39 29 44 37 C37 43 27 42 24 34Z"
                fill="#0284C7"
            />
            <circle cx="42" cy="24" r="3" fill="#0F172A" />
            <circle cx="41" cy="23" r="1.1" fill="#FFFFFF" />
            <path
                d="M51 25 L59 29 L50 33 Z"
                fill="url(#srx-orange)"
                stroke="#C2410C"
                strokeWidth="1"
                strokeLinejoin="round"
            />
        </>
    ),
    "🦅": (
        <>
            <path
                d="M14 52 C14 35 20 26 32 26 C44 26 50 35 50 52 Z"
                fill="url(#srx-fur-brown)"
            />
            <circle
                cx="32"
                cy="24"
                r="15"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.2"
            />
            <path
                d="M22 20 L30 23 M42 20 L34 23"
                stroke="#1E293B"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <circle cx="26" cy="24" r="2.5" fill="#1E293B" />
            <circle cx="38" cy="24" r="2.5" fill="#1E293B" />
            <path
                d="M27 29 C30 26 34 26 37 29 L32 39 Z"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1.1"
                strokeLinejoin="round"
            />
        </>
    ),
    "🦉": (
        <>
            <ellipse
                cx="32"
                cy="35"
                rx="22"
                ry="23"
                fill="url(#srx-fur-brown)"
                stroke="#582F0E"
                strokeWidth="1.3"
            />
            <path
                d="M14 17 L18 25 L25 19 Z M50 17 L46 25 L39 19 Z"
                fill="#582F0E"
            />
            <circle
                cx="22.5"
                cy="30"
                r="9"
                fill="#FEF3C7"
                stroke="#92400E"
                strokeWidth="1.3"
            />
            <circle
                cx="41.5"
                cy="30"
                r="9"
                fill="#FEF3C7"
                stroke="#92400E"
                strokeWidth="1.3"
            />
            <circle cx="22.5" cy="30" r="4.2" fill="#0F172A" />
            <circle cx="21" cy="28.5" r="1.5" fill="#FFFFFF" />
            <circle cx="41.5" cy="30" r="4.2" fill="#0F172A" />
            <circle cx="40" cy="28.5" r="1.5" fill="#FFFFFF" />
            <path d="M29 37 L32 43 L35 37 Z" fill="url(#srx-gold)" />
        </>
    ),
    "🦋": (
        <>
            <path
                d="M32 31 C24 12 6 10 6 24 C6 33 16 36 27 34 C15 37 11 49 19 54 C26 57 31 46 32 38 Z"
                fill="url(#srx-sky)"
                stroke="#0369A1"
                strokeWidth="1.3"
            />
            <path
                d="M32 31 C40 12 58 10 58 24 C58 33 48 36 37 34 C49 37 53 49 45 54 C38 57 33 46 32 38 Z"
                fill="url(#srx-sky)"
                stroke="#0369A1"
                strokeWidth="1.3"
            />
            <circle cx="17" cy="24" r="4" fill="#BAE6FD" opacity="0.75" />
            <circle cx="47" cy="24" r="4" fill="#BAE6FD" opacity="0.75" />
            <rect
                x="29.5"
                y="18"
                width="5"
                height="28"
                rx="2.5"
                fill="#1E293B"
            />
            <path
                d="M30 18 Q26 10 22 10 M34 18 Q38 10 42 10"
                fill="none"
                stroke="#1E293B"
                strokeWidth="1.8"
                strokeLinecap="round"
            />
        </>
    ),
    "🐝": (
        <>
            <ellipse
                cx="26"
                cy="20"
                rx="8"
                ry="12"
                transform="rotate(-24 26 20)"
                fill="#E0F2FE"
                stroke="#38BDF8"
                strokeWidth="1.2"
            />
            <ellipse
                cx="38"
                cy="20"
                rx="8"
                ry="12"
                transform="rotate(24 38 20)"
                fill="#E0F2FE"
                stroke="#38BDF8"
                strokeWidth="1.2"
            />
            <ellipse
                cx="32"
                cy="39"
                rx="20"
                ry="13.5"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1.3"
            />
            <path
                d="M24 27 V51 M33 26 V52 M42 28 V50"
                stroke="#1E293B"
                strokeWidth="4.5"
            />
            <circle cx="17" cy="37" r="2.2" fill="#0F172A" />
            <path
                d="M51 39 L58 39"
                stroke="#1E293B"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
        </>
    ),
    "🐢": (
        <>
            <path
                d="M12 42 C12 24 22 18 35 18 C47 18 54 27 54 42 Z"
                fill="url(#srx-leaf)"
                stroke="#14532D"
                strokeWidth="1.4"
            />
            <path
                d="M22 22 L28 32 L40 32 L45 23 M28 32 L24 41 M40 32 L44 41"
                fill="none"
                stroke="#14532D"
                strokeWidth="1.5"
                opacity="0.65"
            />
            <circle
                cx="11"
                cy="37"
                r="7.5"
                fill="#4ADE80"
                stroke="#15803D"
                strokeWidth="1.2"
            />
            <circle cx="9" cy="35.5" r="1.8" fill="#0F172A" />
            <rect
                x="18"
                y="42"
                width="7"
                height="9"
                rx="3.5"
                fill="#4ADE80"
                stroke="#15803D"
                strokeWidth="1.1"
            />
            <rect
                x="41"
                y="42"
                width="7"
                height="9"
                rx="3.5"
                fill="#4ADE80"
                stroke="#15803D"
                strokeWidth="1.1"
            />
        </>
    ),
    "🐍": (
        <>
            <path
                d="M16 51 C16 42 48 44 48 34 C48 25 18 27 18 18 C18 12 26 9 36 11"
                fill="none"
                stroke="url(#srx-leaf)"
                strokeWidth="11"
                strokeLinecap="round"
            />
            <ellipse
                cx="39"
                cy="12"
                rx="9"
                ry="6.5"
                fill="url(#srx-leaf)"
                stroke="#15803D"
                strokeWidth="1.2"
            />
            <circle cx="41" cy="10.5" r="2" fill="#0F172A" />
            <path
                d="M48 13 L56 12 M53 12.5 L57 16"
                stroke="#EF4444"
                strokeWidth="1.8"
                strokeLinecap="round"
            />
        </>
    ),
    "🐙": (
        <>
            <path
                d="M14 45 C8 49 7 56 13 57 C18 57 19 50 22 47 M25 48 C23 55 26 59 30 57 M39 48 C41 55 38 59 34 57 M50 45 C56 49 57 56 51 57 C46 57 45 50 42 47"
                fill="none"
                stroke="#E11D48"
                strokeWidth="5.5"
                strokeLinecap="round"
            />
            <ellipse
                cx="32"
                cy="28"
                rx="20"
                ry="19"
                fill="url(#srx-h-red)"
                stroke="#9F1239"
                strokeWidth="1.3"
            />
            <circle cx="23.5" cy="31" r="3.2" fill="#1E293B" />
            <circle cx="40.5" cy="31" r="3.2" fill="#1E293B" />
            <circle cx="22.5" cy="29.9" r="1.2" fill="#FFFFFF" />
            <circle cx="39.5" cy="29.9" r="1.2" fill="#FFFFFF" />
            <circle cx="32" cy="39" r="3" fill="#4C0519" />
        </>
    ),
    "🐬": (
        <>
            <path
                d="M12 46 C14 24 28 11 45 14 C54 16 56 24 49 28 C54 31 54 36 47 36 C38 36 33 41 26 50 L16 55 L19 46 Z"
                fill="url(#srx-sky)"
                stroke="#0369A1"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path d="M27 17 L21 9 L35 14 Z" fill="#0284C7" />
            <circle cx="44" cy="22" r="2.2" fill="#0F172A" />
        </>
    ),
    "🐳": (
        <>
            <path
                d="M32 24 C32 14 25 9 19 13 M32 24 C32 14 39 9 45 13"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M10 39 C10 26 20 22 33 22 C44 22 50 29 50 38 C53 33 58 32 59 38 C56 43 51 44 48 45 C45 52 36 55 24 55 C14 55 10 48 10 39Z"
                fill="url(#srx-sky)"
                stroke="#0369A1"
                strokeWidth="1.3"
            />
            <path
                d="M11 44 H35 C34 51 28 55 21 55 C14 55 11 50 11 44Z"
                fill="#E0F2FE"
            />
            <circle cx="21" cy="37" r="2.6" fill="#0F172A" />
            <circle cx="20.2" cy="36.2" r="0.9" fill="#FFFFFF" />
        </>
    ),
    "🦄": (
        <>
            <path
                d="M32 4 L39 22 L28 21 Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M14 22 C18 14 28 14 32 20 C24 22 19 29 17 38 C11 35 10 27 14 22Z"
                fill="url(#srx-pink-grad)"
            />
            <path
                d="M20 24 C24 17 36 17 44 24 L53 38 C55 43 51 49 45 48 L36 45 L34 55 H18 L20 24Z"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <circle cx="38" cy="30" r="2.8" fill="#1E293B" />
            <circle cx="37.2" cy="29" r="1" fill="#FFFFFF" />
            <ellipse cx="48" cy="42" rx="4.5" ry="3.5" fill="#FBCFE8" />
        </>
    ),
    "🐉": (
        <>
            <path
                d="M14 48 C10 34 18 22 30 22 C38 22 44 17 48 13 C53 16 54 24 49 29 C54 33 52 44 42 48 C34 51 24 56 14 48Z"
                fill="url(#srx-leaf)"
                stroke="#14532D"
                strokeWidth="1.3"
            />
            <path
                d="M24 21 L28 13 L33 20 M36 18 L41 11 L43 17"
                fill="#FACC15"
                stroke="#CA8A04"
                strokeWidth="1"
            />
            <circle cx="43" cy="23" r="2.4" fill="#FEF08A" />
            <circle cx="43.5" cy="23" r="1.1" fill="#0F172A" />
            <path d="M51 27 L58 24 L56 30 Z" fill="url(#srx-fire-out)" />
        </>
    ),
    "🌹": (
        <>
            <path
                d="M32 38 Q30 50 32 60"
                fill="none"
                stroke="#15803D"
                strokeWidth="3.8"
                strokeLinecap="round"
            />
            <path
                d="M31 49 C22 48 16 42 15 39 C23 39 29 43 31 49Z"
                fill="url(#srx-leaf)"
                stroke="#14532D"
                strokeWidth="1"
            />
            <path
                d="M33 53 C42 52 48 46 49 43 C41 43 35 47 33 53Z"
                fill="url(#srx-leaf)"
                stroke="#14532D"
                strokeWidth="1"
            />
            <path
                d="M14 21 C14 9 23 6 32 6 C41 6 50 9 50 21 C50 35 41 42 32 42 C23 42 14 35 14 21Z"
                fill="url(#srx-h-red)"
                stroke="#881337"
                strokeWidth="1.2"
            />
            <path
                d="M21 17 C24 10 39 10 42 18 C44 26 36 32 27 29 C21 27 20 21 24 17 C28 14 36 15 36 21 C36 25 30 26 28 22"
                fill="none"
                stroke="#881337"
                strokeWidth="1.8"
                strokeLinecap="round"
            />
            <path
                d="M20 12 Q26 8 33 9"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    ),
    "🌸": (
        <>
            <g transform="rotate(0 32 32)">
                <path
                    d="M32 30 C23 18 24 7 30 9 L32 12 L34 9 C40 7 41 18 32 30Z"
                    fill="url(#srx-pink-grad)"
                    stroke="#DB2777"
                    strokeWidth="1"
                />
            </g>
            <g transform="rotate(72 32 32)">
                <path
                    d="M32 30 C23 18 24 7 30 9 L32 12 L34 9 C40 7 41 18 32 30Z"
                    fill="url(#srx-pink-grad)"
                    stroke="#DB2777"
                    strokeWidth="1"
                />
            </g>
            <g transform="rotate(144 32 32)">
                <path
                    d="M32 30 C23 18 24 7 30 9 L32 12 L34 9 C40 7 41 18 32 30Z"
                    fill="url(#srx-pink-grad)"
                    stroke="#DB2777"
                    strokeWidth="1"
                />
            </g>
            <g transform="rotate(216 32 32)">
                <path
                    d="M32 30 C23 18 24 7 30 9 L32 12 L34 9 C40 7 41 18 32 30Z"
                    fill="url(#srx-pink-grad)"
                    stroke="#DB2777"
                    strokeWidth="1"
                />
            </g>
            <g transform="rotate(288 32 32)">
                <path
                    d="M32 30 C23 18 24 7 30 9 L32 12 L34 9 C40 7 41 18 32 30Z"
                    fill="url(#srx-pink-grad)"
                    stroke="#DB2777"
                    strokeWidth="1"
                />
            </g>
            <circle
                cx="32"
                cy="32"
                r="5.5"
                fill="#FDE047"
                stroke="#CA8A04"
                strokeWidth="1.1"
            />
        </>
    ),
    "🌻": (
        <>
            <g transform="rotate(0 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(30 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(60 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(90 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(120 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(150 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(180 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(210 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(240 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(270 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(300 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <g transform="rotate(330 32 32)">
                <ellipse
                    cx="32"
                    cy="12"
                    rx="4.6"
                    ry="9.5"
                    fill="url(#srx-gold)"
                    stroke="#D97706"
                    strokeWidth="0.9"
                />
            </g>
            <circle
                cx="32"
                cy="32"
                r="13.5"
                fill="url(#srx-wood)"
                stroke="#451A03"
                strokeWidth="1.4"
            />
            <circle cx="28" cy="28" r="2" fill="#78350F" />
            <circle cx="36" cy="30" r="2" fill="#78350F" />
            <circle cx="31" cy="36" r="2" fill="#78350F" />
        </>
    ),
    "🌈": (
        <>
            <path
                d="M6 48 A26 26 0 0 1 58 48"
                fill="none"
                stroke="#EF4444"
                strokeWidth="5.5"
                strokeLinecap="round"
            />
            <path
                d="M11 48 A21 21 0 0 1 53 48"
                fill="none"
                stroke="#F97316"
                strokeWidth="5"
                strokeLinecap="round"
            />
            <path
                d="M15.5 48 A16.5 16.5 0 0 1 48.5 48"
                fill="none"
                stroke="#FACC15"
                strokeWidth="4.8"
                strokeLinecap="round"
            />
            <path
                d="M20 48 A12 12 0 0 1 44 48"
                fill="none"
                stroke="#22C55E"
                strokeWidth="4.5"
                strokeLinecap="round"
            />
            <path
                d="M24 48 A8 8 0 0 1 40 48"
                fill="none"
                stroke="#3B82F6"
                strokeWidth="4.2"
                strokeLinecap="round"
            />
            <path
                d="M27.5 48 A4.5 4.5 0 0 1 36.5 48"
                fill="none"
                stroke="#A855F7"
                strokeWidth="3.6"
                strokeLinecap="round"
            />
        </>
    ),
    "☀": (
        <>
            <line
                x1="32"
                y1="5"
                x2="32"
                y2="12"
                stroke="#F59E0B"
                strokeWidth="3.6"
                strokeLinecap="round"
                transform="rotate(0 32 32)"
            />
            <line
                x1="32"
                y1="5"
                x2="32"
                y2="12"
                stroke="#F59E0B"
                strokeWidth="3.6"
                strokeLinecap="round"
                transform="rotate(45 32 32)"
            />
            <line
                x1="32"
                y1="5"
                x2="32"
                y2="12"
                stroke="#F59E0B"
                strokeWidth="3.6"
                strokeLinecap="round"
                transform="rotate(90 32 32)"
            />
            <line
                x1="32"
                y1="5"
                x2="32"
                y2="12"
                stroke="#F59E0B"
                strokeWidth="3.6"
                strokeLinecap="round"
                transform="rotate(135 32 32)"
            />
            <line
                x1="32"
                y1="5"
                x2="32"
                y2="12"
                stroke="#F59E0B"
                strokeWidth="3.6"
                strokeLinecap="round"
                transform="rotate(180 32 32)"
            />
            <line
                x1="32"
                y1="5"
                x2="32"
                y2="12"
                stroke="#F59E0B"
                strokeWidth="3.6"
                strokeLinecap="round"
                transform="rotate(225 32 32)"
            />
            <line
                x1="32"
                y1="5"
                x2="32"
                y2="12"
                stroke="#F59E0B"
                strokeWidth="3.6"
                strokeLinecap="round"
                transform="rotate(270 32 32)"
            />
            <line
                x1="32"
                y1="5"
                x2="32"
                y2="12"
                stroke="#F59E0B"
                strokeWidth="3.6"
                strokeLinecap="round"
                transform="rotate(315 32 32)"
            />
            <circle
                cx="32"
                cy="32"
                r="15.5"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.3"
            />
            <ellipse
                cx="27"
                cy="25"
                rx="5.5"
                ry="3"
                fill="#FFFFFF"
                opacity="0.45"
                transform="rotate(-22 27 25)"
            />
        </>
    ),
    "🌙": (
        <>
            <path
                d="M40 9 C24 10 13 22 14 37 C15 51 28 59 42 56 C47 55 51 52 54 48 C42 50 31 42 30 30 C29 20 34 13 40 9Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
        </>
    ),
    "❄": (
        <>
            <g transform="rotate(0 32 32)">
                <line
                    x1="32"
                    y1="8"
                    x2="32"
                    y2="56"
                    stroke="url(#srx-sky)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                />
                <path
                    d="M26 14 L32 20 L38 14 M26 50 L32 44 L38 50"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </g>
            <g transform="rotate(60 32 32)">
                <line
                    x1="32"
                    y1="8"
                    x2="32"
                    y2="56"
                    stroke="url(#srx-sky)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                />
                <path
                    d="M26 14 L32 20 L38 14 M26 50 L32 44 L38 50"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </g>
            <g transform="rotate(120 32 32)">
                <line
                    x1="32"
                    y1="8"
                    x2="32"
                    y2="56"
                    stroke="url(#srx-sky)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                />
                <path
                    d="M26 14 L32 20 L38 14 M26 50 L32 44 L38 50"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </g>
            <circle
                cx="32"
                cy="32"
                r="4.5"
                fill="#E0F2FE"
                stroke="#0284C7"
                strokeWidth="1.4"
            />
        </>
    ),
    "🍀": (
        <>
            <path
                d="M32 34 Q31 49 38 59"
                fill="none"
                stroke="#15803D"
                strokeWidth="3.6"
                strokeLinecap="round"
            />
            <g transform="rotate(0 32 30)">
                <path
                    d="M32 30 C20 19 20 8 28 8 C31 8 32 11 32 13 C32 11 33 8 36 8 C44 8 44 19 32 30Z"
                    fill="url(#srx-leaf)"
                    stroke="#15803D"
                    strokeWidth="1.2"
                />
            </g>
            <g transform="rotate(90 32 30)">
                <path
                    d="M32 30 C20 19 20 8 28 8 C31 8 32 11 32 13 C32 11 33 8 36 8 C44 8 44 19 32 30Z"
                    fill="url(#srx-leaf)"
                    stroke="#15803D"
                    strokeWidth="1.2"
                />
            </g>
            <g transform="rotate(180 32 30)">
                <path
                    d="M32 30 C20 19 20 8 28 8 C31 8 32 11 32 13 C32 11 33 8 36 8 C44 8 44 19 32 30Z"
                    fill="url(#srx-leaf)"
                    stroke="#15803D"
                    strokeWidth="1.2"
                />
            </g>
            <g transform="rotate(270 32 30)">
                <path
                    d="M32 30 C20 19 20 8 28 8 C31 8 32 11 32 13 C32 11 33 8 36 8 C44 8 44 19 32 30Z"
                    fill="url(#srx-leaf)"
                    stroke="#15803D"
                    strokeWidth="1.2"
                />
            </g>
        </>
    ),
    "🍎": (
        <>
            <path
                d="M32 16 Q33 8 38 6"
                fill="none"
                stroke="#78350F"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M35 12 C42 7 49 9 48 15 C43 17 37 16 35 12Z"
                fill="url(#srx-leaf)"
                stroke="#15803D"
                strokeWidth="1"
            />
            <path
                d="M32 19 C22 14 10 21 10 34 C10 47 19 58 28 58 C30.5 58 31.5 56.5 32 56.5 C32.5 56.5 33.5 58 36 58 C45 58 54 47 54 34 C54 21 42 14 32 19Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.3"
            />
            <path
                d="M18 26 Q20 21 25 21"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.55"
            />
        </>
    ),
    "🍌": (
        <>
            <path
                d="M46 11 C53 24 49 42 35 51 C24 58 13 55 8 48 C18 47 31 41 38 29 C42 22 43 15 42 10 L46 11Z"
                fill="url(#srx-gold)"
                stroke="#CA8A04"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M42 10 L46 7 L48 11"
                fill="none"
                stroke="#78350F"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <path
                d="M39 28 Q33 39 21 46"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.55"
            />
        </>
    ),
    "🍉": (
        <>
            <path
                d="M8 28 A26 26 0 0 0 56 28 Z"
                fill="url(#srx-leaf)"
                stroke="#15803D"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <path d="M12 28 A22 22 0 0 0 52 28 Z" fill="#DCFCE7" />
            <path d="M15 28 A19 19 0 0 0 49 28 Z" fill="url(#srx-h-red)" />
            <circle cx="24" cy="34" r="1.6" fill="#1E293B" />
            <circle cx="32" cy="39" r="1.6" fill="#1E293B" />
            <circle cx="40" cy="34" r="1.6" fill="#1E293B" />
            <circle cx="32" cy="32" r="1.5" fill="#1E293B" />
        </>
    ),
    "🍓": (
        <>
            <path
                d="M13 24 C13 15 22 14 32 14 C42 14 51 15 51 24 C51 39 40 57 32 57 C24 57 13 39 13 24Z"
                fill="url(#srx-h-red)"
                stroke="#9F1239"
                strokeWidth="1.3"
            />
            <path
                d="M18 16 L26 20 L32 12 L38 20 L46 16 L39 23 L32 20 L25 23 Z"
                fill="url(#srx-leaf)"
                stroke="#15803D"
                strokeWidth="1"
                strokeLinejoin="round"
            />
            <circle cx="24" cy="29" r="1.4" fill="#FEF08A" />
            <circle cx="32" cy="31" r="1.4" fill="#FEF08A" />
            <circle cx="40" cy="29" r="1.4" fill="#FEF08A" />
            <circle cx="27" cy="40" r="1.4" fill="#FEF08A" />
            <circle cx="37" cy="40" r="1.4" fill="#FEF08A" />
            <circle cx="32" cy="48" r="1.4" fill="#FEF08A" />
        </>
    ),
    "🍒": (
        <>
            <path
                d="M21 36 Q26 17 36 10 Q42 18 45 36"
                fill="none"
                stroke="#15803D"
                strokeWidth="2.8"
                strokeLinecap="round"
            />
            <path
                d="M36 10 C44 6 51 9 49 15 C44 17 38 15 36 10Z"
                fill="url(#srx-leaf)"
            />
            <circle
                cx="20"
                cy="44"
                r="12"
                fill="url(#srx-h-red)"
                stroke="#881337"
                strokeWidth="1.2"
            />
            <circle
                cx="44"
                cy="45"
                r="12"
                fill="url(#srx-h-red)"
                stroke="#881337"
                strokeWidth="1.2"
            />
            <circle cx="16" cy="40" r="2.6" fill="#FFFFFF" opacity="0.55" />
            <circle cx="40" cy="41" r="2.6" fill="#FFFFFF" opacity="0.55" />
        </>
    ),
    "🥭": (
        <>
            <path
                d="M40 12 Q45 7 50 11 C46 15 42 15 40 12Z"
                fill="url(#srx-leaf)"
            />
            <path
                d="M42 14 C53 20 53 38 42 49 C33 58 17 59 13 50 C10 43 16 32 23 23 C29 15 36 11 42 14Z"
                fill="url(#srx-orange)"
                stroke="#C2410C"
                strokeWidth="1.3"
            />
            <path
                d="M25 26 Q29 20 35 19"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    ),
    "🍍": (
        <>
            <path
                d="M32 5 L27 21 L18 11 L24 23 L40 23 L46 11 L37 21 Z"
                fill="url(#srx-leaf)"
                stroke="#15803D"
                strokeWidth="1.1"
                strokeLinejoin="round"
            />
            <ellipse
                cx="32"
                cy="40"
                rx="16.5"
                ry="19"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1.3"
            />
            <path
                d="M20 30 L44 48 M18 40 L38 56 M24 24 L46 40 M44 30 L20 48 M46 40 L26 56 M40 24 L18 40"
                stroke="#B45309"
                strokeWidth="1.2"
                opacity="0.55"
            />
        </>
    ),
    "🥑": (
        <>
            <path
                d="M32 7 C23 7 18 17 15 29 C12 42 17 57 32 57 C47 57 52 42 49 29 C46 17 41 7 32 7Z"
                fill="#15803D"
                stroke="#14532D"
                strokeWidth="1.4"
            />
            <path
                d="M32 11 C25 11 21 20 19 30 C16.5 41 21 53 32 53 C43 53 47.5 41 45 30 C43 20 39 11 32 11Z"
                fill="#BEF264"
            />
            <circle
                cx="32"
                cy="40"
                r="9.5"
                fill="url(#srx-wood)"
                stroke="#451A03"
                strokeWidth="1.1"
            />
            <circle cx="29" cy="37" r="2.2" fill="#FFFFFF" opacity="0.4" />
        </>
    ),
    "🌶": (
        <>
            <path
                d="M44 10 Q48 16 44 21"
                fill="none"
                stroke="#15803D"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <path
                d="M41 18 C48 21 47 36 37 47 C27 57 12 58 8 53 C18 50 26 42 31 30 C34 23 36 16 41 18Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.3"
            />
            <path
                d="M38 28 Q33 38 24 46"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    ),
    "🍕": (
        <>
            <path
                d="M10 15 Q32 6 54 15 L32 57 Z"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M8 16 Q32 6 56 16 L53 23 Q32 14 11 23 Z"
                fill="url(#srx-orange)"
                stroke="#C2410C"
                strokeWidth="1.2"
            />
            <circle cx="27" cy="28" r="4.5" fill="url(#srx-red)" />
            <circle cx="38" cy="31" r="4.2" fill="url(#srx-red)" />
            <circle cx="31" cy="42" r="4" fill="url(#srx-red)" />
            <circle cx="23" cy="36" r="1.8" fill="#15803D" />
            <circle cx="36" cy="22" r="1.8" fill="#15803D" />
        </>
    ),
    "🍔": (
        <>
            <path
                d="M10 29 C10 14 20 11 32 11 C44 11 54 14 54 29 Z"
                fill="url(#srx-orange)"
                stroke="#B45309"
                strokeWidth="1.2"
            />
            <circle cx="22" cy="18" r="1.4" fill="#FEF3C7" />
            <circle cx="32" cy="16" r="1.4" fill="#FEF3C7" />
            <circle cx="42" cy="18" r="1.4" fill="#FEF3C7" />
            <path
                d="M8 31 Q16 35 24 31 T40 31 T56 31"
                fill="none"
                stroke="#22C55E"
                strokeWidth="4.5"
                strokeLinecap="round"
            />
            <rect
                x="9"
                y="34"
                width="46"
                height="8.5"
                rx="4"
                fill="url(#srx-wood)"
                stroke="#451A03"
                strokeWidth="1.2"
            />
            <path d="M14 34 L24 41 L34 34 L44 41 L50 34" fill="#FACC15" />
            <path
                d="M11 43 H53 C53 50 47 53 32 53 C17 53 11 50 11 43Z"
                fill="url(#srx-orange)"
                stroke="#B45309"
                strokeWidth="1.2"
            />
        </>
    ),
    "🍟": (
        <>
            <rect
                x="16"
                y="10"
                width="5.5"
                height="24"
                rx="2"
                fill="url(#srx-gold)"
                stroke="#CA8A04"
                strokeWidth="1"
            />
            <rect
                x="23"
                y="7"
                width="5.5"
                height="27"
                rx="2"
                fill="url(#srx-gold)"
                stroke="#CA8A04"
                strokeWidth="1"
            />
            <rect
                x="30"
                y="9"
                width="5.5"
                height="25"
                rx="2"
                fill="url(#srx-gold)"
                stroke="#CA8A04"
                strokeWidth="1"
            />
            <rect
                x="37"
                y="7"
                width="5.5"
                height="27"
                rx="2"
                fill="url(#srx-gold)"
                stroke="#CA8A04"
                strokeWidth="1"
            />
            <rect
                x="43"
                y="12"
                width="5.5"
                height="22"
                rx="2"
                fill="url(#srx-gold)"
                stroke="#CA8A04"
                strokeWidth="1"
            />
            <path
                d="M12 27 Q32 34 52 27 L47 56 C46 58 18 58 17 56 Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <ellipse cx="32" cy="43" rx="6" ry="4" fill="#FACC15" />
        </>
    ),
    "🌭": (
        <>
            <g transform="rotate(-35 32 32)">
                <rect
                    x="8"
                    y="21"
                    width="48"
                    height="22"
                    rx="11"
                    fill="url(#srx-orange)"
                    stroke="#B45309"
                    strokeWidth="1.3"
                />
                <rect
                    x="4"
                    y="26"
                    width="56"
                    height="12"
                    rx="6"
                    fill="url(#srx-h-red)"
                    stroke="#991B1B"
                    strokeWidth="1.2"
                />
                <path
                    d="M10 32 Q15 28 20 32 T30 32 T40 32 T50 32"
                    fill="none"
                    stroke="#FDE047"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                />
            </g>
        </>
    ),
    "🌮": (
        <>
            <path
                d="M10 42 C12 24 22 18 32 18 C42 18 52 24 54 42 Z"
                fill="#22C55E"
            />
            <circle cx="24" cy="27" r="4" fill="#EF4444" />
            <circle cx="38" cy="26" r="4" fill="#FACC15" />
            <circle cx="31" cy="24" r="3.5" fill="#78350F" />
            <path
                d="M7 44 C7 29 18 24 32 24 C46 24 57 29 57 44 C57 50 47 52 32 52 C17 52 7 50 7 44Z"
                fill="url(#srx-gold)"
                stroke="#CA8A04"
                strokeWidth="1.4"
            />
            <circle cx="20" cy="39" r="1.4" fill="#B45309" opacity="0.5" />
            <circle cx="34" cy="36" r="1.4" fill="#B45309" opacity="0.5" />
            <circle cx="44" cy="41" r="1.4" fill="#B45309" opacity="0.5" />
        </>
    ),
    "🍗": (
        <>
            <path
                d="M36 36 L50 50"
                stroke="#F8FAFC"
                strokeWidth="6.5"
                strokeLinecap="round"
            />
            <circle
                cx="52"
                cy="48"
                r="4"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1"
            />
            <circle
                cx="48"
                cy="53"
                r="4"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1"
            />
            <path
                d="M14 14 C23 8 38 14 42 26 C44 33 41 40 35 42 C25 44 10 34 10 22 C10 18 11.5 15.5 14 14Z"
                fill="url(#srx-fur-brown)"
                stroke="#78350F"
                strokeWidth="1.3"
            />
            <path
                d="M18 18 Q24 15 30 19"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.6"
                strokeLinecap="round"
                opacity="0.45"
            />
        </>
    ),
    "🍖": (
        <>
            <path
                d="M10 32 H54"
                stroke="#F8FAFC"
                strokeWidth="7"
                strokeLinecap="round"
            />
            <circle
                cx="10"
                cy="29"
                r="3.8"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1"
            />
            <circle
                cx="10"
                cy="35"
                r="3.8"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1"
            />
            <circle
                cx="54"
                cy="29"
                r="3.8"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1"
            />
            <circle
                cx="54"
                cy="35"
                r="3.8"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1"
            />
            <ellipse
                cx="32"
                cy="32"
                rx="18"
                ry="15"
                fill="url(#srx-fur-brown)"
                stroke="#78350F"
                strokeWidth="1.3"
            />
            <path
                d="M22 24 Q32 20 42 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.45"
            />
        </>
    ),
    "🍜": (
        <>
            <path
                d="M20 8 L32 24 M30 7 L39 24"
                stroke="#78350F"
                strokeWidth="2.6"
                strokeLinecap="round"
            />
            <path
                d="M18 28 Q25 18 32 28 T46 28"
                fill="none"
                stroke="#FDE047"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <path
                d="M10 31 H54 C54 47 45 56 32 56 C19 56 10 47 10 31Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.3"
            />
            <rect x="22" y="55" width="20" height="4" rx="2" fill="#7F1D1D" />
            <path
                d="M16 39 H48"
                stroke="#FACC15"
                strokeWidth="2.4"
                strokeDasharray="4 3"
            />
        </>
    ),
    "🍣": (
        <>
            <rect
                x="12"
                y="28"
                width="40"
                height="20"
                rx="9"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1.3"
            />
            <path
                d="M9 32 C9 20 19 16 32 16 C45 16 55 20 55 32 C55 36 45 37 32 37 C19 37 9 36 9 32Z"
                fill="url(#srx-orange)"
                stroke="#C2410C"
                strokeWidth="1.2"
            />
            <path
                d="M18 20 L24 34 M30 18 L36 35 M42 20 L46 33"
                stroke="#FED7AA"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
        </>
    ),
    "🍩": (
        <>
            <circle
                cx="32"
                cy="32"
                r="24"
                fill="url(#srx-orange)"
                stroke="#B45309"
                strokeWidth="1.4"
            />
            <path
                d="M10 30 C10 17 20 9 32 9 C44 9 54 17 54 30 C52 36 47 33 44 37 C40 41 36 35 32 39 C28 35 24 41 20 37 C17 33 12 36 10 30Z"
                fill="url(#srx-pink-grad)"
            />
            <circle
                cx="32"
                cy="32"
                r="8.5"
                fill="#FFFFFF"
                fillOpacity="0.92"
                stroke="#B45309"
                strokeWidth="1.3"
            />
            <rect
                x="20"
                y="16"
                width="5"
                height="2.2"
                rx="1"
                fill="#FDE047"
                transform="rotate(25 22 17)"
            />
            <rect
                x="38"
                y="15"
                width="5"
                height="2.2"
                rx="1"
                fill="#38BDF8"
                transform="rotate(-30 40 16)"
            />
            <rect
                x="43"
                y="26"
                width="5"
                height="2.2"
                rx="1"
                fill="#4ADE80"
                transform="rotate(40 45 27)"
            />
        </>
    ),
    "🍪": (
        <>
            <circle
                cx="32"
                cy="32"
                r="24"
                fill="url(#srx-fur-brown)"
                stroke="#78350F"
                strokeWidth="1.4"
            />
            <circle cx="22" cy="22" r="3.4" fill="#3B2314" />
            <circle cx="39" cy="20" r="3" fill="#3B2314" />
            <circle cx="44" cy="35" r="3.5" fill="#3B2314" />
            <circle cx="29" cy="36" r="3.2" fill="#3B2314" />
            <circle cx="20" cy="41" r="2.8" fill="#3B2314" />
            <circle cx="37" cy="46" r="2.8" fill="#3B2314" />
        </>
    ),
    "🎂": (
        <>
            <ellipse cx="32" cy="57" rx="26" ry="4.5" fill="#CBD5E1" />
            <rect
                x="10"
                y="34"
                width="44"
                height="21"
                rx="5"
                fill="url(#srx-wood)"
                stroke="#451A03"
                strokeWidth="1.2"
            />
            <path
                d="M10 38 C10 32 16 30 32 30 C48 30 54 32 54 38 C54 43 49 43 46 40 C43 44 39 44 36 40 C32 45 28 45 24 40 C21 44 17 44 14 40 C12 42 10 41 10 38Z"
                fill="url(#srx-pink-grad)"
            />
            <rect
                x="20"
                y="16"
                width="4.5"
                height="15"
                rx="1.6"
                fill="#38BDF8"
            />
            <rect
                x="29.8"
                y="13"
                width="4.5"
                height="18"
                rx="1.6"
                fill="#FACC15"
            />
            <rect
                x="39.5"
                y="16"
                width="4.5"
                height="15"
                rx="1.6"
                fill="#4ADE80"
            />
            <path
                d="M22.2 6 C25 10 25 14 22.2 15.5 C19.5 14 19.5 10 22.2 6Z"
                fill="url(#srx-fire-out)"
            />
            <path
                d="M32 3 C34.8 7 34.8 11 32 12.5 C29.2 11 29.2 7 32 3Z"
                fill="url(#srx-fire-out)"
            />
            <path
                d="M41.7 6 C44.5 10 44.5 14 41.7 15.5 C39 14 39 10 41.7 6Z"
                fill="url(#srx-fire-out)"
            />
        </>
    ),
    "🍰": (
        <>
            <path
                d="M10 28 L46 16 L54 28 V52 H10 Z"
                fill="#FFFDF5"
                stroke="#CBD5E1"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <rect x="10" y="37" width="44" height="5" fill="#F472B6" />
            <circle cx="32" cy="18" r="6" fill="url(#srx-h-red)" />
            <path d="M30 12 L34 12 L32 9 Z" fill="#22C55E" />
        </>
    ),
    "🍫": (
        <>
            <rect
                x="15"
                y="7"
                width="34"
                height="50"
                rx="4"
                fill="url(#srx-wood)"
                stroke="#451A03"
                strokeWidth="1.4"
            />
            <path
                d="M15 20 H49 M15 32 H49 M32 7 V32"
                stroke="#451A03"
                strokeWidth="1.8"
            />
            <path
                d="M14 33 L50 27 V55 C50 57 48 58 46 58 H18 C16 58 14 57 14 55 Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.2"
            />
            <path d="M14 33 L50 27 L50 32 L14 38 Z" fill="#F8FAFC" />
        </>
    ),
    "🍿": (
        <>
            <circle
                cx="22"
                cy="19"
                r="7"
                fill="#FEF08A"
                stroke="#EAB308"
                strokeWidth="1"
            />
            <circle
                cx="32"
                cy="15"
                r="7.5"
                fill="#FFFBEB"
                stroke="#EAB308"
                strokeWidth="1"
            />
            <circle
                cx="42"
                cy="19"
                r="7"
                fill="#FEF08A"
                stroke="#EAB308"
                strokeWidth="1"
            />
            <path
                d="M14 24 H50 L45 57 H19 Z"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <path
                d="M22 24 L24 57 M32 24 V57 M42 24 L40 57"
                stroke="#EF4444"
                strokeWidth="5"
            />
        </>
    ),
    "☕": (
        <>
            <path
                d="M24 14 Q21 9 25 5 M32 14 Q29 9 33 5 M40 14 Q37 9 41 5"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M46 25 H52 C56 25 57 38 51 39 H45"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="4.2"
                strokeLinecap="round"
            />
            <path
                d="M14 22 H47 V37 C47 47 40 53 30.5 53 C21 53 14 47 14 37 Z"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.3"
            />
            <ellipse cx="30.5" cy="22" rx="16.5" ry="4.5" fill="#78350F" />
            <ellipse cx="30.5" cy="55" rx="21" ry="4" fill="#CBD5E1" />
        </>
    ),
    "🍵": (
        <>
            <path
                d="M26 14 Q24 9 27 6 M36 14 Q34 9 37 6"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M11 25 H53 C53 43 44 54 32 54 C20 54 11 43 11 25Z"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.3"
            />
            <ellipse
                cx="32"
                cy="25"
                rx="21"
                ry="5.5"
                fill="url(#srx-leaf)"
                stroke="#15803D"
                strokeWidth="1.2"
            />
        </>
    ),
    "🥤": (
        <>
            <path
                d="M35 16 L39 6 H48"
                fill="none"
                stroke="#EF4444"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M17 20 H47 L43 56 H21 Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
            <rect
                x="14"
                y="16"
                width="36"
                height="6"
                rx="3"
                fill="#F8FAFC"
                stroke="#94A3B8"
                strokeWidth="1.2"
            />
            <path
                d="M21 34 H43"
                stroke="#FFFFFF"
                strokeWidth="4"
                opacity="0.8"
            />
        </>
    ),
    "🍺": (
        <>
            <path
                d="M44 24 H52 C56 24 56 44 52 44 H44"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="4.5"
                strokeLinecap="round"
            />
            <rect
                x="13"
                y="19"
                width="32"
                height="38"
                rx="5"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1.3"
            />
            <path
                d="M11 21 C11 13 18 11 24 14 C27 9 37 9 40 14 C46 12 48 18 46 23 H11 Z"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1.2"
            />
            <path
                d="M21 28 V49 M29 28 V49 M37 28 V49"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.45"
            />
        </>
    ),
    "🍷": (
        <>
            <path
                d="M18 10 H46 V24 C46 34 40 40 32 40 C24 40 18 34 18 24 Z"
                fill="#F8FAFC"
                fillOpacity="0.7"
                stroke="#94A3B8"
                strokeWidth="1.6"
            />
            <path
                d="M20 22 H44 V24 C44 33 38.5 38 32 38 C25.5 38 20 33 20 24 Z"
                fill="url(#srx-h-red)"
            />
            <path
                d="M32 40 V55 M22 56 H42"
                stroke="#94A3B8"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
        </>
    ),
    "🥂": (
        <>
            <g transform="rotate(-14 24 38)">
                <path
                    d="M16 10 H28 L26 35 C25 39 19 39 18 35 Z"
                    fill="#FEF08A"
                    stroke="#CA8A04"
                    strokeWidth="1.2"
                />
                <path
                    d="M22 38 V54 M16 55 H28"
                    stroke="#94A3B8"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                />
            </g>
            <g transform="rotate(14 40 38)">
                <path
                    d="M36 10 H48 L46 35 C45 39 39 39 38 35 Z"
                    fill="#FEF08A"
                    stroke="#CA8A04"
                    strokeWidth="1.2"
                />
                <path
                    d="M42 38 V54 M36 55 H48"
                    stroke="#94A3B8"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                />
            </g>
            <path
                d="M32 5 V11 M25 7 L28 11 M39 7 L36 11"
                stroke="#F59E0B"
                strokeWidth="2.2"
                strokeLinecap="round"
            />
        </>
    ),
    "⚽": (
        <>
            <circle
                cx="32"
                cy="32"
                r="25"
                fill="url(#srx-pale)"
                stroke="#64748B"
                strokeWidth="1.5"
            />
            <polygon
                points="32,22 41,28.5 37.5,39 26.5,39 23,28.5"
                fill="#1E293B"
            />
            <path
                d="M32 22 V10 M41 28.5 L53 24 M37.5 39 L45 50 M26.5 39 L19 50 M23 28.5 L11 24"
                stroke="#1E293B"
                strokeWidth="2.2"
            />
            <circle cx="32" cy="9" r="4" fill="#1E293B" />
            <circle cx="54" cy="24" r="3.5" fill="#1E293B" />
            <circle cx="10" cy="24" r="3.5" fill="#1E293B" />
        </>
    ),
    "🏀": (
        <>
            <circle
                cx="32"
                cy="32"
                r="25"
                fill="url(#srx-orange)"
                stroke="#9A3412"
                strokeWidth="1.5"
            />
            <path
                d="M7 32 H57 M32 7 V57 M14 14 Q26 32 14 50 M50 14 Q38 32 50 50"
                fill="none"
                stroke="#431407"
                strokeWidth="2.4"
            />
        </>
    ),
    "🏏": (
        <>
            <g transform="rotate(42 32 32)">
                <rect
                    x="29"
                    y="5"
                    width="6"
                    height="17"
                    rx="2.5"
                    fill="#1E293B"
                />
                <rect
                    x="24"
                    y="21"
                    width="16"
                    height="36"
                    rx="4"
                    fill="url(#srx-gold)"
                    stroke="#B45309"
                    strokeWidth="1.3"
                />
                <line
                    x1="32"
                    y1="22"
                    x2="32"
                    y2="55"
                    stroke="#D97706"
                    strokeWidth="1.5"
                    opacity="0.6"
                />
            </g>
            <circle
                cx="47"
                cy="45"
                r="8"
                fill="url(#srx-h-red)"
                stroke="#881337"
                strokeWidth="1.2"
            />
            <path
                d="M41 42 Q47 46 53 48"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                strokeDasharray="2.5 2"
            />
        </>
    ),
    "🏈": (
        <>
            <g transform="rotate(-38 32 32)">
                <ellipse
                    cx="32"
                    cy="32"
                    rx="27"
                    ry="16"
                    fill="url(#srx-wood)"
                    stroke="#451A03"
                    strokeWidth="1.4"
                />
                <path
                    d="M14 20 V44 M50 20 V44"
                    stroke="#FFFFFF"
                    strokeWidth="3"
                />
                <path
                    d="M22 32 H42 M26 27 V37 M32 27 V37 M38 27 V37"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                />
            </g>
        </>
    ),
    "🎾": (
        <>
            <circle
                cx="32"
                cy="32"
                r="25"
                fill="#A3E635"
                stroke="#4D7C0F"
                strokeWidth="1.5"
            />
            <path
                d="M14 14 Q28 32 14 50 M50 14 Q36 32 50 50"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
        </>
    ),
    "🏐": (
        <>
            <circle
                cx="32"
                cy="32"
                r="25"
                fill="url(#srx-pale)"
                stroke="#64748B"
                strokeWidth="1.5"
            />
            <path
                d="M32 7 Q42 22 32 32 Q22 42 32 57 M10 21 Q24 20 32 32 Q42 42 54 43 M54 21 Q40 20 32 32 Q22 42 10 43"
                fill="none"
                stroke="#64748B"
                strokeWidth="2"
            />
        </>
    ),
    "🎮": (
        <>
            <path
                d="M16 21 H48 C55 21 59 31 57 44 C56 50 50 51 46 46 L42 41 H22 L18 46 C14 51 8 50 7 44 C5 31 9 21 16 21Z"
                fill="url(#srx-dark)"
                stroke="#020617"
                strokeWidth="1.4"
            />
            <path
                d="M19 28 V38 M14 33 H24"
                stroke="#E2E8F0"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <circle cx="44" cy="29" r="2.5" fill="#22C55E" />
            <circle cx="49" cy="34" r="2.5" fill="#EF4444" />
            <circle cx="39" cy="34" r="2.5" fill="#3B82F6" />
            <circle cx="44" cy="38" r="2.5" fill="#FACC15" />
        </>
    ),
    "🎯": (
        <>
            <circle cx="32" cy="34" r="23" fill="url(#srx-h-red)" />
            <circle cx="32" cy="34" r="16.5" fill="#FFFFFF" />
            <circle cx="32" cy="34" r="10.5" fill="url(#srx-h-red)" />
            <circle cx="32" cy="34" r="4.8" fill="#FFFFFF" />
            <path
                d="M32 34 L53 13"
                stroke="#1E293B"
                strokeWidth="3.4"
                strokeLinecap="round"
            />
            <path
                d="M47 11 L57 9 L55 19 L49 17 Z"
                fill="#38BDF8"
                stroke="#0284C7"
                strokeWidth="1"
            />
        </>
    ),
    "🎲": (
        <>
            <rect
                x="9"
                y="9"
                width="46"
                height="46"
                rx="10"
                fill="url(#srx-pale)"
                stroke="#94A3B8"
                strokeWidth="1.6"
            />
            <circle cx="21" cy="21" r="4.2" fill="#1E293B" />
            <circle cx="43" cy="21" r="4.2" fill="#1E293B" />
            <circle cx="32" cy="32" r="4.2" fill="#EF4444" />
            <circle cx="21" cy="43" r="4.2" fill="#1E293B" />
            <circle cx="43" cy="43" r="4.2" fill="#1E293B" />
        </>
    ),
    "🎬": (
        <>
            <rect
                x="9"
                y="24"
                width="46"
                height="31"
                rx="4"
                fill="url(#srx-dark)"
                stroke="#020617"
                strokeWidth="1.4"
            />
            <g transform="rotate(-14 10 24)">
                <rect
                    x="9"
                    y="13"
                    width="46"
                    height="11"
                    rx="2.5"
                    fill="#1E293B"
                />
                <path
                    d="M16 13 L22 24 M28 13 L34 24 M40 13 L46 24"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                />
            </g>
            <path
                d="M15 36 H49 M15 44 H49"
                stroke="#64748B"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </>
    ),
    "🎧": (
        <>
            <path
                d="M12 36 V31 C12 17 21 9 32 9 C43 9 52 17 52 31 V36"
                fill="none"
                stroke="url(#srx-dark)"
                strokeWidth="6"
                strokeLinecap="round"
            />
            <rect
                x="7"
                y="32"
                width="11"
                height="21"
                rx="5.5"
                fill="url(#srx-sky)"
                stroke="#0369A1"
                strokeWidth="1.3"
            />
            <rect
                x="46"
                y="32"
                width="11"
                height="21"
                rx="5.5"
                fill="url(#srx-sky)"
                stroke="#0369A1"
                strokeWidth="1.3"
            />
        </>
    ),
    "🎵": (
        <>
            <path
                d="M27 46 V14 L50 10 V41"
                fill="none"
                stroke="url(#srx-purple)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M27 21 L50 17"
                stroke="url(#srx-purple)"
                strokeWidth="4.5"
            />
            <ellipse
                cx="21"
                cy="47"
                rx="8"
                ry="6"
                transform="rotate(-18 21 47)"
                fill="url(#srx-purple)"
            />
            <ellipse
                cx="44"
                cy="42"
                rx="8"
                ry="6"
                transform="rotate(-18 44 42)"
                fill="url(#srx-purple)"
            />
        </>
    ),
    "🎶": (
        <>
            <path
                d="M17 48 V20 L34 16 V44"
                fill="none"
                stroke="url(#srx-sky)"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <ellipse cx="13" cy="48" rx="6" ry="4.5" fill="url(#srx-sky)" />
            <ellipse cx="30" cy="44" rx="6" ry="4.5" fill="url(#srx-sky)" />
            <path
                d="M44 38 V12 L55 15"
                fill="none"
                stroke="url(#srx-pink-grad)"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <ellipse
                cx="40"
                cy="39"
                rx="6"
                ry="4.5"
                fill="url(#srx-pink-grad)"
            />
        </>
    ),
    "🎤": (
        <>
            <g transform="rotate(42 32 32)">
                <rect
                    x="27"
                    y="29"
                    width="10"
                    height="27"
                    rx="4"
                    fill="url(#srx-dark)"
                />
                <circle
                    cx="32"
                    cy="20"
                    r="12"
                    fill="url(#srx-silver)"
                    stroke="#475569"
                    strokeWidth="1.4"
                />
                <path d="M20 20 H44" stroke="#334155" strokeWidth="3" />
            </g>
        </>
    ),
    "🎸": (
        <>
            <g transform="rotate(42 32 32)">
                <rect
                    x="29"
                    y="5"
                    width="6"
                    height="31"
                    rx="2"
                    fill="url(#srx-wood)"
                />
                <path
                    d="M22 33 C17 34 15 41 19 45 C14 51 19 59 32 59 C45 59 50 51 45 45 C49 41 47 34 42 33 Z"
                    fill="url(#srx-h-red)"
                    stroke="#991B1B"
                    strokeWidth="1.3"
                />
                <circle cx="32" cy="46" r="4.5" fill="#FFFFFF" />
            </g>
        </>
    ),
    "🚀": (
        <>
            <g transform="rotate(45 32 32)">
                <path d="M25 46 L32 61 L39 46 Z" fill="url(#srx-fire-out)" />
                <path
                    d="M22 34 L12 46 L23 45 Z M42 34 L52 46 L41 45 Z"
                    fill="url(#srx-h-red)"
                />
                <path
                    d="M32 5 C41 13 43 27 41 45 H23 C21 27 23 13 32 5Z"
                    fill="url(#srx-pale)"
                    stroke="#64748B"
                    strokeWidth="1.3"
                />
                <path
                    d="M26 14 H38 C36 9 34 6 32 5 C30 6 28 9 26 14Z"
                    fill="url(#srx-h-red)"
                />
                <circle
                    cx="32"
                    cy="26"
                    r="5.5"
                    fill="url(#srx-sky)"
                    stroke="#0369A1"
                    strokeWidth="1.4"
                />
            </g>
        </>
    ),
    "✈": (
        <>
            <g transform="rotate(45 32 32)">
                <path
                    d="M32 5 C35 5 37 10 37 18 L57 34 V39 L37 33 V48 L45 54 V58 L32 54 L19 58 V54 L27 48 V33 L7 39 V34 L27 18 C27 10 29 5 32 5Z"
                    fill="url(#srx-sky)"
                    stroke="#0369A1"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                />
            </g>
        </>
    ),
    "🚗": (
        <>
            <path
                d="M14 33 L20 20 C22 17 26 16 32 16 C38 16 42 17 44 20 L50 33 Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.2"
            />
            <path d="M21 22 H43 L46 31 H18 Z" fill="#BAE6FD" />
            <rect
                x="7"
                y="31"
                width="50"
                height="16"
                rx="6"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.3"
            />
            <circle cx="19" cy="47" r="6.5" fill="#1E293B" />
            <circle cx="19" cy="47" r="2.8" fill="#CBD5E1" />
            <circle cx="45" cy="47" r="6.5" fill="#1E293B" />
            <circle cx="45" cy="47" r="2.8" fill="#CBD5E1" />
            <rect
                x="10"
                y="36"
                width="5"
                height="3.5"
                rx="1.5"
                fill="#FEF08A"
            />
            <rect
                x="49"
                y="36"
                width="5"
                height="3.5"
                rx="1.5"
                fill="#FEF08A"
            />
        </>
    ),
    "🏠": (
        <>
            <rect
                x="14"
                y="29"
                width="36"
                height="27"
                rx="2.5"
                fill="url(#srx-cream)"
                stroke="#CA8A04"
                strokeWidth="1.3"
            />
            <path
                d="M7 32 L32 10 L57 32 Z"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <rect
                x="27"
                y="40"
                width="10"
                height="16"
                rx="1.5"
                fill="url(#srx-wood)"
            />
            <rect x="18" y="36" width="7" height="7" rx="1.2" fill="#38BDF8" />
            <rect x="39" y="36" width="7" height="7" rx="1.2" fill="#38BDF8" />
        </>
    ),
    "💻": (
        <>
            <rect
                x="11"
                y="13"
                width="42"
                height="30"
                rx="3.5"
                fill="url(#srx-dark)"
                stroke="#020617"
                strokeWidth="1.4"
            />
            <rect
                x="14.5"
                y="16.5"
                width="35"
                height="23"
                rx="1.5"
                fill="url(#srx-sky)"
            />
            <path
                d="M5 44 H59 L55 51 H9 Z"
                fill="url(#srx-silver)"
                stroke="#64748B"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
        </>
    ),
    "📱": (
        <>
            <rect
                x="17"
                y="6"
                width="30"
                height="52"
                rx="6"
                fill="url(#srx-dark)"
                stroke="#020617"
                strokeWidth="1.5"
            />
            <rect
                x="20.5"
                y="11"
                width="23"
                height="40"
                rx="2.5"
                fill="url(#srx-sky)"
            />
            <rect
                x="27"
                y="8"
                width="10"
                height="1.8"
                rx="0.9"
                fill="#64748B"
            />
            <circle cx="32" cy="54.5" r="1.8" fill="#94A3B8" />
        </>
    ),
    "📸": (
        <>
            <rect
                x="8"
                y="21"
                width="48"
                height="33"
                rx="6"
                fill="url(#srx-dark)"
                stroke="#020617"
                strokeWidth="1.4"
            />
            <path d="M22 21 L26 14 H38 L42 21 Z" fill="#334155" />
            <circle
                cx="32"
                cy="37.5"
                r="10.5"
                fill="#94A3B8"
                stroke="#E2E8F0"
                strokeWidth="2"
            />
            <circle cx="32" cy="37.5" r="6" fill="#0F172A" />
            <circle cx="29.5" cy="35" r="2" fill="#38BDF8" />
            <polygon
                points="15,6 17,12 23,14 17,16 15,22 13,16 7,14 13,12"
                fill="url(#srx-gold)"
            />
        </>
    ),
    "💡": (
        <>
            <path
                d="M32 8 C20 8 13 17 13 27 C13 34 18 39 22 44 H42 C46 39 51 34 51 27 C51 17 44 8 32 8Z"
                fill="url(#srx-gold)"
                stroke="#D97706"
                strokeWidth="1.4"
            />
            <path
                d="M25 17 Q28 13 33 13"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.65"
            />
            <rect
                x="23"
                y="45"
                width="18"
                height="9"
                rx="3"
                fill="url(#srx-silver)"
                stroke="#64748B"
                strokeWidth="1.2"
            />
            <path d="M26 54 H38 L36 58 H28 Z" fill="#475569" />
        </>
    ),
    "🎁": (
        <>
            <rect
                x="11"
                y="25"
                width="42"
                height="32"
                rx="4"
                fill="url(#srx-h-red)"
                stroke="#991B1B"
                strokeWidth="1.3"
            />
            <rect
                x="8"
                y="18"
                width="48"
                height="10"
                rx="3"
                fill="url(#srx-red)"
                stroke="#991B1B"
                strokeWidth="1.3"
            />
            <rect x="28" y="18" width="8" height="39" fill="url(#srx-gold)" />
            <path
                d="M32 18 C22 18 16 11 22 8 C27 6 31 12 32 18 C33 12 37 6 42 8 C48 11 42 18 32 18Z"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1.2"
            />
        </>
    ),
    "💰": (
        <>
            <path
                d="M24 10 L32 15 L40 10 L37 21 H27 Z"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
            <path
                d="M24 21 C14 27 11 39 14 49 C16 56 24 58 32 58 C40 58 48 56 50 49 C53 39 50 27 40 21 Z"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1.4"
            />
            <rect x="23" y="19" width="18" height="4.5" rx="2" fill="#DC2626" />
            <text
                x="32"
                y="47"
                textAnchor="middle"
                fill="#78350F"
                fontSize="22"
                fontWeight="800"
                fontFamily="system-ui,sans-serif"
            >
                $
            </text>
        </>
    ),
    "💎": (
        <>
            <polygon
                points="18,12 46,12 58,26 32,56 6,26"
                fill="url(#srx-sky)"
                stroke="#0284C7"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <polygon points="18,12 32,26 6,26" fill="#E0F2FE" opacity="0.65" />
            <polygon points="46,12 58,26 32,26" fill="#0284C7" opacity="0.35" />
            <polygon points="22,26 42,26 32,56" fill="#7DD3FC" opacity="0.45" />
            <path
                d="M6 26 H58 M18 12 L22 26 L32 56 M46 12 L42 26 L32 56"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.2"
                opacity="0.7"
            />
        </>
    ),
    "🔔": (
        <>
            <circle cx="32" cy="53" r="5.5" fill="#B45309" />
            <path
                d="M32 8 C20 8 15 18 15 31 C15 41 10 45 8 48 H56 C54 45 49 41 49 31 C49 18 44 8 32 8Z"
                fill="url(#srx-gold)"
                stroke="#B45309"
                strokeWidth="1.4"
                strokeLinejoin="round"
            />
            <path
                d="M22 18 Q24 13 29 12"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.6"
                strokeLinecap="round"
                opacity="0.6"
            />
        </>
    ),
    "📌": (
        <>
            <g transform="rotate(40 32 32)">
                <path
                    d="M32 39 V58"
                    stroke="#64748B"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                />
                <rect
                    x="19"
                    y="33"
                    width="26"
                    height="7"
                    rx="3.5"
                    fill="url(#srx-h-red)"
                    stroke="#991B1B"
                    strokeWidth="1.2"
                />
                <rect
                    x="24"
                    y="16"
                    width="16"
                    height="18"
                    rx="2"
                    fill="url(#srx-red)"
                />
                <rect
                    x="20"
                    y="10"
                    width="24"
                    height="7"
                    rx="3.5"
                    fill="url(#srx-h-red)"
                    stroke="#991B1B"
                    strokeWidth="1.2"
                />
            </g>
        </>
    ),
    "✅": (
        <>
            <rect
                x="6"
                y="6"
                width="52"
                height="52"
                rx="14"
                fill="url(#srx-leaf)"
                stroke="#15803D"
                strokeWidth="1.5"
            />
            <path
                d="M19 33 L28 42 L46 22"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </>
    ),
    "❌": (
        <>
            <path
                d="M15 15 L49 49 M49 15 L15 49"
                fill="none"
                stroke="url(#srx-h-red)"
                strokeWidth="10"
                strokeLinecap="round"
            />
            <path
                d="M17 17 L47 47"
                fill="none"
                stroke="#FCA5A5"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.5"
            />
        </>
    )
};

export const REACTION_ICON_GROUPS = [
    {
        label: "Faces",
        items: [
            "😀",
            "😁",
            "😂",
            "🤣",
            "😊",
            "😍",
            "🥰",
            "😘",
            "😎",
            "🤩",
            "🥳",
            "😜",
            "🤔",
            "😮",
            "😲",
            "🥺",
            "😢",
            "😭",
            "😡",
            "🤯"
        ]
    },
    {
        label: "Hands",
        items: [
            "👍",
            "👎",
            "👏",
            "🙌",
            "🙏",
            "💪",
            "👌",
            "✌️",
            "🤝",
            "🤞",
            "👀",
            "🫶"
        ]
    },
    {
        label: "Love & vibes",
        items: [
            "❤️",
            "🧡",
            "💛",
            "💚",
            "💙",
            "💜",
            "🖤",
            "💔",
            "💯",
            "🔥",
            "✨",
            "🎉",
            "🎊",
            "⭐",
            "💥",
            "🌹",
            "🎂",
            "🏆"
        ]
    }
];

const norm = e => String(e || "").replace(/\uFE0F/g, "");

export const hasReactionIcon = emoji => Boolean(ICONS[norm(emoji)]);

export default function ReactionIcon({ emoji, className = "", title }) {
    const icon = ICONS[norm(emoji)];
    if (!icon) {
        return <span className={className}>{emoji}</span>;
    }
    return (
        <svg
            className={`sync-rx ${className}`.trim()}
            viewBox="0 0 64 64"
            width="1em"
            height="1em"
            role="img"
            aria-label={title || emoji}
            style={{ display: "block", overflow: "visible" }}
        >
            {icon}
        </svg>
    );
}
