import { Router } from "express";
import {
    syncMessages,
    deliveryAck,
    getMessageInfo,
    forwardMessage,
    sendMessageRest
} from "../controllers/message.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// Send messages via Background Sync / REST fallback (prevent duplicates using clientMsgId)
router.post("/", verifyJWT, sendMessageRest);
// Fetch missed messages/updates from offline period (after Socket reconnect)
router.get("/sync", verifyJWT, syncMessages);
// Signed delivery acknowledgement from push notifications (no JWT required, uses its own signed token)
router.post("/delivery-ack", deliveryAck);
router.get("/:id/info", verifyJWT, getMessageInfo);
router.post("/:id/forward", verifyJWT, forwardMessage);

export default router;
