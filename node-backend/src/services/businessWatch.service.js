import { Message } from "../models/message.model.js";
import { Conversation } from "../models/conversation.model.js";
import {
    POPULATE_MEMBERS,
    emitToUsers,
    joinConversationRoom,
    serializeConversation
} from "./conversation.service.js";

// Redact expired OTP card codes from MongoDB
export const redactExpiredOtpMessages = async () => {
    try {
        const res = await Message.updateMany(
            {
                "card.kind": "otp",
                "card.redacted": { $ne: true },
                "card.expiresAt": { $lt: new Date() }
            },
            {
                $set: {
                    text: "Code expired",
                    "card.body": "••••••",
                    "card.code": "",
                    "card.redacted": true
                }
            }
        );
        if (res.modifiedCount > 0) {
            console.log(`[OTP Redact] Cleared ${res.modifiedCount} expired OTP cards`);
        }
        // Automatically clear all older OTP messages (>24 hours old) that previously lacked otpExpireAt
        const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const del = await Message.deleteMany({
            "card.kind": "otp",
            createdAt: { $lt: cutoff24h }
        });
        if (del.deletedCount > 0) {
            console.log(`[OTP Cleanup] Deleted ${del.deletedCount} OTP messages older than 24h`);
        }
    } catch (err) {
        console.error("[OTP Redact]", err?.message || err);
    }
};

let redactTimer = null;
export const startOtpRedactionSweeper = () => {
    if (redactTimer) return;
    redactExpiredOtpMessages();
    redactTimer = setInterval(redactExpiredOtpMessages, 5 * 60 * 1000);
    redactTimer.unref?.();
};

// MongoDB Change Stream: when Vercel writes a new Business/OTP message, push it live via Socket.IO if Render is awake
export const startBusinessWatch = io => {
    if (!io) return;
    let stream;
    try {
        stream = Message.watch(
            [
                {
                    $match: {
                        operationType: "insert",
                        "fullDocument.card.kind": { $in: ["business", "otp"] }
                    }
                }
            ],
            { fullDocument: "updateLookup" }
        );
    } catch (err) {
        console.warn("[BusinessWatch] Change stream unavailable:", err?.message || err);
        return;
    }

    stream.on("change", async ev => {
        try {
            const raw = ev.fullDocument;
            if (!raw) return;
            const conv = await Conversation.findById(raw.conversationId).populate(
                POPULATE_MEMBERS
            );
            if (!conv) return;

            const msg = await Message.findById(raw._id)
                .populate("sender", "username fullName avatar isOfficial accountType businessStatus businessName")
                .lean();
            if (!msg) return;

            const recipients = (conv.members || [])
                .filter(m => String(m._id) !== String(raw.sender))
                .map(m => m._id);
            if (!recipients.length) return;

            joinConversationRoom(io, recipients, conv._id);

            // Immediately add to chat list if a new DM was created
            const isFreshConv =
                Math.abs(
                    new Date(raw.createdAt || Date.now()).getTime() -
                        new Date(conv.createdAt || 0).getTime()
                ) < 15_000;

            for (const uid of recipients) {
                if (isFreshConv) {
                    emitToUsers(io, [uid], "conversation:new", {
                        conversation: serializeConversation(conv, uid)
                    });
                }
                emitToUsers(io, [uid], "message:new", {
                    message: msg,
                    conversationId: conv._id
                });
            }
        } catch (err) {
            console.error("[BusinessWatch]", err?.message || err);
        }
    });

    stream.on("error", err => {
        console.error("[BusinessWatch] stream error:", err?.message || err);
        stream.close?.().catch?.(() => {});
        setTimeout(() => startBusinessWatch(io), 5000).unref?.();
    });
};
