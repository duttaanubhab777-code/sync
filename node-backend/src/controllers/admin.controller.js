import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { Conversation } from "../models/conversation.model.js";
import { Message } from "../models/message.model.js";
import { Story } from "../models/story.model.js";
import { Notice } from "../models/notice.model.js";
import { BusinessRequest } from "../models/business-request.model.js";
import { AppLink } from "../models/app-link.model.js";
import { SenderTemplate } from "../models/sender-template.model.js";
import { PushSubscription } from "../models/push-subscription.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertObjectId, escapeRegex, isObjectId } from "../utils/helpers.js";
import { getOnlineUserIds, isUserOnline } from "../socket/store.js";
import { isSuperAdminEmail } from "../utils/superAdmin.js";
import {
    emitToUsers,
    getContactIds,
    POPULATE_MEMBERS,
    serializeConversation
} from "../services/conversation.service.js";
import { cleanupInBackground } from "../services/cloudinaryCleanup.service.js";
import { permanentlyDeleteUserData } from "../services/userDeletion.service.js";
import { getLatestRelease } from "./appUpdate.controller.js";
import { buildsBehind } from "../utils/appVersion.js";
import {
    onboardNewUser,
    refreshSyncGroupAdmins,
    sendOfficialBroadcast,
    sendOfficialGroupPost
} from "../services/official.service.js";

/*
 * নামের গোলমাল এড়াতে:
 *  - "Platform admin" = User.role === "admin" | "superAdmin"  (এই ফাইলের সব কিছু শুধু এদের জন্য)
 *  - "Group admin"    = Conversation.admins (শুধু একটা গ্রুপের ভেতরের admin, platform ক্ষমতা নেই)
 *
 * গোপনীয়তা: এখানকার কোনো API-ই মেসেজের লেখা (text/caption) ফেরত দেয় না।
 * শুধু image ও video ফাইল (সাথে কে পাঠিয়েছে, কোন চ্যাটে) দেখা যায়।
 */

const ADMIN_USER_FIELDS =
    "username fullName email phoneNumber avatar role isSuperAdmin isBlocked isOfficial accountType businessStatus businessName businessApprovedAt lastSeen createdAt";

const withOnline = u => ({ ...u, online: isUserOnline(u._id) });

// actor (যে admin কাজটা করছে) target-কে বদলাতে পারবে কিনা
const assertCanManage = (actor, target) => {
    if (String(actor._id) === String(target._id)) {
        throw new ApiError(400, "You cannot do this to your own account");
    }
    if (target.isOfficial) {
        throw new ApiError(403, "The official Sync account cannot be modified");
    }
    if (target.isSuperAdmin || target.role === "superAdmin") {
        throw new ApiError(403, "The Super Admin account cannot be changed");
    }
    if (target.role === "admin" && !actor.isSuperAdmin) {
        throw new ApiError(403, "Only the Super Admin can manage another admin");
    }
};

// শেষ N দিনের (IST) দিন-ভিত্তিক ট্রেন্ড: নতুন ইউজার, মেসেজ, ছবি/ভিডিও
const TREND_DAYS = 14;
const TREND_TZ = "Asia/Kolkata";
const dayKey = d =>
    new Intl.DateTimeFormat("en-CA", { timeZone: TREND_TZ }).format(d); // YYYY-MM-DD

async function buildTrends() {
    const keys = [];
    for (let i = TREND_DAYS - 1; i >= 0; i--) {
        keys.push(dayKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000)));
    }
    // IST-এর দিনের শুরু থেকে হিসাব, তাই একটু বাড়তি (১ দিন) পিছনে থেকে match
    const since = new Date(Date.now() - (TREND_DAYS + 1) * 24 * 60 * 60 * 1000);
    const day = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TREND_TZ } };

    const [users, messages, media] = await Promise.all([
        User.aggregate([
            { $match: { isOfficial: { $ne: true }, createdAt: { $gte: since } } },
            { $group: { _id: day, n: { $sum: 1 } } }
        ]),
        Message.aggregate([
            { $match: { createdAt: { $gte: since } } },
            { $group: { _id: day, n: { $sum: 1 } } }
        ]),
        Message.aggregate([
            {
                $match: {
                    createdAt: { $gte: since },
                    type: { $in: ["image", "video"] },
                    deletedForEveryone: false
                }
            },
            { $group: { _id: day, n: { $sum: 1 } } }
        ])
    ]);
    const toSeries = rows => {
        const m = new Map(rows.map(r => [r._id, r.n]));
        return keys.map(k => m.get(k) || 0);
    };
    return { days: keys, users: toSeries(users), messages: toSeries(messages), media: toSeries(media) };
}

