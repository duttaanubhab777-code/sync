import mongoose from "mongoose";
import { Conversation } from "../models/conversation.model.js";
import { PUBLIC_USER_FIELDS, idOf } from "../utils/helpers.js";
import { isUserOnline } from "../socket/store.js";

export const POPULATE_MEMBERS = { path: "members", select: PUBLIC_USER_FIELDS };

// When meId is provided, includes that user's unread count and (for direct chats) the partner.
// When meId is omitted, builds a shared payload for everyone (use this for socket broadcasts).
export const serializeConversation = (conv, meId) => {
    const o =
        typeof conv.toObject === "function"
            ? conv.toObject({ flattenMaps: true })
            : conv;

    const members = (o.members || []).map(m =>
        m && m._id ? { ...m, online: isUserOnline(m._id) } : m
    );

    const out = {
        _id: o._id,
        type: o.type,
        members,
        groupName: o.groupName || "",
        groupIcon: o.groupIcon || "",
        groupDescription: o.groupDescription || "",
        isOfficial: Boolean(o.isOfficial),
        oneWay: Boolean(o.oneWay),
        systemKey: o.systemKey || null,
        admins: (o.admins || []).map(String),
        createdBy: o.createdBy ? String(o.createdBy) : null,
        onlyAdminCanMessage: Boolean(o.onlyAdminCanMessage),
        pinnedMessage: o.pinnedMessage?.messageId ? o.pinnedMessage : null,
        lastMessage: o.lastMessage?.messageId ? o.lastMessage : null,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt
    };

    if (meId) {
        const meStr = String(meId);
        const unread =
            o.unread instanceof Map ? Object.fromEntries(o.unread) : o.unread;
        out.unread = Number(unread?.[meStr] || 0);
        out.isPinned = (o.pinnedBy || []).some(id => idOf(id) === meStr);
        out.isMuted = (o.mutedBy || []).some(id => idOf(id) === meStr);
        if (o.type === "direct") {
            out.partner =
                members.find(m => idOf(m) !== meStr) || null;
        }
    }
    return out;
};

// Emit event to all devices of the specified users
// (Calling io.to([]) with an empty list broadcasts to everyone, so return early)
export const emitToUsers = (io, userIds, event, payload) => {
    const rooms = [...new Set(userIds.map(id => `user:${idOf(id)}`))];
    if (rooms.length === 0) return;
    io.to(rooms).emit(event, payload);
};

// Join these users' active sockets into the conv room when entering a new chat (for typing/presence)
export const joinConversationRoom = (io, userIds, conversationId) => {
    const rooms = userIds.map(id => `user:${idOf(id)}`);
    if (rooms.length === 0) return;
    io.in(rooms).socketsJoin(`conv:${conversationId}`);
};

export const leaveConversationRoom = (io, userIds, conversationId) => {
    const rooms = userIds.map(id => `user:${idOf(id)}`);
    if (rooms.length === 0) return;
    io.in(rooms).socketsLeave(`conv:${conversationId}`);
};

// IDs of the other party in all of my direct chats (treated as "contacts")
export const getContactIds = async userId => {
    const convs = await Conversation.find(
        { type: "direct", members: userId },
        { members: 1 }
    ).lean();
    const set = new Set();
    for (const c of convs) {
        for (const m of c.members) {
            if (String(m) !== String(userId)) set.add(String(m));
        }
    }
    return [...set];
};

// Total unread messages across all of the user's chats (app icon badge count, like WhatsApp)
export const getTotalUnread = async userId => {
    const key = String(userId || "");
    if (!mongoose.isValidObjectId(key)) return 0;
    const rows = await Conversation.aggregate([
        { $match: { members: new mongoose.Types.ObjectId(key) } },
        {
            $group: {
                _id: null,
                total: { $sum: { $ifNull: [`$unread.${key}`, 0] } }
            }
        }
    ]);
    return Math.max(0, Math.floor(Number(rows[0]?.total) || 0));
};
