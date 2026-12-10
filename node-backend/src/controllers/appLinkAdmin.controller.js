import { AppLink } from "../models/app-link.model.js";
import { BusinessSender } from "../models/business-sender.model.js";
import { provisionOrAdoptSenderForAppLink } from "../services/sender.service.js";
import { BusinessAuditLog } from "../models/business-audit-log.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertObjectId } from "../utils/helpers.js";
import {
    VERIFICATION_STATES,
    canTransitionVerification,
    checkAppNameAllowed
} from "../../../shared/app-verification.js";

const VALID = new Set(VERIFICATION_STATES);

// GET /api/v1/admin/app-links?status=pending|auto_approved|approved|rejected|revoked
export const listAdminAppLinks = asyncHandler(async (req, res) => {
    const rawStatus = String(req.query.status || "pending").toLowerCase();
    const status = VALID.has(rawStatus) ? rawStatus : "pending";

    const [rows, pending, autoApproved, approved, rejected, revoked] = await Promise.all([
        AppLink.find({ verification: status })
            .populate("reviewedBy", "username fullName")
            .populate("nameConflictWithSender", "name domain keyPrefix")
            .populate("linkedSender", "name domain keyPrefix status")
            .sort({ requestedAt: 1, createdAt: status === "pending" ? 1 : -1 })
            .limit(100)
            .lean(),
        AppLink.countDocuments({ verification: "pending" }),
        AppLink.countDocuments({ verification: "auto_approved" }),
        AppLink.countDocuments({ verification: "approved" }),
        AppLink.countDocuments({ verification: "rejected" }),
        AppLink.countDocuments({ verification: "revoked" })
    ]);

    res.status(200).json(
        new ApiResponse(200, {
            appLinks: rows.map(r => ({
                id: String(r._id),
                esAppId: r.esAppId,
                esOwnerId: r.esOwnerId,
                esOwnerEmail: r.esOwnerEmail || "",
                name: r.name,
                domain: r.domain,
                logoUrl: r.logoUrl || "",
                websiteUrl: r.websiteUrl || "",
                syncDeliveryEnabled: Boolean(r.syncDeliveryEnabled),
                verification: r.verification,
                domainVerified: Boolean(r.domainVerified),
                domainVerifiedAt: r.domainVerifiedAt || null,
                domainVerifyMethod: r.domainVerifyMethod || "none",
                reviewNote: r.reviewNote || "",
                reviewedBy: r.reviewedBy?.username || null,
                reviewedAt: r.reviewedAt || null,
                requestedAt: r.requestedAt || null,
                flags: {
                    nameConflict: Boolean(r.nameConflictWithSender),
                    needsNameReview: checkAppNameAllowed(r.name).needsReview,
                    missingDomainCheck: !r.domainVerified
                },
                linkedSender: r.linkedSender
                    ? { id: String(r.linkedSender._id), name: r.linkedSender.name, status: r.linkedSender.status }
                    : null,
                createdAt: r.createdAt
            })),
            counts: { pending, auto_approved: autoApproved, approved, rejected, revoked }
        })
    );
});

// POST /api/v1/admin/app-links/:id/approve (domain verification mandatory, with audit log)
export const approveAdminAppLink = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "app link id");
    const note = String(req.body?.note || "").trim().slice(0, 300);
    const link = await AppLink.findById(id);
    if (!link) throw new ApiError(404, "App link not found");

    const nameCheck = checkAppNameAllowed(link.name);
    if (!nameCheck.allowed) {
        throw new ApiError(400, nameCheck.reason);
    }

    const check = canTransitionVerification({
        from: link.verification,
        to: "approved",
        actorRole: req.user?.role === "super_admin" ? "super_admin" : "admin",
        domainVerified: Boolean(link.domainVerified)
    });
    if (!check.ok) throw new ApiError(400, check.reason);

    const before = { verification: link.verification, domainVerified: link.domainVerified };
    link.verification = "approved";
    link.reviewNote = note;
    link.reviewedBy = req.user._id;
    link.reviewedAt = new Date();
    let provisionedInfo = null;
    if (String(process.env.SYNC_PHASE5_OWN_SENDER_ENABLED || "false").toLowerCase() === "true") {
        const prov = await provisionOrAdoptSenderForAppLink({
            appLink: link,
            fallbackOwner: req.user
        });
        if (prov.conflict) {
            link.nameConflictWithSender = prov.conflictSenderId;
            await link.save();
            throw new ApiError(409, prov.reason);
        }
        link.linkedSender = prov.sender._id;
        link.nameConflictWithSender = null;
        provisionedInfo = { action: prov.action, senderId: String(prov.sender._id) };
    }
    await link.save();

    await BusinessAuditLog.create({
        actor: req.user._id,
        targetType: "app_link",
        targetId: link._id,
        action: "approve_app_link",
        before,
        after: {
            verification: "approved",
            domainVerified: link.domainVerified,
            ...(provisionedInfo ? { linkedSender: provisionedInfo.senderId, provisionAction: provisionedInfo.action } : {})
        },
        note: note || `esAppId:${link.esAppId}`
    });

    res.status(200).json(
        new ApiResponse(
            200,
            {
                id: String(link._id),
                esAppId: link.esAppId,
                verification: "approved",
                ...(provisionedInfo ? { provisionedSender: provisionedInfo } : {})
            },
            "App approved"
        )
    );
});

// POST /api/v1/admin/app-links/:id/reject
export const rejectAdminAppLink = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "app link id");
    const note = String(req.body?.note || "").trim().slice(0, 300);
    const link = await AppLink.findById(id);
    if (!link) throw new ApiError(404, "App link not found");

    const before = { verification: link.verification };
    link.verification = "rejected";
    link.reviewNote = note;
    link.reviewedBy = req.user._id;
    link.reviewedAt = new Date();
    await link.save();

    await BusinessAuditLog.create({
        actor: req.user._id,
        targetType: "app_link",
        targetId: link._id,
        action: "reject_app_link",
        before,
        after: { verification: "rejected" },
        note: note || `esAppId:${link.esAppId}`
    });

    res.status(200).json(
        new ApiResponse(200, { id: String(link._id), esAppId: link.esAppId, verification: "rejected" }, "App rejected")
    );
});

// POST /api/v1/admin/app-links/:id/revoke
export const revokeAdminAppLink = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "app link id");
    const note = String(req.body?.note || "").trim().slice(0, 300);
    const link = await AppLink.findById(id);
    if (!link) throw new ApiError(404, "App link not found");

    const before = { verification: link.verification };
    link.verification = "revoked";
    link.reviewNote = note;
    link.reviewedBy = req.user._id;
    link.reviewedAt = new Date();
    await link.save();

    if (link.linkedSender) {
        await BusinessSender.updateOne(
            { _id: link.linkedSender },
            { $set: { status: "revoked" } }
        ).catch(() => {});
    }

    await BusinessAuditLog.create({
        actor: req.user._id,
        targetType: "app_link",
        targetId: link._id,
        action: "revoke_app_link",
        before,
        after: { verification: "revoked" },
        note: note || `esAppId:${link.esAppId}`
    });

    res.status(200).json(
        new ApiResponse(200, { id: String(link._id), esAppId: link.esAppId, verification: "revoked" }, "App verification revoked")
    );
});
