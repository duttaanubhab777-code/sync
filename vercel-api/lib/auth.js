import { createHash, timingSafeEqual } from "node:crypto";
import { connectDb } from "./db.js";
import { BusinessSender } from "./models.js";

const KEY_RE = /^(sk_live_[0-9a-f]{8})_([A-Za-z0-9_-]{20,})$/;

export const httpError = (status, message, extra = {}) => {
    const err = new Error(message);
    err.status = status;
    Object.assign(err, extra);
    return err;
};

const parseApiKey = raw => {
    const m = KEY_RE.exec(String(raw || "").trim());
    return m ? { prefix: m[1], secret: m[2] } : null;
};

const keyMatches = (secret, expectedHash) => {
    const hex = String(expectedHash || "");
    if (!/^[0-9a-f]{64}$/i.test(hex)) return false;
    const a = Buffer.from(
        createHash("sha256").update(String(secret)).digest("hex"),
        "hex"
    );
    const b = Buffer.from(hex, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
};

// Common authentication and security checks for all Business Messaging endpoints
export const authenticateSender = async req => {
    if (String(process.env.BUSINESS_MESSAGING_ENABLED || "true").toLowerCase() === "false") {
        throw httpError(503, "Sync Business Messaging is temporarily paused");
    }

    // API key is server-to-server only — block browser calls (Origin header)
    if (req.headers?.origin) {
        throw httpError(403, "API keys must be used from a backend server, not a browser");
    }

    const authHeader = String(req.headers?.authorization || "");
    const parsed = parseApiKey(authHeader.replace(/^Bearer\s+/i, ""));
    if (!parsed) throw httpError(401, "Unauthorized");

    await connectDb();

    const sender = await BusinessSender.findOne({ keyPrefix: parsed.prefix })
        .select("+keyHash")
        .populate("identityUser owner");

    // Constant-time protection: run hash comparison against a dummy hash even if sender is not found
    const ok = keyMatches(parsed.secret, sender?.keyHash || "0".repeat(64));
    if (!sender || !ok) throw httpError(401, "Unauthorized");

    if (
        sender.status !== "active" ||
        !sender.owner ||
        sender.owner.isBlocked ||
        sender.owner.businessStatus !== "approved"
    ) {
        throw httpError(403, "Sender or Business account is disabled");
    }

    BusinessSender.updateOne(
        { _id: sender._id },
        { $set: { lastUsedAt: new Date() } }
    ).catch(() => {});

    return sender;
};

export const sendApiError = (res, err) => {
    const status = Number(err?.status) || 500;
    if (err?.retryAfter) {
        res.setHeader("Retry-After", String(err.retryAfter));
    }
    if (status >= 500) {
        console.error("[Sync Vercel API]", err?.message || err);
    }
    return res.status(status).json({
        success: false,
        message: status >= 500 ? "Internal server error" : err.message,
        ...(status >= 500 ? { detail: String(err?.message || "Unknown error").slice(0, 200) } : {})
    });
};
