import { randomBytes } from "node:crypto";
import { User } from "../models/user.model.js";
import { Conversation } from "../models/conversation.model.js";
import { Message } from "../models/message.model.js";
import { Notification } from "../models/notification.model.js";
import {
    POPULATE_MEMBERS,
    serializeConversation,
    emitToUsers,
    joinConversationRoom,
    getTotalUnread
} from "./conversation.service.js";
import { sendPushToUser } from "./push.service.js";
import { idOf } from "../utils/helpers.js";

/*
 * Official Sync components:
 *  1. A system account named "Sync" (verified, cannot log in) — sends personal welcome messages to new users
 *  2. An official group named "Sync" — all users are auto-enrolled; admins and superAdmins are group admins; cannot be deleted
 */

export const SYNC_GROUP_KEY = "sync-official-group";
export const SYNC_LOGO = "/logo-mark.webp";
const SYNC_FULL_NAME = "Sync";
const SYNC_USERNAME_CANDIDATES = ["sync", "sync.official", "sync_official"];
const SYNC_GROUP_DESCRIPTION =
    "Official Sync community. News, updates and tips from the Sync team.";

const ADMIN_ROLES = ["admin", "superAdmin"];
const CHUNK = 500;

let syncUserId = null;
let syncGroupId = null;

// ---------- Sync System Account ----------

export const getSyncUser = async () => {
    if (syncUserId) {
        const cached = await User.findById(syncUserId);
        if (cached) return cached;
        syncUserId = null;
    }

    let user = await User.findOne({ isOfficial: true });
    if (!user) {
        // If someone already took the "sync" username, try the fallback names
        // The pre("save") hook hashes the password automatically, and login separately blocks isOfficial
        const randomPassword = randomBytes(32).toString("hex");
        for (const username of SYNC_USERNAME_CANDIDATES) {
            try {
                user = await User.create({
                    username,
                    fullName: SYNC_FULL_NAME,
                    email: "official@sync.invalid",
                    phoneNumber: "+0000000000",
                    password: randomPassword,
                    avatar: SYNC_LOGO,
                    about: "Official Sync account",
                    isOfficial: true
                });
                break;
            } catch (err) {
                if (err?.code !== 11000) throw err;
                // If another instance created it concurrently, reuse that one
                user = await User.findOne({ isOfficial: true });
                if (user) break;
            }
        }
        if (!user) throw new Error("Could not create the Sync official account");
    }

    // Self-heal if fields were inadvertently modified
    if (user.avatar !== SYNC_LOGO || user.isBlocked || user.fullName !== SYNC_FULL_NAME) {
        await User.updateOne(
            { _id: user._id },
            { $set: { avatar: SYNC_LOGO, isBlocked: false, fullName: SYNC_FULL_NAME } }
        );
        user.avatar = SYNC_LOGO;
        user.isBlocked = false;
        user.fullName = SYNC_FULL_NAME;
    }
    syncUserId = String(user._id);
    return user;
};

// ---------- Official Group ----------

export const getSyncGroup = async () => {
    if (syncGroupId) {
        const cached = await Conversation.findById(syncGroupId);
        if (cached) return cached;
        syncGroupId = null;
    }
    const sync = await getSyncUser();
    // Model validation does not run on upsert, allowing group creation even with empty members
    const conv = await Conversation.findOneAndUpdate(
        { systemKey: SYNC_GROUP_KEY },
        {
            $setOnInsert: {
                type: "group",
                isOfficial: true,
                groupName: "Sync",
                groupIcon: SYNC_LOGO,
                groupDescription: SYNC_GROUP_DESCRIPTION,
                createdBy: sync._id,
                members: [],
                admins: []
            }
        },
        { upsert: true, returnDocument: "after" }
    );
    syncGroupId = String(conv._id);
    return conv;
};

const chunks = (list, size = CHUNK) => {
    const out = [];
    for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
};

const currentAdminIds = async () =>
    (
        await User.find(
            {
                role: { $in: ADMIN_ROLES },
                isBlocked: { $ne: true },
                isOfficial: { $ne: true }
            },
            { _id: 1 }
        ).lean()
    ).map(u => String(u._id));

