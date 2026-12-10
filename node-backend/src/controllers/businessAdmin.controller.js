import { BusinessRequest } from "../models/business-request.model.js";
import { BusinessSender } from "../models/business-sender.model.js";
import { BusinessAuditLog } from "../models/business-audit-log.model.js";
import { SenderTemplate } from "../models/sender-template.model.js";
import { createSender } from "../services/sender.service.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertObjectId } from "../utils/helpers.js";
import {
    assertBusinessNameAllowed,
    needsBusinessNameReview
} from "../utils/businessName.js";
import { sendOfficialBroadcast } from "../services/official.service.js";
import { publicUser } from "./auth.controller.js";

const VALID_STATUSES = new Set(["pending", "approved", "rejected"]);

const emitBusinessUpdate = (req, user) => {
    const io = req.app.get("io");
    if (io && user?._id) {
        io.to(`user:${user._id}`).emit("user:businessUpdated", {
            user: publicUser(user)
        });
    }
};

// GET /api/v1/admin/business-requests?status=pending|approved|rejected&page=1&limit=20
export const listBusinessRequests = asyncHandler(async (req, res) => {
    const rawStatus = String(req.query.status || "pending").toLowerCase();
    const status = VALID_STATUSES.has(rawStatus) ? rawStatus : "pending";
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);

    const [rows, total, pending, approved, rejected] = await Promise.all([
        BusinessRequest.find({ status })
            .populate(
                "user",
                "username fullName email phoneNumber avatar accountType businessStatus businessName businessApprovedAt"
            )
            .populate("reviewedBy", "username fullName")
            .sort({ createdAt: status === "pending" ? 1 : -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        BusinessRequest.countDocuments({ status }),
        BusinessRequest.countDocuments({ status: "pending" }),
        BusinessRequest.countDocuments({ status: "approved" }),
        BusinessRequest.countDocuments({ status: "rejected" })
    ]);

    const requests = rows.map(row => ({
        id: String(row._id),
        businessName: row.businessName,
        website: row.website || "",
        description: row.description || "",
        source: row.source || "upgrade",
        status: row.status,
        note: row.note || "",
        createdAt: row.createdAt,
        reviewedAt: row.reviewedAt || null,
        reviewedBy: row.reviewedBy?.username || null,
        userStatus: row.user?.businessStatus || "none",
        user: row.user
            ? {
                  _id: String(row.user._id),
                  username: row.user.username,
                  fullName: row.user.fullName,
                  email: row.user.email,
                  phoneNumber: row.user.phoneNumber || "",
                  avatar: row.user.avatar || "",
                  businessStatus: row.user.businessStatus || "none"
              }
            : null,
        flags: {
            noLogo: !row.user?.avatar,
            nameReview: needsBusinessNameReview(row.businessName)
        }
    }));

    res.status(200).json(
        new ApiResponse(200, {
            requests,
            counts: { pending, approved, rejected },
            total,
            page,
            pages: Math.max(Math.ceil(total / limit), 1)
        })
    );
});

// POST /api/v1/admin/business-requests/:id/approve
export const approveBusinessRequest = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "business request id");
    const now = new Date();

    // Atomic: prevent the same request from being approved twice
    const reqDoc = await BusinessRequest.findOneAndUpdate(
        { _id: id, status: "pending" },
        {
            $set: {
                status: "approved",
                reviewedBy: req.user._id,
                reviewedAt: now,
                note: ""
            }
        },
        { returnDocument: "after" }
    );
    if (!reqDoc) {
        throw new ApiError(404, "Business request not found or already reviewed");
    }

    const revert = () =>
        BusinessRequest.updateOne(
            { _id: reqDoc._id },
            { $set: { status: "pending", reviewedBy: null, reviewedAt: null } }
        ).catch(() => {});

    const biz = await User.findById(reqDoc.user);
    if (!biz) {
        await revert();
        throw new ApiError(404, "Business owner account no longer exists");
    }
    if (!biz.avatar) {
        await revert();
        throw new ApiError(400, "This business has no profile picture yet");
    }

    let cleanName;
    try {
        cleanName = assertBusinessNameAllowed(reqDoc.businessName);
    } catch (err) {
        await revert();
        throw err;
    }

    const updatedUser = await User.findByIdAndUpdate(
        biz._id,
        {
            $set: {
                accountType: "business",
                businessStatus: "approved",
                businessName: cleanName,
                businessApprovedAt: now
            }
        },
        { new: true }
    );

    // Automatically create the first Official Sender (if none exists yet)
    const existingSenderCount = await BusinessSender.countDocuments({
        owner: biz._id,
        status: { $ne: "revoked" }
    });
    if (existingSenderCount === 0) {
        await createSender({
            owner: updatedUser,
            name: cleanName,
            avatar: updatedUser.avatar,
            domain: reqDoc.website || ""
        }).catch(err =>
            console.error("[Business Auto-Sender]", err?.message || err)
        );
    }

    emitBusinessUpdate(req, updatedUser);

    // Send approval notice via official Sync DM (approval remains even if DM fails)
    sendOfficialBroadcast(
        {
            title: "Your Business account is approved",
            body: `Congratulations! "${cleanName}" is now an approved Business account on Sync. Your gold badge and Business workspace are now active.`,
            tag: "Business",
            userIds: [biz._id]
        },
        req.app.get("io")
    ).catch(err =>
        console.error("[Business Approve DM]", err?.message || err)
    );

    res.status(200).json(
        new ApiResponse(
            200,
            { id: String(reqDoc._id), status: "approved", user: publicUser(updatedUser) },
            "Business request approved"
        )
    );
});

