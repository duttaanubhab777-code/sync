import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getAccessSecret } from "../utils/token.js";
import { isTokenStale } from "../utils/tokenFreshness.js";
import { User } from "../models/user.model.js";
import { parseAppBuild } from "../utils/appVersion.js";

// অ্যাপের রিকোয়েস্টে ইউজারের build নম্বর রাখা। বদলালে বা ১ ঘণ্টার বেশি পুরনো হলে তবেই লেখা হয়, তাই প্রতি রিকোয়েস্টে DB write হয় না।
const APP_SEEN_REFRESH_MS = 60 * 60 * 1000;
const rememberAppBuild = (user, userAgent) => {
    const build = parseAppBuild(userAgent);
    if (build === null) return;
    const seenAt = user.androidSeenAt ? new Date(user.androidSeenAt).getTime() : 0;
    if (user.androidBuild === build && Date.now() - seenAt < APP_SEEN_REFRESH_MS) {
        return;
    }
    // রিকোয়েস্ট আটকে না রেখে ব্যাকগ্রাউন্ডে; ব্যর্থ হলেও কিছু আসে যায় না
    User.updateOne(
        { _id: user._id },
        { $set: { androidBuild: build, androidSeenAt: new Date() } },
        { timestamps: false }
    ).catch(() => {});
};

// ---------- সাধারণ REST API-এর জন্য ----------
export const verifyJWT = asyncHandler(async (req, res, next) => {
    const token =
        req.header("Authorization")?.replace("Bearer ", "").trim() ||
        req.cookies?.accessToken;

    if (!token) {
        throw new ApiError(401, "Unauthorised request");
    }

    let decoded;
    try {
        decoded = jwt.verify(token, getAccessSecret());
    } catch (error) {
        throw new ApiError(401, "Invalid or expired access token");
    }

    // refresh token দিয়ে API চালানো যাবে না
    if (decoded.tokenType === "refresh") {
        throw new ApiError(401, "Invalid access token");
    }

    const user = await User.findById(decoded.id || decoded._id).select(
        "-password"
    );

    if (!user) {
        throw new ApiError(401, "Invalid access token");
    }

    // block করা ইউজারের পুরনো token দিয়েও আর ঢোকা যাবে না
    if (user.isBlocked) {
        throw new ApiError(403, "Your account has been blocked");
    }

    // পাসওয়ার্ড বদলানোর আগের token দিয়ে আর ঢোকা যাবে না (401 হলে ফ্রন্টএন্ড refresh চেষ্টা করে, সেটাও বাতিল)
    if (isTokenStale(decoded, user.passwordChangedAt)) {
        throw new ApiError(401, "Password was changed, please sign in again");
    }

    rememberAppBuild(user, req.get("user-agent"));

    req.user = user;
    next();
});

// ---------- Socket.IO কানেকশনের সময় ----------
// token যাচাইয়ের পর DB থেকে দেখা হয় ইউজার এখনো আছে কিনা আর block হয়েছে কিনা
export const verifySocketToken = async (socket, next) => {
    try {
        const token =
            socket.handshake.auth?.token ||
            socket.handshake.headers?.authorization
                ?.replace("Bearer ", "")
                .trim();
        if (!token) return next(new Error("UNAUTHORIZED"));

        const decoded = jwt.verify(token, getAccessSecret());
        if (decoded.tokenType === "refresh")
            return next(new Error("UNAUTHORIZED"));
        const userId = String(decoded.id || decoded._id);

        const user = await User.findById(userId)
            .select("username fullName isBlocked passwordChangedAt androidBuild androidSeenAt")
            .lean();
        if (!user || user.isBlocked) return next(new Error("UNAUTHORIZED"));
        // অ্যাপ socket দিয়ে কানেক্ট হলেও build নম্বর রেকর্ড হয়, তাই API না ডেকে শুধু চ্যাটে থাকা ইউজারও ধরা পড়ে
        rememberAppBuild(user, socket.handshake.headers?.["user-agent"]);
        if (isTokenStale(decoded, user.passwordChangedAt)) {
            return next(new Error("UNAUTHORIZED"));
        }

        socket.user = {
            id: userId,
            username: user.username,
            fullName: user.fullName
        };
        next();
    } catch {
        next(new Error("UNAUTHORIZED"));
    }
};

export const verifyAdmin = asyncHandler(async (req, res, next) => {
    if (!req.user) {
        throw new ApiError(401, "Unauthorized request");
    }
    if (req.user.role !== "admin" && req.user.role !== "superAdmin") {
        throw new ApiError(
            403,
            "Access denied! Only admins can perform this action."
        );
    }
    next();
});

export const verifySuperAdmin = asyncHandler(async (req, res, next) => {
    if (!req.user?.isSuperAdmin) {
        throw new ApiError(
            403,
            "Access denied! Only the Super Admin can perform this action."
        );
    }
    next();
});
