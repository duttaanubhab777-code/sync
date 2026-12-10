import { Server } from "socket.io";
import { corsOptions } from "../app.js";
import { verifySocketToken } from "../middlewares/auth.middleware.js";
import { Conversation } from "../models/conversation.model.js";
import { registerMessageHandlers } from "./handlers/message.handler.js";
import { registerPresenceHandlers } from "./handlers/presence.handler.js";
import { registerStatusHandlers } from "./handlers/status.handler.js";

export const initSocket = httpServer => {
    const io = new Server(httpServer, {
        cors: corsOptions,
        pingTimeout: 25000,
        pingInterval: 10000
    });

    // 1. Verify JWT token on every connection
    io.use(verifySocketToken);

    // 2. Once the user connects successfully
    io.on("connection", socket => {
        const userId = socket.user.id;

        // Join personal room (so messages reach all of the user's devices)
        socket.join(`user:${userId}`);

        // Register handlers upfront (without await), otherwise events sent by the client
        // immediately upon connecting could be missed
        registerPresenceHandlers(io, socket);
        registerMessageHandlers(io, socket);
        registerStatusHandlers(io, socket);

        // 3. Join rooms for all chats/groups the user belongs to (for typing and presence)
        Conversation.find({ members: userId }, { _id: 1 })
            .lean()
            .then(convs => {
                for (const c of convs) socket.join(`conv:${c._id.toString()}`);
            })
            .catch(err =>
                console.error(
                    "[Socket] Failed to join conversation rooms:",
                    err.message
                )
            );
    });

    return io;
};
