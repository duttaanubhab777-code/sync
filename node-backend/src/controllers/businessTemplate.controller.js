import { BusinessSender } from "../models/business-sender.model.js";
import { SenderTemplate } from "../models/sender-template.model.js";
import { BusinessDeliveryLog } from "../models/business-delivery-log.model.js";
import { Message } from "../models/message.model.js";
import { Conversation } from "../models/conversation.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertObjectId } from "../utils/helpers.js";
import {
    DEFAULT_NOTICE_TEMPLATE,
    DEFAULT_OTP_TEMPLATE,
    validateTemplate
} from "../../../shared/templates.js";

const TEMPLATE_KEY_RE = /^[a-z][a-z0-9_]{1,29}$/;
const VAR_RE = /\{\{\s*([a-zA-Z][a-zA-Z0-9_.]{0,29})\s*\}\}/g;

const assertApprovedBusiness = user => {
    if (user?.accountType !== "business" || user?.businessStatus !== "approved") {
        throw new ApiError(403, "An approved Business account is required");
    }
};

export const maskRecipient = raw => {
    const s = String(raw || "").trim();
    if (!s) return "Unknown";
    if (s.includes("@")) {
        const [local, domain] = s.split("@");
        const head = local.slice(0, 2);
        return `${head}***@${domain}`;
    }
    if (/^\+?\d{6,}$/.test(s)) {
        return `******${s.slice(-4)}`;
    }
    return `${s.slice(0, 2)}***`;
};

const extractVars = body => [...new Set([...String(body || "").matchAll(VAR_RE)].map(m => m[1]))];

const serializeTemplate = doc => ({
    id: String(doc._id),
    senderId: String(doc.sender?._id || doc.sender),
    senderName: doc.sender?.name || "",
    key: doc.key,
    kind: doc.kind,
    title: doc.title || "",
    body: doc.body,
    variables: extractVars(doc.body),
    status: doc.status,
    note: doc.note || "",
    version: doc.version || 1,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
});

// GET /api/v1/business/templates
export const listMyTemplates = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);

    const [senders, rows] = await Promise.all([
        BusinessSender.find({ owner: req.user._id, status: { $ne: "revoked" } })
            .select("_id name")
            .lean(),
        SenderTemplate.find({ owner: req.user._id })
            .populate("sender", "name")
            .sort({ updatedAt: -1 })
            .lean()
    ]);

    res.status(200).json(
        new ApiResponse(200, {
            templates: rows.map(serializeTemplate),
            senders: senders.map(s => ({ id: String(s._id), name: s.name })),
            defaults: [
                {
                    key: "default_otp",
                    kind: "otp",
                    title: "{{business}} Verification Code",
                    body: DEFAULT_OTP_TEMPLATE,
                    status: "approved",
                    isBuiltIn: true
                },
                {
                    key: "default_notice",
                    kind: "notification",
                    title: "Custom alert",
                    body: DEFAULT_NOTICE_TEMPLATE,
                    status: "approved",
                    isBuiltIn: true
                }
            ]
        })
    );
});

// POST /api/v1/business/templates
export const createMyTemplate = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);

    const senderId = assertObjectId(req.body?.senderId, "senderId");
    const sender = await BusinessSender.findOne({
        _id: senderId,
        owner: req.user._id,
        status: { $ne: "revoked" }
    }).lean();
    if (!sender) throw new ApiError(404, "Sender not found");

    const key = String(req.body?.key || "").trim().toLowerCase();
    if (!TEMPLATE_KEY_RE.test(key) || key === "default_otp" || key === "default_notice") {
        throw new ApiError(
            400,
            "Template key must be 2–30 chars (lowercase letters, numbers, underscore) and not a built-in key"
        );
    }

    const kind = req.body?.kind === "otp" ? "otp" : "notification";
    const title = String(req.body?.title || "").trim();
    const body = String(req.body?.body || "").trim();
    const errors = validateTemplate({ body, title, kind });
    if (errors.length) throw new ApiError(400, errors[0]);

    let created;
    try {
        created = await SenderTemplate.create({
            owner: req.user._id,
            sender: sender._id,
            key,
            kind,
            title,
            body,
            status: "pending"
        });
    } catch (err) {
        if (err?.code === 11000) {
            throw new ApiError(409, `Template '${key}' already exists for this sender`);
        }
        throw err;
    }

    await created.populate("sender", "name");
    res.status(201).json(
        new ApiResponse(
            201,
            { template: serializeTemplate(created) },
            "Template submitted for admin review"
        )
    );
});

