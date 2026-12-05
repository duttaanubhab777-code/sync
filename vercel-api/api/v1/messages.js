import { randomUUID, createHash } from "node:crypto";
import { waitUntil } from "@vercel/functions";
import { authenticateSender, sendApiError } from "../../lib/auth.js";
import { enforceMessageLimits } from "../../lib/limits.js";
import { validateMessageBody } from "../../lib/message-helpers.js";
import {
    buildMessageContent,
    deliverToSyncUser,
    findSyncRecipient,
    pushToSyncUser,
    writeDeliveryLog
} from "../../lib/deliver.js";

// POST /api/v1/messages — OTP ও যেকোনো Business Alert/Notification পাঠানোর একটাই দ্রুত এন্ডপয়েন্ট
export default async function handler(req, res) {
    try {
        if (req.method !== "POST") return res.status(405).end();

        const sender = await authenticateSender(req);
        const body = validateMessageBody(req.body);

        const recipientKeyRaw =
            body.to.email || body.to.phone || body.to.username || "";
        const recipientHash = createHash("sha256")
            .update(String(recipientKeyRaw).trim().toLowerCase())
            .digest("hex")
            .slice(0, 16);

        await enforceMessageLimits(sender, recipientHash, body.kind === "otp", body.esAppId);

        const recipient = await findSyncRecipient(body.to);
        const blocked = recipient?.blockedUser?.some(
            id => String(id) === String(sender.identityUser?._id)
        );

        const content = await buildMessageContent(sender, body, recipient);

        const rawIdem = String(req.headers?.["idempotency-key"] || "").trim().slice(0, 80);
        const clientMsgId = `biz:${rawIdem || randomUUID()}`;

        let delivery = null;
        let channel = "none";

        if (recipient && !blocked && !recipient.isBlocked) {
            delivery = await deliverToSyncUser({
                sender,
                recipient,
                content,
                clientMsgId
            });
            channel = "sync";
        }
        // ইমেইল fallback সম্পূর্ণ বন্ধ: Sync অ্যাকাউন্ট না থাকলে বা ব্লক থাকলে কিছুই পাঠানো হয় না
        // (Sync কখনো নিজের নামে Gmail/ইমেইল পাঠায় না — ইমেইল পাঠায় শুধু Email Sender)

        // Vercel-এ waitUntil অবশ্যই res.json()-এর আগে রেজিস্টার করতে হয়
        const bgTask = (async () => {
            if (channel === "sync" && delivery?.message && !delivery.duplicate) {
                await Promise.allSettled([
                    pushToSyncUser({
                        recipient,
                        sender,
                        content,
                        conversationId: delivery.conversation._id
                    }),
                    writeDeliveryLog({
                        sender,
                        requestId: clientMsgId,
                        content,
                        rawRecipient: recipientKeyRaw,
                        channel: "sync",
                        status: "delivered",
                        esAppId: body.esAppId || ""
                    })
                ]);
            } else if (!delivery?.duplicate) {
                await writeDeliveryLog({
                    sender,
                    requestId: clientMsgId,
                    content,
                    rawRecipient: recipientKeyRaw,
                    channel: "none",
                    status: "skipped",
                    esAppId: body.esAppId || ""
                });
            }
        })().catch(err =>
            console.error("[Sync Vercel Background]", err?.message || err)
        );
        try {
            waitUntil(bgTask);
        } catch {
            // non-Vercel local fallback
        }

        // উত্তরে কখনো channel ফাঁস নয় (user enumeration ঠেকাতে সব ক্ষেত্রেই একই 202 উত্তর)
        return res.status(202).json({
            success: true,
            data: {
                requestId: clientMsgId,
                status: "queued"
            }
        });
    } catch (err) {
        return sendApiError(res, err);
    }
}
