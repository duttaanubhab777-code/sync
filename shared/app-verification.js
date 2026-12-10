import { randomBytes } from "node:crypto";
import { resolveTxt } from "node:dns/promises";
import { cleanPlainText } from "./templates.js";

// Phase 4: App Link, Verification State Machine, Name Blocklist, and .well-known Domain Verification
export const VERIFICATION_STATES = Object.freeze([
    "auto_approved",
    "pending",
    "approved",
    "rejected",
    "revoked"
]);

const RESERVED_NAMES = new Set([
    "sync",
    "syncapp",
    "syncofficial",
    "emailsender",
    "email",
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
]);

const REVIEW_KEYWORDS = [
    "sync",
    "emailsender",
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

const INVISIBLE_RE = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g;
const DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

export const normalizeAppName = raw =>
    String(raw ?? "")
        .normalize("NFKC")
        .replace(INVISIBLE_RE, "")
        .replace(/\s+/g, " ")
        .trim();

export const compactNameKey = raw =>
    normalizeAppName(raw)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

export const normalizeDomain = raw => {
    const s = String(raw || "").trim().toLowerCase();
    if (!s) return "";
    try {
        const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
        const host = u.hostname.replace(/^www\./, "");
        return DOMAIN_RE.test(host) && host.length <= 120 ? host : "";
    } catch {
        return "";
    }
};

// This blocklist remains active even in auto mode (blocks banks, major brands, Sync, Email Sender, etc.)
export const checkAppNameAllowed = (rawName, env = process.env) => {
    const clean = cleanPlainText(normalizeAppName(rawName), 60);
    if (clean.length < 2 || clean.length > 60) {
        return { allowed: false, reason: "App name must be 2–60 characters", needsReview: false };
    }
    const key = compactNameKey(clean);
    const extra = String(env.RESERVED_BUSINESS_NAMES || "")
        .split(",")
        .map(s => compactNameKey(s))
        .filter(Boolean);
    const blocked = new Set([...RESERVED_NAMES, ...extra]);

    if (!key || blocked.has(key)) {
        return {
            allowed: false,
            reason: `App name '${clean}' is reserved and cannot be used`,
            needsReview: true
        };
    }

    const lower = clean.toLowerCase();
    const needsReview = REVIEW_KEYWORDS.some(k => lower.includes(k) || key.includes(k));
    return { allowed: true, clean, needsReview };
};

// Switch from auto mode to manual approval mode with a single toggle (no DB migration required)
export const getDefaultVerificationState = (env = process.env) => {
    const reqApproval = String(env.SYNC_REQUIRE_APPROVAL_MODE || "false").trim().toLowerCase();
    return ["1", "true", "yes", "on"].includes(reqApproval) ? "pending" : "auto_approved";
};

// State machine transition validator (owner can never self-approve!)
export const canTransitionVerification = ({ from, to, actorRole = "owner", domainVerified = false }) => {
    if (!VERIFICATION_STATES.includes(to)) {
        return { ok: false, reason: `Invalid target verification state '${to}'` };
    }
    const cur = VERIFICATION_STATES.includes(from) ? from : "auto_approved";

    if (actorRole === "owner" || actorRole === "provisioning") {
        if (to === "approved" || to === "rejected" || to === "revoked") {
            return { ok: false, reason: "Only a Sync admin can approve, reject, or revoke an app" };
        }
        if (to === "pending") {
            if (["auto_approved", "rejected", "approved", "pending"].includes(cur)) {
                return { ok: true };
            }
            return { ok: false, reason: `Cannot request verification from state '${cur}'` };
        }
        if (to === "auto_approved" && cur === "auto_approved") {
            return { ok: true };
        }
        return { ok: false, reason: `Transition '${cur}' -> '${to}' is not permitted` };
    }

    if (actorRole === "admin" || actorRole === "super_admin") {
        if (to === "approved" && !domainVerified) {
            return { ok: false, reason: "Domain ownership must be verified before approval" };
        }
        return { ok: true };
    }

    return { ok: false, reason: "Unauthorized actor role" };
};

// Changing name, logo, or domain after approval must transition back to pending (re-review)
export const detectIdentityChange = (existing, next) => {
    if (!existing) return { changed: false, domainChanged: false, fields: [] };
    const fields = [];
    const prevName = normalizeAppName(existing.name || "");
    const nextName = normalizeAppName(next?.name ?? existing.name ?? "");
    if (nextName && prevName !== nextName) fields.push("name");

    const prevDomain = normalizeDomain(existing.domain || "");
    const nextDomain = normalizeDomain(next?.domain ?? existing.domain ?? "");
    const domainChanged = Boolean(nextDomain && prevDomain !== nextDomain);
    if (domainChanged) fields.push("domain");

    const prevLogo = String(existing.logoUrl || "").trim();
    const nextLogo = String(next?.logoUrl ?? existing.logoUrl ?? "").trim();
    if (prevLogo !== nextLogo) fields.push("logoUrl");

    return { changed: fields.length > 0, domainChanged, fields };
};

export const generateDomainVerifyToken = () =>
    `sync-verify=${randomBytes(16).toString("hex")}`;

// SSRF-safe hostname check (blocks localhost and private IPs)
export const isSafePublicDomain = domain => {
    const clean = normalizeDomain(domain);
    if (!clean) return false;
    if (
        clean === "localhost" ||
        clean.endsWith(".local") ||
        clean.endsWith(".internal") ||
        clean.endsWith(".invalid") ||
        /^\d+\.\d+\.\d+\.\d+$/.test(clean)
    ) {
        return false;
    }
    return true;
};

// Verify domain ownership via .well-known/sync-verify.txt file (default — works on free hosting too)
export const verifyDomainWellKnown = async ({
    domain,
    expectedToken,
    fetchImpl = (...args) => fetch(...args)
}) => {
    const cleanDomain = normalizeDomain(domain);
    const token = String(expectedToken || "").trim();
    if (!isSafePublicDomain(cleanDomain)) {
        return { verified: false, reason: "Invalid or non-public domain" };
    }
    if (!token) {
        return { verified: false, reason: "Verification token is missing" };
    }

    const url = `https://${cleanDomain}/.well-known/sync-verify.txt`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
        const res = await fetchImpl(url, {
            method: "GET",
            redirect: "follow",
            headers: { "User-Agent": "SyncDomainVerifier/1.0" },
            signal: controller.signal
        });
        if (!res.ok) {
            return {
                verified: false,
                method: "well_known",
                checkedUrl: url,
                reason: `HTTP ${res.status} from ${url}`
            };
        }
        const text = String(await res.text()).slice(0, 4096);
        const matched = text
            .split(/\r?\n/)
            .map(l => l.trim())
            .some(line => line === token);
        return matched
            ? { verified: true, method: "well_known", checkedUrl: url }
            : {
                  verified: false,
                  method: "well_known",
                  checkedUrl: url,
                  reason: "Verification token not found in /.well-known/sync-verify.txt"
              };
    } catch (err) {
        return {
            verified: false,
            method: "well_known",
            checkedUrl: url,
            reason: `Could not fetch ${url}: ${err?.message || "network error"}`
        };
    } finally {
        clearTimeout(timer);
    }
};

// Optional DNS TXT verification (_sync-verify.<domain>)
export const verifyDomainDnsTxt = async ({
    domain,
    expectedToken,
    resolveTxtImpl = resolveTxt
}) => {
    const cleanDomain = normalizeDomain(domain);
    const token = String(expectedToken || "").trim();
    if (!isSafePublicDomain(cleanDomain) || !token) {
        return { verified: false, method: "dns_txt", reason: "Invalid domain or token" };
    }
    const host = `_sync-verify.${cleanDomain}`;
    try {
        const records = await resolveTxtImpl(host);
        const flat = (records || []).map(chunks =>
            Array.isArray(chunks) ? chunks.join("").trim() : String(chunks).trim()
        );
        const matched = flat.includes(token);
        return matched
            ? { verified: true, method: "dns_txt", checkedHost: host }
            : { verified: false, method: "dns_txt", checkedHost: host, reason: `TXT record not found at ${host}` };
    } catch (err) {
        return {
            verified: false,
            method: "dns_txt",
            checkedHost: host,
            reason: `DNS TXT lookup failed for ${host}: ${err?.message || "lookup error"}`
        };
    }
};
