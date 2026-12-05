import { createHash } from "node:crypto";
import { cleanPlainText, validateTemplate } from "./templates.js";

// Sync + Email Sender একক থিম রেজিস্ট্রি (Single Source of Truth)
// প্রতিটি থিমের হেক্স রঙ Email Sender-এর emailThemes.js ও leadEmailThemes.js থেকে হুবহু মিলিয়ে নেওয়া।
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
    "brutal",
    "notebook"
]);

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const THEME_ID_RE = /^[a-z0-9_-]{2,40}$/;

export const DEFAULT_PALETTE = Object.freeze({
    cardBg: "#ffffff",
    cardText: "#0b1a33",
    mutedText: "#526480",
    headerBg: "#1a6dff",
    headerBg2: "#19c3ff",
    headerText: "#ffffff",
    codeBoxBg: "#eef4ff",
    codeBoxBorder: "#93c5fd",
    codeText: "#0b1a33",
    accentColor: "#1a6dff",
    accentText: "#ffffff",
    noticeBg: "#fff8f1",
    noticeBorder: "#fed7aa",
    noticeText: "#9a3412",
    borderColor: "#dbe4f3"
});

const PALETTE_KEYS = Object.keys(DEFAULT_PALETTE);

export const sanitizeHexColor = (raw, fallback = "#1a6dff") => {
    const s = String(raw || "").trim();
    return HEX_RE.test(s) ? s.toLowerCase() : fallback;
};

export const sanitizePalette = (rawPalette = {}, fallbackAccent = "#1a6dff") => {
    const src = rawPalette && typeof rawPalette === "object" ? rawPalette : {};
    const accent = sanitizeHexColor(src.accentColor || fallbackAccent, DEFAULT_PALETTE.accentColor);
    const out = {};
    for (const k of PALETTE_KEYS) {
        const fb = k === "accentColor" ? accent : DEFAULT_PALETTE[k];
        out[k] = sanitizeHexColor(src[k], fb);
    }
    return out;
};

// ফন্ট টোকেন (Email Sender-এর Gmail/Email থিমের আসল ফন্ট) — শুধু enum, কখনো raw CSS নয়
export const ALLOWED_FONT_TOKENS = new Set(["sans", "serif", "mono"]);
const DEFAULT_FONTS = Object.freeze({ body: "sans", head: "sans", code: "sans" });
export const sanitizeFonts = (raw, fallback = DEFAULT_FONTS) => {
    const src = raw && typeof raw === "object" ? raw : {};
    const fb = fallback && typeof fallback === "object" ? fallback : DEFAULT_FONTS;
    const pick = (k) => (ALLOWED_FONT_TOKENS.has(src[k]) ? src[k] : ALLOWED_FONT_TOKENS.has(fb[k]) ? fb[k] : "sans");
    return { body: pick("body"), head: pick("head"), code: pick("code") };
};
const THEME_FONTS = Object.freeze({
    "modern": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "minimal": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "corporate": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "dark": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "tech": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "chat": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "banking": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "ecommerce": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "education": {
        "body": "sans",
        "head": "serif",
        "code": "mono"
    },
    "research": {
        "body": "serif",
        "head": "serif",
        "code": "mono"
    },
    "healthcare": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "gaming": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "crypto": {
        "body": "mono",
        "head": "sans",
        "code": "mono"
    },
    "food": {
        "body": "sans",
        "head": "serif",
        "code": "sans"
    },
    "realestate": {
        "body": "serif",
        "head": "serif",
        "code": "serif"
    },
    "legal": {
        "body": "serif",
        "head": "serif",
        "code": "mono"
    },
    "terminal": {
        "body": "mono",
        "head": "mono",
        "code": "mono"
    },
    "editorial": {
        "body": "serif",
        "head": "serif",
        "code": "serif"
    },
    "aurora": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "sunset": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "neon": {
        "body": "mono",
        "head": "sans",
        "code": "mono"
    },
    "ticket": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "soft": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    },
    "brutal": {
        "body": "sans",
        "head": "sans",
        "code": "mono"
    },
    "classic": {
        "body": "sans",
        "head": "sans",
        "code": "sans"
    }
});

