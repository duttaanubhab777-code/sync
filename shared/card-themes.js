import { createHash } from "node:crypto";
import { cleanPlainText, validateTemplate } from "./templates.js";

// Sync + Email Sender একক থিম রেজিস্ট্রি (Single Source of Truth)
// এখানে নতুন থিম যোগ করলেই Sync কার্ড ও Email Sender OTP Studio—দুটোতেই অটোমেটিক চলে আসবে।
// নিরাপত্তা: শুধু whitelisted #RRGGBB রঙ ও enum টোকেন — কখনো কোনো raw HTML বা CSS নয়।
export const DEFAULT_CARD_THEME_ID = "modern";

export const ALLOWED_THEME_ICONS = new Set([
    "sparkles",
    "layers",
    "shield",
    "moon",
    "cpu",
    "send",
    "lock",
    "award",
    "fileText",
    "database",
    "activity",
    "flame",
    "key",
    "sun",
    "home",
    "shieldCheck",
    "terminal",
    "globe",
    "bolt",
    "mail",
    "grid"
]);

export const ALLOWED_LAYOUT_VARIANTS = new Set([
    "standard",
    "compact",
    "vault",
    "terminal",
    "ticket",
    "editorial",
    "neon",
    "brutal"
]);

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const THEME_ID_RE = /^[a-z0-9_-]{2,40}$/;

export const DEFAULT_PALETTE = Object.freeze({
    cardBg: "#0f172a",
    cardText: "#f1f5f9",
    mutedText: "#94a3b8",
    headerBg: "#4f46e5",
    headerBg2: "#7c3aed",
    headerText: "#ffffff",
    codeBoxBg: "#1e293b",
    codeBoxBorder: "#6366f1",
    codeText: "#ffffff",
    accentColor: "#6366f1",
    accentText: "#ffffff",
    noticeBg: "#1e1b4b",
    noticeBorder: "#4338ca",
    noticeText: "#c7d2fe",
    borderColor: "#4f46e5"
});

const PALETTE_KEYS = Object.keys(DEFAULT_PALETTE);

export const sanitizeHexColor = (raw, fallback = "#6366f1") => {
    const s = String(raw || "").trim();
    return HEX_RE.test(s) ? s.toLowerCase() : fallback;
};

export const sanitizePalette = (rawPalette = {}, fallbackAccent = "#6366f1") => {
    const src = rawPalette && typeof rawPalette === "object" ? rawPalette : {};
    const accent = sanitizeHexColor(src.accentColor || fallbackAccent, DEFAULT_PALETTE.accentColor);
    const out = {};
    for (const k of PALETTE_KEYS) {
        const fb = k === "accentColor" || k === "borderColor" || k === "codeBoxBorder" ? accent : DEFAULT_PALETTE[k];
        out[k] = sanitizeHexColor(src[k], fb);
    }
    return out;
};

// ছোট হেল্পার: পেজ-স্টাইল থিম তৈরি করতে
const makeTheme = (id, label, tag, desc, icon, layoutVariant, palette) => {
    const p = sanitizePalette(palette, palette.accentColor);
    return {
        id,
        version: 2,
        status: "active",
        label,
        tag,
        desc,
        accentColor: p.accentColor,
        icon,
        layoutVariant,
        scopes: ["otp", "notification", "email_lead"],
        palette: p
    };
};

