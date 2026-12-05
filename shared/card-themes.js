import { createHash } from "node:crypto";
import { cleanPlainText, validateTemplate } from "./templates.js";

// Sync কার্ড থিম রেজিস্ট্রি — সব থিম এখানে এক জায়গায় (শুধু নিরাপদ whitelisted টোকেন, কখনো HTML/CSS নয়)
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

// Email Sender-এর ২৪টি থিম id-এর সাথে হুবহু মিল রেখে কিউরেটেড Sync কার্ড থিম টোকেন
export const BUILTIN_CARD_THEMES = Object.freeze([
    { id: "modern", version: 1, status: "active", label: "Modern SaaS", tag: "SaaS & Startups", desc: "Clean gradient accent and crisp verification box", accentColor: "#6366f1", icon: "sparkles", layoutVariant: "standard" },
    { id: "minimal", version: 1, status: "active", label: "Minimal Clean", tag: "Productivity & Docs", desc: "Calm hairline border and understated accent", accentColor: "#10b981", icon: "layers", layoutVariant: "compact" },
    { id: "corporate", version: 1, status: "active", label: "Corporate Executive", tag: "Enterprise & B2B", desc: "Formal navy-slate vault styling", accentColor: "#3b82f6", icon: "shield", layoutVariant: "vault" },
    { id: "dark", version: 1, status: "active", label: "Dark Obsidian", tag: "Developer & Night", desc: "High-contrast obsidian with amber accent", accentColor: "#f59e0b", icon: "moon", layoutVariant: "standard" },
    { id: "tech", version: 1, status: "active", label: "Tech & Software", tag: "Software & Cloud", desc: "Blueprint cyan accent for developer apps", accentColor: "#06b6d4", icon: "cpu", layoutVariant: "terminal" },
    { id: "chat", version: 1, status: "active", label: "Real-Time Chat", tag: "Chat & Messaging", desc: "Fresh emerald messaging feel", accentColor: "#22c55e", icon: "send", layoutVariant: "compact" },
    { id: "banking", version: 1, status: "active", label: "Banking & FinTech", tag: "Finance & Wallets", desc: "High-trust gold security vault frame", accentColor: "#eab308", icon: "lock", layoutVariant: "vault" },
    { id: "ecommerce", version: 1, status: "active", label: "E-Commerce Store", tag: "Shops & Retail", desc: "Warm storefront orange receipt feel", accentColor: "#f97316", icon: "award", layoutVariant: "ticket" },
    { id: "education", version: 1, status: "active", label: "Education & Campus", tag: "EdTech & Schools", desc: "Friendly teal academic card", accentColor: "#14b8a6", icon: "fileText", layoutVariant: "standard" },
    { id: "research", version: 1, status: "active", label: "Research & Science", tag: "Labs & Journals", desc: "Structured indigo monograph feel", accentColor: "#818cf8", icon: "database", layoutVariant: "editorial" },
    { id: "healthcare", version: 1, status: "active", label: "Healthcare & Clinic", tag: "Medical & Wellness", desc: "Calm clinical teal patient-trust card", accentColor: "#0d9488", icon: "activity", layoutVariant: "compact" },
    { id: "gaming", version: 1, status: "active", label: "Gaming & Esports", tag: "Games & Streams", desc: "High-energy crimson-orange neon accent", accentColor: "#ef4444", icon: "flame", layoutVariant: "neon" },
    { id: "crypto", version: 1, status: "active", label: "Crypto & Web3", tag: "Web3 & Exchanges", desc: "Emerald-noir ledger accent", accentColor: "#34d399", icon: "key", layoutVariant: "vault" },
    { id: "food", version: 1, status: "active", label: "Food & Delivery", tag: "Restaurants & Food", desc: "Warm artisan amber kitchen-ticket feel", accentColor: "#fb923c", icon: "sun", layoutVariant: "ticket" },
    { id: "realestate", version: 1, status: "active", label: "Real Estate & Luxury", tag: "Property & Hotels", desc: "Champagne gold luxury border", accentColor: "#d97706", icon: "home", layoutVariant: "editorial" },
    { id: "legal", version: 1, status: "active", label: "Legal & Gov Portal", tag: "Law & Compliance", desc: "Official slate-blue formal rules", accentColor: "#64748b", icon: "shieldCheck", layoutVariant: "editorial" },
    { id: "terminal", version: 1, status: "active", label: "Terminal Hacker", tag: "CLI & DevTools", desc: "Phosphor green monospace console style", accentColor: "#22c55e", icon: "terminal", layoutVariant: "terminal" },
    { id: "editorial", version: 1, status: "active", label: "Editorial News", tag: "News, Media & Blogs", desc: "Classic broadsheet double-rule feel", accentColor: "#94a3b8", icon: "fileText", layoutVariant: "editorial" },
    { id: "aurora", version: 1, status: "active", label: "Aurora AI", tag: "AI & Creative Apps", desc: "Violet-cyan glowing AI accent", accentColor: "#8b5cf6", icon: "globe", layoutVariant: "neon" },
    { id: "sunset", version: 1, status: "active", label: "Sunset Social", tag: "Creators & Lifestyle", desc: "Warm coral-rose social accent", accentColor: "#f43f5e", icon: "sun", layoutVariant: "standard" },
    { id: "neon", version: 1, status: "active", label: "Neon Cyber", tag: "Cyber & Nightlife", desc: "Electric lime cyber-glow border", accentColor: "#84cc16", icon: "bolt", layoutVariant: "neon" },
    { id: "ticket", version: 1, status: "active", label: "Ticket Pass", tag: "Events & Travel", desc: "Dashed boarding-pass stub style", accentColor: "#ec4899", icon: "award", layoutVariant: "ticket" },
    { id: "soft", version: 1, status: "active", label: "Soft Pastel", tag: "Community & Calm", desc: "Gentle sky-blue pastel frame", accentColor: "#38bdf8", icon: "mail", layoutVariant: "compact" },
    { id: "brutal", version: 1, status: "active", label: "Brutal Bold", tag: "Design & Indie", desc: "Bold high-contrast yellow border", accentColor: "#facc15", icon: "grid", layoutVariant: "brutal" }
]);

