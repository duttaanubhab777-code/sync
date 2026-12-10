import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { User } from "../models/user.model.js";
import { PendingSignup } from "../models/pending-signup.model.js";
import { BusinessRequest } from "../models/business-request.model.js";
import { assertBusinessNameAllowed } from "../utils/businessName.js";
import { PasswordReset } from "../models/password-reset.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getRefreshSecret, hashToken } from "../utils/token.js";
import { setAuthCookies, clearAuthCookies } from "../utils/authCookies.js";
import { isValidCloudinaryUrl } from "../utils/cloudinary.js";
import {
    PENDING_SIGNUP_TTL_MS,
    generateOtp,
    hashOtp,
    isOtpMatch,
    otpCooldownMs,
    otpExpiryMs,
    otpMaxAttempts,
    otpMaxSends
} from "../utils/otp.js";
import {
    MailRelayError,
    sendOtpEmail,
    sendPasswordResetEmail
} from "../services/mail.service.js";
import { getClientIp } from "../utils/clientIp.js";
import { onboardNewUser } from "../services/official.service.js";

const MAX_DEVICES = 5; // Maximum number of devices allowed to stay logged in simultaneously
const MAX_LOGIN_HISTORY = 20;

// Return user object without password, token, or IP
export const publicUser = user => {
    const o = typeof user.toObject === "function" ? user.toObject() : { ...user };
    delete o.password;
    delete o.refreshTokens;
    delete o.loginHistory;
    delete o.ipAddress;
    delete o.__v;
    return o;
};

const issueTokens = async user => {
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();
    await User.updateOne(
        { _id: user._id },
        {
            $push: {
                refreshTokens: {
                    $each: [hashToken(refreshToken)],
                    $slice: -MAX_DEVICES
                }
            }
        }
    );
    return { accessToken, refreshToken };
};

const readRefreshToken = req =>
    req.cookies?.refreshToken || req.body?.refreshToken || null;

// ---------- Register with OTP ----------
// Step 1: POST /api/v1/auth/register/send-otp   (validate info -> save pending -> email 6-digit code)
// Step 2: POST /api/v1/auth/register/verify-otp (valid code creates the real account + logs in)
// If code wasn't received: POST /api/v1/auth/register/resend-otp

const secondsLeft = ms => Math.max(1, Math.ceil(ms / 1000));

// Return 409 if email / username / phone is already taken
const assertNotRegistered = async ({ email, username, phoneNumber }) => {
    const or = [{ email }, { username }];
    // Omit phone from the filter if absent (optional for Business), otherwise { phoneNumber: undefined } could match everyone
    if (phoneNumber) or.push({ phoneNumber });
    const existing = await User.findOne({ $or: or })
        .select("email username phoneNumber")
        .lean();
    if (!existing) return;
    const field =
        existing.email === email
            ? "Email"
            : existing.username === username
              ? "Username"
              : "Phone number";
    throw new ApiError(409, `${field} is already registered`);
};

// Acquire a "send code slot" on pending: cooldown and max attempts are checked atomically here,
// so even if two requests arrive simultaneously, only one is sent.
const claimSend = async (email, fields, otp, req) => {
    const now = new Date();
    const set = {
        ...fields,
        otpHash: hashOtp(email, otp),
        otpExpiresAt: new Date(now.getTime() + otpExpiryMs()),
        attempts: 0,
        lastSentAt: now,
        ipAddress: getClientIp(req)
    };

    const updated = await PendingSignup.findOneAndUpdate(
        {
            email,
            lastSentAt: { $lte: new Date(now.getTime() - otpCooldownMs()) },
            sendCount: { $lt: otpMaxSends() }
        },
        { $set: set, $inc: { sendCount: 1 } },
        { returnDocument: "after" }
    );
    if (updated) return updated;

    try {
        return await PendingSignup.create({
            email,
            ...set,
            sendCount: 1,
            expiresAt: new Date(now.getTime() + PENDING_SIGNUP_TTL_MS)
        });
    } catch (err) {
        if (err?.code !== 11000) throw err;
    }

    // Document exists but is blocked: inform the user why
    const current = await PendingSignup.findOne({ email })
        .select("sendCount lastSentAt expiresAt")
        .lean();
    if (!current) throw new ApiError(409, "Please try again");
    if (current.sendCount >= otpMaxSends()) {
        const wait = secondsLeft(current.expiresAt.getTime() - now.getTime());
        throw new ApiError(
            429,
            "Too many codes requested for this email. Please try again later.",
            [{ retryAfterSeconds: wait }]
        );
    }
    const wait = secondsLeft(
        current.lastSentAt.getTime() + otpCooldownMs() - now.getTime()
    );
    throw new ApiError(
        429,
        `Please wait ${wait} seconds before requesting a new code`,
        [{ retryAfterSeconds: wait }]
    );
};