// Email Sender + Sync ২৪টি পেজ-স্টাইল কার্ড থিম (এক জায়গায়)
export const BUILTIN_CARD_THEMES = Object.freeze([
    makeTheme("classic", "Email Sender Classic", "Default Signature", "Signature deep-navy card with blue-to-orange gradient header", "mail", "standard", {
        cardBg: "#0f172a", cardText: "#f8fafc", mutedText: "#94a3b8",
        headerBg: "#2563eb", headerBg2: "#f97316", headerText: "#ffffff",
        codeBoxBg: "#1e293b", codeBoxBorder: "#3b82f6", codeText: "#ffffff",
        accentColor: "#f97316", accentText: "#ffffff",
        noticeBg: "#1e293b", noticeBorder: "#334155", noticeText: "#cbd5e1",
        borderColor: "#3b82f6"
    }),
    makeTheme("modern", "Modern SaaS", "SaaS & Startups", "Gradient hero header & floating verification box", "sparkles", "standard", {
        cardBg: "#ffffff", cardText: "#0f172a", mutedText: "#475569",
        headerBg: "#4f46e5", headerBg2: "#7c3aed", headerText: "#ffffff",
        codeBoxBg: "#eef2ff", codeBoxBorder: "#6366f1", codeText: "#1e1b4b",
        accentColor: "#4f46e5", accentText: "#ffffff",
        noticeBg: "#f1f5f9", noticeBorder: "#cbd5e1", noticeText: "#334155",
        borderColor: "#6366f1"
    }),
    makeTheme("minimal", "Minimal Clean", "Productivity & Docs", "Crisp Swiss paper layout & hairline rules", "layers", "compact", {
        cardBg: "#ffffff", cardText: "#111827", mutedText: "#6b7280",
        headerBg: "#f8fafc", headerBg2: "#f1f5f9", headerText: "#0f172a",
        codeBoxBg: "#f9fafb", codeBoxBorder: "#10b981", codeText: "#065f46",
        accentColor: "#10b981", accentText: "#ffffff",
        noticeBg: "#ecfdf5", noticeBorder: "#a7f3d0", noticeText: "#065f46",
        borderColor: "#cbd5e1"
    }),
    makeTheme("corporate", "Corporate Executive", "Enterprise & B2B", "Executive navy header & ruled vault box", "shield", "vault", {
        cardBg: "#f8fafc", cardText: "#0f172a", mutedText: "#475569",
        headerBg: "#0f172a", headerBg2: "#1e3a8a", headerText: "#ffffff",
        codeBoxBg: "#ffffff", codeBoxBorder: "#1e40af", codeText: "#0f172a",
        accentColor: "#1d4ed8", accentText: "#ffffff",
        noticeBg: "#eff6ff", noticeBorder: "#bfdbfe", noticeText: "#1e3a8a",
        borderColor: "#1e3a8a"
    }),
    makeTheme("dark", "Dark Obsidian", "Developer & Night", "Deep obsidian slate & amber glow digits", "moon", "standard", {
        cardBg: "#0f172a", cardText: "#f1f5f9", mutedText: "#94a3b8",
        headerBg: "#1e293b", headerBg2: "#0f172a", headerText: "#fbbf24",
        codeBoxBg: "#020617", codeBoxBorder: "#f59e0b", codeText: "#fde68a",
        accentColor: "#f59e0b", accentText: "#111827",
        noticeBg: "#1e293b", noticeBorder: "#334155", noticeText: "#cbd5e1",
        borderColor: "#f59e0b"
    }),
    makeTheme("tech", "Tech & Software", "Software & Cloud", "Blueprint header & cyan code matrix", "cpu", "terminal", {
        cardBg: "#0b1120", cardText: "#e2e8f0", mutedText: "#94a3b8",
        headerBg: "#083344", headerBg2: "#0e7490", headerText: "#ecfeff",
        codeBoxBg: "#020617", codeBoxBorder: "#06b6d4", codeText: "#67e8f9",
        accentColor: "#06b6d4", accentText: "#083344",
        noticeBg: "#082f49", noticeBorder: "#0284c7", noticeText: "#bae6fd",
        borderColor: "#06b6d4"
    }),
    makeTheme("chat", "Real-Time Chat", "Chat & Messaging", "Fresh emerald messaging card", "send", "compact", {
        cardBg: "#f0fdf4", cardText: "#052e16", mutedText: "#166534",
        headerBg: "#16a34a", headerBg2: "#15803d", headerText: "#ffffff",
        codeBoxBg: "#ffffff", codeBoxBorder: "#22c55e", codeText: "#14532d",
        accentColor: "#16a34a", accentText: "#ffffff",
        noticeBg: "#dcfce7", noticeBorder: "#86efac", noticeText: "#166534",
        borderColor: "#22c55e"
    }),
    makeTheme("banking", "Banking & FinTech", "Finance & Wallets", "Navy-gold security vault & audit strip", "lock", "vault", {
        cardBg: "#0b132b", cardText: "#f8fafc", mutedText: "#cbd5e1",
        headerBg: "#1c2541", headerBg2: "#0b132b", headerText: "#fbbf24",
        codeBoxBg: "#111827", codeBoxBorder: "#eab308", codeText: "#fef08a",
        accentColor: "#eab308", accentText: "#111827",
        noticeBg: "#1e293b", noticeBorder: "#ca8a04", noticeText: "#fef08a",
        borderColor: "#eab308"
    }),
    makeTheme("ecommerce", "E-Commerce Store", "Shops & Retail", "Warm orange storefront & receipt box", "award", "ticket", {
        cardBg: "#fff7ed", cardText: "#431407", mutedText: "#9a3412",
        headerBg: "#ea580c", headerBg2: "#f97316", headerText: "#ffffff",
        codeBoxBg: "#ffffff", codeBoxBorder: "#f97316", codeText: "#9a3412",
        accentColor: "#ea580c", accentText: "#ffffff",
        noticeBg: "#ffedd5", noticeBorder: "#fdba74", noticeText: "#9a3412",
        borderColor: "#f97316"
    }),
    makeTheme("education", "Education & Campus", "EdTech & Schools", "Academic teal crest & notebook card", "fileText", "standard", {
        cardBg: "#f0fdfa", cardText: "#134e4a", mutedText: "#0f766e",
        headerBg: "#0d9488", headerBg2: "#14b8a6", headerText: "#ffffff",
        codeBoxBg: "#ffffff", codeBoxBorder: "#14b8a6", codeText: "#115e59",
        accentColor: "#0d9488", accentText: "#ffffff",
        noticeBg: "#ccfbf1", noticeBorder: "#5eead4", noticeText: "#115e59",
        borderColor: "#14b8a6"
    }),
    makeTheme("research", "Research & Science", "Labs & Journals", "Structured indigo monograph feel", "database", "editorial", {
        cardBg: "#f8fafc", cardText: "#1e1b4b", mutedText: "#4338ca",
        headerBg: "#312e81", headerBg2: "#4338ca", headerText: "#eef2ff",
        codeBoxBg: "#eef2ff", codeBoxBorder: "#6366f1", codeText: "#1e1b4b",
        accentColor: "#4f46e5", accentText: "#ffffff",
        noticeBg: "#e0e7ff", noticeBorder: "#a5b4fc", noticeText: "#312e81",
        borderColor: "#4338ca"
    }),
    makeTheme("healthcare", "Healthcare & Clinic", "Medical & Wellness", "Calm clinical teal patient-trust card", "activity", "compact", {
        cardBg: "#ffffff", cardText: "#0f172a", mutedText: "#0f766e",
        headerBg: "#0f766e", headerBg2: "#0d9488", headerText: "#ffffff",
        codeBoxBg: "#f0fdfa", codeBoxBorder: "#0d9488", codeText: "#115e59",
        accentColor: "#0d9488", accentText: "#ffffff",
        noticeBg: "#ecfeff", noticeBorder: "#67e8f9", noticeText: "#155e75",
        borderColor: "#0d9488"
    }),
    makeTheme("gaming", "Gaming & Esports", "Games & Streams", "HUD energy frame & crimson cyber digits", "flame", "neon", {
        cardBg: "#09090b", cardText: "#fafafa", mutedText: "#a1a1aa",
        headerBg: "#991b1b", headerBg2: "#dc2626", headerText: "#ffffff",
        codeBoxBg: "#18181b", codeBoxBorder: "#ef4444", codeText: "#fca5a5",
        accentColor: "#ef4444", accentText: "#ffffff",
        noticeBg: "#450a0a", noticeBorder: "#b91c1c", noticeText: "#fecaca",
        borderColor: "#ef4444"
    }),
    makeTheme("crypto", "Crypto & Web3", "Web3 & Exchanges", "Emerald-noir ledger & hex cells", "key", "vault", {
        cardBg: "#020617", cardText: "#ecfdf5", mutedText: "#6ee7b7",
        headerBg: "#064e3b", headerBg2: "#047857", headerText: "#a7f3d0",
        codeBoxBg: "#064e3b", codeBoxBorder: "#10b981", codeText: "#6ee7b7",
        accentColor: "#10b981", accentText: "#022c22",
        noticeBg: "#052e16", noticeBorder: "#15803d", noticeText: "#bbf7d0",
        borderColor: "#10b981"
    }),
    makeTheme("food", "Food & Delivery", "Restaurants & Food", "Warm artisan menu & kitchen-ticket card", "sun", "ticket", {
        cardBg: "#fffbeb", cardText: "#451a03", mutedText: "#92400e",
        headerBg: "#d97706", headerBg2: "#f59e0b", headerText: "#ffffff",
        codeBoxBg: "#fef3c7", codeBoxBorder: "#d97706", codeText: "#78350f",
        accentColor: "#d97706", accentText: "#ffffff",
        noticeBg: "#fde68a", noticeBorder: "#f59e0b", noticeText: "#78350f",
        borderColor: "#d97706"
    }),
    makeTheme("realestate", "Real Estate & Luxury", "Property & Hotels", "Champagne gold luxury frame", "home", "editorial", {
        cardBg: "#1c1917", cardText: "#fafaf9", mutedText: "#d6d3d1",
        headerBg: "#292524", headerBg2: "#44403c", headerText: "#fcd34d",
        codeBoxBg: "#0c0a09", codeBoxBorder: "#d97706", codeText: "#fde68a",
        accentColor: "#d97706", accentText: "#1c1917",
        noticeBg: "#292524", noticeBorder: "#78716c", noticeText: "#e7e5e4",
        borderColor: "#d97706"
    }),
    makeTheme("legal", "Legal & Gov Portal", "Law & Compliance", "Official parchment seal & formal rules", "shieldCheck", "editorial", {
        cardBg: "#f8fafc", cardText: "#0f172a", mutedText: "#475569",
        headerBg: "#334155", headerBg2: "#1e293b", headerText: "#f8fafc",
        codeBoxBg: "#ffffff", codeBoxBorder: "#475569", codeText: "#0f172a",
        accentColor: "#334155", accentText: "#ffffff",
        noticeBg: "#e2e8f0", noticeBorder: "#94a3b8", noticeText: "#1e293b",
        borderColor: "#475569"
    }),
    makeTheme("terminal", "Terminal Hacker", "CLI & DevTools", "Console window & phosphor green code", "terminal", "terminal", {
        cardBg: "#050a07", cardText: "#dcfce7", mutedText: "#4ade80",
        headerBg: "#052e16", headerBg2: "#14532d", headerText: "#4ade80",
        codeBoxBg: "#020604", codeBoxBorder: "#22c55e", codeText: "#4ade80",
        accentColor: "#22c55e", accentText: "#052e16",
        noticeBg: "#052e16", noticeBorder: "#166534", noticeText: "#86efac",
        borderColor: "#22c55e"
    }),
    makeTheme("editorial", "Editorial News", "News, Media & Blogs", "Classic broadsheet serif & ink rules", "fileText", "editorial", {
        cardBg: "#fafaf9", cardText: "#1c1917", mutedText: "#57534e",
        headerBg: "#1c1917", headerBg2: "#292524", headerText: "#fafaf9",
        codeBoxBg: "#f5f5f4", codeBoxBorder: "#1c1917", codeText: "#1c1917",
        accentColor: "#1c1917", accentText: "#fafaf9",
        noticeBg: "#e7e5e4", noticeBorder: "#a8a29e", noticeText: "#292524",
        borderColor: "#1c1917"
    }),
    makeTheme("aurora", "Aurora AI", "AI & Creative Apps", "Violet-to-cyan gradient sky & glowing digits", "globe", "neon", {
        cardBg: "#0f0720", cardText: "#f5f3ff", mutedText: "#c4b5fd",
        headerBg: "#7c3aed", headerBg2: "#06b6d4", headerText: "#ffffff",
        codeBoxBg: "#1e1038", codeBoxBorder: "#a855f7", codeText: "#e9d5ff",
        accentColor: "#8b5cf6", accentText: "#ffffff",
        noticeBg: "#2e1065", noticeBorder: "#7c3aed", noticeText: "#ddd6fe",
        borderColor: "#8b5cf6"
    }),
    makeTheme("sunset", "Sunset Social", "Creators & Lifestyle", "Warm coral-violet wave & bold code pill", "sun", "standard", {
        cardBg: "#fff1f2", cardText: "#4c0519", mutedText: "#9f1239",
        headerBg: "#e11d48", headerBg2: "#f97316", headerText: "#ffffff",
        codeBoxBg: "#ffffff", codeBoxBorder: "#f43f5e", codeText: "#881337",
        accentColor: "#e11d48", accentText: "#ffffff",
        noticeBg: "#ffe4e6", noticeBorder: "#fda4af", noticeText: "#881337",
        borderColor: "#f43f5e"
    }),
    makeTheme("neon", "Neon Cyber", "Cyber & Nightlife", "Pitch-black card & laser-lit lime digits", "bolt", "neon", {
        cardBg: "#030712", cardText: "#f7fee7", mutedText: "#bef264",
        headerBg: "#1a2e05", headerBg2: "#365314", headerText: "#bef264",
        codeBoxBg: "#0a0f02", codeBoxBorder: "#84cc16", codeText: "#d9f99d",
        accentColor: "#84cc16", accentText: "#052e16",
        noticeBg: "#1a2e05", noticeBorder: "#65a30d", noticeText: "#ecfccb",
        borderColor: "#84cc16"
    }),
    makeTheme("ticket", "Ticket Pass", "Events & Travel", "Boarding-pass stub with dashed perforation", "award", "ticket", {
        cardBg: "#fdf2f8", cardText: "#500724", mutedText: "#9d174d",
        headerBg: "#db2777", headerBg2: "#9333ea", headerText: "#ffffff",
        codeBoxBg: "#ffffff", codeBoxBorder: "#ec4899", codeText: "#831843",
        accentColor: "#db2777", accentText: "#ffffff",
        noticeBg: "#fce7f3", noticeBorder: "#f9a8d4", noticeText: "#831843",
        borderColor: "#ec4899"
    }),
    makeTheme("soft", "Soft Pastel", "Community & Calm", "Dreamy sky pastel header & calm frame", "mail", "compact", {
        cardBg: "#f0f9ff", cardText: "#0c4a6e", mutedText: "#0369a1",
        headerBg: "#0284c7", headerBg2: "#38bdf8", headerText: "#ffffff",
        codeBoxBg: "#ffffff", codeBoxBorder: "#38bdf8", codeText: "#075985",
        accentColor: "#0284c7", accentText: "#ffffff",
        noticeBg: "#e0f2fe", noticeBorder: "#7dd3fc", noticeText: "#075985",
        borderColor: "#38bdf8"
    }),
    makeTheme("brutal", "Brutal Bold", "Design & Indie", "Neo-brutalist purple header, yellow code box & pink notice", "grid", "brutal", {
        cardBg: "#ffffff", cardText: "#111111", mutedText: "#374151",
        headerBg: "#c026d3", headerBg2: "#a21caf", headerText: "#ffffff",
        codeBoxBg: "#fde047", codeBoxBorder: "#111111", codeText: "#111111",
        accentColor: "#111111", accentText: "#ffffff",
        noticeBg: "#f9a8d4", noticeBorder: "#111111", noticeText: "#111111",
        borderColor: "#111111"
    })
]);

