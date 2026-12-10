import { addUserConnection, removeUserConnection, isUserOnline } from "../store.js";
import { User } from "../../models/user.model.js";
import { Conversation } from "../../models/conversation.model.js";

export const registerPresenceHandlers = (io, socket) => {
    const userId = socket.user.id;

    // 1. Increment online counter on connect
    const { isFirstConnection } = addUserConnection(userId);

    Conversation.find({ members: userId }, { members: 1 })
        .lean()
        .then(convs => {
            // For self: which contacts from my chats are currently online (useful when opening a new phone/tab)
            const onlineUserIds = new Set();
            for (const c of convs) {
                for (const m of c.members) {
                    const id = m.toString();
                    if (id !== userId && isUserOnline(id)) onlineUserIds.add(id);
                }
            }
            socket.emit("presence:snapshot", {
                onlineUserIds: [...onlineUserIds]
            });

            // For others: broadcast that I just came online
            if (isFirstConnection && convs.length > 0) {
                const rooms = convs.map(c => `conv:${c._id.toString()}`);
                socket.to(rooms).emit("presence:update", {
                    userId,
                    online: true,
                    lastSeen: null
                });
            }
        })
        .catch(() => {});

    // 2. Typing start and stop
    // Check socket.rooms.has(...) to ensure the user is actually a member of that chat (prevents spoofing typing events)
    // activity: "typing" | "recording" (recording voice) — defaults to "typing" for any other value
    const emitTyping = (conversationId, isTyping, activity) => {
        if (!conversationId) return;
        const room = `conv:${conversationId}`;
        if (!socket.rooms.has(room)) return;
        socket.to(room).emit("typing", {
            conversationId,
            userId,
            fullName: socket.user.fullName,
            isTyping,
            activity: activity === "recording" ? "recording" : "typing"
        });
    };
    socket.on("typing:start", ({ conversationId, activity } = {}) =>
        emitTyping(conversationId, true, activity)
    );
    socket.on("typing:stop", ({ conversationId } = {}) =>
        emitTyping(conversationId, false)
    );

    // 3. When the app closes or internet disconnects
    socket.on("disconnect", async () => {
        const { isCompletelyOffline } = removeUserConnection(userId);
        if (!isCompletelyOffline) return;

        const now = new Date();
        await User.findByIdAndUpdate(userId, { lastSeen: now }).catch(() => {});
        const convs = await Conversation.find({ members: userId }, { _id: 1 })
            .lean()
            .catch(() => []);
        const rooms = convs.map(c => `conv:${c._id.toString()}`);
        if (rooms.length > 0) {
            io.to(rooms).emit("presence:update", {
                userId,
                online: false,
                lastSeen: now
            });
        }
    });
};
