import { isFirstPartySender, parseBoolFlag } from "./message-helpers.js";
import { cleanPlainText } from "../../shared/templates.js";

// Phase 5: Own Sender routing, idempotent adoption/conflict decision, and one-time notice helper (pure, unit-testable)

export const shouldRouteToOwnSender = ({
    sender,
    appLink,
    linkedSender,
    env = process.env
}) => {
    if (!parseBoolFlag(env.SYNC_PHASE5_OWN_SENDER_ENABLED, false)) {
        return { useOwnSender: false, reason: "flag_off", targetSender: sender };
    }
    if (!isFirstPartySender(sender, env)) {
        return { useOwnSender: false, reason: "not_first_party", targetSender: sender };
    }
    if (!appLink || appLink.verification !== "approved") {
        return { useOwnSender: false, reason: "not_approved", targetSender: sender };
    }
    if (!appLink.syncDeliveryEnabled) {
        return { useOwnSender: false, reason: "opt_in_off", targetSender: sender };
    }
    if (!linkedSender || linkedSender.status !== "active") {
        return { useOwnSender: false, reason: "no_active_linked_sender", targetSender: sender };
    }
    return { useOwnSender: true, reason: "approved_own_sender", targetSender: linkedSender };
};

// Idempotent sender provisioning/adoption decision (never auto-merge same name across different owners!)
export const decideSenderProvisioning = ({
    appLink,
    existingByEsAppId = null,
    existingByName = null,
    platformOwnerId
}) => {
    if (existingByEsAppId) {
        return { action: "reuse", sender: existingByEsAppId };
    }
    if (existingByName) {
        const sameOwner = String(existingByName.owner || "") === String(platformOwnerId || "");
        const unlinked = !existingByName.esAppId || existingByName.esAppId === appLink?.esAppId;
        if (sameOwner && unlinked) {
            return { action: "adopt", sender: existingByName };
        }
        return {
            action: "conflict",
            conflictSenderId: existingByName._id,
            reason: "Another business already owns a sender with this name; requires admin resolution"
        };
    }
    return { action: "create" };
};

// One-time notice in the legacy Email Sender chat (sent at most once per recipient due to unique clientMsgId)
export const buildMovedToOwnChatNotice = ({ appName, esAppId, recipientId }) => {
    const cleanApp = cleanPlainText(appName || "This app", 40) || "This app";
    const safeAppId = String(esAppId || "").trim().slice(0, 64);
    const safeRecip = String(recipientId || "").trim().slice(0, 64);
    return {
        clientMsgId: `biz:es-moved:${safeAppId}:${safeRecip}`,
        content: {
            kind: "business",
            templateKey: "default_notice",
            title: `${cleanApp} moved to its own verified chat`,
            text: `${cleanApp} is now verified on Sync. Future OTPs and alerts from ${cleanApp} will arrive in its own dedicated chat.`,
            tag: "Update",
            badgeVariant: "business"
        }
    };
};