// PATCH /api/v1/business/templates/:id
export const updateMyTemplate = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);
    const id = assertObjectId(req.params.id, "template id");

    const tpl = await SenderTemplate.findOne({ _id: id, owner: req.user._id });
    if (!tpl) throw new ApiError(404, "Template not found");

    const kind = req.body?.kind === "otp" ? "otp" : req.body?.kind === "notification" ? "notification" : tpl.kind;
    const title = req.body?.title !== undefined ? String(req.body.title).trim() : tpl.title;
    const body = req.body?.body !== undefined ? String(req.body.body).trim() : tpl.body;

    const errors = validateTemplate({ body, title, kind });
    if (errors.length) throw new ApiError(400, errors[0]);

    tpl.kind = kind;
    tpl.title = title;
    tpl.body = body;
    tpl.status = "pending";
    tpl.note = "";
    tpl.reviewedBy = null;
    tpl.reviewedAt = null;
    tpl.version = (tpl.version || 1) + 1;
    await tpl.save();
    await tpl.populate("sender", "name");

    res.status(200).json(
        new ApiResponse(
            200,
            { template: serializeTemplate(tpl) },
            "Template updated and sent for admin re-review"
        )
    );
});

// DELETE /api/v1/business/templates/:id
export const deleteMyTemplate = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);
    const id = assertObjectId(req.params.id, "template id");
    const deleted = await SenderTemplate.findOneAndDelete({
        _id: id,
        owner: req.user._id
    });
    if (!deleted) throw new ApiError(404, "Template not found");
    res.status(200).json(new ApiResponse(200, { id }, "Template deleted"));
});

// GET /api/v1/business/logs
// Merge new BusinessDeliveryLog entries with older Message history sent before this update (never exposes codes)
export const listMyDeliveryLogs = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);

    const senders = await BusinessSender.find({ owner: req.user._id })
        .select("_id name identityUser")
        .lean();
    if (!senders.length) {
        return res.status(200).json(
            new ApiResponse(200, {
                logs: [],
                summary: { total: 0, otp: 0, business: 0 }
            })
        );
    }

    const identityToSender = new Map(
        senders
            .filter(s => s.identityUser)
            .map(s => [String(s.identityUser), s])
    );
    const identityIds = [...identityToSender.keys()];

    // 1) Latest 100 entries from the new BusinessDeliveryLog
    const directLogs = await BusinessDeliveryLog.find({ owner: req.user._id })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

    const seenReqIds = new Set(
        directLogs.map(l => l.requestId).filter(Boolean)
    );

    // 2) Older messages sent before this update (auto-backfilled from the messages collection)
    let legacyEntries = [];
    if (identityIds.length) {
        const oldMsgs = await Message.find({
            sender: { $in: identityIds },
            "card.kind": { $in: ["otp", "business"] }
        })
            .select("_id conversationId sender clientMsgId card.kind card.title card.senderName createdAt")
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();

        const unlogged = oldMsgs.filter(
            m => !m.clientMsgId || !seenReqIds.has(m.clientMsgId)
        );

        if (unlogged.length) {
            const convIds = [...new Set(unlogged.map(m => String(m.conversationId)))];
            const convs = await Conversation.find({ _id: { $in: convIds } })
                .populate("members", "email username phoneNumber")
                .lean();
            const convMap = new Map(convs.map(c => [String(c._id), c]));

            legacyEntries = unlogged.map(m => {
                const senderDoc = identityToSender.get(String(m.sender));
                const conv = convMap.get(String(m.conversationId));
                const recipient = (conv?.members || []).find(
                    mem => String(mem._id) !== String(m.sender)
                );
                const rawContact =
                    recipient?.email || recipient?.phoneNumber || recipient?.username || "";
                const kind = m.card?.kind === "otp" ? "otp" : "business";
                return {
                    id: `msg_${m._id}`,
                    senderName: m.card?.senderName || senderDoc?.name || "Sender",
                    kind,
                    templateKey: kind === "otp" ? "default_otp" : "",
                    title: kind === "otp" ? "Verification Code" : m.card?.title || "Business message",
                    maskedRecipient: maskRecipient(rawContact),
                    channel: "sync",
                    status: "delivered",
                    createdAt: m.createdAt,
                    legacy: true
                };
            });
        }
    }

    const formattedDirect = directLogs.map(l => ({
        id: String(l._id),
        senderName: l.senderName || "Sender",
        kind: l.kind === "otp" ? "otp" : "business",
        templateKey: l.templateKey || "",
        title: l.kind === "otp" ? "Verification Code" : l.title || "Business message",
        maskedRecipient: l.maskedRecipient || "Unknown",
        channel: l.channel || "sync",
        status: l.status || "delivered",
        createdAt: l.createdAt,
        legacy: false
    }));

    const merged = [...formattedDirect, ...legacyEntries]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 100);

    const otpCount = merged.filter(l => l.kind === "otp").length;
    res.status(200).json(
        new ApiResponse(200, {
            logs: merged,
            summary: {
                total: merged.length,
                otp: otpCount,
                business: merged.length - otpCount
            }
        })
    );
});
