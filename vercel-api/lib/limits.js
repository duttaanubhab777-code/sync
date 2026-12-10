import { RateCounter } from "./models.js";
import { httpError } from "./auth.js";
import { evaluateMessageLimits } from "./limits-helpers.js";

const hitWindow = async (key, limit, windowSec) => {
    const bucket = Math.floor(Date.now() / (windowSec * 1000));
    const fullKey = `${key}:${bucket}`;
    const expiresAt = new Date((bucket + 2) * windowSec * 1000);
    let doc;
    try {
        doc = await RateCounter.findOneAndUpdate(
            { key: fullKey },
            {
                $inc: { count: 1 },
                $setOnInsert: { expiresAt }
            },
            { upsert: true, new: true }
        );
    } catch (e) {
        if (e?.code !== 11000) throw e;
        doc = await RateCounter.findOneAndUpdate(
            { key: fullKey },
            { $inc: { count: 1 } },
            { new: true }
        );
    }
    if (doc.count > limit) {
        const retryAfter = Math.max(
            1,
            Math.ceil(((bucket + 1) * windowSec * 1000 - Date.now()) / 1000)
        );
        throw httpError(429, "Rate limit exceeded. Please try again later.", {
            retryAfter
        });
    }
    return { count: doc.count };
};

export const enforceCheckLimits = async sender => {
    const sid = String(sender._id);
    // recipient lookup: max 30 requests/min per sender (anti-scraping)
    await hitWindow(`chk:min:${sid}`, 30, 60);
};

export const enforceMessageLimits = async (sender, recipientKey, isOtp, esAppId = "") =>
    evaluateMessageLimits({
        sender,
        recipientKey,
        isOtp,
        esAppId,
        hitWindow
    });

export const enforceEmailFallbackQuota = async sender => {
    const sid = String(sender._id);
    // Separate daily quota for email fallback (100/day) to avoid exhausting SMTP/API limits
    await hitWindow(`mail:day:${sid}`, 100, 86400);
};
