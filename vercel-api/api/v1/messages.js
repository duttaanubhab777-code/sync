import { randomUUID, createHash } from "node:crypto";
import { waitUntil } from "@vercel/functions";
import { authenticateSender, sendApiError } from "../../lib/auth.js";
import { enforceMessageLimits } from "../../lib/limits.js";
import { isFirstPartySender, validateMessageBody } from "../../lib/message-helpers.js";
import { AppLink, BusinessSender, Conversation } from "../../lib/models.js";
import { buildMovedToOwnChatNotice, shouldRouteToOwnSender } from "../../lib/own-sender-helpers.js";
import {
    buildMessageContent,
    deliverToSyncUser,
    ensureDedicatedChannelSender,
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

        // Phase 5: অনুমোদিত অ্যাপের জন্য নিজস্ব Sync সেন্ডার ও আলাদা চ্যাটে রাউটিং (ব্যর্থ হলে নিরাপদে Email Sender চ্যাটে fallback)
        let activeSender = sender;
        let routedToOwnSender = false;
        if (body.esAppId) {
            try {
                const appLink = await AppLink.findOne({ esAppId: body.esAppId }).lean();
                const linkedSender = appLink?.linkedSender
                    ? await BusinessSender.findById(appLink.linkedSender).populate("identityUser owner").lean()
                    : null;
                const decision = shouldRouteToOwnSender({ sender, appLink, linkedSender });
                if (decision.useOwnSender) {
                    activeSender = decision.targetSender;
                    routedToOwnSender = true;
                }
            } catch (routeErr) {
                console.warn("[Sync OwnSender Route] falling back to platform sender:", routeErr?.message || routeErr);
            }
        }

        let routedToDedicatedChannel = false;
        if (!routedToOwnSender && body.kind === "notification" && body.dedicatedChannel === "contact_form" && isFirstPartySender(sender)) {
            try {
                const contactSender = await ensureDedicatedChannelSender(sender, "contact_form");
                if (contactSender?.identityUser) {
                    activeSender = contactSender;
                    routedToDedicatedChannel = true;
                }
            } catch (cfErr) {
                console.warn("[Sync ContactForms Route] falling back to platform sender:", cfErr?.message || cfErr);
            }
        }

        const effectiveBody = routedToOwnSender || routedToDedicatedChannel ? { ...body, brand: undefined } : body;
        const content = await buildMessageContent(activeSender, effectiveBody, recipient, {
            trustedPlatformCall: routedToOwnSender || routedToDedicatedChannel
        });

        const rawIdem = String(req.headers?.["idempotency-key"] || "").trim().slice(0, 80);
        const clientMsgId = `biz:${rawIdem || randomUUID()}`;

        let delivery = null;
        let channel = "none";

        const targetBlocked =
            blocked ||
            (routedToOwnSender &&
                recipient?.blockedUser?.some(
                    id => String(id) === String(activeSender.identityUser?._id)
                ));

        if (recipient && !targetBlocked && !recipient.isBlocked) {
            delivery = await deliverToSyncUser({
                sender: activeSender,
                recipient,
                content,
                clientMsgId,
                markAsMessageRequest: routedToOwnSender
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
                        sender: activeSender,
                        content,
                        conversationId: delivery.conversation._id
                    }),
                    // পুরনো Email Sender চ্যাটে একবারের নোটিশ (শুধু প্রথমবার, idempotent clientMsgId দিয়ে)
                    ...(routedToOwnSender && body.esAppId
                        ? [
                              (async () => {
                                  const platSid = sender.identityUser?._id || sender.identityUser;
                                  if (!platSid) return;
                                  const platPair = [String(platSid), String(recipient._id)].sort().join("_");
                                  const hasPlatChat = await Conversation.exists({ pairKey: platPair });
                                  if (!hasPlatChat) return;
                                  const notice = buildMovedToOwnChatNotice({
                                      appName: activeSender.name,
                                      esAppId: body.esAppId,
                                      recipientId: recipient._id
                                  });
                                  await deliverToSyncUser({
                                      sender,
                                      recipient,
                                      content: notice.content,
                                      clientMsgId: notice.clientMsgId
                                  });
                              })().catch(() => {})
                          ]
                        : []),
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
