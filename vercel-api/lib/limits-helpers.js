import { isFirstPartySender, parseBoolFlag } from "./message-helpers.js";

const APP_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export const sanitizeEsAppId = raw => {
    const s = String(raw || "").trim();
    return APP_ID_RE.test(s) ? s : "";
};

const toPositiveInt = (val, fallback, min, max) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
};

// Pure, unit-testable rate-limit evaluator (MongoDB hitWindow is injected externally)
// Phase 2: first-party senders are exempt from the standard daily quota (with a high safety ceiling + alert),
// and OTP limits are counted per esAppId rather than against the shared platform sender.
export const evaluateMessageLimits = async ({
    sender,
    recipientKey,
    isOtp,
    esAppId = "",
    hitWindow,
    env = process.env,
    logger = console
}) => {
    const sid = String(sender._id);
    const phase2Enabled = parseBoolFlag(env.SYNC_PHASE2_PLATFORM_LIMITS_ENABLED, false);
    const firstParty = phase2Enabled && isFirstPartySender(sender, env);

    if (!firstParty) {
        const dailyQuota = Math.max(10, Number(sender.dailyQuota) || 500);
        // 60/min per sender and daily quota (legacy behavior 100% unchanged)
        await Promise.all([
            hitWindow(`msg:min:${sid}`, 60, 60),
            hitWindow(`msg:day:${sid}`, dailyQuota, 86400)
        ]);

        if (isOtp && recipientKey) {
            await Promise.all([
                hitWindow(`otp:s1m:${sid}:${recipientKey}`, 1, 60),
                hitWindow(`otp:s1h:${sid}:${recipientKey}`, 5, 3600),
                hitWindow(`otp:g1h:${recipientKey}`, 10, 3600)
            ]);
        }
        return { mode: "standard", firstParty: false, appScope: null };
    }

    // First-party platform safety ceiling (not unlimited — high limit + warning at 80%)
    const minCeiling = toPositiveInt(env.SYNC_FIRST_PARTY_PER_MIN_CEILING, 600, 60, 10000);
    const dayCeiling = toPositiveInt(
        sender.safetyDailyCeiling ?? env.SYNC_FIRST_PARTY_DAILY_CEILING,
        50000,
        1000,
        1000000
    );
    const alertThreshold = Math.floor(dayCeiling * 0.8);

    const [, dayRes] = await Promise.all([
        hitWindow(`fp:min:${sid}`, minCeiling, 60),
        hitWindow(`fp:day:${sid}`, dayCeiling, 86400)
    ]);

    if (dayRes?.count >= alertThreshold) {
        // Log safety alert once per day
        const alertHit = await hitWindow(`fp:alert:${sid}`, 1000000, 86400);
        if (alertHit?.count === 1) {
            logger.warn("[Sync FirstParty Safety Alert]", {
                senderId: sid,
                senderName: sender.name || "",
                dailyCount: dayRes.count,
                safetyDailyCeiling: dayCeiling
            });
        }
    }

    // Per-app counting by esAppId (one app cannot exhaust another app's quota)
    const cleanAppId = sanitizeEsAppId(esAppId);
    const appScope = cleanAppId ? `app:${cleanAppId}` : `fp:${sid}`;

    const appOtpPerMin = toPositiveInt(env.SYNC_APP_OTP_PER_MIN, 5, 1, 30);
    const appOtpPerHour = toPositiveInt(env.SYNC_APP_OTP_PER_HOUR, 50, 5, 500);
    const globalOtpPerHour = toPositiveInt(env.SYNC_GLOBAL_OTP_PER_HOUR, 100, 10, 1000);

    if (isOtp && recipientKey) {
        await Promise.all([
            hitWindow(`otp:a1m:${appScope}:${recipientKey}`, appOtpPerMin, 60),
            hitWindow(`otp:a1h:${appScope}:${recipientKey}`, appOtpPerHour, 3600),
            hitWindow(`otp:g1h:${recipientKey}`, globalOtpPerHour, 3600)
        ]);
    }

    return { mode: "first_party", firstParty: true, appScope, dailyCount: dayRes?.count };
};