// GET /api/v1/admin/stats
export const getStats = asyncHandler(async (req, res) => {
    const now = new Date();
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
        totalUsers,
        blockedUsers,
        admins,
        superAdmins,
        newThisWeek,
        groups,
        directChats,
        totalMessages,
        images,
        videos,
        activeStories,
        activeNotices,
        pushDevices,
        approvedBusinesses,
        pendingBusinessRequests,
        pendingTemplates,
        pendingAppLinks,
        suspendedBusinesses,
        trends
    ] = await Promise.all([
        User.countDocuments({ isOfficial: { $ne: true } }),
        User.countDocuments({ isOfficial: { $ne: true }, isBlocked: true }),
        User.countDocuments({ isOfficial: { $ne: true }, role: { $in: ["admin", "superAdmin"] } }),
        User.countDocuments({ isOfficial: { $ne: true }, $or: [{ isSuperAdmin: true }, { role: "superAdmin" }] }),
        User.countDocuments({ isOfficial: { $ne: true }, createdAt: { $gte: weekAgo } }),
        Conversation.countDocuments({ type: "group" }),
        Conversation.countDocuments({ type: "direct" }),
        Message.estimatedDocumentCount(),
        Message.countDocuments({ type: "image", deletedForEveryone: false }),
        Message.countDocuments({ type: "video", deletedForEveryone: false }),
        Story.countDocuments({ expiresAt: { $gt: now } }),
        Notice.countDocuments({ expiresAt: { $gt: now } }),
        PushSubscription.estimatedDocumentCount(),
        User.countDocuments({ accountType: "business", businessStatus: "approved" }),
        BusinessRequest.countDocuments({ status: "pending" }),
        SenderTemplate.countDocuments({ status: "pending" }),
        AppLink.countDocuments({ verification: "pending" }),
        User.countDocuments({ businessStatus: "suspended" }),
        buildTrends().catch(() => null) // ট্রেন্ড ফেইল করলেও বাকি ড্যাশবোর্ড চলবে
    ]);

    // অ্যাপ খোলার সাথে সাথে HTTP রিকোয়েস্ট Socket-এর আগে পৌঁছাতে পারে,
    // তাই যিনি অ্যাডমিন ড্যাশবোর্ড খুলছেন তাকেও অনলাইন সেটে ধরা হচ্ছে (0 online দেখানো বন্ধ)
    const onlineSet = new Set(getOnlineUserIds().map(String));
    if (req.user?._id) onlineSet.add(String(req.user._id));

    res.status(200).json(
        new ApiResponse(200, {
            users: {
                total: totalUsers,
                online: onlineSet.size,
                blocked: blockedUsers,
                admins,
                superAdmins,
                newThisWeek
            },
            chats: { groups, direct: directChats, messages: totalMessages },
            media: { images, videos, activeStories },
            notices: { active: activeNotices, pushDevices },
            business: {
                approved: approvedBusinesses,
                pending: pendingBusinessRequests + pendingTemplates + pendingAppLinks,
                pendingAccounts: pendingBusinessRequests,
                pendingTemplates,
                pendingOtpApps: pendingAppLinks,
                suspended: suspendedBusinesses
            },
            trends
        })
    );
});

// GET /api/v1/admin/users?search=&filter=all|admins|blocked&page=1&limit=20
export const listUsers = asyncHandler(async (req, res) => {
    const search = String(req.query.search ?? "").trim().slice(0, 50);
    const filter = String(req.query.filter ?? "all");
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);

    const query = { isOfficial: { $ne: true }, accountType: { $ne: "sender" } };
    if (filter === "admins") query.role = { $in: ["admin", "superAdmin"] };
    if (filter === "blocked") query.isBlocked = true;
    if (filter === "business") {
        query.$or = [
            { accountType: "business" },
            { businessStatus: { $in: ["pending", "approved", "suspended"] } }
        ];
    }
    if (search) {
        const rx = new RegExp(escapeRegex(search), "i");
        const searchOr = [
            { username: rx },
            { fullName: rx },
            { businessName: rx },
            { email: rx },
            { phoneNumber: rx }
        ];
        if (query.$or) {
            query.$and = [{ $or: query.$or }, { $or: searchOr }];
            delete query.$or;
        } else {
            query.$or = searchOr;
        }
    }

    const [users, total] = await Promise.all([
        User.find(query)
            .select(ADMIN_USER_FIELDS)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        User.countDocuments(query)
    ]);

    const meId = req.user?._id ? String(req.user._id) : "";
    res.status(200).json(
        new ApiResponse(200, {
            users: users.map(u => {
                const row = withOnline(u);
                if (meId && String(u._id) === meId) row.online = true;
                return row;
            }),
            total,
            page,
            pages: Math.max(Math.ceil(total / limit), 1)
        })
    );
});