// Send email. On failure, roll back cooldown/count so the user can retry immediately.
const deliverOtp = async (pending, otp) => {
    try {
        await sendOtpEmail({
            to: pending.email,
            fullName: pending.fullName,
            otp,
            minutes: Math.round(otpExpiryMs() / 60_000)
        });
    } catch (err) {
        await PendingSignup.updateOne(
            { _id: pending._id },
            { $set: { lastSentAt: new Date(0) }, $inc: { sendCount: -1 } }
        ).catch(() => {});

        if (err instanceof MailRelayError) {
            console.error(`[OTP] mail failed (${err.code}): ${err.message}`);
            if (err.status === 429) {
                throw new ApiError(
                    429,
                    "Too many emails sent to this address. Please wait a few minutes."
                );
            }
            throw new ApiError(
                503,
                "We could not send the verification email right now. Please try again in a moment."
            );
        }
        throw err;
    }
};

const otpSentResponse = (res, pending) =>
    res.status(200).json(
        new ApiResponse(
            200,
            {
                email: pending.email,
                expiresInSeconds: secondsLeft(otpExpiryMs()),
                resendAfterSeconds: secondsLeft(otpCooldownMs())
            },
            "Verification code sent to your email"
        )
    );

// POST /api/v1/auth/register/send-otp   (legacy POST /api/v1/auth/register also routes here; no account creation without OTP)
export const register = asyncHandler(async (req, res) => {
    const {
        username,
        fullName,
        email,
        phoneNumber,
        password,
        avatar,
        accountType = "user",
        businessName = ""
    } = req.body;

    if (avatar && !isValidCloudinaryUrl(avatar)) {
        throw new ApiError(400, "Avatar must be an uploaded image");
    }
    const isBiz = accountType === "business";
    const cleanBusinessName = isBiz ? assertBusinessNameAllowed(businessName) : "";

    await assertNotRegistered({ email, username, phoneNumber });

    const otp = generateOtp();
    const pending = await claimSend(
        email,
        {
            username,
            fullName,
            phoneNumber: phoneNumber || "",
            accountType: isBiz ? "business" : "user",
            businessName: cleanBusinessName,
            avatar: avatar || "",
            passwordHash: await bcrypt.hash(password, 10)
        },
        otp,
        req
    );
    await deliverOtp(pending, otp);
    otpSentResponse(res, pending);
});

// ---------- Check username ----------
// GET /api/v1/auth/username-available?username=jarvis_01
// -> { available, username, suggestion }  (returns an available username suggestion if taken)
const USERNAME_RE = /^[a-z][a-z0-9_]{2,19}$/;

const buildUsernameCandidates = base => {
    const out = [];
    const root = base.slice(0, 16);
    for (let i = 0; i < 8; i++) {
        const n = String(Math.floor(Math.random() * 9000) + 100); // 3-4 digits
        out.push(`${root}${n}`.slice(0, 20));
    }
    return out;
};

