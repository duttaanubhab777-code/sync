import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getAccessSecret } from "../utils/token.js";
import { isTokenStale } from "../utils/tokenFreshness.js";
import { User } from "../models/user.model.js";
import { parseAppBuild } from "../utils/appVersion.js";

// Record the user's app build number on app requests. Written only when changed or older than 1 hour to avoid a DB write on every request.
const APP_SEEN_REFRESH_MS = 60 * 60 * 1000;
const rememberAppBuild = (user, userAgent) => {
    const build = parseAppBuild(userAgent);
    if (build === null) return;
    const seenAt = user.androidSeenAt ? new Date(user.androidSeenAt).getTime() : 0;
    if (user.androidBuild === build && Date.now() - seenAt < APP_SEEN_REFRESH_MS) {
        return;
    }
    // Run in the background without blocking the request; safe to ignore failures
    User.updateOne(
        { _id: user._id },
        { $set: { androidBuild: build, androidSeenAt: new Date() } },
        { timestamps: false }
    ).catch(() => {});
};

// ---------- For standard REST API ----------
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

    // Refresh tokens cannot be used to call API endpoints
    if (decoded.tokenType === "refresh") {
        throw new ApiError(401, "Invalid access token");
    }

    const user = await User.findById(decoded.id || decoded._id).select(
        "-password"
    );

    if (!user) {
        throw new ApiError(401, "Invalid access token");
    }

    // Blocked users cannot access the API even with an existing token
    if (user.isBlocked) {
        throw new ApiError(403, "Your account has been blocked");
    }

    // Tokens issued before a password change are rejected (on 401 the frontend attempts refresh, which is also revoked)
    if (isTokenStale(decoded, user.passwordChangedAt)) {
        throw new ApiError(401, "Password was changed, please sign in again");
    }

    rememberAppBuild(user, req.get("user-agent"));

    req.user = user;
    next();
});

// ---------- On Socket.IO connection ----------
// After verifying the token, check DB to ensure the user still exists and is not blocked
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
        // Also record the build number on app socket connect, catching users who only chat without hitting REST APIs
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