// GET /api/v1/admin/login-history            -> পুরো প্ল্যাটফর্মের শেষ ২০টা লগইন (নতুন থেকে পুরনো)
// GET /api/v1/admin/login-history?userId=ID  -> শুধু ওই ইউজারের শেষ ২০টা লগইন
// প্রতিটা লগইনে: কে, কোন IP থেকে, কখন (UTC-তে ISO সময়; ফ্রন্টএন্ড IST-তে দেখায়)
const LOGIN_HISTORY_LIMIT = 20;

// "::ffff:1.2.3.4" (IPv4-mapped IPv6) কে সহজ "1.2.3.4" বানানো
const cleanIp = ip => String(ip || "").replace(/^::ffff:/i, "") || null;

export const listLoginHistory = asyncHandler(async (req, res) => {
    const match = { "loginHistory.0": { $exists: true } };
    if (req.query.userId) {
        const id = assertObjectId(req.query.userId, "user id");
        match._id = new mongoose.Types.ObjectId(id);
    }

    // loginHistory-তে select:false আছে, কিন্তু aggregate সেটা মানে না, তাই এখানে পড়া যায়
    const rows = await User.aggregate([
        { $match: match },
        {
            $project: {
                username: 1,
                fullName: 1,
                avatar: 1,
                role: 1,
                loginHistory: 1
            }
        },
        { $unwind: "$loginHistory" },
        { $sort: { "loginHistory.loginTime": -1 } },
        { $limit: LOGIN_HISTORY_LIMIT },
        {
            $project: {
                _id: 0,
                userId: "$_id",
                username: 1,
                fullName: 1,
                avatar: 1,
                role: 1,
                ipAddress: "$loginHistory.ipAddress",
                loginTime: "$loginHistory.loginTime"
            }
        }
    ]);

    res.status(200).json(
        new ApiResponse(200, {
            logins: rows.map(r => ({ ...r, ipAddress: cleanIp(r.ipAddress) })),
            limit: LOGIN_HISTORY_LIMIT
        })
    );
});

// POST /api/v1/admin/users/:id/block   |   DELETE /api/v1/admin/users/:id/block
const setBlocked = blocked =>
    asyncHandler(async (req, res) => {
        const id = assertObjectId(req.params.id, "user id");
        const target = await User.findById(id).select(ADMIN_USER_FIELDS);
        if (!target) throw new ApiError(404, "User not found");
        assertCanManage(req.user, target);

        const update = { $set: { isBlocked: blocked } };
        // block হলে সব ডিভাইসের login বাতিল (refresh token মুছে ফেলা)
        if (blocked) update.$set.refreshTokens = [];
        await User.updateOne({ _id: id }, update);

        if (blocked) {
            const io = req.app.get("io");
            io?.to(`user:${id}`).emit("user:blocked");
            // চলতি socket কেটে দেওয়া, আর push subscription মুছে দেওয়া
            io?.in(`user:${id}`).disconnectSockets(true);
            await PushSubscription.deleteMany({ user: id });
        }

        if (target.role === "admin") {
            await refreshSyncGroupAdmins(req.app.get("io"), [id]);
        }

        const fresh = await User.findById(id).select(ADMIN_USER_FIELDS).lean();
        res.status(200).json(
            new ApiResponse(
                200,
                withOnline(fresh),
                blocked ? "User blocked" : "User unblocked"
            )
        );
    });

export const blockUserByAdmin = setBlocked(true);
export const unblockUserByAdmin = setBlocked(false);

// PATCH /api/v1/admin/users/:id/role   body: { role: "admin" | "user" }   (শুধু Super Admin)
export const setUserRole = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "user id");
    const role = req.body?.role;
    if (role !== "admin" && role !== "user") {
        throw new ApiError(400, 'Role must be "admin" or "user"');
    }
    const target = await User.findById(id).select(ADMIN_USER_FIELDS);
    if (!target) throw new ApiError(404, "User not found");
    assertCanManage(req.user, target);
    if (role === "admin" && target.isBlocked) {
        throw new ApiError(400, "Unblock this user before making them an admin");
    }

    await User.updateOne({ _id: id }, { $set: { role } });
    await refreshSyncGroupAdmins(req.app.get("io"), [id]);
    const fresh = await User.findById(id).select(ADMIN_USER_FIELDS).lean();

    req.app
        .get("io")
        ?.to(`user:${id}`)
        .emit("user:role_updated", {
            role: fresh.role,
            isSuperAdmin: Boolean(fresh.isSuperAdmin)
        });

    res.status(200).json(
        new ApiResponse(
            200,
            withOnline(fresh),
            role === "admin" ? "User is now an admin" : "Admin access removed"
        )
    );
});

