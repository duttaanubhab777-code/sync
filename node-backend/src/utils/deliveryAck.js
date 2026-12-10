import crypto from "node:crypto";

// Compact signed token to mark messages "delivered" (double tick) upon push receipt.
// Even when the app is closed, the phone receives the push and notifies the server with this token without a login JWT.
// Token = HMAC(secret, "ack:<recipientId>:<messageId>"), so it is valid only for that specific message.
const secret = () => {
    const s =
        process.env.DELIVERY_ACK_SECRET ||
        process.env.JWT_SECRET ||
        process.env.ACCESS_TOKEN_SECRET;
    if (!s) throw new Error("JWT_SECRET (or DELIVERY_ACK_SECRET) is not set");
    return s;
};

const sign = (userId, messageId) =>
    crypto
        .createHmac("sha256", secret())
        .update(`ack:${userId}:${messageId}`)
        .digest("hex")
        .slice(0, 32);

export const makeAckToken = (userId, messageId) =>
    sign(String(userId), String(messageId));

export const isValidAckToken = (userId, messageId, token) => {
    if (typeof token !== "string" || token.length !== 32) return false;
    const expected = Buffer.from(sign(String(userId), String(messageId)));
    const given = Buffer.from(token);
    return (
        expected.length === given.length &&
        crypto.timingSafeEqual(expected, given)
    );
};

// Ack endpoint URL embedded in FCM data; Render sets RENDER_EXTERNAL_URL automatically. Ack is omitted if unset.
export const ackUrl = () => {
    const base = String(
        process.env.PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL || ""
    )
        .trim()
        .replace(/\/+$/, "");
    return /^https:\/\//.test(base) ? `${base}/api/v1/messages/delivery-ack` : "";
};