// POST /api/v1/admin/business-requests/:id/reject
export const rejectBusinessRequest = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "business request id");
    const note = String(req.body?.note || "").trim().slice(0, 300);
    const now = new Date();

    const reqDoc = await BusinessRequest.findOneAndUpdate(
        { _id: id, status: "pending" },
        {
            $set: {
                status: "rejected",
                reviewedBy: req.user._id,
                reviewedAt: now,
                note
            }
        },
        { returnDocument: "after" }
    );
    if (!reqDoc) {
        throw new ApiError(404, "Business request not found or already reviewed");
    }

    // On rejection, revert accountType back to "user" (so they continue normally as a regular user),
    // keep businessStatus as "rejected" so the Business page shows the reason and re-apply option
    const updatedUser = await User.findByIdAndUpdate(
        reqDoc.user,
        {
            $set: {
                accountType: "user",
                businessStatus: "rejected"
            }
        },
        { new: true }
    );

    if (updatedUser) {
        emitBusinessUpdate(req, updatedUser);
        const body = note
            ? `Your Business request for "${reqDoc.businessName}" was not approved. Reason: ${note}\n\nYou can update your details and apply again after 24 hours.`
            : `Your Business request for "${reqDoc.businessName}" was not approved. You can update your details and apply again after 24 hours.`;
        sendOfficialBroadcast(
            {
                title: "Business request not approved",
                body,
                tag: "Business",
                userIds: [updatedUser._id]
            },
            req.app.get("io")
        ).catch(err =>
            console.error("[Business Reject DM]", err?.message || err)
        );
    }

    res.status(200).json(
        new ApiResponse(
            200,
            { id: String(reqDoc._id), status: "rejected", note },
            "Business request rejected"
        )
    );
});

// POST /api/v1/admin/business/:userId/suspend
export const suspendBusiness = asyncHandler(async (req, res) => {
    const userId = assertObjectId(req.params.userId, "user id");
    const target = await User.findById(userId);
    if (!target) throw new ApiError(404, "User not found");
    if (target.businessStatus !== "approved") {
        throw new ApiError(400, "Only an approved Business account can be suspended");
    }

    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: { businessStatus: "suspended" } },
        { new: true }
    );
    // When a Business is suspended, temporarily suspend all its active senders as well
    await BusinessSender.updateMany(
        { owner: userId, status: "active" },
        { $set: { status: "suspended" } }
    );

    emitBusinessUpdate(req, updatedUser);

    sendOfficialBroadcast(
        {
            title: "Your Business account is paused",
            body: `An admin has paused Business features for "${target.businessName || target.fullName}". Your normal Sync chats and stories continue to work as usual.`,
            tag: "Business",
            userIds: [target._id]
        },
        req.app.get("io")
    ).catch(err =>
        console.error("[Business Suspend DM]", err?.message || err)
    );

    res.status(200).json(
        new ApiResponse(
            200,
            { user: publicUser(updatedUser) },
            "Business account suspended"
        )
    );
});