// On server startup: add all existing users to the group, remove deleted users, sync admin list, and send a one-time welcome message to remaining users
export const ensureOfficialSync = async () => {
    const [sync, group] = await Promise.all([getSyncUser(), getSyncGroup()]);
    const users = await User.find(
        { isOfficial: { $ne: true }, accountType: { $ne: "sender" } },
        { _id: 1, fullName: 1 }
    ).lean();
    const userIds = users.map(u => String(u._id));
    const userSet = new Set(userIds);

    // Remove accounts that no longer exist
    const stale = (group.members || []).map(idOf).filter(id => !userSet.has(id));
    if (stale.length > 0) {
        await Conversation.updateOne(
            { _id: group._id },
            { $pull: { members: { $in: stale }, admins: { $in: stale } } },
            { timestamps: false }
        );
    }

    for (const part of chunks(userIds)) {
        await Conversation.updateOne(
            { _id: group._id },
            { $addToSet: { members: { $each: part } } },
            { timestamps: false }
        );
    }

    const admins = await currentAdminIds();
    await Conversation.updateOne(
        { _id: group._id },
        {
            $set: {
                admins,
                isOfficial: true,
                groupName: "Sync",
                groupIcon: SYNC_LOGO
            }
        },
        { timestamps: false }
    );

    // Send a one-time welcome message to previously registered users who haven't received it yet (idempotent)
    const sentRows = await Message.find(
        { sender: sync._id, clientMsgId: { $regex: /^welcome:/ } },
        { clientMsgId: 1 }
    ).lean();
    const welcomed = new Set(sentRows.map(r => r.clientMsgId));
    const pendingWelcome = users.filter(
        u => !welcomed.has(`welcome:${String(u._id)}`)
    );

    let welcomedNow = 0;
    for (const batch of chunks(pendingWelcome, 20)) {
        const results = await Promise.allSettled(
            batch.map(u => sendWelcomeMessage(u))
        );
        for (const r of results) {
            if (r.status === "fulfilled") welcomedNow += 1;
            else console.error("[Sync Welcome]", r.reason?.message || r.reason);
        }
    }

    console.log(
        `[Sync Group] ready: ${userIds.length} members, ${admins.length} admins${
            welcomedNow > 0 ? `, welcomed ${welcomedNow} existing users` : ""
        }`
    );
};

// Auto-add new accounts to the group (and as group admin if they have an admin role)
export const addUserToSyncGroup = async (user, io) => {
    const group = await getSyncGroup();
    const update = { $addToSet: { members: user._id } };
    if (ADMIN_ROLES.includes(user.role) && !user.isBlocked) {
        update.$addToSet.admins = user._id;
    }
    await Conversation.updateOne({ _id: group._id }, update, {
        timestamps: false
    });
    if (io) joinConversationRoom(io, [user._id], group._id);
};

export const removeUserFromSyncGroup = async userId => {
    const group = await getSyncGroup();
    await Conversation.updateOne(
        { _id: group._id },
        {
            $pull: { members: userId, admins: userId },
            $unset: { [`unread.${userId}`]: "" }
        },
        { timestamps: false }
    );
};

// Re-sync the group's admin list whenever a user's role changes (promoted/demoted)
export const refreshSyncGroupAdmins = async (io, notifyUserIds = []) => {
    const group = await getSyncGroup();
    const admins = await currentAdminIds();
    await Conversation.updateOne(
        { _id: group._id },
        { $set: { admins } },
        { timestamps: false }
    );
    if (io && notifyUserIds.length > 0) {
        const fresh = await Conversation.findById(group._id).populate(
            POPULATE_MEMBERS
        );
        emitToUsers(io, notifyUserIds, "conversation:updated", {
            conversation: serializeConversation(fresh)
        });
    }
};

// ---------- Welcome Message ----------

const firstName = fullName =>
    String(fullName || "")
        .trim()
        .split(/\s+/)[0] || "there";

export const buildWelcomeText = fullName =>
    [
        `Hello ${firstName(fullName)} 👋`,
        "",
        "Welcome to Sync — we're so happy you're here! 💚",
        "",
        "Here's what you can do:",
        "💬 Chat in real time, one-to-one or in groups",
        "📸 Share photos, videos, voice notes & files",
        "✨ Post stories that disappear after 24 hours",
        "🔔 Get notified the moment someone writes to you",
        "",
        "Say hi in the Sync group and make yourself at home.",
        "— Team Sync"
    ].join("\n");

