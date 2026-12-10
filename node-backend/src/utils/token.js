import crypto from "node:crypto";

// Centralize JWT secret and expiry so models, middleware, and sockets all use the same values.
// Keep JWT_SECRET in .env so the Python service can also verify tokens with the same secret.
// Legacy ACCESS_TOKEN_SECRET name still works.

export const getAccessSecret = () => {
    const secret = process.env.JWT_SECRET || process.env.ACCESS_TOKEN_SECRET;
    if (!secret) throw new Error("JWT_SECRET is not set in .env");
    return secret;
};

export const getRefreshSecret = () =>
    process.env.REFRESH_TOKEN_SECRET || getAccessSecret();

export const getAccessExpiry = () =>
    process.env.JWT_EXPIRES_IN || process.env.ACCESS_TOKEN_EXPIRY || "7d";

// Store refresh token as SHA-256 hash in DB instead of plaintext
export const hashToken = token =>
    crypto.createHash("sha256").update(String(token)).digest("hex");
