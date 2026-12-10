import { Conversation } from "../models/conversation.model.js";
import { Message } from "../models/message.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertObjectId, idOf } from "../utils/helpers.js";
import { isValidCloudinaryUrl } from "../utils/cloudinary.js";
import {
    POPULATE_MEMBERS,
    serializeConversation,
    joinConversationRoom,
    leaveConversationRoom,
    emitToUsers
} from "../services/conversation.service.js";
import { markSeen } from "../services/message.service.js";
import { cleanupInBackground } from "../services/cloudinaryCleanup.service.js";

const MAX_GROUP_MEMBERS = 256;

const send = (res, status, data, message) =>
    res.status(status).json(new ApiResponse(status, data, message));

// Look up chat; return "not found" if not a member (prevents probing whether another chat ID exists)
export const loadMemberConversation = async (idParam, userId) => {
    const id = assertObjectId(idParam, "conversation id");
    const conv = await Conversation.findById(id);
    if (!conv || !conv.isMember(userId)) {
        throw new ApiError(404, "Conversation not found");
    }
    return conv;
};

const requireGroupAdmin = (conv, userId) => {
    if (conv.type !== "group") {
        throw new ApiError(400, "This action is only for groups");
    }
    if (!conv.isGroupAdmin(userId)) {
        throw new ApiError(403, "Only group admins can do this");
    }
};

const checkIcon = icon => {
    if (icon && !isValidCloudinaryUrl(icon)) {
        throw new ApiError(400, "Group icon must be an uploaded image");
    }
};

// GET /api/v1/chats   — my chat list (newest messages first)
// A newly started direct chat is not shown in the other party's list until a message is sent
export const listConversations = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 200);

    const convs = await Conversation.find({
        members: me,
        $or: [
            { type: "group" },
            { "lastMessage.messageId": { $exists: true } },
            { createdBy: me }
        ]
    })
        .sort({ updatedAt: -1 })
        .limit(limit)
        .populate(POPULATE_MEMBERS);

    // Once OTP messages expire after 24 hours via MongoDB TTL, empty oneWay business chats automatically drop from the list
    const oneWayIds = convs.filter(c => c.oneWay).map(c => c._id);
    let visibleConvs = convs;
    if (oneWayIds.length > 0) {
        const nonEmptyIds = new Set(
            (
                await Message.distinct("conversationId", {
                    conversationId: { $in: oneWayIds },
                    deletedForEveryone: { $ne: true }
                })
            ).map(String)
        );
        const emptyOneWayIds = oneWayIds.filter(id => !nonEmptyIds.has(String(id)));
        if (emptyOneWayIds.length > 0) {
            visibleConvs = convs.filter(c => !c.oneWay || nonEmptyIds.has(String(c._id)));
            Conversation.updateMany(
                { _id: { $in: emptyOneWayIds } },
                { $unset: { lastMessage: 1 } }
            ).catch(() => {});
        }
    }

    send(
        res,
        200,
        visibleConvs.map(c => serializeConversation(c, me))
    );
});

// POST /api/v1/chats   body: { partnerId }  — start a direct chat (returns existing one if already present)
export const getOrCreateDirect = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const io = req.app.get("io");
    const { partnerId } = req.body;

    if (partnerId === me) {
        throw new ApiError(400, "You cannot start a chat with yourself");
    }
    const partner = await User.findById(partnerId)
        .select("blockedUser isBlocked")
        .lean();
    if (!partner || partner.isBlocked) {
        throw new ApiError(404, "User not found");
    }
    const iBlocked = req.user.blockedUser.some(b => String(b) === partnerId);
    const theyBlocked = partner.blockedUser?.some(b => String(b) === me);
    if (iBlocked || theyBlocked) {
        // Do not disclose who blocked whom
        throw new ApiError(403, "You can't message this user");
    }

    const pairKey = [me, partnerId].sort().join("_");
    let conv = await Conversation.findOne({ pairKey });
    let created = false;
    if (!conv) {
        try {
            conv = await Conversation.create({
                type: "direct",
                members: [me, partnerId],
                createdBy: me
            });
            created = true;
        } catch (err) {
            // If both users initiate at the exact same moment, the pairKey unique index blocks one
            if (err?.code !== 11000) throw err;
            conv = await Conversation.findOne({ pairKey });
        }
    }
    if (created) joinConversationRoom(io, [me, partnerId], conv._id);

    await conv.populate(POPULATE_MEMBERS);
    send(res, created ? 201 : 200, serializeConversation(conv, me));
});