// নতুন অ্যাকাউন্ট (Admin বা সাধারণ User) তৈরির সাধারণ অংশ
const createAccountByRole = async (req, res, role) => {
    const { username, fullName, email, phoneNumber, password } = req.body;
    const isAdminRole = role === "admin";

    if (isSuperAdminEmail(email)) {
        throw new ApiError(
            400,
            "This email is listed as a Super Admin in the server settings. Register it normally instead."
        );
    }

    const existing = await User.findOne({
        $or: [{ email }, { username }, { phoneNumber }]
    })
        .select("email username phoneNumber")
        .lean();
    if (existing) {
        const field =
            existing.email === email
                ? "Email"
                : existing.username === username
                  ? "Username"
                  : "Phone number";
        throw new ApiError(409, `${field} is already registered`);
    }

    let account;
    try {
        account = await User.create({
            username,
            fullName,
            email,
            phoneNumber,
            password,
            role,
            isSuperAdmin: false
        });
    } catch (err) {
        if (err?.code === 11000) {
            throw new ApiError(409, "Account already exists with these details");
        }
        throw err;
    }

    // Sync গ্রুপে যোগ + ওয়েলকাম মেসেজ (সাধারণ signup-এর মতোই)
    await onboardNewUser(account, req.app.get("io"));

    const fresh = await User.findById(account._id).select(ADMIN_USER_FIELDS).lean();
    res.status(201).json(
        new ApiResponse(
            201,
            withOnline(fresh),
            isAdminRole ? "New admin account created" : "New user account created"
        )
    );
};

// POST /api/v1/admin/admins   (শুধু Super Admin) — সরাসরি নতুন Admin অ্যাকাউন্ট বানানো
// body: { fullName, username, email, phoneNumber, password }  (validate: createAdminSchema)
export const createAdmin = asyncHandler((req, res) =>
    createAccountByRole(req, res, "admin")
);

// POST /api/v1/admin/users   (শুধু Super Admin) — সরাসরি নতুন সাধারণ User অ্যাকাউন্ট বানানো
export const createUserByAdmin = asyncHandler((req, res) =>
    createAccountByRole(req, res, "user")
);

// DELETE /api/v1/admin/users/:id — ইউজার অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলা
export const deleteUserByAdmin = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "user id");
    const target = await User.findById(id).select(ADMIN_USER_FIELDS);
    if (!target) throw new ApiError(404, "User not found");
    assertCanManage(req.user, target);

    const io = req.app.get("io");
    io?.to(`user:${id}`).emit("user:blocked");
    io?.in(`user:${id}`).disconnectSockets(true);

    const cleanup = await permanentlyDeleteUserData(target, req.user._id);

    // Remove deleted direct chats from the other participant's live chat list.
    for (const conversation of cleanup.directConversations) {
        emitToUsers(io, conversation.memberIds, "conversation:removed", {
            conversationId: conversation.id
        });
    }

    // Keep shared groups, but immediately refresh their member lists and previews.
    if (cleanup.updatedGroupIds.length) {
        const groups = await Conversation.find({
            _id: { $in: cleanup.updatedGroupIds }
        }).populate(POPULATE_MEMBERS);
        for (const group of groups) {
            emitToUsers(io, group.members, "conversation:updated", {
                conversation: serializeConversation(group)
            });
        }
    }

    res.status(200).json(
        new ApiResponse(
            200,
            {
                deletedId: id,
                cleanup: {
                    messages: cleanup.deletedMessages,
                    conversations: cleanup.deletedConversations,
                    stories: cleanup.deletedStories,
                    groupsUpdated: cleanup.deletedGroupsUpdated,
                    cloudinaryAssets: cleanup.cloudinaryDeleted
                }
            },
            "User and associated data permanently deleted"
        )
    );
});

// ---------- Media (শুধু image ও video, কখনো লেখা নয়) ----------

const MEDIA_SENDER_FIELDS = "username fullName avatar";

