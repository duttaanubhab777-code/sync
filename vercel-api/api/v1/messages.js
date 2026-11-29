import { randomUUID, createHash } from "node:crypto";
import { waitUntil } from "@vercel/functions";
import { authenticateSender, httpError, sendApiError } from "../../lib/auth.js";
import { enforceMessageLimits } from "../../lib/limits.js";
import {
    buildMessageContent,
    deliverToSyncUser,
    findSyncRecipient,
    pushToSyncUser,
    sendEmailFallback,
    writeDeliveryLog
} from "../../lib/deliver.js";

const CODE_RE = /^[A-Za-z0-9]{4,10}$/;

const validateBody = raw => {
    let parsed = raw;
    if (typeof parsed === "string") {
        try { parsed = JSON.parse(parsed); } catch { parsed = {}; }
    }
    const body = parsed && typeof parsed === "object" ? parsed : {};
    const to = body.to && typeof body.to === "object" ? body.to : null;
    if (!to || (!to.email && !to.phone && !to.username)) {
        throw httpError(400, "'to' must include email, phone, or username");
    }

    const kind = body.kind === "otp" ? "otp" : body.kind === "notification" ? "notification" : null;
    if (!kind) {
        throw httpError(400, "'kind' must be 'otp' or 'notification'");
    }

    if (kind === "otp") {
        if (body.text) {
            throw httpError(400, "Free text is not allowed when kind is 'otp'");
        }
        if (!CODE_RE.test(String(body.code ?? ""))) {
            throw httpError(
                400,
                "'code' must be a 4–10 character alphanumeric OTP code"
            );
        }
    } else {
        const hasTpl = Boolean(String(body.template || "").trim());
        const text = String(body.text || body.vars?.message || "").trim();
        if (!hasTpl && (!text || text.length > 500)) {
            throw httpError(
                400,
                "'text' (or an approved 'template') is required and must be 1–500 characters"
            );
        }
    }

    return {
        to,
        kind,
        code: body.code ? String(body.code) : undefined,
        ttlSeconds: body.ttlSeconds,
        title: body.title,
        text: body.text,
        tag: body.tag,
        template: body.template,
        vars: body.vars && typeof body.vars === "object" ? body.vars : undefined
    };
};

// POST /api/v1/messages — OTP ও যেকোনো Business Alert/Notification পাঠানোর একটাই দ্রুত এন্ডপয়েন্ট
export default async function handler(req, res) {
    try {
        if (req.method !== "POST") return res.status(405).end();

        const sender = await authenticateSender(req);
        const body = validateBody(req.body);

        const recipientKeyRaw =
            body.to.email || body.to.phone || body.to.username || "";
        const recipientHash = createHash("sha256")
            .update(String(recipientKeyRaw).trim().toLowerCase())
            .digest("hex")
            .slice(0, 16);

        await enforceMessageLimits(sender, recipientHash, body.kind === "otp");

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
        } else if (!recipient && body.to.email && sender.emailFallback) {
            channel = "email";
        }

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
                        status: "delivered"
                    })
                ]);
            } else if (channel === "email") {
                await Promise.allSettled([
                    sendEmailFallback(sender, String(body.to.email).trim(), content),
                    writeDeliveryLog({
                        sender,
                        requestId: clientMsgId,
                        content,
                        rawRecipient: recipientKeyRaw,
                        channel: "email",
                        status: "delivered"
                    })
                ]);
            } else if (!delivery?.duplicate) {
                await writeDeliveryLog({
                    sender,
                    requestId: clientMsgId,
                    content,
                    rawRecipient: recipientKeyRaw,
                    channel: "none",
                    status: "skipped"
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