// POST /api/v1/chats/group
export const createGroup = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const io = req.app.get("io");
    const { groupName, groupDescription, groupIcon, memberIds } = req.body;
    checkIcon(groupIcon);

    const others = [...new Set(memberIds)].filter(id => id !== me);
    if (others.length === 0) {
        throw new ApiError(400, "Add at least one more member");
    }
    if (others.length + 1 > MAX_GROUP_MEMBERS) {
        throw new ApiError(400, "Too many members");
    }
    const found = await User.countDocuments({
        _id: { $in: others },
        isBlocked: false,
        isOfficial: { $ne: true }
    });
    if (found !== others.length) {
        throw new ApiError(400, "Some users were not found");
    }

    const conv = await Conversation.create({
        type: "group",
        groupName,
        groupDescription,
        groupIcon,
        members: [me, ...others],
        admins: [me],
        createdBy: me
    });
    await conv.populate(POPULATE_MEMBERS);

    const everyone = [me, ...others];
    joinConversationRoom(io, everyone, conv._id);
    emitToUsers(
        io,
        everyone.filter(id => id !== me),
        "conversation:new",
        { conversation: serializeConversation(conv) }
    );
    send(res, 201, serializeConversation(conv, me), "Group created");
});

// GET /api/v1/chats/:id
export const getConversation = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const conv = await loadMemberConversation(req.params.id, me);
    await conv.populate(POPULATE_MEMBERS);
    send(res, 200, serializeConversation(conv, me));
});

// PATCH /api/v1/chats/:id   (group admin only)
export const updateGroup = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const io = req.app.get("io");
    const conv = await loadMemberConversation(req.params.id, me);
    requireGroupAdmin(conv, me);

    const { groupName, groupDescription, groupIcon, onlyAdminCanMessage } =
        req.body;
    if (conv.isOfficial) {
        if (
            (groupName !== undefined && groupName !== conv.groupName) ||
            (groupIcon !== undefined && groupIcon !== conv.groupIcon)
        ) {
            throw new ApiError(
                403,
                "Official Sync group name and logo cannot be changed"
            );
        }
    }
    if (!conv.isOfficial && groupIcon !== undefined) checkIcon(groupIcon);

    if (!conv.isOfficial && groupName !== undefined) conv.groupName = groupName;
    if (groupDescription !== undefined) conv.groupDescription = groupDescription;
    const oldGroupIcon = conv.groupIcon;
    if (!conv.isOfficial && groupIcon !== undefined) conv.groupIcon = groupIcon;
    if (onlyAdminCanMessage !== undefined) {
        conv.onlyAdminCanMessage = onlyAdminCanMessage;
    }
    await conv.save();
    if (oldGroupIcon && oldGroupIcon !== conv.groupIcon) cleanupInBackground([oldGroupIcon]);
    await conv.populate(POPULATE_MEMBERS);

    emitToUsers(io, conv.members.map(idOf), "conversation:updated", {
        conversation: serializeConversation(conv)
    });
    send(res, 200, serializeConversation(conv, me), "Group updated");
});

