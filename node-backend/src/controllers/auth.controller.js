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

const MAX_DEVICES = 5; // একসাথে সর্বোচ্চ কয়টা ডিভাইসে লগইন থাকবে
const MAX_LOGIN_HISTORY = 20;

// পাসওয়ার্ড, token, IP ছাড়া ইউজার ফেরত দেওয়া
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

// ---------- OTP দিয়ে register ----------
// ধাপ ১: POST /api/v1/auth/register/send-otp   (তথ্য যাচাই -> pending সংরক্ষণ -> ইমেইলে ৬ অঙ্কের কোড)
// ধাপ ২: POST /api/v1/auth/register/verify-otp (সঠিক কোড দিলে আসল অ্যাকাউন্ট তৈরি + লগইন)
// কোড না এলে: POST /api/v1/auth/register/resend-otp

const secondsLeft = ms => Math.max(1, Math.ceil(ms / 1000));

// ইমেইল / ইউজারনেম / ফোন আগেই নেওয়া থাকলে 409
const assertNotRegistered = async ({ email, username, phoneNumber }) => {
    const or = [{ email }, { username }];
    // ফোন না থাকলে (Business ঐচ্ছিক) শর্তে যোগ নয়, নইলে { phoneNumber: undefined } সবাইকে মেলাতে পারে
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

// pending-এ "কোড পাঠানোর সুযোগ" নেওয়া: cooldown ও সর্বোচ্চ-সংখ্যা এখানেই atomic ভাবে যাচাই হয়,
// তাই দুটো রিকোয়েস্ট একসাথে এলেও একটাই পাঠানো যায়।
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

    // ডকুমেন্ট আছে কিন্তু আটকে গেছে: কেন, সেটা ব্যবহারকারীকে জানানো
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

// ইমেইল পাঠানো। ব্যর্থ হলে cooldown/count ফেরত দেওয়া হয়, যাতে ইউজার সাথে সাথে আবার চেষ্টা করতে পারে।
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

// POST /api/v1/auth/register/send-otp   (পুরনো POST /api/v1/auth/register-ও এখানেই আসে, OTP ছাড়া account বানানোর রাস্তা নেই)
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

// ---------- username যাচাই ----------
// GET /api/v1/auth/username-available?username=jarvis_01
// -> { available, username, suggestion }  (নেওয়া থাকলে suggestion হিসেবে ফাঁকা একটা username দেওয়া হয়)
const USERNAME_RE = /^[a-z][a-z0-9_]{2,19}$/;

const buildUsernameCandidates = base => {
    const out = [];
    const root = base.slice(0, 16);
    for (let i = 0; i < 8; i++) {
        const n = String(Math.floor(Math.random() * 9000) + 100); // ৩-৪ অঙ্ক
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

    // নিজের pending signup (একই email) বাদ দিয়ে, অন্য কেউ আগে নিয়ে রাখলে সেটাও "নেওয়া" ধরা হয়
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
    // এর মধ্যে কেউ ওই ইমেইল/ইউজারনেম/ফোন নিয়ে নিলে নতুন কোড পাঠানো অর্থহীন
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

    // চেষ্টার সংখ্যা আগে বাড়ানো হয় (atomic), তাই একসাথে অনেক অনুমান পাঠিয়েও সীমা পার করা যায় না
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

    // কোড একবারই ব্যবহার করা যায়: যে রিকোয়েস্ট ডকুমেন্ট মুছতে পারে, শুধু সে-ই account বানায়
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
            password: consumed.passwordHash, // আগেই bcrypt hash করা
            avatar: consumed.avatar || "",
            accountType: isBiz ? "business" : "user",
            businessStatus: isBiz ? (autoApprove ? "approved" : "pending") : "none",
            businessName: isBiz ? consumed.businessName || "" : "",
            businessApprovedAt: autoApprove ? new Date() : null,
            ipAddress: getClientIp(req),
            loginHistory: [{ ipAddress: getClientIp(req) }]
        });
        user.$locals.skipHash = true; // user.model.js-এর pre-save যেন আবার hash না করে
        await user.save();
    } catch (err) {
        if (err?.code === 11000) {
            throw new ApiError(409, "Account already exists with these details");
        }
        throw err;
    }

    // Business হিসেবে রেজিস্টার করলে স্বয়ংক্রিয়ভাবে Admin রিভিউ অনুরোধ তৈরি
    if (isBiz) {
        await BusinessRequest.create({
            user: user._id,
            businessName: consumed.businessName || user.fullName,
            source: "signup",
            status: autoApprove ? "approved" : "pending",
            reviewedAt: autoApprove ? new Date() : null
        }).catch(err => console.error("[Business Signup Request]", err?.message || err));
    }

    // নতুন ইউজারকে অফিশিয়াল Sync গ্রুপে যোগ ও Sync থেকে personal welcome মেসেজ পাঠানো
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
    // কোনটা ভুল সেটা বলা হয় না (user আছে কিনা জানতে না পারে; অফিশিয়াল সিস্টেম অ্যাকাউন্টেও লগইন বন্ধ)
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