const makeTheme = (id, label, tag, desc, icon, layoutVariant, palette) => {
    const p = sanitizePalette(palette, palette.accentColor);
    return {
        id,
        version: 3,
        status: "active",
        label,
        tag,
        desc,
        accentColor: p.accentColor,
        icon,
        layoutVariant,
        fonts: sanitizeFonts(THEME_FONTS[id], DEFAULT_FONTS),
        scopes: ["otp", "notification", "email_lead"],
        palette: p
    };
};

// Email Sender-এর emailThemes.js ও leadEmailThemes.js-এর সাথে হুবহু রঙ মিলিয়ে ২৫টি পেজ-স্টাইল থিম
export const BUILTIN_CARD_THEMES = Object.freeze([
    makeTheme("classic", "Email Sender Classic", "Default Signature", "Signature deep-navy card with blue-to-orange gradient header", "mail", "standard", {
        cardBg: "#0f172a", cardText: "#f8fafc", mutedText: "#94a3b8",
        headerBg: "#2563eb", headerBg2: "#f97316", headerText: "#ffffff",
        codeBoxBg: "#1e293b", codeBoxBorder: "#3b82f6", codeText: "#ffffff",
        accentColor: "#f97316", accentText: "#ffffff",
        noticeBg: "#1e293b", noticeBorder: "#334155", noticeText: "#cbd5e1",
        borderColor: "#3b82f6"
    }),
    makeTheme("modern", "Modern SaaS", "SaaS & Startups", "Vibrant blue-cyan-orange gradient hero & crisp white card", "sparkles", "standard", {
        cardBg: "#ffffff", cardText: "#0b1a33", mutedText: "#526480",
        headerBg: "#1a6dff", headerBg2: "#19c3ff", headerText: "#ffffff",
        codeBoxBg: "#eef4ff", codeBoxBorder: "#93c5fd", codeText: "#0b1a33",
        accentColor: "#1a6dff", accentText: "#ffffff",
        noticeBg: "#fff8f1", noticeBorder: "#fed7aa", noticeText: "#9a3412",
        borderColor: "#dbe4f3"
    }),
    makeTheme("minimal", "Minimal Clean", "Productivity & Docs", "Crisp Swiss paper layout, hairline rules & calm typography", "layers", "compact", {
        cardBg: "#ffffff", cardText: "#111827", mutedText: "#4b5563",
        headerBg: "#ffffff", headerBg2: "#f9fafb", headerText: "#111827",
        codeBoxBg: "#f9fafb", codeBoxBorder: "#10b981", codeText: "#111827",
        accentColor: "#10b981", accentText: "#ffffff",
        noticeBg: "#fafafa", noticeBorder: "#e5e7eb", noticeText: "#374151",
        borderColor: "#e5e7eb"
    }),
    makeTheme("corporate", "Corporate Executive", "Enterprise & B2B", "Executive navy crest, gold trim & ruled vault box", "shield", "vault", {
        cardBg: "#ffffff", cardText: "#091b34", mutedText: "#47566e",
        headerBg: "#071426", headerBg2: "#0f294d", headerText: "#ffffff",
        codeBoxBg: "#f8fafd", codeBoxBorder: "#c9d5e6", codeText: "#091b34",
        accentColor: "#091b34", accentText: "#ffffff",
        noticeBg: "#f4f7fc", noticeBorder: "#dce5f2", noticeText: "#3d4e66",
        borderColor: "#c9d5e6"
    }),
    makeTheme("dark", "Dark Obsidian", "Developer & Night", "Deep obsidian slate, luminous accent & warm amber notice", "moon", "standard", {
        cardBg: "#0b1222", cardText: "#ffffff", mutedText: "#9bb0d1",
        headerBg: "#0f182d", headerBg2: "#1b2a47", headerText: "#f1f6ff",
        codeBoxBg: "#060b16", codeBoxBorder: "#283c63", codeText: "#19c3ff",
        accentColor: "#19c3ff", accentText: "#04070e",
        noticeBg: "#271809", noticeBorder: "#6b3d12", noticeText: "#fdba74",
        borderColor: "#1e2d4d"
    }),
    makeTheme("tech", "Tech & Software", "Software & Cloud", "IDE tab header, 200 OK strip & cyan code matrix", "cpu", "terminal", {
        cardBg: "#0f172a", cardText: "#f8fafc", mutedText: "#94a3b8",
        headerBg: "#0b1120", headerBg2: "#1e293b", headerText: "#38bdf8",
        codeBoxBg: "#081022", codeBoxBorder: "#1e3a5f", codeText: "#38bdf8",
        accentColor: "#38bdf8", accentText: "#070b14",
        noticeBg: "#0b1120", noticeBorder: "#1e293b", noticeText: "#94a3b8",
        borderColor: "#1e293b"
    }),
    makeTheme("chat", "Real-Time Chat", "Chat & Messaging", "Live chat bubbles, online dot & emerald accent", "send", "compact", {
        cardBg: "#f2f6fb", cardText: "#0f172a", mutedText: "#475569",
        headerBg: "#ffffff", headerBg2: "#f8fafc", headerText: "#0f172a",
        codeBoxBg: "#10b981", codeBoxBorder: "#059669", codeText: "#ffffff",
        accentColor: "#10b981", accentText: "#ffffff",
        noticeBg: "#ffffff", noticeBorder: "#dbe4f0", noticeText: "#334155",
        borderColor: "#d7e2ee"
    }),
    makeTheme("banking", "Banking & FinTech", "Finance & Wallets", "Navy-gold security vault, anti-phishing shield & audit bar", "lock", "vault", {
        cardBg: "#ffffff", cardText: "#06192e", mutedText: "#475569",
        headerBg: "#06192e", headerBg2: "#0b2545", headerText: "#c89b3c",
        codeBoxBg: "#f4f7fb", codeBoxBorder: "#06192e", codeText: "#06192e",
        accentColor: "#06192e", accentText: "#ffffff",
        noticeBg: "#fef9ec", noticeBorder: "#edd99e", noticeText: "#744f0d",
        borderColor: "#c6d3e1"
    }),
    makeTheme("ecommerce", "E-Commerce Store", "Shops & Retail", "Thermal store receipt layout & jet-black code box", "award", "ticket", {
        cardBg: "#ffffff", cardText: "#18181b", mutedText: "#52525b",
        headerBg: "#18181b", headerBg2: "#27272a", headerText: "#ffffff",
        codeBoxBg: "#18181b", codeBoxBorder: "#52525b", codeText: "#ffffff",
        accentColor: "#18181b", accentText: "#ffffff",
        noticeBg: "#faf8f5", noticeBorder: "#e5ddd3", noticeText: "#52525b",
        borderColor: "#e5ddd3"
    }),
    makeTheme("education", "Education & Campus", "EdTech & Schools", "Cream notebook paper, dark green chalkboard with wood frame & sticky-note notice", "fileText", "notebook", {
        cardBg: "#fffef8", cardText: "#1c1917", mutedText: "#44403c",
        headerBg: "#14532d", headerBg2: "#166534", headerText: "#fef9c3",
        codeBoxBg: "#14532d", codeBoxBorder: "#92400e", codeText: "#fef9c3",
        accentColor: "#14532d", accentText: "#ffffff",
        noticeBg: "#fefce8", noticeBorder: "#fde047", noticeText: "#854d0e",
        borderColor: "#d9d6c7"
    }),
    makeTheme("research", "Research & Science", "Labs & Journals", "Academic monograph rules, TABLE 1 box & serif typography", "database", "editorial", {
        cardBg: "#ffffff", cardText: "#0f172a", mutedText: "#475569",
        headerBg: "#0f172a", headerBg2: "#1e293b", headerText: "#f8fafc",
        codeBoxBg: "#f8fafc", codeBoxBorder: "#cbd5e1", codeText: "#0f172a",
        accentColor: "#0f172a", accentText: "#ffffff",
        noticeBg: "#f8fafc", noticeBorder: "#e2e8f0", noticeText: "#334155",
        borderColor: "#cbd5e1"
    }),
    makeTheme("healthcare", "Healthcare & Clinic", "Medical & Wellness", "Calm clinical teal header, patient-trust badge & crisp code", "activity", "compact", {
        cardBg: "#ffffff", cardText: "#134e4a", mutedText: "#475569",
        headerBg: "#0d9488", headerBg2: "#0f766e", headerText: "#ffffff",
        codeBoxBg: "#f0fdfa", codeBoxBorder: "#5eead4", codeText: "#0f766e",
        accentColor: "#0d9488", accentText: "#ffffff",
        noticeBg: "#f8fafc", noticeBorder: "#cbd5e1", noticeText: "#334155",
        borderColor: "#cde9e5"
    }),
    makeTheme("gaming", "Gaming & Esports", "Games & Streams", "HUD energy frame, hot-pink trim & yellow cyber digits", "flame", "neon", {
        cardBg: "#110b22", cardText: "#ffffff", mutedText: "#c4b5fd",
        headerBg: "#1e1038", headerBg2: "#4c1d95", headerText: "#fde047",
        codeBoxBg: "#1f123d", codeBoxBorder: "#f43f5e", codeText: "#fde047",
        accentColor: "#f43f5e", accentText: "#ffffff",
        noticeBg: "#260f1c", noticeBorder: "#881337", noticeText: "#fb7185",
        borderColor: "#4c1d95"
    }),
    makeTheme("crypto", "Crypto & Web3", "Web3 & Exchanges", "Emerald-noir ledger bar & mint hex verification cells", "key", "vault", {
        cardBg: "#06120f", cardText: "#ecfdf5", mutedText: "#86b8a8",
        headerBg: "#091d18", headerBg2: "#0e3a2e", headerText: "#34d399",
        codeBoxBg: "#031712", codeBoxBorder: "#134e3e", codeText: "#6ee7b7",
        accentColor: "#10b981", accentText: "#022c22",
        noticeBg: "#171406", noticeBorder: "#854d0e", noticeText: "#fde047",
        borderColor: "#134e3e"
    }),
    makeTheme("food", "Food & Delivery", "Restaurants & Food", "Warm artisan cream menu card & orange kitchen-ticket frame", "sun", "ticket", {
        cardBg: "#fffdf9", cardText: "#431407", mutedText: "#7c2d12",
        headerBg: "#c2410c", headerBg2: "#ea580c", headerText: "#ffffff",
        codeBoxBg: "#fff7ed", codeBoxBorder: "#fb923c", codeText: "#431407",
        accentColor: "#ea580c", accentText: "#ffffff",
        noticeBg: "#fef2f2", noticeBorder: "#fecaca", noticeText: "#991b1b",
        borderColor: "#ea580c"
    }),
    makeTheme("realestate", "Real Estate & Luxury", "Property & Hotels", "Obsidian charcoal & champagne-gold concierge frame", "home", "editorial", {
        cardBg: "#171513", cardText: "#ffffff", mutedText: "#b8b0a4",
        headerBg: "#110f0d", headerBg2: "#221e1a", headerText: "#c5a059",
        codeBoxBg: "#110f0d", codeBoxBorder: "#c5a059", codeText: "#f5ebd6",
        accentColor: "#c5a059", accentText: "#110f0d",
        noticeBg: "#221e1a", noticeBorder: "#c5a059", noticeText: "#d6cec0",
        borderColor: "#c5a059"
    }),
    makeTheme("legal", "Legal & Gov Portal", "Law & Compliance", "Official dossier frame, slate header & mandatory notice", "shieldCheck", "editorial", {
        cardBg: "#ffffff", cardText: "#1e293b", mutedText: "#334155",
        headerBg: "#1e293b", headerBg2: "#334155", headerText: "#f8fafc",
        codeBoxBg: "#f8fafc", codeBoxBorder: "#1e293b", codeText: "#1e293b",
        accentColor: "#1e293b", accentText: "#ffffff",
        noticeBg: "#f1f5f9", noticeBorder: "#94a3b8", noticeText: "#1e293b",
        borderColor: "#1e293b"
    }),
    makeTheme("terminal", "Terminal Hacker", "CLI & DevTools", "macOS console window, $ verify.sh prompt & phosphor green", "terminal", "terminal", {
        cardBg: "#0d1117", cardText: "#f0f6fc", mutedText: "#8b949e",
        headerBg: "#161b22", headerBg2: "#0d1117", headerText: "#3fb950",
        codeBoxBg: "#0b2d16", codeBoxBorder: "#238636", codeText: "#56d364",
        accentColor: "#238636", accentText: "#ffffff",
        noticeBg: "#1c1708", noticeBorder: "#6e5a1a", noticeText: "#ffbd2e",
        borderColor: "#30363d"
    }),
    makeTheme("editorial", "Editorial News", "News, Media & Blogs", "Classic cream broadsheet letter, double rule & warm ink", "fileText", "editorial", {
        cardBg: "#fffdf8", cardText: "#2a2118", mutedText: "#4a3f32",
        headerBg: "#2a2118", headerBg2: "#4a3f32", headerText: "#fffdf8",
        codeBoxBg: "#f8f1e0", codeBoxBorder: "#cbbd9f", codeText: "#2a2118",
        accentColor: "#2a2118", accentText: "#fffdf8",
        noticeBg: "#f8f1e0", noticeBorder: "#e3d6b8", noticeText: "#6b5a3a",
        borderColor: "#d8ccb4"
    }),
    makeTheme("aurora", "Aurora AI", "AI & Creative Apps", "Violet-to-cyan gradient sky, lavender digit box & crisp white card", "globe", "neon", {
        cardBg: "#ffffff", cardText: "#1e1b4b", mutedText: "#4b5563",
        headerBg: "#7c3aed", headerBg2: "#22d3ee", headerText: "#ffffff",
        codeBoxBg: "#f5f3ff", codeBoxBorder: "#c4b5fd", codeText: "#4c1d95",
        accentColor: "#7c3aed", accentText: "#ffffff",
        noticeBg: "#faf5ff", noticeBorder: "#e9d5ff", noticeText: "#6b21a8",
        borderColor: "#c4b5fd"
    }),
    makeTheme("sunset", "Sunset Social", "Creators & Lifestyle", "Warm orange-coral-violet gradient & crisp white card", "sun", "standard", {
        cardBg: "#ffffff", cardText: "#2b1b17", mutedText: "#6b5a55",
        headerBg: "#ff7a1a", headerBg2: "#ff3d71", headerText: "#ffffff",
        codeBoxBg: "#fff6ef", codeBoxBorder: "#ffd9bf", codeText: "#e8590c",
        accentColor: "#ff3d71", accentText: "#ffffff",
        noticeBg: "#fff6ef", noticeBorder: "#ffd9bf", noticeText: "#9a3d12",
        borderColor: "#ffd9bf"
    }),
    makeTheme("neon", "Neon Cyber", "Cyber & Nightlife", "Pitch-black card, glowing border & luminous digits", "bolt", "neon", {
        cardBg: "#07070d", cardText: "#ffffff", mutedText: "#a3a3bd",
        headerBg: "#0d0d18", headerBg2: "#1c1c2e", headerText: "#22d3ee",
        codeBoxBg: "#0d0d18", codeBoxBorder: "#22d3ee", codeText: "#22d3ee",
        accentColor: "#22d3ee", accentText: "#07070d",
        noticeBg: "#14100a", noticeBorder: "#6b4a10", noticeText: "#fbbf24",
        borderColor: "#22d3ee"
    }),
    makeTheme("ticket", "Ticket Pass", "Events & Travel", "Access-pass stub with dashed perforation & crisp white body", "award", "ticket", {
        cardBg: "#ffffff", cardText: "#111827", mutedText: "#4b5563",
        headerBg: "#f97316", headerBg2: "#ea580c", headerText: "#ffffff",
        codeBoxBg: "#fff7ed", codeBoxBorder: "#f97316", codeText: "#9a3412",
        accentColor: "#f97316", accentText: "#ffffff",
        noticeBg: "#fff7ed", noticeBorder: "#fed7aa", noticeText: "#9a3412",
        borderColor: "#d3d8e0"
    }),
    makeTheme("soft", "Soft Pastel", "Community & Calm", "Dreamy lavender-pink pastel header & warm yellow notice", "mail", "compact", {
        cardBg: "#ffffff", cardText: "#1e1b4b", mutedText: "#5b6176",
        headerBg: "#e0e7ff", headerBg2: "#fce7f3", headerText: "#1e1b4b",
        codeBoxBg: "#eef2ff", codeBoxBorder: "#6366f1", codeText: "#1e1b4b",
        accentColor: "#6366f1", accentText: "#ffffff",
        noticeBg: "#fffbeb", noticeBorder: "#fde68a", noticeText: "#92400e",
        borderColor: "#e0e7ff"
    }),
    makeTheme("brutal", "Brutal Bold", "Design & Indie", "Neo-brutalist thick black borders, hard offset shadow, #ffe66d yellow box & #ff90e8 pink notice", "grid", "brutal", {
        cardBg: "#ffffff", cardText: "#111111", mutedText: "#222222",
        headerBg: "#c026d3", headerBg2: "#a21caf", headerText: "#ffffff",
        codeBoxBg: "#ffe66d", codeBoxBorder: "#111111", codeText: "#111111",
        accentColor: "#111111", accentText: "#ffffff",
        noticeBg: "#ff90e8", noticeBorder: "#111111", noticeText: "#111111",
        borderColor: "#111111"
    })
]);

