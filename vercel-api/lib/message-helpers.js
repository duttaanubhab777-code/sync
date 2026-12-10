import {
    DEFAULT_OTP_TEMPLATE,
    cleanPlainText,
    renderTemplate
} from "../../shared/templates.js";
import { BUILTIN_CARD_THEMES, resolveCardTheme } from "../../shared/card-themes.js";

const CODE_RE = /^[A-Za-z0-9]{4,10}$/;

export const parseBoolFlag = (val, defaultValue = false) => {
    if (val === undefined || val === null || val === "") return defaultValue;
    const s = String(val).trim().toLowerCase();
    if (["1", "true", "yes", "on"].includes(s)) return true;
    if (["0", "false", "no", "off"].includes(s)) return false;
    return defaultValue;
};

// First-party caller is determined strictly from server config (SYNC_FIRST_PARTY_KEY_PREFIXES) or DB isFirstParty flag.
// Can never be set from the request body.
export const isFirstPartySender = (sender, env = process.env) => {
    if (!sender) return false;
    if (sender.isFirstParty === true) return true;
    const prefix = String(sender.keyPrefix || "").trim();
    if (!prefix) return false;
    const allowed = String(env.SYNC_FIRST_PARTY_KEY_PREFIXES || "")
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);
    return allowed.includes(prefix);
};

// Safe HTTPS logo URL validation (rejects javascript:, data:, http:)
export const sanitizeBrandLogoUrl = rawUrl => {
    const s = String(rawUrl || "").trim();
    if (!s || s.length > 300) return "";
    try {
        const u = new URL(s);
        if (u.protocol !== "https:") return "";
        if (u.username || u.password) return "";
        return u.toString();
    } catch {
        return "";
    }
};

// Per-message brand applies only to first-party callers when the feature flag is enabled.
// For all other callers, brand is completely stripped.
export const resolveMessageBrand = (sender, rawBrand, env = process.env) => {
    if (!parseBoolFlag(env.SYNC_ENABLE_PER_MESSAGE_BRAND, false)) return null;
    if (!isFirstPartySender(sender, env)) return null;
    if (!rawBrand || typeof rawBrand !== "object") return null;

    const name = cleanPlainText(rawBrand.name || "", 40);
    if (!name) return null;

    // Security rule (Section 3.2 & 4): logos are disabled by default before approval,
    // unless SYNC_ENABLE_BRAND_LOGO=true is explicitly set.
    const allowLogo = parseBoolFlag(env.SYNC_ENABLE_BRAND_LOGO, false);
    const logoUrl = allowLogo ? sanitizeBrandLogoUrl(rawBrand.logoUrl) : "";

    return {
        name,
        logoUrl,
        deliveredBy: cleanPlainText(sender.name || "Email Sender", 40)
    };
};


export const sanitizeSafeHttpsUrl = rawUrl => {
    const s = String(rawUrl || "").trim();
    if (!s || s.length > 300) return "";
    try {
        const u = new URL(s);
        if (u.protocol !== "https:") return "";
        if (u.username || u.password) return "";
        return u.toString();
    } catch {
        return "";
    }
};

export const sanitizeCardContent = raw => {
    if (!raw || typeof raw !== "object") return null;
    const kicker = cleanPlainText(raw.kicker || "", 40);
    const headline = cleanPlainText(raw.headline || "", 100);
    const intro = cleanPlainText(raw.intro || "", 500);
    const codeLabel = cleanPlainText(raw.codeLabel || "", 50);
    const footerNote = cleanPlainText(raw.footerNote || "", 220);
    const fields = Array.isArray(raw.fields)
        ? raw.fields
              .slice(0, 6)
              .map(f => ({
                  label: cleanPlainText(f?.label || "", 30),
                  value: cleanPlainText(f?.value || "", 240)
              }))
              .filter(f => f.label && f.value)
        : [];
    if (!kicker && !headline && !intro && !codeLabel && !footerNote && !fields.length) return null;
    return {
        ...(kicker ? { kicker } : {}),
        ...(headline ? { headline } : {}),
        ...(intro ? { intro } : {}),
        ...(codeLabel ? { codeLabel } : {}),
        ...(fields.length ? { fields } : {}),
        ...(footerNote ? { footerNote } : {})
    };
};

