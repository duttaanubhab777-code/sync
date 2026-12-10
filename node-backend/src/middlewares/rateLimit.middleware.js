import rateLimit from "express-rate-limit";

// Return rate-limit errors in the same JSON format as all other API errors
const tooMany = message => (_req, res) =>
    res
        .status(429)
        .json({ success: false, statusCode: 429, message, errors: [] });

// For all /api requests: 300 per minute per IP
export const apiLimiter = rateLimit({
    windowMs: 60_000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: tooMany("Too many requests, please slow down")
});

// Prevent password guessing on register/login: 20 failed attempts per 15 minutes (successes not counted)
export const authLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: 20,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: tooMany("Too many attempts, try again after some time")
});

// Sending OTP emails: counts successes too (prevents email bombing), 10 per 15 minutes per IP
export const otpSendLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: tooMany("Too many code requests, try again after some time")
});

// OTP verification: 30 failed attempts per 15 minutes per IP (per-email limit is handled separately in the controller)
export const otpVerifyLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: 30,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: tooMany("Too many attempts, try again after some time")
});

// Link preview: makes outbound requests to external sites, so separate limit — 120 per minute per IP (mostly cheap due to cache)
export const linkPreviewLimiter = rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: tooMany("Too many link previews, please slow down")
});

// Username availability check on register form: called repeatedly while typing, so 60 per minute per IP
export const usernameCheckLimiter = rateLimit({
    windowMs: 60_000,
    limit: 60,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: tooMany("Too many checks, please slow down")
});
