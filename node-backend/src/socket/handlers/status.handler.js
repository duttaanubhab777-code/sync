import { Conversation } from "../../models/conversation.model.js";
import { Message } from "../../models/message.model.js";
import { markDelivered, markSeen } from "../../services/message.service.js";

export const registerStatusHandlers = (io, socket) => {
    const userId = socket.user.id;

    // Message delivered to phone (Double Tick)
    // payload: { messageId } or multiple at once { messageIds: [...] }
    socket.on("message:delivered", async payload => {
        try {
            const { messageId, messageIds } = payload || {};
            await markDelivered(
                io,
                userId,
                Array.isArray(messageIds) ? messageIds : [messageId]
            );
        } catch (err) {
            console.error("[Socket message:delivered Error]:", err.message);
        }
    });

    // Chat opened and messages seen (Blue Tick) + unread 0
    // payload: { conversationId, upToMessageId? }
    socket.on("message:seen", async payload => {
        try {
            const { conversationId, upToMessageId } = payload || {};
            await markSeen(io, userId, conversationId, upToMessageId);
        } catch (err) {
            console.error("[Socket message:seen Error]:", err.message);
        }
    });

    // Immediately on connect: mark messages received while offline as delivered,
    // so the sender's single tick ✓ turns into a double tick ✓✓
    (async () => {
        try {
            const convs = await Conversation.find(
                { members: userId },
                { _id: 1 }
            ).lean();
            if (convs.length === 0) return;

            const pending = await Message.find(
                {
                    conversationId: { $in: convs.map(c => c._id) },
                    sender: { $ne: userId },
                    "deliveredTo.user": { $ne: userId }
                },
                { _id: 1 }
            )
                .sort({ _id: -1 })
                .limit(500)
                .lean();
            await markDelivered(
                io,
                userId,
                pending.map(m => m._id)
            );
        } catch (err) {
            console.error("[Socket delivered-on-connect Error]:", err.message);
        }
    })();
};