export const sanitizeCardCta = (raw, sender, env = process.env, trustedPlatformCall = false) => {
    if (!raw || typeof raw !== "object") return null;
    if (!trustedPlatformCall && !sender?.isPlatformProvisioned && !isFirstPartySender(sender, env)) return null;
    const label = cleanPlainText(raw.label || "", 40);
    const url = sanitizeSafeHttpsUrl(raw.url || "");
    if (!label || !url) return null;
    return { label, url };
};

export const makeHttpError = (status, message, extra = {}) => {
    const err = new Error(message);
    err.status = status;
    Object.assign(err, extra);
    return err;
};

export const validateMessageBody = raw => {
    let parsed = raw;
    if (typeof parsed === "string") {
        try {
            parsed = JSON.parse(parsed);
        } catch {
            parsed = {};
        }
    }
    const body = parsed && typeof parsed === "object" ? parsed : {};
    const to = body.to && typeof body.to === "object" ? body.to : null;
    if (!to || (!to.email && !to.phone && !to.username)) {
        throw makeHttpError(400, "'to' must include email, phone, or username");
    }

    const kind =
        body.kind === "otp"
            ? "otp"
            : body.kind === "notification"
              ? "notification"
              : null;
    if (!kind) {
        throw makeHttpError(400, "'kind' must be 'otp' or 'notification'");
    }

    if (kind === "otp") {
        if (body.text) {
            throw makeHttpError(400, "Free text is not allowed when kind is 'otp'");
        }
        if (!CODE_RE.test(String(body.code ?? ""))) {
            throw makeHttpError(
                400,
                "'code' must be a 4–10 character alphanumeric OTP code"
            );
        }
    } else {
        const hasTpl = Boolean(String(body.template || "").trim());
        const text = String(body.text || body.vars?.message || "").trim();
        if (!hasTpl && (!text || text.length > 1200)) {
            throw makeHttpError(
                400,
                "'text' (or an approved 'template') is required and must be 1–1200 characters"
            );
        }
    }

    return {
        to,
        kind,
        code: body.code ? String(body.code) : undefined,
        ttlSeconds: body.ttlSeconds,
        title: body.title,
        text: body.text,
        tag: body.tag,
        template: body.template,
        vars: body.vars && typeof body.vars === "object" ? body.vars : undefined,
        brand: body.brand && typeof body.brand === "object" ? body.brand : undefined,
        esAppId:
            typeof body.esAppId === "string" && body.esAppId.trim()
                ? body.esAppId.trim().slice(0, 64)
                : undefined,
        themeId:
            typeof body.themeId === "string" && body.themeId.trim()
                ? body.themeId.trim().slice(0, 40)
                : undefined,
        cardContent:
            body.cardContent && typeof body.cardContent === "object"
                ? body.cardContent
                : undefined,
        dedicatedChannel:
            typeof body.dedicatedChannel === "string" && body.dedicatedChannel.trim().toLowerCase() === "contact_form"
                ? "contact_form"
                : undefined,
        cta:
            body.cta && typeof body.cta === "object"
                ? body.cta
                : undefined
    };
};

