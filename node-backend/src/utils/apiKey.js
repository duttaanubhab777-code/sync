import { randomBytes, createHash, timingSafeEqual } from "node:crypto";

const KEY_RE = /^(sk_live_[0-9a-f]{8})_([A-Za-z0-9_-]{20,})$/;

// নতুন API Key তৈরি: prefix খোঁজার জন্য (গোপন নয়), secret ১৯২-বিট র‍্যান্ডম, DB-তে শুধু SHA-256 hash
export const generateApiKey = () => {
    const prefix = "sk_live_" + randomBytes(4).toString("hex");
    const secret = randomBytes(24).toString("base64url");
    const key = `${prefix}_${secret}`;
    const hash = createHash("sha256").update(secret).digest("hex");
    return { key, prefix, hash };
};

export const parseApiKey = raw => {
    const match = KEY_RE.exec(String(raw || "").trim());
    return match ? { prefix: match[1], secret: match[2] } : null;
};

// timing-safe তুলনা যাতে সাইড-চ্যানেল অ্যাটাক সম্ভব না হয়
export const keyMatches = (secret, expectedHash) => {
    if (!secret || !expectedHash) return false;
    const expectedStr = String(expectedHash);
    if (!/^[0-9a-f]{64}$/i.test(expectedStr)) return false;
    const actual = Buffer.from(
        createHash("sha256").update(String(secret)).digest("hex"),
        "hex"
    );
    const expected = Buffer.from(expectedStr, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
};