// POST /api/v1/admin/business/:userId/restore
export const restoreBusiness = asyncHandler(async (req, res) => {
    const userId = assertObjectId(req.params.userId, "user id");
    const target = await User.findById(userId);
    if (!target) throw new ApiError(404, "User not found");
    if (target.businessStatus !== "suspended") {
        throw new ApiError(400, "This Business account is not suspended");
    }

    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: { accountType: "business", businessStatus: "approved" } },
        { new: true }
    );
    // When a Business is reactivated, reactivate its suspended senders
    await BusinessSender.updateMany(
        { owner: userId, status: "suspended" },
        { $set: { status: "active" } }
    );

    emitBusinessUpdate(req, updatedUser);

    sendOfficialBroadcast(
        {
            title: "Your Business account is restored",
            body: `Good news! Business features for "${target.businessName || target.fullName}" are active again.`,
            tag: "Business",
            userIds: [target._id]
        },
        req.app.get("io")
    ).catch(err =>
        console.error("[Business Restore DM]", err?.message || err)
    );

    res.status(200).json(
        new ApiResponse(
            200,
            { user: publicUser(updatedUser) },
            "Business account restored"
        )
    );
});


const TPL_VAR_RE = /\{\{\s*([a-zA-Z][a-zA-Z0-9_.]{0,29})\s*\}\}/g;

// GET /api/v1/admin/business-templates?status=pending|approved|rejected
export const listBusinessTemplates = asyncHandler(async (req, res) => {
    const rawStatus = String(req.query.status || "pending").toLowerCase();
    const status = VALID_STATUSES.has(rawStatus) ? rawStatus : "pending";

    const [rows, pending, approved, rejected] = await Promise.all([
        SenderTemplate.find({ status })
            .populate("sender", "name domain")
            .populate("owner", "username fullName businessName avatar")
            .populate("reviewedBy", "username")
            .sort({ updatedAt: status === "pending" ? 1 : -1 })
            .limit(50)
            .lean(),
        SenderTemplate.countDocuments({ status: "pending" }),
        SenderTemplate.countDocuments({ status: "approved" }),
        SenderTemplate.countDocuments({ status: "rejected" })
    ]);

    const templates = rows.map(t => ({
        id: String(t._id),
        key: t.key,
        kind: t.kind,
        title: t.title || "",
        body: t.body,
        variables: [...new Set([...String(t.body || "").matchAll(TPL_VAR_RE)].map(m => m[1]))],
        status: t.status,
        note: t.note || "",
        version: t.version || 1,
        senderName: t.sender?.name || "Sender",
        senderDomain: t.sender?.domain || "",
        ownerUsername: t.owner?.username || "",
        ownerBusiness: t.owner?.businessName || t.owner?.fullName || "",
        ownerAvatar: t.owner?.avatar || "",
        reviewedBy: t.reviewedBy?.username || null,
        reviewedAt: t.reviewedAt || null,
        updatedAt: t.updatedAt
    }));

    res.status(200).json(
        new ApiResponse(200, {
            templates,
            counts: { pending, approved, rejected }
        })
    );
});

// POST /api/v1/admin/business-templates/:id/approve
export const approveBusinessTemplate = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "template id");
    const doc = await SenderTemplate.findOneAndUpdate(
        { _id: id, status: "pending" },
        {
            $set: {
                status: "approved",
                note: "",
                reviewedBy: req.user._id,
                reviewedAt: new Date()
            }
        },
        { returnDocument: "after" }
    );
    if (!doc) throw new ApiError(404, "Template not found or already reviewed");
    res.status(200).json(
        new ApiResponse(200, { id: String(doc._id), status: "approved" }, "Template approved")
    );
});

