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

// POST /api/v1/messages — single fast endpoint for sending OTPs and any Business Alert/Notification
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

        // Phase 5: Route approved apps via their dedicated Sync sender and separate chat (safely falls back to Email Sender chat on failure)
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
        // Email fallback completely disabled: nothing is sent if the user has no Sync account or has blocked the sender
        // (Sync never sends Gmail/emails on its own behalf — only Email Sender sends emails)

        // On Vercel, waitUntil must be registered before calling res.json()
        const bgTask = (async () => {
            if (channel === "sync" && delivery?.message && !delivery.duplicate) {
                await Promise.allSettled([
                    pushToSyncUser({
                        recipient,
                        sender: activeSender,
                        content,
                        conversationId: delivery.conversation._id
                    }),
                    // One-time notice in the legacy Email Sender chat (first time only, via idempotent clientMsgId)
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

        // Never leak channel in response (return the same 202 response in all cases to prevent user enumeration)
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