const conversationLabel = conv => {
    if (!conv) return { id: null, type: "unknown", name: "Deleted chat" };
    if (conv.type === "group") {
        return { id: String(conv._id), type: "group", name: conv.groupName || "Group" };
    }
    const names = (conv.members || [])
        .map(m => (m?.username ? `@${m.username}` : null))
        .filter(Boolean);
    return { id: String(conv._id), type: "direct", name: names.join(" ↔ ") || "Direct chat" };
};

// GET /api/v1/admin/media?source=chat|story&kind=all|image|video&before=<id>&limit=24
export const listMedia = asyncHandler(async (req, res) => {
    const source = req.query.source === "story" ? "story" : "chat";
    const kind = ["image", "video"].includes(req.query.kind) ? req.query.kind : "all";
    const limit = Math.min(Math.max(Number(req.query.limit) || 24, 1), 60);
    const before = isObjectId(req.query.before) ? req.query.before : null;
    const types = kind === "all" ? ["image", "video"] : [kind];

    if (source === "story") {
        const query = { type: { $in: types }, expiresAt: { $gt: new Date() } };
        if (before) query._id = { $lt: before };
        const stories = await Story.find(query)
            .select("author type media createdAt expiresAt") // caption ইচ্ছে করেই বাদ
            .sort({ _id: -1 })
            .limit(limit + 1)
            .populate("author", MEDIA_SENDER_FIELDS)
            .lean();
        const hasMore = stories.length > limit;
        const page = stories.slice(0, limit);
        return res.status(200).json(
            new ApiResponse(200, {
                items: page.map(s => ({
                    id: String(s._id),
                    source: "story",
                    type: s.type,
                    url: s.media?.url,
                    mime: s.media?.mime,
                    duration: s.media?.duration,
                    createdAt: s.createdAt,
                    expiresAt: s.expiresAt,
                    sender: s.author || null,
                    chat: null
                })),
                nextBefore: hasMore ? String(page[page.length - 1]._id) : null
            })
        );
    }

    const query = {
        type: { $in: types },
        deletedForEveryone: false,
        "media.url": { $exists: true, $ne: "" }
    };
    if (before) query._id = { $lt: before };

    const messages = await Message.find(query)
        .select("conversationId sender type media createdAt") // text ইচ্ছে করেই বাদ
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate("sender", MEDIA_SENDER_FIELDS)
        .lean();
    const hasMore = messages.length > limit;
    const page = messages.slice(0, limit);

    const convIds = [...new Set(page.map(m => String(m.conversationId)))];
    const convs = await Conversation.find({ _id: { $in: convIds } })
        .select("type groupName members")
        .populate("members", "username")
        .lean();
    const convMap = new Map(convs.map(c => [String(c._id), c]));

    res.status(200).json(
        new ApiResponse(200, {
            items: page.map(m => ({
                id: String(m._id),
                source: "chat",
                type: m.type,
                url: m.media?.url,
                mime: m.media?.mime,
                duration: m.media?.duration,
                createdAt: m.createdAt,
                sender: m.sender || null,
                chat: conversationLabel(convMap.get(String(m.conversationId)))
            })),
            nextBefore: hasMore ? String(page[page.length - 1]._id) : null
        })
    );
});

// DELETE /api/v1/admin/media/chat/:id   — আপত্তিকর ছবি/ভিডিও সবার জন্য মুছে ফেলা
export const removeChatMedia = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "message id");
    const msg = await Message.findById(id);
    if (!msg || !["image", "video"].includes(msg.type)) {
        throw new ApiError(404, "Media not found");
    }
    if (!msg.deletedForEveryone) {
        const oldMediaUrl = msg.media?.url;
        msg.deletedForEveryone = true;
        msg.text = "This message was deleted";
        msg.media = undefined;
        await msg.save();
        cleanupInBackground([oldMediaUrl]);

        await Conversation.updateOne(
            { _id: msg.conversationId, "lastMessage.messageId": msg._id },
            {
                $set: {
                    "lastMessage.text": "This message was deleted",
                    "lastMessage.type": "text"
                }
            }
        );

        const conv = await Conversation.findById(msg.conversationId, { members: 1 }).lean();
        if (conv) {
            emitToUsers(req.app.get("io"), conv.members, "message:deleted", {
                messageId: msg._id,
                conversationId: msg.conversationId
            });
        }
    }
    res.status(200).json(new ApiResponse(200, null, "Media removed"));
});

