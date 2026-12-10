// Service to permanently delete files from Cloudinary.
// When a message/story/notice/image link is deleted from the DB, the file is also removed from Cloudinary,
// otherwise Cloudinary storage fills up unnecessarily.
//
// Required env (on Render): CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
// If key/secret is missing, nothing breaks; logs a warning once and skips deletion.
//
// Security: public_id is always extracted from a verified URL, never from a client-supplied publicId.
// Also checks before deleting whether any other document (another message, avatar, ...) still references the same file.

import crypto from "node:crypto";
import { isValidCloudinaryUrl } from "../utils/cloudinary.js";

const CONCURRENCY = 4;
const MAX_ATTEMPTS = 3;
const REQUEST_TIMEOUT_MS = 15_000;

let warnedMissingCreds = false;

const getCredentials = () => {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
    if (!cloudName || !apiKey || !apiSecret) return null;
    return { cloudName, apiKey, apiSecret };
};

// https://res.cloudinary.com/<cloud>/<image|video|raw>/upload/[transformations/][v123/]<public_id>[.ext]
// Extract { resourceType, publicId } from URL. Returns null if not a Cloudinary URL.
export const parseCloudinaryUrl = url => {
    if (!isValidCloudinaryUrl(url)) return null;
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    // [cloudName, resourceType, "upload", ...rest]
    if (parts.length < 4 || parts[2] !== "upload") return null;
    const resourceType = parts[1];
    let rest = parts.slice(3);

    const versionIdx = rest.findIndex(seg => /^v\d+$/.test(seg));
    if (versionIdx !== -1) {
        // Everything before the version is a transformation
        rest = rest.slice(versionIdx + 1);
    } else {
        // If no version is present, strip leading transformation segments (e.g., w_200,h_200 / f_auto)
        while (rest.length > 1 && /^[a-z]{1,3}_[^/]*$/.test(rest[0])) rest.shift();
    }
    if (rest.length === 0) return null;

    let publicId;
    try {
        publicId = rest.map(decodeURIComponent).join("/");
    } catch {
        return null;
    }
    // image/video public_id omits the extension; for raw files, the extension is part of public_id
    if (resourceType !== "raw") publicId = publicId.replace(/\.[A-Za-z0-9]{1,5}$/, "");
    if (!publicId) return null;
    return { resourceType, publicId };
};

const signParams = (params, apiSecret) => {
    const toSign = Object.keys(params)
        .sort()
        .map(k => `${k}=${params[k]}`)
        .join("&");
    return crypto.createHash("sha1").update(toSign + apiSecret).digest("hex");
};

const destroyOne = async ({ resourceType, publicId }, creds) => {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            const timestamp = Math.floor(Date.now() / 1000);
            const signed = { invalidate: "true", public_id: publicId, timestamp };
            const body = new URLSearchParams({
                ...Object.fromEntries(
                    Object.entries(signed).map(([k, v]) => [k, String(v)])
                ),
                api_key: creds.apiKey,
                signature: signParams(signed, creds.apiSecret)
            });
            const res = await fetch(
                `https://api.cloudinary.com/v1_1/${encodeURIComponent(
                    creds.cloudName
                )}/${resourceType}/destroy`,
                {
                    method: "POST",
                    body,
                    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
                }
            );
            const data = await res.json().catch(() => ({}));
            if (res.ok && (data.result === "ok" || data.result === "not found")) {
                return true; // "not found" = already deleted, still considered a success
            }
            // No point retrying 4xx errors (except rate limits)
            if (res.status >= 400 && res.status < 500 && res.status !== 429) {
                console.error(
                    `[Cloudinary cleanup] ${publicId}: ${res.status} ${data?.error?.message || ""}`
                );
                return false;
            }
        } catch (err) {
            if (attempt === MAX_ATTEMPTS) {
                console.error(`[Cloudinary cleanup] ${publicId}: ${err.message}`);
            }
        }
        await new Promise(r => setTimeout(r, 500 * attempt));
    }
    return false;
};

// Check if this URL is still referenced elsewhere in the DB (must be called after deleting the document)
const isStillReferenced = async url => {
    // Models are imported here to prevent circular dependencies with this file
    const [{ Message }, { Story }, { User }, { Conversation }, { Notice }, { Wallpaper }] =
        await Promise.all([
            import("../models/message.model.js"),
            import("../models/story.model.js"),
            import("../models/user.model.js"),
            import("../models/conversation.model.js"),
            import("../models/notice.model.js"),
            import("../models/wallpaper.model.js")
        ]);
    const checks = await Promise.all([
        Message.exists({ "media.url": url }),
        Message.exists({ "storyReply.thumbnail": url }),
        Story.exists({ "media.url": url }),
        User.exists({ avatar: url }),
        Conversation.exists({ groupIcon: url }),
        Notice.exists({ "image.url": url }),
        Wallpaper.exists({ "image.url": url })
    ]);
    return checks.some(Boolean);
};