export const sanitizeThemeId = raw => {
    const s = String(raw || "").trim().toLowerCase();
    if (s === "default") return DEFAULT_CARD_THEME_ID;
    return THEME_ID_RE.test(s) ? s : "";
};

// নতুন/আপডেট করা থিমের টোকেন যাচাই (কোনো HTML/CSS ইনজেকশন অসম্ভব)
export const validateThemeTokens = raw => {
    const errors = [];
    const id = sanitizeThemeId(raw?.id);
    if (!id) errors.push("id must be 2–40 lowercase letters, digits, underscores, or hyphens");

    const label = cleanPlainText(raw?.label || "", 50);
    if (!label) errors.push("label is required (plain text, max 50 chars)");

    const tag = cleanPlainText(raw?.tag || "", 40);
    const desc = cleanPlainText(raw?.desc || "", 140);

    const accentColor = String(raw?.accentColor || raw?.palette?.accentColor || "").trim();
    if (!HEX_RE.test(accentColor)) {
        errors.push("accentColor must be a #RRGGBB hex color");
    }

    const icon = String(raw?.icon || "sparkles").trim();
    if (!ALLOWED_THEME_ICONS.has(icon)) {
        errors.push(`icon '${icon}' is not in the whitelisted icon set`);
    }

    const layoutVariant = String(raw?.layoutVariant || "standard").trim();
    if (!ALLOWED_LAYOUT_VARIANTS.has(layoutVariant)) {
        errors.push(`layoutVariant '${layoutVariant}' is not allowed`);
    }

    const otpTemplate = String(raw?.otpTemplate || "").trim();
    if (otpTemplate) {
        const tplErrors = validateTemplate({ body: otpTemplate, kind: "otp" });
        errors.push(...tplErrors);
    }

    const palette = sanitizePalette(raw?.palette || {}, accentColor || "#6366f1");

    return {
        errors,
        clean: {
            id,
            label,
            tag,
            desc,
            accentColor: accentColor.toLowerCase(),
            icon,
            layoutVariant,
            palette,
            ...(otpTemplate ? { otpTemplate } : {})
        }
    };
};