// Pure content builder (unit-testable; DB lookup is passed in externally as customTpl)
export const buildCardMessage = ({
    sender,
    body,
    recipient,
    customTpl = null,
    tplKey = "",
    themeCatalogue = BUILTIN_CARD_THEMES,
    trustedPlatformCall = false,
    env = process.env,
    logger = console
}) => {
    const isOtp = body.kind === "otp";
    const ttlSeconds = isOtp
        ? Math.min(Math.max(Number(body.ttlSeconds) || 300, 60), 900)
        : 0;
    const firstName =
        String(recipient?.fullName || "").trim().split(/\s+/)[0] || "there";

    let templateFallbackFrom = "";
    const needsCustomTpl =
        Boolean(tplKey) && tplKey !== "default_otp" && tplKey !== "default_notice";

    if (needsCustomTpl && !customTpl) {
        const fallbackEnabled = parseBoolFlag(
            env.SYNC_TEMPLATE_FALLBACK_ENABLED,
            false
        );
        if (!fallbackEnabled) {
            throw makeHttpError(
                400,
                `Template '${tplKey}' not found or not approved yet`
            );
        }
        templateFallbackFrom = tplKey;
        logger.warn("[Sync Template Fallback]", {
            senderId: String(sender?._id || ""),
            templateKey: tplKey,
            kind: isOtp ? "otp" : "notification"
        });
    }

    const brand = resolveMessageBrand(sender, body.brand, env);
    const effectiveName = brand?.name || sender.name || "Business";
    const effectiveAvatar = brand?.logoUrl || sender.identityUser?.avatar || "";
    const deliveredBy = brand ? brand.deliveredBy : "";

    // Phase 3: Central card theme registry + message-level version pin (unknown theme ⇒ default fallback, never 400)
    let pinnedTheme = null;
    if (parseBoolFlag(env.SYNC_PHASE3_THEMES_ENABLED, false) && body.themeId) {
        const resolved = resolveCardTheme({
            themeId: body.themeId,
            catalogue: themeCatalogue,
            logger
        });
        pinnedTheme = {
            id: resolved.id,
            version: resolved.version,
            accentColor: resolved.accentColor,
            icon: resolved.icon,
            layoutVariant: resolved.layoutVariant,
            palette: resolved.palette,
            ...(resolved.fonts ? { fonts: resolved.fonts } : {}),
            ...(resolved.fallbackFrom ? { fallbackFrom: resolved.fallbackFrom } : {})
        };
    }

    const isTrusted = Boolean(trustedPlatformCall || sender?.isPlatformProvisioned || isFirstPartySender(sender, env));
    const cardContent = isTrusted ? sanitizeCardContent(body.cardContent) : null;
    const cta = sanitizeCardCta(body.cta, sender, env, isTrusted);

    if (isOtp) {
        const minutes = Math.ceil(ttlSeconds / 60);
        const tplBody = customTpl?.body || DEFAULT_OTP_TEMPLATE;
        const text = renderTemplate(tplBody, {
            code: body.code,
            business: effectiveName,
            minutes,
            name: firstName,
            vars: body.vars || {}
        });
        return {
            kind: "otp",
            templateKey: customTpl ? customTpl.key : "default_otp",
            ...(templateFallbackFrom ? { templateFallbackFrom } : {}),
            title: cleanPlainText(
                customTpl?.title || `${effectiveName} Verification Code`,
                80
            ),
            text,
            code: String(body.code),
            tag: "OTP",
            expiresAt: new Date(Date.now() + ttlSeconds * 1000),
            senderName: effectiveName,
            senderAvatar: effectiveAvatar,
            badgeVariant: brand ? "email_sender" : "business",
            ...(pinnedTheme ? { theme: pinnedTheme } : {}),
            ...(cardContent ? { cardContent } : {}),
            ...(cta ? { cta } : {}),
            ...(brand ? { brandName: brand.name, deliveredBy } : {})
        };
    }

    const fallbackNoticeText =
        cleanPlainText(
            body.text || body.vars?.message || body.title || "You have a new update.",
            1200
        ) || "You have a new update.";

    const renderedText = customTpl
        ? renderTemplate(customTpl.body, {
              business: effectiveName,
              name: firstName,
              vars: body.vars || {}
          })
        : fallbackNoticeText;

    const title = cleanPlainText(
        body.title || customTpl?.title || effectiveName,
        80
    );
    const tag = cleanPlainText(body.tag || "Update", 30) || "Update";

    return {
        kind: "business",
        templateKey: customTpl
            ? customTpl.key
            : templateFallbackFrom
              ? "default_notice"
              : "",
        ...(templateFallbackFrom ? { templateFallbackFrom } : {}),
        title,
        text: renderedText,
        code: undefined,
        tag,
        expiresAt: undefined,
        senderName: effectiveName,
        senderAvatar: effectiveAvatar,
        badgeVariant: brand ? "email_sender" : "business",
            ...(pinnedTheme ? { theme: pinnedTheme } : {}),
            ...(cardContent ? { cardContent } : {}),
            ...(cta ? { cta } : {}),
            ...(brand ? { brandName: brand.name, deliveredBy } : {})
    };
};