export const sanitizeThemeId = raw => {
    const s = String(raw || "").trim().toLowerCase();
    if (s === "default") return DEFAULT_CARD_THEME_ID;
    return THEME_ID_RE.test(s) ? s : "";
};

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

    const palette = sanitizePalette(raw?.palette || {}, accentColor || "#1a6dff");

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
            fonts: sanitizeFonts(raw?.fonts, DEFAULT_FONTS),
            ...(otpTemplate ? { otpTemplate } : {})
        }
    };
};

export const mergeThemeCatalogue = (dbOverrides = [], { includeDeprecated = false } = {}) => {
    const byId = new Map();
    for (const t of BUILTIN_CARD_THEMES) {
        byId.set(t.id, { ...t, palette: { ...t.palette }, fonts: { ...(t.fonts || DEFAULT_FONTS) } });
    }
    for (const row of dbOverrides || []) {
        const id = sanitizeThemeId(row?.id);
        if (!id) continue;
        if (row.status === "deleted") {
            if (id !== DEFAULT_CARD_THEME_ID) byId.delete(id);
            continue;
        }
        const prev = byId.get(id) || {};
        const accent = sanitizeHexColor(row.accentColor || prev.accentColor, "#1a6dff");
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
            scopes: ["otp", "notification", "email_lead"],
            palette,
            fonts: sanitizeFonts(row.fonts, prev.fonts || DEFAULT_FONTS),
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
            t.fonts?.body,
            t.fonts?.head,
            t.fonts?.code,
            t.palette?.headerBg,
            t.palette?.codeBoxBg,
            t.palette?.noticeBg
        ])
    );
    const hash = createHash("sha256").update(canonical).digest("hex").slice(0, 16);
    return `W/"themes-${hash}"`;
};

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
            fonts: sanitizeFonts(fallback.fonts),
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
            fonts: sanitizeFonts(fallback.fonts),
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
        fonts: sanitizeFonts(found.fonts),
        otpTemplate: found.otpTemplate || "",
        ...(found.status === "deprecated" ? { deprecated: true } : {})
    };
};
