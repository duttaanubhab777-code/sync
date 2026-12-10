import {
    randomBytes,
    createHash,
    timingSafeEqual,
    createCipheriv,
    createDecipheriv
} from "node:crypto";

const KEY_RE = /^(sk_live_[0-9a-f]{8})_([A-Za-z0-9_-]{20,})$/;

// Generate new API Key: prefix for lookup (non-secret), 192-bit random secret, SHA-256 hash stored in DB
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

// Timing-safe comparison to prevent side-channel attacks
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

// AES-256-GCM encryption so keys can be copied from the dashboard without rotation (never plaintext in DB)
const getEncryptionSecret = () => {
    const raw =
        process.env.API_KEY_ENCRYPTION_SECRET ||
        process.env.ACCESS_TOKEN_SECRET ||
        process.env.JWT_SECRET ||
        "sync-dev-api-key-enc";
    return createHash("sha256").update(String(raw)).digest();
};

export const encryptApiKey = plainKey => {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", getEncryptionSecret(), iv);
    const enc = Buffer.concat([cipher.update(String(plainKey), "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString("hex")}.${tag.toString("hex")}.${enc.toString("hex")}`;
};

export const decryptApiKey = blob => {
    if (!blob || typeof blob !== "string") return null;
    const parts = blob.split(".");
    if (parts.length !== 3) return null;
    try {
        const [ivHex, tagHex, dataHex] = parts;
        const decipher = createDecipheriv(
            "aes-256-gcm",
            getEncryptionSecret(),
            Buffer.from(ivHex, "hex")
        );
        decipher.setAuthTag(Buffer.from(tagHex, "hex"));
        const dec = Buffer.concat([
            decipher.update(Buffer.from(dataHex, "hex")),
            decipher.final()
        ]);
        return dec.toString("utf8");
    } catch {
        return null;
    }
};