// Built-in ডিফল্ট + DB ওভাররাইড মার্জ (deleted বাদ দিয়ে, deprecated ইচ্ছামতো রাখা/বাদ দেওয়া যায়)
export const mergeThemeCatalogue = (dbOverrides = [], { includeDeprecated = false } = {}) => {
    const byId = new Map();
    for (const t of BUILTIN_CARD_THEMES) {
        byId.set(t.id, { ...t, palette: { ...t.palette } });
    }
    for (const row of dbOverrides || []) {
        const id = sanitizeThemeId(row?.id);
        if (!id) continue;
        if (row.status === "deleted") {
            if (id !== DEFAULT_CARD_THEME_ID) byId.delete(id);
            continue;
        }
        const prev = byId.get(id) || {};
        const accent = sanitizeHexColor(row.accentColor || prev.accentColor, "#6366f1");
        const palette = sanitizePalette(
            { ...(prev.palette || {}), ...(row.palette || {}), accentColor: accent },
            accent
        );
        byId.set(id, {
            id,
            version: Math.max(1, Number(row.version) || prev.version || 1),
            status: row.status === "deprecated" ? "deprecated" : "active",
            label: cleanPlainText(row.label || prev.label || id, 50),
            tag: cleanPlainText(row.tag ?? prev.tag ?? "", 40),
            desc: cleanPlainText(row.desc ?? prev.desc ?? "", 140),
            accentColor: accent,
            icon: ALLOWED_THEME_ICONS.has(row.icon) ? row.icon : prev.icon || "sparkles",
            layoutVariant: ALLOWED_LAYOUT_VARIANTS.has(row.layoutVariant)
                ? row.layoutVariant
                : prev.layoutVariant || "standard",
            palette,
            ...(row.otpTemplate ? { otpTemplate: row.otpTemplate } : {}),
            ...(row.deprecatedAt ? { deprecatedAt: row.deprecatedAt } : {})
        });
    }

    return [...byId.values()].filter(t =>
        includeDeprecated ? true : t.status !== "deprecated"
    );
};