export const sanitizeThemeId = raw => {
    const s = String(raw || "").trim().toLowerCase();
    if (s === "default") return DEFAULT_CARD_THEME_ID;
    return THEME_ID_RE.test(s) ? s : "";
};

export const sanitizeHexColor = (raw, fallback = "#6366f1") => {
    const s = String(raw || "").trim();
    return HEX_RE.test(s) ? s.toLowerCase() : fallback;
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

    const accentColor = String(raw?.accentColor || "").trim();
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
            ...(otpTemplate ? { otpTemplate } : {})
        }
    };
};

// Built-in ডিফল্ট + DB ওভাররাইড মার্জ (deleted বাদ দিয়ে, deprecated ইচ্ছামতো রাখা/বাদ দেওয়া যায়)
export const mergeThemeCatalogue = (dbOverrides = [], { includeDeprecated = false } = {}) => {
    const byId = new Map();
    for (const t of BUILTIN_CARD_THEMES) {
        byId.set(t.id, { ...t });
    }
    for (const row of dbOverrides || []) {
        const id = sanitizeThemeId(row?.id);
        if (!id) continue;
        if (row.status === "deleted") {
            // ডিফল্ট fallback থিম কখনোই ডিলিট হবে না
            if (id !== DEFAULT_CARD_THEME_ID) byId.delete(id);
            continue;
        }
        const prev = byId.get(id) || {};
        byId.set(id, {
            id,
            version: Math.max(1, Number(row.version) || prev.version || 1),
            status: row.status === "deprecated" ? "deprecated" : "active",
            label: cleanPlainText(row.label || prev.label || id, 50),
            tag: cleanPlainText(row.tag ?? prev.tag ?? "", 40),
            desc: cleanPlainText(row.desc ?? prev.desc ?? "", 140),
            accentColor: sanitizeHexColor(row.accentColor || prev.accentColor, "#6366f1"),
            icon: ALLOWED_THEME_ICONS.has(row.icon) ? row.icon : prev.icon || "sparkles",
            layoutVariant: ALLOWED_LAYOUT_VARIANTS.has(row.layoutVariant)
                ? row.layoutVariant
                : prev.layoutVariant || "standard",
            ...(row.otpTemplate ? { otpTemplate: row.otpTemplate } : {}),
            ...(row.deprecatedAt ? { deprecatedAt: row.deprecatedAt } : {})
        });
    }

    const list = [...byId.values()].filter(t =>
        includeDeprecated ? true : t.status !== "deprecated"
    );
    return list;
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
            t.label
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
        otpTemplate: found.otpTemplate || "",
        ...(found.status === "deprecated" ? { deprecated: true } : {})
    };
};