export const checkUsername = asyncHandler(async (req, res) => {
    const username = String(req.query.username || "")
        .trim()
        .toLowerCase();
    const email = String(req.query.email || "")
        .trim()
        .toLowerCase();

    if (!USERNAME_RE.test(username)) {
        throw new ApiError(
            400,
            "Username must be 3–20 characters, start with a letter, and use only letters, numbers or _"
        );
    }

    // Excluding own pending signup (same email), a username reserved by someone else is also treated as "taken"
    const isTaken = async names => {
        const [users, pendings] = await Promise.all([
            User.find({ username: { $in: names } })
                .select("username")
                .lean(),
            PendingSignup.find({
                username: { $in: names },
                ...(email ? { email: { $ne: email } } : {})
            })
                .select("username")
                .lean()
        ]);
        return new Set([
            ...users.map(u => u.username),
            ...pendings.map(p => p.username)
        ]);
    };

    const taken = await isTaken([username]);
    if (!taken.has(username)) {
        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    { available: true, username, suggestion: null },
                    "Username is available"
                )
            );
    }

    const candidates = buildUsernameCandidates(username);
    const takenCandidates = await isTaken(candidates);
    const suggestion =
        candidates.find(c => !takenCandidates.has(c) && USERNAME_RE.test(c)) ||
        null;

    res.status(200).json(
        new ApiResponse(
            200,
            { available: false, username, suggestion },
            "Username is already taken"
        )
    );
});

// POST /api/v1/auth/register/resend-otp   body: { email }
export const resendOtp = asyncHandler(async (req, res) => {
    const { email } = req.body;

    const existing = await PendingSignup.findOne({ email })
        .select("username fullName phoneNumber accountType businessName avatar passwordHash")
        .lean();
    if (!existing) {
        throw new ApiError(
            404,
            "Signup session expired. Please fill the form again."
        );
    }
    // Pointless to send a new code if someone else claimed that email/username/phone in the meantime
    await assertNotRegistered({
        email,
        username: existing.username,
        phoneNumber: existing.phoneNumber
    });

    const otp = generateOtp();
    const pending = await claimSend(
        email,
        {
            username: existing.username,
            fullName: existing.fullName,
            phoneNumber: existing.phoneNumber || "",
            accountType: existing.accountType || "user",
            businessName: existing.businessName || "",
            avatar: existing.avatar,
            passwordHash: existing.passwordHash
        },
        otp,
        req
    );
    await deliverOtp(pending, otp);
    otpSentResponse(res, pending);
});