// PATCH /api/v1/chats/:id/members   body: { action, targetUserId }  (group admin only)
// action: add | remove | make_admin | remove_admin
export const updateMembers = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const io = req.app.get("io");
    const conv = await loadMemberConversation(req.params.id, me);
    requireGroupAdmin(conv, me);
    if (conv.isOfficial) {
        throw new ApiError(
            403,
            "Members and admins of the official Sync group are managed automatically"
        );
    }

    const { action } = req.body;
    const target = String(req.body.targetUserId);
    const targetIsMember = conv.isMember(target);

    if (action === "add") {
        if (targetIsMember) throw new ApiError(409, "Already a member");
        if (conv.members.length >= MAX_GROUP_MEMBERS) {
            throw new ApiError(400, "Group is full");
        }
        if (!(await User.exists({ _id: target, isBlocked: false }))) {
            throw new ApiError(404, "User not found");
        }
        conv.members.push(target);
    } else {
        if (!targetIsMember) {
            throw new ApiError(404, "User is not a member of this group");
        }
        if (action === "remove") {
            if (target === me) {
                throw new ApiError(
                    400,
                    "Use the leave endpoint to leave the group"
                );
            }
            if (conv.members.length <= 2) {
                throw new ApiError(400, "A group must have at least 2 members");
            }
            conv.members = conv.members.filter(m => idOf(m) !== target);
            conv.admins = conv.admins.filter(a => idOf(a) !== target);
            conv.unread.delete(target);
        } else if (action === "make_admin") {
            if (conv.isGroupAdmin(target)) {
                throw new ApiError(409, "Already an admin");
            }
            conv.admins.push(target);
        } else if (action === "remove_admin") {
            if (!conv.isGroupAdmin(target)) {
                throw new ApiError(409, "User is not an admin");
            }
            if (conv.admins.length <= 1) {
                throw new ApiError(400, "A group needs at least one admin");
            }
            conv.admins = conv.admins.filter(a => idOf(a) !== target);
        }
    }

    await conv.save();
    await conv.populate(POPULATE_MEMBERS);

    const shared = serializeConversation(conv);
    const memberIds = conv.members.map(idOf);

    if (action === "add") {
        joinConversationRoom(io, [target], conv._id);
        emitToUsers(io, [target], "conversation:new", { conversation: shared });
        emitToUsers(
            io,
            memberIds.filter(id => id !== target),
            "conversation:updated",
            { conversation: shared }
        );
    } else if (action === "remove") {
        leaveConversationRoom(io, [target], conv._id);
        emitToUsers(io, [target], "conversation:removed", {
            conversationId: conv._id
        });
        emitToUsers(io, memberIds, "conversation:updated", {
            conversation: shared
        });
    } else {
        emitToUsers(io, memberIds, "conversation:updated", {
            conversation: shared
        });
    }
    send(res, 200, serializeConversation(conv, me), "Members updated");
});

// POST /api/v1/chats/:id/leave   — leave group
// If the last member leaves, delete the group and its messages; if the last admin leaves, promote the oldest member to admin
export const leaveGroup = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const io = req.app.get("io");
    const conv = await loadMemberConversation(req.params.id, me);
    if (conv.type !== "group") {
        throw new ApiError(400, "You can only leave a group");
    }
    if (conv.isOfficial) {
        throw new ApiError(403, "You cannot leave the official Sync group");
    }

    const conversationId = conv._id;
    conv.members = conv.members.filter(m => idOf(m) !== me);
    conv.admins = conv.admins.filter(a => idOf(a) !== me);
    conv.unread.delete(me);

    leaveConversationRoom(io, [me], conversationId);
    emitToUsers(io, [me], "conversation:removed", { conversationId });

    if (conv.members.length === 0) {
        const groupMedia = await Message.find({
            conversationId,
            "media.url": { $exists: true }
        })
            .select("media.url")
            .lean();
        await Message.deleteMany({ conversationId });
        await Conversation.deleteOne({ _id: conversationId });
        cleanupInBackground([conv.groupIcon, ...groupMedia.map(m => m.media?.url)]);
        return send(res, 200, null, "Left the group");
    }
    if (conv.admins.length === 0) conv.admins = [conv.members[0]];

    // Skip validation because dropping to 1 member would violate the model's "at least 2 members" rule
    await conv.save({ validateBeforeSave: false });
    await conv.populate(POPULATE_MEMBERS);
    emitToUsers(io, conv.members.map(idOf), "conversation:updated", {
        conversation: serializeConversation(conv)
    });
    send(res, 200, null, "Left the group");
});