// Delete a list of URLs from Cloudinary. Never throws. Returns the count of deleted files.
export const deleteCloudinaryUrls = async (urls, { checkReferences = true } = {}) => {
    try {
        const unique = [
            ...new Set(
                (Array.isArray(urls) ? urls : [urls]).filter(
                    u => typeof u === "string" && u
                )
            )
        ];
        if (unique.length === 0) return 0;

        const creds = getCredentials();
        if (!creds) {
            if (!warnedMissingCreds) {
                warnedMissingCreds = true;
                console.warn(
                    "[Cloudinary cleanup] CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET সেট করা নেই, তাই Cloudinary থেকে ফাইল মোছা হচ্ছে না"
                );
            }
            return 0;
        }

        const targets = [];
        for (const url of unique) {
            const parsed = parseCloudinaryUrl(url);
            if (!parsed) continue;
            if (checkReferences && (await isStillReferenced(url))) continue;
            targets.push(parsed);
        }

        let deleted = 0;
        let cursor = 0;
        const worker = async () => {
            while (cursor < targets.length) {
                const item = targets[cursor++];
                if (await destroyOne(item, creds)) deleted++;
            }
        };
        await Promise.all(
            Array.from({ length: Math.min(CONCURRENCY, targets.length) }, worker)
        );
        return deleted;
    } catch (err) {
        console.error("[Cloudinary cleanup] failed:", err.message);
        return 0;
    }
};

// Delete in the background without blocking the response
export const cleanupInBackground = (urls, options) => {
    deleteCloudinaryUrls(urls, options).catch(() => {});
};

// ---------- Expired story/notice (delete media before TTL, then delete document) ----------

const SWEEP_INTERVAL_MS = 10 * 60 * 1000;
const SWEEP_BATCH = 100;
// Delay TTL by 1 hour so the MongoDB TTL index doesn't delete documents before we clean up
export const TTL_GRACE_SECONDS = 60 * 60;

let sweeping = false;

export const sweepExpiredMedia = async () => {
    if (sweeping) return;
    sweeping = true;
    try {
        const [{ Story }, { Notice, NoticeAck }] = await Promise.all([
            import("../models/story.model.js"),
            import("../models/notice.model.js")
        ]);
        const now = new Date();

        const stories = await Story.find({ expiresAt: { $lte: now } })
            .select("media.url")
            .limit(SWEEP_BATCH)
            .lean();
        if (stories.length) {
            await Story.deleteMany({ _id: { $in: stories.map(s => s._id) } });
            await deleteCloudinaryUrls(stories.map(s => s.media?.url));
        }

        const notices = await Notice.find({ expiresAt: { $lte: now } })
            .select("image.url")
            .limit(SWEEP_BATCH)
            .lean();
        if (notices.length) {
            const ids = notices.map(n => n._id);
            await Notice.deleteMany({ _id: { $in: ids } });
            await NoticeAck.deleteMany({ notice: { $in: ids } });
            await deleteCloudinaryUrls(notices.map(n => n.image?.url));
        }
    } catch (err) {
        console.error("[Cloudinary sweep] failed:", err.message);
    } finally {
        sweeping = false;
    }
};

// Update TTL index expiration from 0 to 1 hour in older DBs (otherwise MongoDB would silently delete documents
// leaving orphaned files on Cloudinary). New DBs create the index directly with 1 hour in the model.
export const migrateTtlIndexes = async () => {
    try {
        const { default: mongoose } = await import("mongoose");
        const db = mongoose.connection.db;
        for (const collection of ["stories", "notices"]) {
            try {
                await db.command({
                    collMod: collection,
                    index: { name: "expiresAt_1", expireAfterSeconds: TTL_GRACE_SECONDS }
                });
            } catch (err) {
                // Safe if the collection/TTL index doesn't exist or is already configured
                if (!/ns does not exist|index not found|no expireAfterSeconds|same|Namespace/i.test(err.message)) {
                    console.warn(`[Cloudinary cleanup] TTL migrate (${collection}):`, err.message);
                }
            }
        }
    } catch (err) {
        console.warn("[Cloudinary cleanup] TTL migrate skipped:", err.message);
    }
};

export const startMediaSweeper = () => {
    sweepExpiredMedia();
    const timer = setInterval(sweepExpiredMedia, SWEEP_INTERVAL_MS);
    timer.unref?.();
    return timer;
};
