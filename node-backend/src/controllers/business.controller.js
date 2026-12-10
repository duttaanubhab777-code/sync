import { BusinessRequest } from "../models/business-request.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    assertBusinessNameAllowed,
    normalizeWebsiteUrl
} from "../utils/businessName.js";
import { publicUser } from "./auth.controller.js";

// Cooldown before re-applying after rejection (default 24 hours; configurable via env)
const reapplyCooldownMs = () => {
    const hours = Number(process.env.BUSINESS_REAPPLY_COOLDOWN_HOURS);
    const clamped = Number.isFinite(hours) && hours >= 0 ? Math.min(hours, 168) : 24;
    return clamped * 60 * 60 * 1000;
};

const serializeMyRequest = doc =>
    doc
        ? {
              id: String(doc._id),
              businessName: doc.businessName,
              website: doc.website || "",
              description: doc.description || "",
              source: doc.source || "upgrade",
              status: doc.status,
              note: doc.note || "",
              createdAt: doc.createdAt,
              reviewedAt: doc.reviewedAt || null
          }
        : null;

const computeRetryAfterSeconds = latest => {
    if (!latest || latest.status !== "rejected") return 0;
    const base = latest.reviewedAt || latest.updatedAt || latest.createdAt;
    if (!base) return 0;
    const msLeft = new Date(base).getTime() + reapplyCooldownMs() - Date.now();
    return msLeft > 0 ? Math.ceil(msLeft / 1000) : 0;
};

// GET /api/v1/business/request
// Current user's Business status and latest request details
export const getMyBusinessRequest = asyncHandler(async (req, res) => {
    const me = req.user;
    const latest = await BusinessRequest.findOne({ user: me._id })
        .sort({ createdAt: -1 })
        .lean();

    const retryAfterSeconds =
        me.businessStatus === "rejected" ? computeRetryAfterSeconds(latest) : 0;

    res.status(200).json(
        new ApiResponse(200, {
            status: me.businessStatus || "none",
            accountType: me.accountType || "user",
            businessName: me.businessName || latest?.businessName || "",
            businessApprovedAt: me.businessApprovedAt || null,
            request: serializeMyRequest(latest),
            retryAfterSeconds
        })
    );
});

// POST /api/v1/business/request
// Request to upgrade from a regular user to a Business account
export const requestBusiness = asyncHandler(async (req, res) => {
    const me = req.user;
    if (me.isOfficial || me.accountType === "sender") {
        throw new ApiError(403, "This account cannot request a Business upgrade");
    }
    if (me.accountType === "business" && me.businessStatus === "approved") {
        throw new ApiError(409, "You already have an approved Business account");
    }
    if (me.businessStatus === "suspended") {
        throw new ApiError(
            403,
            "Your Business account is currently suspended. Please contact support."
        );
    }
    if (!me.avatar) {
        throw new ApiError(
            400,
            "Add a profile picture or logo before requesting a Business account"
        );
    }

    // Check if the cooldown period has passed after a previous rejection
    const lastRejected = await BusinessRequest.findOne({
        user: me._id,
        status: "rejected"
    })
        .sort({ reviewedAt: -1, createdAt: -1 })
        .lean();
    const waitSec = computeRetryAfterSeconds(lastRejected);
    if (waitSec > 0) {
        throw new ApiError(
            429,
            "Your last request was declined recently. Please wait before applying again.",
            [{ retryAfterSeconds: waitSec }]
        );
    }

    const businessName = assertBusinessNameAllowed(req.body.businessName);
    const website = normalizeWebsiteUrl(req.body.website);
    const description = String(req.body.description || "").trim();

    let created;
    try {
        created = await BusinessRequest.create({
            user: me._id,
            businessName,
            website,
            description,
            source: "upgrade",
            status: "pending"
        });
    } catch (err) {
        if (err?.code === 11000) {
            throw new ApiError(409, "You already have a pending Business request");
        }
        throw err;
    }

    const updatedUser = await User.findByIdAndUpdate(
        me._id,
        {
            $set: {
                accountType: "business",
                businessStatus: "pending",
                businessName
            }
        },
        { new: true }
    );

    res.status(201).json(
        new ApiResponse(
            201,
            {
                status: "pending",
                request: serializeMyRequest(created),
                user: publicUser(updatedUser)
            },
            "Business request sent to admin for review"
        )
    );
});

// DELETE /api/v1/business/request
// Cancel pending Business request and revert to a regular user
export const cancelMyBusinessRequest = asyncHandler(async (req, res) => {
    const me = req.user;
    const deleted = await BusinessRequest.findOneAndDelete({
        user: me._id,
        status: "pending"
    });
    if (!deleted) {
        throw new ApiError(404, "No pending Business request to cancel");
    }

    const updatedUser = await User.findByIdAndUpdate(
        me._id,
        {
            $set: {
                accountType: "user",
                businessStatus: "none",
                businessName: ""
            }
        },
        { new: true }
    );

    res.status(200).json(
        new ApiResponse(
            200,
            {
                status: "none",
                user: publicUser(updatedUser)
            },
            "Business request cancelled"
        )
    );
});