// DELETE /api/v1/admin/media/story/:id
export const removeStoryMedia = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "story id");
    const story = await Story.findByIdAndDelete(id).select("author media.url").lean();
    if (!story) throw new ApiError(404, "Story not found");
    cleanupInBackground([story.media?.url]);

    const authorId = String(story.author);
    const contacts = await getContactIds(authorId);
    emitToUsers(req.app.get("io"), [authorId, ...contacts], "story:deleted", {
        storyId: id,
        authorId
    });
    res.status(200).json(new ApiResponse(200, null, "Story removed"));
});

// ---------- Groups ----------

// GET /api/v1/admin/groups?search=   (গ্রুপের নাম, সদস্য সংখ্যা, group admin কারা — কোনো মেসেজ নয়)
export const listGroups = asyncHandler(async (req, res) => {
    const search = String(req.query.search ?? "").trim().slice(0, 50);
    const query = { type: "group" };
    if (search) query.groupName = new RegExp(escapeRegex(search), "i");

    const groups = await Conversation.find(query)
        .select("groupName groupIcon isOfficial members admins createdBy createdAt")
        .sort({ isOfficial: -1, createdAt: -1 })
        .limit(100)
        .populate("admins", "username fullName")
        .populate("createdBy", "username fullName")
        .lean();

    res.status(200).json(
        new ApiResponse(
            200,
            groups.map(g => ({
                id: String(g._id),
                name: g.groupName,
                icon: g.groupIcon || "",
                isOfficial: Boolean(g.isOfficial),
                memberCount: g.members.length,
                // এরা শুধু এই গ্রুপের admin, platform admin নয়
                groupAdmins: (g.admins || []).map(a => ({
                    id: String(a._id),
                    username: a.username,
                    fullName: a.fullName
                })),
                createdBy: g.createdBy
                    ? { username: g.createdBy.username, fullName: g.createdBy.fullName }
                    : null,
                createdAt: g.createdAt
            }))
        )
    );
});

// DELETE /api/v1/admin/groups/:id — আপত্তিকর গ্রুপ মুছে ফেলা (অফিশিয়াল Sync গ্রুপ কেউ মুছতে পারবে না, Super Admin-ও না)
export const deleteGroupByAdmin = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "group id");
    const existing = await Conversation.findOne({
        _id: id,
        type: "group"
    })
        .select("isOfficial")
        .lean();
    if (!existing) throw new ApiError(404, "Group not found");
    if (existing.isOfficial) {
        throw new ApiError(403, "The official Sync group cannot be deleted");
    }

    const conv = await Conversation.findOneAndDelete({
        _id: id,
        type: "group",
        isOfficial: { $ne: true }
    }).lean();
    if (!conv) throw new ApiError(404, "Group not found");

    // গ্রুপের সব মিডিয়া মেসেজ ও গ্রুপ আইকন Cloudinary থেকেও মোছা
    const groupMedia = await Message.find({ conversationId: id, "media.url": { $exists: true } })
        .select("media.url")
        .lean();
    await Message.deleteMany({ conversationId: id });
    cleanupInBackground([conv.groupIcon, ...groupMedia.map(m => m.media?.url)]);
    emitToUsers(req.app.get("io"), conv.members || [], "conversation:removed", {
        conversationId: id
    });

    res.status(200).json(new ApiResponse(200, { deletedId: id }, "Group deleted"));
});

// POST /api/v1/admin/broadcast   body: { title, body, tag? } — অফিশিয়াল Sync অ্যাকাউন্ট থেকে সব ইউজারকে ব্রডকাস্ট কার্ড
export const broadcastFromSync = asyncHandler(async (req, res) => {
    const title = String(req.body?.title || "").trim();
    const body = String(req.body?.body || "").trim();
    const tag = String(req.body?.tag || "Announcement").trim();
    if (!title || !body) {
        throw new ApiError(400, "Broadcast title and message are required");
    }
    const io = req.app.get("io");
    const result = await sendOfficialBroadcast({ title, body, tag }, io);

    // ঐচ্ছিক: একই কার্ড অফিশিয়াল Sync গ্রুপেও পোস্ট করা
    let groupPosted = false;
    if (req.body?.alsoPostToGroup) {
        try {
            const g = await sendOfficialGroupPost({ title, body, tag }, io);
            groupPosted = Boolean(g.posted);
        } catch (err) {
            console.error("[Broadcast Group Post]", err?.message || err);
        }
    }
    res.status(201).json(
        new ApiResponse(
            201,
            { ...result, groupPosted },
            `Official Sync broadcast sent to ${result.deliveredCount} users`
        )
    );
});

// ---------- Android অ্যাপ ভার্সন: কে কোন build-এ, latest থেকে কত পিছনে, আর টার্গেটেড আপডেট মেসেজ ----------

const APP_VERSION_NOTIFY_MAX = 5000;