// POST /api/v1/auth/register/verify-otp   body: { email, otp }
export const verifyOtp = asyncHandler(async (req, res) => {
    const { email, otp } = req.body;
    const now = new Date();
    const maxAttempts = otpMaxAttempts();

    // Increment attempt count first (atomic), so concurrent guesses cannot bypass the limit
    const pending = await PendingSignup.findOneAndUpdate(
        {
            email,
            otpExpiresAt: { $gt: now },
            attempts: { $lt: maxAttempts }
        },
        { $inc: { attempts: 1 } },
        { returnDocument: "after" }
    );

    if (!pending) {
        const current = await PendingSignup.findOne({ email })
            .select("otpExpiresAt attempts")
            .lean();
        if (!current) {
            throw new ApiError(
                404,
                "Signup session expired. Please fill the form again."
            );
        }
        if (current.otpExpiresAt <= now) {
            throw new ApiError(
                400,
                "This code has expired. Please request a new one."
            );
        }
        throw new ApiError(
            429,
            "Too many wrong attempts. Please request a new code."
        );
    }

    if (!isOtpMatch(email, otp, pending.otpHash)) {
        const left = maxAttempts - pending.attempts;
        throw new ApiError(
            400,
            left > 0
                ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`
                : "Incorrect code. Too many wrong attempts, please request a new code."
        );
    }

    // Code is single-use: only the request that successfully deletes the document creates the account
    const consumed = await PendingSignup.findOneAndDelete({
        _id: pending._id,
        otpHash: pending.otpHash
    });
    if (!consumed) {
        throw new ApiError(400, "This code was already used.");
    }

    await assertNotRegistered({
        email: consumed.email,
        username: consumed.username,
        phoneNumber: consumed.phoneNumber
    });

    const isBiz = consumed.accountType === "business";
    const autoApprove =
        isBiz &&
        String(process.env.BUSINESS_AUTO_APPROVE_AT_SIGNUP || "").toLowerCase() === "true" &&
        Boolean(consumed.avatar);

    let user;
    try {
        user = new User({
            username: consumed.username,
            fullName: consumed.fullName,
            email: consumed.email,
            ...(consumed.phoneNumber ? { phoneNumber: consumed.phoneNumber } : {}),
            password: consumed.passwordHash, // Already bcrypt-hashed
            avatar: consumed.avatar || "",
            accountType: isBiz ? "business" : "user",
            businessStatus: isBiz ? (autoApprove ? "approved" : "pending") : "none",
            businessName: isBiz ? consumed.businessName || "" : "",
            businessApprovedAt: autoApprove ? new Date() : null,
            ipAddress: getClientIp(req),
            loginHistory: [{ ipAddress: getClientIp(req) }]
        });
        user.$locals.skipHash = true; // Prevent user.model.js pre-save hook from hashing again
        await user.save();
    } catch (err) {
        if (err?.code === 11000) {
            throw new ApiError(409, "Account already exists with these details");
        }
        throw err;
    }

    // Automatically create an Admin review request when registering as a Business
    if (isBiz) {
        await BusinessRequest.create({
            user: user._id,
            businessName: consumed.businessName || user.fullName,
            source: "signup",
            status: autoApprove ? "approved" : "pending",
            reviewedAt: autoApprove ? new Date() : null
        }).catch(err => console.error("[Business Signup Request]", err?.message || err));
    }

    // Add new user to the official Sync group and send a personal welcome message from Sync
    await onboardNewUser(user, req.app.get("io"));

    const tokens = await issueTokens(user);
    setAuthCookies(res, tokens);
    res.status(201).json(
        new ApiResponse(
            201,
            { user: publicUser(user), ...tokens },
            "Registered successfully"
        )
    );
});

// POST /api/v1/auth/login   body: { identifier: username | email | phone, password }
export const login = asyncHandler(async (req, res) => {
    const { identifier, password } = req.body;

    const user = await User.findOne({
        $or: [
            { email: identifier },
            { username: identifier },
            { phoneNumber: identifier }
        ]
    });
    // Don't reveal which field was wrong (prevents user enumeration; login to official system accounts is also disabled)
    if (!user || user.isOfficial || user.accountType === "sender" || !(await user.isPasswordCorrect(password))) {
        throw new ApiError(401, "Invalid credentials");
    }
    if (user.isOfficial || user.accountType === "sender") {
        clearAuthCookies(res);
        throw new ApiError(401, "Session expired, please login again");
    }
    if (user.isBlocked) {
        throw new ApiError(403, "Your account has been blocked");
    }

    await User.updateOne(
        { _id: user._id },
        {
            $set: { ipAddress: getClientIp(req) },
            $push: {
                loginHistory: {
                    $each: [{ ipAddress: getClientIp(req), loginTime: new Date() }],
                    $slice: -MAX_LOGIN_HISTORY
                }
            }
        }
    );

    const tokens = await issueTokens(user);
    setAuthCookies(res, tokens);
    res.status(200).json(
        new ApiResponse(
            200,
            { user: publicUser(user), ...tokens },
            "Logged in successfully"
        )
    );
});

// ---------- Forgot password (reset via OTP) ----------
// Step 1: POST /api/v1/auth/forgot-password/send-otp  { email }
// Step 2: POST /api/v1/auth/forgot-password/reset     { email, otp, newPassword }
// Privacy: always return the same response without revealing whether the email exists. Code is only sent if a real account exists.

const RESET_TTL_MS = 60 * 60_000;
// Separate "namespace" so signup OTP hashes and reset OTP hashes can never collide
const resetKey = email => `reset:${email}`;
const INVALID_RESET_CODE =
    "This code is invalid or has expired. Please request a new one.";

export const forgotPasswordSendOtp = asyncHandler(async (req, res) => {
    const { email } = req.body;

    const reply = () =>
        res.status(200).json(
            new ApiResponse(
                200,
                {
                    email,
                    expiresInSeconds: secondsLeft(otpExpiryMs()),
                    resendAfterSeconds: secondsLeft(otpCooldownMs())
                },
                "If an account exists for this email, a reset code has been sent"
            )
        );

    const user = await User.findOne({ email })
        .select("fullName email isBlocked isOfficial accountType")
        .lean();
    if (!user || user.isBlocked || user.isOfficial || user.accountType === "sender") return reply();

    const now = new Date();
    const otp = generateOtp();
    const set = {
        userId: user._id,
        otpHash: hashOtp(resetKey(email), otp),
        otpExpiresAt: new Date(now.getTime() + otpExpiryMs()),
        attempts: 0,
        lastSentAt: now,
        ipAddress: getClientIp(req)
    };

    // Atomically enforce cooldown and max attempts (only one email sent even under concurrent requests)
    let doc = await PasswordReset.findOneAndUpdate(
        {
            email,
            lastSentAt: { $lte: new Date(now.getTime() - otpCooldownMs()) },
            sendCount: { $lt: otpMaxSends() }
        },
        { $set: set, $inc: { sendCount: 1 } },
        { returnDocument: "after" }
    );
    if (!doc) {
        try {
            doc = await PasswordReset.create({
                email,
                ...set,
                sendCount: 1,
                expiresAt: new Date(now.getTime() + RESET_TTL_MS)
            });
        } catch (err) {
            if (err?.code !== 11000) throw err;
            // Currently in cooldown or at limit: return the same response without sending an email
            return reply();
        }
    }

    try {
        await sendPasswordResetEmail({
            to: email,
            fullName: user.fullName,
            otp,
            minutes: Math.round(otpExpiryMs() / 60_000)
        });
    } catch (err) {
        await PasswordReset.updateOne(
            { _id: doc._id },
            { $set: { lastSentAt: new Date(0) }, $inc: { sendCount: -1 } }
        ).catch(() => {});
        if (err instanceof MailRelayError) {
            console.error(`[RESET] mail failed (${err.code}): ${err.message}`);
            throw new ApiError(
                err.status === 429 ? 429 : 503,
                err.status === 429
                    ? "Too many emails sent to this address. Please wait a few minutes."
                    : "We could not send the reset email right now. Please try again in a moment."
            );
        }
        throw err;
    }

    reply();
});

export const forgotPasswordReset = asyncHandler(async (req, res) => {
    const { email, otp, newPassword } = req.body;
    const now = new Date();
    const maxAttempts = otpMaxAttempts();

    // Increment attempts first (atomic) to prevent brute-force guessing
    const pending = await PasswordReset.findOneAndUpdate(
        { email, otpExpiresAt: { $gt: now }, attempts: { $lt: maxAttempts } },
        { $inc: { attempts: 1 } },
        { returnDocument: "after" }
    );

    if (!pending) {
        const current = await PasswordReset.findOne({ email })
            .select("otpExpiresAt attempts")
            .lean();
        if (current && current.otpExpiresAt > now) {
            throw new ApiError(
                429,
                "Too many wrong attempts. Please request a new code."
            );
        }
        // Document missing or expired: do not distinguish between the two
        throw new ApiError(400, INVALID_RESET_CODE);
    }

    if (!isOtpMatch(resetKey(email), otp, pending.otpHash)) {
        const left = maxAttempts - pending.attempts;
        throw new ApiError(
            400,
            left > 0
                ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`
                : "Incorrect code. Too many wrong attempts, please request a new code."
        );
    }

    // Code is single-use: only the request that deletes the document updates the password
    const consumed = await PasswordReset.findOneAndDelete({
        _id: pending._id,
        otpHash: pending.otpHash
    });
    if (!consumed) throw new ApiError(400, "This code was already used.");

    const user = await User.findById(consumed.userId).select("isBlocked");
    if (!user || user.isBlocked) throw new ApiError(400, INVALID_RESET_CODE);

    // Set new password + log out all devices (clears refresh tokens and invalidates old access tokens)
    await User.updateOne(
        { _id: user._id },
        {
            $set: {
                password: await bcrypt.hash(newPassword, 10),
                passwordChangedAt: new Date(),
                refreshTokens: []
            }
        }
    );

    clearAuthCookies(res);
    res.status(200).json(
        new ApiResponse(
            200,
            null,
            "Password reset successfully. Please sign in with your new password."
        )
    );
});

