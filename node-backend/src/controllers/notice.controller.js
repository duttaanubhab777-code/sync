import { Notice, NoticeAck } from "../models/notice.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertObjectId } from "../utils/helpers.js";
import { isValidCloudinaryUrl } from "../utils/cloudinary.js";
import { sendPushToAll } from "../services/push.service.js";
import { cleanupInBackground } from "../services/cloudinaryCleanup.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// Payload sent to the user (creator details are not needed)
const toClientNotice = n => ({
    _id: String(n._id),
    title: n.title,
    body: n.body,
    image: n.image?.url ? { url: n.image.url } : null,
    countdownTo: n.countdownTo || null,
    expiresAt: n.expiresAt,
    createdAt: n.createdAt
});

// ---------------- For all users ----------------

// GET /api/v1/notices/pending : all active notices I haven't tapped "OK" on yet (oldest first)
export const getPendingNotices = asyncHandler(async (req, res) => {
    const acked = await NoticeAck.find({ user: req.user._id }, { notice: 1 }).lean();
    const notices = await Notice.find({
        expiresAt: { $gt: new Date() },
        _id: { $nin: acked.map(a => a.notice) }
    })
        .sort({ createdAt: 1 })
        .limit(20)
        .lean();
    res.status(200).json(new ApiResponse(200, notices.map(toClientNotice)));
});

// POST /api/v1/notices/:id/ack : "OK" tapped
export const acknowledgeNotice = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "notice id");
    const notice = await Notice.findById(id).select("expiresAt").lean();
    // Return success to the frontend even if the notice was already deleted, so the popup doesn't get stuck
    if (notice) {
        await NoticeAck.updateOne(
            { notice: id, user: req.user._id },
            { $setOnInsert: { expiresAt: notice.expiresAt } },
            { upsert: true }
        );
    }
    res.status(200).json(new ApiResponse(200, { acknowledged: true }));
});

// ---------------- Admin / Super Admin only ----------------

// Resize Cloudinary image before showing it large in push notifications (faster load, less data)
const optimizeForPush = url => {
    if (!url || !url.includes("/image/upload/")) return url || "";
    const [head, tail] = url.split("/image/upload/");
    // Leave untouched if a transformation is already present (e.g., w_500,...)
    if (/^[a-z]{1,3}_[^/]+(,[^/]+)*\//i.test(tail)) return url;
    return `${head}/image/upload/w_1024,c_limit,q_auto/${tail}`;
};

// The "Ends tomorrow at 11:58 PM" line for push notifications is formatted on the device (service worker),
// because the user's local timezone is known there
const buildPushPayload = notice => ({
    type: "notice",
    title: notice.title,
    body: notice.body.slice(0, 240),
    image: optimizeForPush(notice.image?.url),
    endsAt: notice.countdownTo ? new Date(notice.countdownTo).toISOString() : null,
    tag: `notice-${notice._id}`,
    requireInteraction: true,
    data: { url: "/", noticeId: String(notice._id) }
});

// POST /api/v1/admin/notices
export const createNotice = asyncHandler(async (req, res) => {
    const { title, body, imageUrl, imagePublicId, countdownTo, showDays } = req.body || {};

    const cleanTitle = String(title ?? "").trim();
    const cleanBody = String(body ?? "").trim();
    if (!cleanTitle || cleanTitle.length > 120) {
        throw new ApiError(400, "Title is required (max 120 characters)");
    }
    if (!cleanBody || cleanBody.length > 1000) {
        throw new ApiError(400, "Message is required (max 1000 characters)");
    }

    let image = { url: "", publicId: "" };
    if (imageUrl) {
        if (!isValidCloudinaryUrl(imageUrl)) {
            throw new ApiError(400, "Notice image must be an uploaded image");
        }
        image = { url: imageUrl, publicId: String(imagePublicId || "") };
    }

    let countdown = null;
    if (countdownTo) {
        countdown = new Date(countdownTo);
        if (Number.isNaN(countdown.getTime()) || countdown.getTime() <= Date.now()) {
            throw new ApiError(400, "Countdown time must be in the future");
        }
        if (countdown.getTime() - Date.now() > 365 * DAY_MS) {
            throw new ApiError(400, "Countdown can be at most 1 year ahead");
        }
    }

    // Ends at countdown if set; otherwise shown for showDays (1-30, default 7) days
    const days = Math.min(Math.max(Number(showDays) || 7, 1), 30);
    const expiresAt = countdown || new Date(Date.now() + days * DAY_MS);

    const notice = await Notice.create({
        title: cleanTitle,
        body: cleanBody,
        image,
        countdownTo: countdown,
        createdBy: req.user._id,
        expiresAt
    });

    // Do not show the notice popup again to the sender who created it
    await NoticeAck.create({
        notice: notice._id,
        user: req.user._id,
        expiresAt: notice.expiresAt
    });

    // 1. Real-time popup to everyone currently online (excluding the sender)
    req.app
        .get("io")
        ?.except(`user:${req.user._id}`)
        .emit("notice:new", { notice: toClientNotice(notice) });

    // 2. Push notification to offline/background users (excluding the sender, without blocking the response)
    sendPushToAll(buildPushPayload(notice), { excludeUserId: req.user._id })
        .then(r => console.log(`[Notice] push sent ${r.sent}/${r.total}`))
        .catch(err => console.error("[Notice push]", err.message));

    res.status(201).json(new ApiResponse(201, toClientNotice(notice), "Notice published"));
});

// GET /api/v1/admin/notices : all notices + how many users tapped OK
export const listNotices = asyncHandler(async (_req, res) => {
    const notices = await Notice.find()
        .sort({ createdAt: -1 })
        .limit(50)
        .populate("createdBy", "username fullName")
        .lean();

    const [acks, totalUsers] = await Promise.all([
        NoticeAck.aggregate([
            { $match: { notice: { $in: notices.map(n => n._id) } } },
            { $group: { _id: "$notice", count: { $sum: 1 } } }
        ]),
        User.countDocuments({ isBlocked: false })
    ]);
    const ackMap = new Map(acks.map(a => [String(a._id), a.count]));

    const now = Date.now();
    res.status(200).json(
        new ApiResponse(200, {
            totalUsers,
            notices: notices.map(n => ({
                ...toClientNotice(n),
                createdBy: n.createdBy
                    ? { username: n.createdBy.username, fullName: n.createdBy.fullName }
                    : null,
                acknowledged: ackMap.get(String(n._id)) || 0,
                active: new Date(n.expiresAt).getTime() > now
            }))
        })
    );
});

// DELETE /api/v1/admin/notices/:id
export const deleteNotice = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "notice id");
    const notice = await Notice.findByIdAndDelete(id);
    if (!notice) throw new ApiError(404, "Notice not found");
    cleanupInBackground([notice.image?.url]);
    await NoticeAck.deleteMany({ notice: id });
    req.app.get("io")?.emit("notice:removed", { noticeId: id });
    res.status(200).json(new ApiResponse(200, null, "Notice deleted"));
});