// GitHub-এ পৌঁছানো না গেলেও (ক্যাশ ফাঁকা) panel যেন ভেঙে না যায়
const safeLatestRelease = async () => {
    try {
        return await getLatestRelease();
    } catch {
        return null;
    }
};

const appUserBase = { isOfficial: { $ne: true }, isBlocked: { $ne: true } };

// যাদের ফোনে Android অ্যাপ আছে (FCM push token রেজিস্টার্ড) কিন্তু এখনো build নম্বর রেকর্ড হয়নি, তারা সম্ভবত পুরনো ভার্সনে
// (আপডেটের পর অ্যাপ খুললেই নম্বর রেকর্ড হবে)। ওয়েব-অনলি ইউজারের FCM token নেই।
const fcmAppUserIds = () => PushSubscription.distinct("user", { provider: "fcm" });

// latest build অনুযায়ী ফিল্টার: outdated | current | appUnknown | webOnly | all
const appVersionFilter = (filter, latestBuild, fcmIds) => {
    if (filter === "appUnknown") return { androidBuild: null, _id: { $in: fcmIds } };
    if (filter === "webOnly") return { androidBuild: null, _id: { $nin: fcmIds } };
    if (!latestBuild) return filter === "all" ? {} : { _id: { $in: [] } };
    if (filter === "outdated") return { androidBuild: { $lt: latestBuild } };
    if (filter === "current") return { androidBuild: { $gte: latestBuild } };
    return {};
};

// GET /api/v1/admin/app-versions?filter=outdated|current|appUnknown|webOnly|all&search=&page=1&limit=20
export const listAppVersions = asyncHandler(async (req, res) => {
    const filter = ["outdated", "current", "appUnknown", "webOnly", "all"].includes(
        String(req.query.filter)
    )
        ? String(req.query.filter)
        : "all";
    const search = String(req.query.search ?? "").trim().slice(0, 50);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);

    const latest = await safeLatestRelease();
    const latestBuild = latest?.build || 0;

    const fcmIds = await fcmAppUserIds();
    const query = { ...appUserBase, ...appVersionFilter(filter, latestBuild, fcmIds) };
    if (search) {
        const rx = new RegExp(escapeRegex(search), "i");
        query.$or = [{ username: rx }, { fullName: rx }];
    }

    const sort =
        filter === "outdated"
            ? { androidBuild: 1, androidSeenAt: -1 }
            : { androidSeenAt: -1, createdAt: -1 }; // রেকর্ড হওয়া ইউজাররা আগে (null সবার শেষে), সদ্য অ্যাপ খোলা আগে

    const [users, total, totalUsers, unknown, appUnknown, outdated, current, spread] =
        await Promise.all([
            User.find(query)
                .select("username fullName avatar androidBuild androidSeenAt lastSeen")
                .sort(sort)
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            User.countDocuments(query),
            User.countDocuments(appUserBase),
            User.countDocuments({ ...appUserBase, androidBuild: null }),
            User.countDocuments({ ...appUserBase, androidBuild: null, _id: { $in: fcmIds } }),
            latestBuild
                ? User.countDocuments({ ...appUserBase, androidBuild: { $lt: latestBuild } })
                : 0,
            latestBuild
                ? User.countDocuments({ ...appUserBase, androidBuild: { $gte: latestBuild } })
                : 0,
            User.aggregate([
                { $match: { ...appUserBase, androidBuild: { $ne: null } } },
                { $group: { _id: "$androidBuild", count: { $sum: 1 } } },
                { $sort: { _id: -1 } },
                { $limit: 15 }
            ])
        ]);

    const fcmSet = new Set(fcmIds.map(String));
    res.status(200).json(
        new ApiResponse(200, {
            latest: latest
                ? {
                      build: latest.build,
                      version: latest.version,
                      publishedAt: latest.publishedAt || null,
                      downloadUrl: latest.downloadUrl || ""
                  }
                : null,
            summary: {
                totalUsers,
                onApp: totalUsers - unknown,
                current,
                outdated,
                appUnknown,
                webOnly: unknown - appUnknown
            },
            spread: spread.map(r => ({
                build: r._id,
                version: r._id ? `1.0.${r._id}` : "1.0 (old)",
                count: r.count,
                behind: buildsBehind(r._id, latestBuild)
            })),
            users: users.map(u => {
                const known = u.androidBuild !== null && u.androidBuild !== undefined;
                const behind = buildsBehind(u.androidBuild, latestBuild);
                const hasApp = fcmSet.has(String(u._id));
                return {
                    _id: u._id,
                    username: u.username,
                    fullName: u.fullName,
                    avatar: u.avatar,
                    online: isUserOnline(u._id),
                    lastSeen: u.lastSeen || null,
                    build: known ? u.androidBuild : null,
                    version: known
                        ? u.androidBuild
                            ? `1.0.${u.androidBuild}`
                            : "1.0 (old)"
                        : null,
                    behind,
                    status: !known
                        ? hasApp
                            ? "appUnknown"
                            : "webOnly"
                        : behind > 0
                          ? "outdated"
                          : "current",
                    appSeenAt: u.androidSeenAt || null
                };
            }),
            total,
            page,
            pages: Math.max(Math.ceil(total / limit), 1)
        })
    );
});