// ---------- Change password from profile ----------
// POST /api/v1/auth/change-password  { currentPassword, newPassword }   (requires login)
// Current device stays logged in (receives new token); all other devices are logged out.
export const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select("+refreshTokens");
    if (!user || user.isOfficial || user.accountType === "sender") throw new ApiError(401, "Unauthorised request");

    // Use 400 instead of 401: otherwise the frontend would assume "session expired" and log the user out
    if (!(await user.isPasswordCorrect(currentPassword))) {
        throw new ApiError(400, "Current password is incorrect");
    }

    const changedAt = new Date();
    const password = await bcrypt.hash(newPassword, 10);
    // Issued after changedAt so this token is valid; all older tokens (on other devices) become invalid
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    await User.updateOne(
        { _id: user._id },
        {
            $set: {
                password,
                passwordChangedAt: changedAt,
                refreshTokens: [hashToken(refreshToken)]
            }
        }
    );

    setAuthCookies(res, { accessToken, refreshToken });
    res.status(200).json(
        new ApiResponse(
            200,
            { accessToken, refreshToken },
            "Password changed. Other devices have been signed out."
        )
    );
});

// POST /api/v1/auth/refresh   (cookie or body.refreshToken) -> new access token
export const refresh = asyncHandler(async (req, res) => {
    const token = readRefreshToken(req);
    if (!token) throw new ApiError(401, "Refresh token is missing");

    let decoded;
    try {
        decoded = jwt.verify(token, getRefreshSecret());
    } catch {
        clearAuthCookies(res);
        throw new ApiError(401, "Invalid or expired refresh token");
    }
    if (decoded.tokenType !== "refresh") {
        throw new ApiError(401, "Invalid refresh token");
    }

    const user = await User.findById(decoded.id || decoded._id).select(
        "+refreshTokens"
    );
    if (!user || !user.refreshTokens.includes(hashToken(token))) {
        clearAuthCookies(res);
        throw new ApiError(401, "Session expired, please login again");
    }
    if (user.isBlocked) {
        throw new ApiError(403, "Your account has been blocked");
    }

    const accessToken = user.generateAccessToken();
    setAuthCookies(res, { accessToken });
    res.status(200).json(
        new ApiResponse(200, { accessToken }, "Token refreshed")
    );
});

// POST /api/v1/auth/logout
// Skip verifyJWT so logout still works even if the access token has expired
export const logout = asyncHandler(async (req, res) => {
    const token = readRefreshToken(req);
    if (token) {
        try {
            const decoded = jwt.verify(token, getRefreshSecret());
            await User.updateOne(
                { _id: decoded.id || decoded._id },
                { $pull: { refreshTokens: hashToken(token) } }
            );
        } catch {
            // Token is already invalid, nothing to do
        }
    }
    clearAuthCookies(res);
    res.status(200).json(new ApiResponse(200, null, "Logged out"));
});

// GET /api/v1/auth/me
export const getMe = asyncHandler(async (req, res) => {
    res.status(200).json(new ApiResponse(200, publicUser(req.user)));
});