// Personal (direct) welcome message from "Sync" to a new user. Sent only once (idempotent via clientMsgId)
export const sendWelcomeMessage = async (user, io) => {
    const sync = await getSyncUser();
    const userId = String(user._id);

    const pairKey = [String(sync._id), userId].sort().join("_");
    let conv = await Conversation.findOne({ pairKey });
    if (!conv) {
        try {
            conv = await Conversation.create({
                type: "direct",
                members: [sync._id, user._id],
                createdBy: sync._id
            });
        } catch (err) {
            if (err?.code !== 11000) throw err;
            conv = await Conversation.findOne({ pairKey });
        }
    }

    const clientMsgId = `welcome:${userId}`;
    if (await Message.exists({ sender: sync._id, clientMsgId })) return;

    let msg;
    try {
        msg = await Message.create({
            conversationId: conv._id,
            sender: sync._id,
            clientMsgId,
            type: "text",
            text: buildWelcomeText(user.fullName),
            card: { kind: "welcome", name: user.fullName },
            status: "sent"
        });
    } catch (err) {
        if (err?.code === 11000) return;
        throw err;
    }

    await Conversation.updateOne(
        { _id: conv._id },
        {
            $set: {
                lastMessage: {
                    messageId: msg._id,
                    text: `Hello ${firstName(user.fullName)} 👋 Welcome to Sync!`,
                    type: "text",
                    sender: sync._id,
                    createdAt: msg.createdAt
                }
            },
            $inc: { [`unread.${userId}`]: 1 }
        }
    );

    if (io) {
        joinConversationRoom(io, [user._id], conv._id);
        const fresh = await Conversation.findById(conv._id).populate(
            POPULATE_MEMBERS
        );
        emitToUsers(io, [user._id], "conversation:new", {
            conversation: serializeConversation(fresh, userId)
        });
    }

    // Also send Notification and Push for the welcome message
    const welcomePreview = `Hello ${firstName(user.fullName)} 👋 Welcome to Sync!`;
    const notifData = {
        conversationId: String(conv._id),
        messageId: String(msg._id),
        url: `/chats/${conv._id}`
    };
    await Notification.create({
        recipient: user._id,
        actor: sync._id,
        type: "message",
        title: "Sync",
        body: welcomePreview,
        data: notifData
    }).catch(err => console.error("[Welcome Notification]", err.message));

    const badgeCount = await getTotalUnread(userId).catch(() => 1);
    await sendPushToUser(userId, {
        type: "message",
        title: "Sync",
        body: welcomePreview,
        messageText: welcomePreview,
        senderName: "Sync",
        icon: "/icons/icon-192.png",
        tag: `conversation-${conv._id}`,
        data: notifData,
        badgeCount,
        chatUnread: 1
    }).catch(err => console.error("[Welcome Push]", err.message));
};

// Send a personal broadcast card to all users from the official Sync account via the admin panel
// When broadcastKey is provided (e.g., commit SHA), sending twice with the same key delivers only one card per user (idempotent)
export const sendOfficialBroadcast = async (
    { title, body, tag = "Announcement", broadcastKey = "", userIds = null },
    io
) => {
    const sync = await getSyncUser();
    const cleanTitle = String(title || "").trim().slice(0, 120);
    const cleanBody = String(body || "").trim().slice(0, 1500);
    const cleanTag = String(tag || "Announcement").trim().slice(0, 40) || "Announcement";
    const broadcastId = broadcastKey
        ? `broadcast:${broadcastKey}`
        : `broadcast:${Date.now()}:${randomBytes(4).toString("hex")}`;

    // If userIds is provided, send only to those users (targeted DM); otherwise send to everyone
    const recipientQuery = { isOfficial: { $ne: true }, isBlocked: { $ne: true } };
    if (Array.isArray(userIds)) recipientQuery._id = { $in: userIds };
    const users = await User.find(recipientQuery, { _id: 1 }).lean();

    const preview = `${cleanTitle} — ${cleanBody}`.slice(0, 140);
    let delivered = 0;

    for (const batch of chunks(users, 20)) {
        const results = await Promise.allSettled(
            batch.map(async u => {
                const userId = String(u._id);
                const pairKey = [String(sync._id), userId].sort().join("_");
                let conv = await Conversation.findOne({ pairKey });
                let isNewConv = false;
                if (!conv) {
                    try {
                        conv = await Conversation.create({
                            type: "direct",
                            members: [sync._id, u._id],
                            createdBy: sync._id
                        });
                        isNewConv = true;
                    } catch (err) {
                        if (err?.code !== 11000) throw err;
                        conv = await Conversation.findOne({ pairKey });
                    }
                }

                let msg = await Message.create({
                    conversationId: conv._id,
                    sender: sync._id,
                    clientMsgId: `${broadcastId}:${userId}`,
                    type: "text",
                    text: `${cleanTitle}

${cleanBody}`,
                    card: {
                        kind: "broadcast",
                        title: cleanTitle,
                        body: cleanBody,
                        tag: cleanTag
                    },
                    status: "sent"
                });
                msg = await msg.populate("sender", "username fullName avatar isOfficial");

                await Conversation.updateOne(
                    { _id: conv._id },
                    {
                        $set: {
                            lastMessage: {
                                messageId: msg._id,
                                text: preview.slice(0, 100),
                                type: "text",
                                sender: sync._id,
                                createdAt: msg.createdAt
                            }
                        },
                        $inc: { [`unread.${userId}`]: 1 }
                    }
                );

                if (io) {
                    if (isNewConv) {
                        joinConversationRoom(io, [u._id], conv._id);
                        const fresh = await Conversation.findById(conv._id).populate(
                            POPULATE_MEMBERS
                        );
                        emitToUsers(io, [u._id], "conversation:new", {
                            conversation: serializeConversation(fresh, userId)
                        });
                    }
                    emitToUsers(io, [u._id], "message:new", {
                        message: msg,
                        conversationId: conv._id
                    });
                }

                const notifData = {
                    conversationId: String(conv._id),
                    messageId: String(msg._id),
                    url: `/chats/${conv._id}`
                };
                await Notification.create({
                    recipient: u._id,
                    actor: sync._id,
                    type: "message",
                    title: `Sync · ${cleanTitle}`.slice(0, 120),
                    body: cleanBody.slice(0, 240),
                    data: notifData
                }).catch(() => {});

                const isMuted = (conv.mutedBy || []).some(
                    id => String(id) === userId
                );
                if (!isMuted) {
                    const badgeCount = await getTotalUnread(userId).catch(() => 1);
                    await sendPushToUser(userId, {
                        type: "message",
                        title: `Sync · ${cleanTitle}`.slice(0, 120),
                        body: cleanBody.slice(0, 160),
                        messageText: preview,
                        senderName: "Sync",
                        icon: "/icons/icon-192.png",
                        tag: `conversation-${conv._id}`,
                        data: notifData,
                        badgeCount,
                        chatUnread: 1
                    }).catch(() => {});
                }
            })
        );
        for (const r of results) {
            if (r.status === "fulfilled") delivered += 1;
        }
    }

    return { deliveredCount: delivered, totalUsers: users.length };
};