// POST /api/v1/admin/app-versions/notify
// body: { userIds?: string[], target?: "outdated" | "appUnknown", title?, body? }
// অফিশিয়াল "Sync" অ্যাকাউন্ট থেকে শুধু বাছাই করা ইউজারদের personal chat-এ (গ্রুপে নয়) আপডেট মেসেজ + push।
export const notifyUsersToUpdate = asyncHandler(async (req, res) => {
    const latest = await safeLatestRelease();

    let ids = [];
    if (Array.isArray(req.body?.userIds) && req.body.userIds.length > 0) {
        ids = [...new Set(req.body.userIds.map(String))];
        if (ids.length > APP_VERSION_NOTIFY_MAX || !ids.every(isObjectId)) {
            throw new ApiError(400, "Invalid user list");
        }
    } else if (req.body?.target === "appUnknown") {
        const fcmIds = await fcmAppUserIds();
        const rows = await User.find(
            { ...appUserBase, androidBuild: null, _id: { $in: fcmIds } },
            { _id: 1 }
        )
            .limit(APP_VERSION_NOTIFY_MAX)
            .lean();
        ids = rows.map(r => String(r._id));
    } else if (req.body?.target === "outdated") {
        if (!latest?.build) {
            throw new ApiError(502, "Could not find the latest version right now");
        }
        const rows = await User.find(
            { ...appUserBase, androidBuild: { $lt: latest.build } },
            { _id: 1 }
        )
            .limit(APP_VERSION_NOTIFY_MAX)
            .lean();
        ids = rows.map(r => String(r._id));
    }
    if (ids.length === 0) {
        throw new ApiError(400, "Select at least one user to message");
    }

    // শুধু যাদের সত্যিই আপডেট লাগে: latest-এর চেয়ে পুরনো build, বা অ্যাপ আছে কিন্তু build অজানা।
    // up-to-date বা web-only ইউজার বাদ যায় (UI আটকালেও সার্ভারে আবার যাচাই, যাতে ভুল ইউজারে মেসেজ না যায়)।
    const fcmIds = await fcmAppUserIds();
    const needsUpdate = [{ androidBuild: null, _id: { $in: fcmIds } }];
    if (latest?.build) needsUpdate.push({ androidBuild: { $lt: latest.build } });
    const eligibleRows = await User.find(
        { ...appUserBase, _id: { $in: ids }, $or: needsUpdate },
        { _id: 1 }
    ).lean();
    const requested = ids.length;
    ids = eligibleRows.map(r => String(r._id));
    if (ids.length === 0) {
        throw new ApiError(
            400,
            "The selected users are already up to date (or don't use the Android app), so no message was sent"
        );
    }

    const changes = (latest?.changes || []).slice(0, 3).map(c => `• ${c}`);
    const title =
        String(req.body?.title || "").trim() ||
        (latest ? `Sync ${latest.version} is available` : "A new Sync update is available");
    const body =
        String(req.body?.body || "").trim() ||
        [
            "A newer version of the Sync Android app is ready. Updating gives you the latest fixes and features.",
            changes.length ? `\nWhat's new:\n${changes.join("\n")}` : "",
            latest?.downloadUrl ? `\nDownload: ${latest.downloadUrl}` : "",
            "\nIt installs over your current app, so you won't lose anything."
        ]
            .filter(Boolean)
            .join("\n");

    const result = await sendOfficialBroadcast(
        { title, body, tag: "Update", userIds: ids },
        req.app.get("io")
    );

    res.status(201).json(
        new ApiResponse(
            201,
            { ...result, requested, skipped: requested - ids.length },
            `Update message sent to ${result.deliveredCount} user${result.deliveredCount === 1 ? "" : "s"}` +
                (requested > ids.length
                    ? ` (${requested - ids.length} skipped: no update needed)`
                    : "")
        )
    );
});
