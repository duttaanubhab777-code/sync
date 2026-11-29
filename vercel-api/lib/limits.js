import { RateCounter } from "./models.js";
import { httpError } from "./auth.js";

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
};

export const enforceCheckLimits = async sender => {
    const sid = String(sender._id);
    // recipient lookup: প্রতি সেন্ডারে মিনিটে সর্বোচ্চ ৩০ বার (scraping ঠেকাতে)
    await hitWindow(`chk:min:${sid}`, 30, 60);
};

export const enforceMessageLimits = async (sender, recipientKey, isOtp) => {
    const sid = String(sender._id);
    const dailyQuota = Math.max(10, Number(sender.dailyQuota) || 500);

    // সেন্ডার-প্রতি মিনিটে ৬০ এবং দৈনিক কোটা
    await Promise.all([
        hitWindow(`msg:min:${sid}`, 60, 60),
        hitWindow(`msg:day:${sid}`, dailyQuota, 86400)
    ]);

    if (isOtp && recipientKey) {
        // এক প্রাপককে একই সেন্ডার থেকে মিনিটে ১টা / ঘণ্টায় ৫টা, আর সব সেন্ডার মিলিয়ে ঘণ্টায় ১০টা OTP
        await Promise.all([
            hitWindow(`otp:s1m:${sid}:${recipientKey}`, 1, 60),
            hitWindow(`otp:s1h:${sid}:${recipientKey}`, 5, 3600),
            hitWindow(`otp:g1h:${recipientKey}`, 10, 3600)
        ]);
    }
};

export const enforceEmailFallbackQuota = async sender => {
    const sid = String(sender._id);
    // ইমেইল fallback-এর আলাদা দৈনিক কোটা (১০০/দিন) যাতে SMTP/API সীমা শেষ না হয়
    await hitWindow(`mail:day:${sid}`, 100, 86400);
};