// POST /api/v1/chats/:id/preferences   body: { pinned?, muted? } — pin or mute a chat for yourself
export const updateConversationPreferences = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const conv = await loadMemberConversation(req.params.id, me);
    const { pinned, muted } = req.body || {};

    const add = {};
    const pull = {};
    if (typeof pinned === "boolean") {
        if (pinned) add.pinnedBy = req.user._id;
        else pull.pinnedBy = req.user._id;
    }
    if (typeof muted === "boolean") {
        if (muted) add.mutedBy = req.user._id;
        else pull.mutedBy = req.user._id;
    }

    const update = {};
    if (Object.keys(add).length) update.$addToSet = add;
    if (Object.keys(pull).length) update.$pull = pull;

    if (Object.keys(update).length) {
        await Conversation.updateOne({ _id: conv._id }, update, {
            timestamps: false
        });
    }

    const fresh = await Conversation.findById(conv._id).populate(
        POPULATE_MEMBERS
    );
    send(res, 200, serializeConversation(fresh, me), "Preferences updated");
});

// POST /api/v1/chats/:id/pin-message   body: { messageId: id | null } — pin/unpin a message at the top of the chat
export const pinConversationMessage = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const io = req.app.get("io");
    const conv = await loadMemberConversation(req.params.id, me);
    if (conv.type === "group" && conv.onlyAdminCanMessage && !conv.isGroupAdmin(me)) {
        throw new ApiError(403, "Only group admins can pin messages in this group");
    }

    const { messageId } = req.body || {};
    if (!messageId) {
        await Conversation.updateOne(
            { _id: conv._id },
            { $unset: { pinnedMessage: "" } },
            { timestamps: false }
        );
    } else {
        const msgId = assertObjectId(messageId, "message id");
        const msg = await Message.findOne({
            _id: msgId,
            conversationId: conv._id,
            deletedForEveryone: { $ne: true }
        })
            .populate("sender", "fullName username")
            .lean();
        if (!msg) throw new ApiError(404, "Message not found");

        const previewText =
            msg.type === "poll"
                ? `📊 ${msg.poll?.question || "Poll"}`
                : msg.text ||
                  (msg.type === "file"
                      ? `📎 ${msg.media?.fileName || "Document"}`
                      : msg.type === "location"
                        ? `📍 ${msg.location?.address || "Location"}`
                        : msg.type === "contact"
                          ? `👤 ${msg.contact?.name || "Contact"}`
                          : `[${String(msg.type || "media").toUpperCase()}]`);

        await Conversation.updateOne(
            { _id: conv._id },
            {
                $set: {
                    pinnedMessage: {
                        messageId: msg._id,
                        text: String(previewText).slice(0, 140),
                        type: msg.type,
                        senderName:
                            msg.sender?.fullName ||
                            msg.sender?.username ||
                            "Member",
                        pinnedBy: req.user._id,
                        pinnedAt: new Date()
                    }
                }
            },
            { timestamps: false }
        );
    }

    const fresh = await Conversation.findById(conv._id).populate(
        POPULATE_MEMBERS
    );
    emitToUsers(io, conv.members.map(idOf), "conversation:updated", {
        conversation: serializeConversation(fresh)
    });
    send(
        res,
        200,
        serializeConversation(fresh, me),
        messageId ? "Message pinned" : "Message unpinned"
    );
});

// POST /api/v1/chats/:id/read   body: { upToMessageId? }  — REST fallback for Socket's message:seen
export const markConversationRead = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const conv = await loadMemberConversation(req.params.id, me);
    await markSeen(
        req.app.get("io"),
        me,
        conv._id,
        req.body?.upToMessageId || null
    );
    send(res, 200, null, "Marked as read");
});