// POST /api/v1/admin/business-templates/:id/reject
export const rejectBusinessTemplate = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "template id");
    const note = String(req.body?.note || "").trim().slice(0, 300);
    const doc = await SenderTemplate.findOneAndUpdate(
        { _id: id, status: "pending" },
        {
            $set: {
                status: "rejected",
                note,
                reviewedBy: req.user._id,
                reviewedAt: new Date()
            }
        },
        { returnDocument: "after" }
    );
    if (!doc) throw new ApiError(404, "Template not found or already reviewed");
    res.status(200).json(
        new ApiResponse(200, { id: String(doc._id), status: "rejected", note }, "Template rejected")
    );
});


// GET /api/v1/admin/business-senders (Admin + Super Admin)
export const listAllBusinessSenders = asyncHandler(async (req, res) => {
    const rows = await BusinessSender.find()
        .populate("owner", "username fullName email businessName")
        .populate("identityUser", "username fullName avatar")
        .sort({ isFirstParty: -1, createdAt: -1 })
        .limit(100)
        .lean();

    res.status(200).json(
        new ApiResponse(200, {
            senders: rows.map(s => ({
                id: String(s._id),
                name: s.name,
                domain: s.domain || "",
                keyPrefix: s.keyPrefix,
                status: s.status,
                isFirstParty: Boolean(s.isFirstParty),
                safetyDailyCeiling: s.safetyDailyCeiling ?? 50000,
                dailyQuota: s.dailyQuota ?? 500,
                owner: s.owner
                    ? { id: String(s.owner._id), username: s.owner.username, email: s.owner.email }
                    : null,
                createdAt: s.createdAt
            }))
        })
    );
});

// PATCH /api/v1/admin/business-senders/:id/first-party (Super Admin only — with audit log)
export const setSenderFirstParty = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "sender id");
    const isFirstParty = Boolean(req.body?.isFirstParty);
    const rawCeiling = req.body?.safetyDailyCeiling;
    const note = String(req.body?.note || "").trim().slice(0, 300);

    const sender = await BusinessSender.findById(id);
    if (!sender) throw new ApiError(404, "Business sender not found");

    const before = {
        isFirstParty: Boolean(sender.isFirstParty),
        safetyDailyCeiling: sender.safetyDailyCeiling ?? 50000
    };

    sender.isFirstParty = isFirstParty;
    if (rawCeiling !== undefined && rawCeiling !== null && rawCeiling !== "") {
        const n = Number(rawCeiling);
        if (!Number.isFinite(n) || n < 1000 || n > 1000000) {
            throw new ApiError(400, "safetyDailyCeiling must be between 1000 and 1000000");
        }
        sender.safetyDailyCeiling = Math.round(n);
    }
    await sender.save();

    const after = {
        isFirstParty: Boolean(sender.isFirstParty),
        safetyDailyCeiling: sender.safetyDailyCeiling
    };

    await BusinessAuditLog.create({
        actor: req.user._id,
        targetType: "sender",
        targetId: sender._id,
        action: "set_first_party",
        before,
        after,
        note
    });

    res.status(200).json(
        new ApiResponse(
            200,
            {
                id: String(sender._id),
                name: sender.name,
                keyPrefix: sender.keyPrefix,
                ...after
            },
            isFirstParty ? "Sender marked as first-party" : "First-party flag removed"
        )
    );
});


// GET /api/v1/admin/business-audit-logs?targetType=sender|app_link|template&limit=50
export const listBusinessAuditLogs = asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const filter = {};
    const targetType = String(req.query.targetType || "").trim();
    if (["sender", "business_user", "template", "app_link"].includes(targetType)) {
        filter.targetType = targetType;
    }
    const rows = await BusinessAuditLog.find(filter)
        .populate("actor", "username fullName email")
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

    res.status(200).json(
        new ApiResponse(200, {
            count: rows.length,
            logs: rows.map(r => ({
                id: String(r._id),
                action: r.action,
                targetType: r.targetType,
                targetId: String(r.targetId),
                actor: r.actor ? { id: String(r.actor._id), username: r.actor.username } : null,
                before: r.before,
                after: r.after,
                note: r.note || "",
                createdAt: r.createdAt
            }))
        })
    );
});