export const computeCatalogueEtag = themes => {
    const canonical = JSON.stringify(
        (themes || []).map(t => [
            t.id,
            t.version,
            t.status,
            t.accentColor,
            t.icon,
            t.layoutVariant,
            t.label,
            t.palette?.headerBg,
            t.palette?.codeBoxBg
        ])
    );
    const hash = createHash("sha256").update(canonical).digest("hex").slice(0, 16);
    return `W/"themes-${hash}"`;
};

// মেসেজের জন্য থিম রিজলভ + ভার্সন পিন স্ন্যাপশট (অজানা/ডিলিট হওয়া থিম ⇒ ডিফল্ট থিমে fallback, কখনো 400 নয়!)
export const resolveCardTheme = ({
    themeId,
    catalogue = BUILTIN_CARD_THEMES,
    logger = console
} = {}) => {
    const byId = new Map((catalogue || BUILTIN_CARD_THEMES).map(t => [t.id, t]));
    const fallback = byId.get(DEFAULT_CARD_THEME_ID) || BUILTIN_CARD_THEMES[0];

    const rawId = String(themeId || "").trim().toLowerCase();
    if (!rawId || rawId === "default") {
        return {
            id: fallback.id,
            version: fallback.version || 1,
            accentColor: fallback.accentColor,
            icon: fallback.icon,
            layoutVariant: fallback.layoutVariant,
            palette: sanitizePalette(fallback.palette, fallback.accentColor),
            otpTemplate: fallback.otpTemplate || ""
        };
    }

    const cleanId = sanitizeThemeId(rawId);
    const found = cleanId ? byId.get(cleanId) : null;

    if (!found || found.status === "deleted") {
        logger.warn("[Sync Theme Fallback]", { requestedTheme: rawId, fallbackTo: fallback.id });
        return {
            id: fallback.id,
            version: fallback.version || 1,
            accentColor: fallback.accentColor,
            icon: fallback.icon,
            layoutVariant: fallback.layoutVariant,
            palette: sanitizePalette(fallback.palette, fallback.accentColor),
            otpTemplate: fallback.otpTemplate || "",
            fallbackFrom: rawId.slice(0, 40)
        };
    }

    return {
        id: found.id,
        version: found.version || 1,
        accentColor: found.accentColor,
        icon: found.icon,
        layoutVariant: found.layoutVariant,
        palette: sanitizePalette(found.palette, found.accentColor),
        otpTemplate: found.otpTemplate || "",
        ...(found.status === "deprecated" ? { deprecated: true } : {})
    };
};