// ---------- পাসওয়ার্ড ভুলে গেলে (OTP দিয়ে রিসেট) ----------
// ধাপ ১: POST /api/v1/auth/forgot-password/send-otp  { email }
// ধাপ ২: POST /api/v1/auth/forgot-password/reset     { email, otp, newPassword }
// গোপনীয়তা: ইমেইলটা আছে কিনা বোঝা যায় না, উত্তর সবসময় একই। আসল অ্যাকাউন্ট থাকলে তবেই কোড যায়।

const RESET_TTL_MS = 60 * 60_000;
// signup OTP আর reset OTP-র hash যেন কখনো মিলে না যায়, তাই আলাদা "namespace"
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

    // cooldown ও সর্বোচ্চ-সংখ্যা atomic ভাবে যাচাই (একসাথে অনেক রিকোয়েস্ট এলেও একটাই ইমেইল যায়)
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
            // এখন কুলডাউনে বা সীমায় আটকে আছে: ইমেইল না পাঠিয়ে একই উত্তর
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

    // ভুল অনুমান ঠেকাতে চেষ্টা আগে বাড়ানো হয় (atomic)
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
        // ডকুমেন্ট নেই বা মেয়াদ শেষ: কোনটা, সেটা আলাদা করে বলা হয় না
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

    // কোড একবারই চলে: যে রিকোয়েস্ট ডকুমেন্ট মুছতে পারে, শুধু সে-ই পাসওয়ার্ড বদলায়
    const consumed = await PasswordReset.findOneAndDelete({
        _id: pending._id,
        otpHash: pending.otpHash
    });
    if (!consumed) throw new ApiError(400, "This code was already used.");

    const user = await User.findById(consumed.userId).select("isBlocked");
    if (!user || user.isBlocked) throw new ApiError(400, INVALID_RESET_CODE);

    // নতুন পাসওয়ার্ড বসানো + সব ডিভাইস লগআউট (refresh token মুছে, পুরনো access token-ও অকেজো)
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

// ---------- প্রোফাইল থেকে পাসওয়ার্ড বদলানো ----------
// POST /api/v1/auth/change-password  { currentPassword, newPassword }   (লগইন লাগে)
// বর্তমান ডিভাইস লগইন থাকে (নতুন token পায়); বাকি সব ডিভাইস লগআউট হয়।
export const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select("+refreshTokens");
    if (!user || user.isOfficial || user.accountType === "sender") throw new ApiError(401, "Unauthorised request");

    // 401 নয়, 400: নইলে ফ্রন্টএন্ড "session শেষ" ভেবে লগআউট করে দিত
    if (!(await user.isPasswordCorrect(currentPassword))) {
        throw new ApiError(400, "Current password is incorrect");
    }

    const changedAt = new Date();
    const password = await bcrypt.hash(newPassword, 10);
    // changedAt-এর পরে ইস্যু হওয়ায় এই token বৈধ; পুরনো সব token (অন্য ডিভাইসের) অকেজো হয়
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

// POST /api/v1/auth/refresh   (cookie অথবা body.refreshToken) -> নতুন access token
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
// access token মেয়াদ শেষ হয়ে গেলেও লগআউট যেন কাজ করে, তাই verifyJWT লাগে না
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
            // token আগেই অকেজো, কিছু করার নেই
        }
    }
    clearAuthCookies(res);
    res.status(200).json(new ApiResponse(200, null, "Logged out"));
});

// GET /api/v1/auth/me
export const getMe = asyncHandler(async (req, res) => {
    res.status(200).json(new ApiResponse(200, publicUser(req.user)));
});
