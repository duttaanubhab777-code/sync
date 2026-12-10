import crypto from "node:crypto";

// All OTP rules in one place. Override via .env if needed (otherwise uses defaults below).
export const OTP_LENGTH = 6;

const intFromEnv = (name, fallback, min, max) => {
    const n = Number.parseInt(process.env[name] ?? "", 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(Math.max(n, min), max);
};

// Code validity duration in minutes
export const otpExpiryMs = () =>
    intFromEnv("OTP_EXPIRES_MINUTES", 10, 3, 30) * 60_000;

// Minimum cooldown in seconds between consecutive codes to the same email
export const otpCooldownMs = () =>
    intFromEnv("OTP_RESEND_COOLDOWN_SECONDS", 60, 15, 600) * 1000;

// Max number of codes sent per signup attempt (within one hour)
export const otpMaxSends = () => intFromEnv("OTP_MAX_SENDS", 5, 2, 20);

// Max wrong code attempts allowed (requires a new code after exhausting)
export const otpMaxAttempts = () => intFromEnv("OTP_MAX_ATTEMPTS", 5, 3, 10);

// How long a pending signup lasts (auto-deleted by MongoDB TTL afterward)
export const PENDING_SIGNUP_TTL_MS = 60 * 60_000;

// crypto.randomInt is cryptographically secure (unlike Math.random). Preserves leading 0s for 6 digits.
export const generateOtp = () =>
    String(crypto.randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");

// OTP is never stored in plaintext in the DB: HMAC-SHA256(secret, email:otp)
const otpSecret = () => {
    const secret =
        process.env.OTP_SECRET ||
        process.env.JWT_SECRET ||
        process.env.ACCESS_TOKEN_SECRET;
    if (!secret) throw new Error("JWT_SECRET (or OTP_SECRET) is not set");
    return secret;
};

export const hashOtp = (email, otp) =>
    crypto
        .createHmac("sha256", otpSecret())
        .update(`${String(email).toLowerCase()}:${String(otp)}`)
        .digest("hex");

export const isOtpMatch = (email, otp, expectedHash) => {
    if (!expectedHash) return false;
    const a = Buffer.from(hashOtp(email, otp), "hex");
    const b = Buffer.from(String(expectedHash), "hex");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
};
