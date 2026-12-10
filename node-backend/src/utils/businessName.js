import { ApiError } from "./ApiError.js";

// Reserved names list to prevent phishing and impersonated brands
const DEFAULT_RESERVED = [
    "sync",
    "syncapp",
    "syncofficial",
    "emailsender",
    "admin",
    "administrator",
    "superadmin",
    "support",
    "helpdesk",
    "official",
    "security",
    "verify",
    "verification",
    "system",
    "moderator",
    "google",
    "whatsapp",
    "telegram",
    "meta",
    "facebook",
    "instagram",
    "apple",
    "microsoft",
    "amazon",
    "bank",
    "rbi",
    "sbi",
    "hdfc",
    "icici",
    "axis",
    "paytm",
    "phonepe",
    "gpay",
    "upi",
    "gov",
    "government"
];

// Keywords that alert admins for extra scrutiny (triggers review flag if present in name)
const REVIEW_KEYWORDS = [
    "sync",
    "bank",
    "official",
    "support",
    "security",
    "verify",
    "admin",
    "gov",
    "pay",
    "upi",
    "wallet",
    "auth"
];

// Strip invisible/zero-width Unicode characters and apply NFKC normalization (to prevent lookalikes)
const INVISIBLE_RE = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g;

// Allows Latin, Bengali, and Devanagari letters, digits, spaces, and common punctuation (. - & ')
const ALLOWED_NAME_RE = /^[\p{Script=Latin}\p{Script=Bengali}\p{Script=Devanagari}0-9 .&'-]+$/u;

export const normalizeBusinessName = raw =>
    String(raw ?? "")
        .normalize("NFKC")
        .replace(INVISIBLE_RE, "")
        .replace(/\s+/g, " ")
        .trim();

const compactKey = name =>
    normalizeBusinessName(name)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

export const getReservedNames = () => {
    const extra = String(process.env.RESERVED_BUSINESS_NAMES || "")
        .split(",")
        .map(s => compactKey(s))
        .filter(Boolean);
    return new Set([...DEFAULT_RESERVED, ...extra]);
};

export const isReservedBusinessName = raw => {
    const key = compactKey(raw);
    if (!key) return true;
    return getReservedNames().has(key);
};

export const needsBusinessNameReview = raw => {
    const lower = normalizeBusinessName(raw).toLowerCase();
    const compact = compactKey(raw);
    return REVIEW_KEYWORDS.some(k => lower.includes(k) || compact.includes(k));
};

export const assertBusinessNameAllowed = raw => {
    const clean = normalizeBusinessName(raw);
    if (clean.length < 2 || clean.length > 60) {
        throw new ApiError(400, "Business name must be 2–60 characters");
    }
    if (!ALLOWED_NAME_RE.test(clean)) {
        throw new ApiError(
            400,
            "Business name contains unsupported characters"
        );
    }
    if (isReservedBusinessName(clean)) {
        throw new ApiError(
            400,
            "This business name is reserved and cannot be used"
        );
    }
    return clean;
};

// Website URL validation and normalization ("acme.com" -> "https://acme.com")
export const normalizeWebsiteUrl = raw => {
    const text = String(raw ?? "").trim();
    if (!text) return "";
    if (text.length > 200) {
        throw new ApiError(400, "Website URL is too long (max 200 characters)");
    }
    const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;
    let parsed;
    try {
        parsed = new URL(withScheme);
    } catch {
        throw new ApiError(400, "Enter a valid website address");
    }
    if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new ApiError(400, "Website must use http or https");
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
        throw new ApiError(400, "Enter a valid website domain (e.g. acme.com)");
    }
    return parsed.href.replace(/\/$/, "");
};