// Post the same broadcast card to the official "Sync" group (members see the card in the group).
// Push is already sent via DM, so skip separate push here (to avoid duplicate notifications for the same news).
export const sendOfficialGroupPost = async (
    { title, body, tag = "Announcement", broadcastKey = "" },
    io
) => {
    const [sync, group] = await Promise.all([getSyncUser(), getSyncGroup()]);
    const cleanTitle = String(title || "").trim().slice(0, 120);
    const cleanBody = String(body || "").trim().slice(0, 1500);
    const cleanTag = String(tag || "Announcement").trim().slice(0, 40) || "Announcement";
    const clientMsgId = broadcastKey
        ? `broadcast-group:${broadcastKey}`
        : `broadcast-group:${Date.now()}:${randomBytes(4).toString("hex")}`;

    const memberIds = (group.members || [])
        .map(idOf)
        .filter(id => id !== String(sync._id));
    if (memberIds.length === 0) return { posted: false, reason: "no-members" };

    let msg;
    try {
        msg = await Message.create({
            conversationId: group._id,
            sender: sync._id,
            clientMsgId,
            type: "text",
            text: `${cleanTitle}

${cleanBody}`,
            card: {
                kind: "broadcast",
                title: cleanTitle,
                body: cleanBody,
                tag: cleanTag
            },
            status: "sent"
        });
    } catch (err) {
        // A post with the same key already exists
        if (err?.code === 11000) return { posted: false, reason: "duplicate" };
        throw err;
    }
    msg = await msg.populate("sender", "username fullName avatar isOfficial");

    const inc = {};
    for (const id of memberIds) inc[`unread.${id}`] = 1;
    await Conversation.updateOne(
        { _id: group._id },
        {
            $set: {
                lastMessage: {
                    messageId: msg._id,
                    text: `${cleanTitle} — ${cleanBody}`.slice(0, 100),
                    type: "text",
                    sender: sync._id,
                    createdAt: msg.createdAt
                }
            },
            $inc: inc
        }
    );

    if (io) {
        emitToUsers(io, memberIds, "message:new", {
            message: msg,
            conversationId: group._id
        });
    }
    return { posted: true, memberCount: memberIds.length };
};

// Onboarding tasks for a new account: join group + welcome message (failure in one doesn't block the other or signup)
export const onboardNewUser = async (user, io) => {
    const results = await Promise.allSettled([
        addUserToSyncGroup(user, io),
        sendWelcomeMessage(user, io)
    ]);
    for (const r of results) {
        if (r.status === "rejected") {
            console.error("[Onboard]", r.reason?.message || r.reason);
        }
    }
};
