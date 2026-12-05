import webpush from "web-push";
import admin from "firebase-admin";
import { BusinessDeliveryLog, Conversation, Message, PushSubscription, SenderTemplate, User } from "./models.js";
import {
    DEFAULT_OTP_TEMPLATE,
    cleanPlainText,
    renderTemplate
} from "../../shared/templates.js";

const normalizePhone = value => {
    let v = String(value || "").replace(/[\s\-()]/g, "");
    if (v.startsWith("+91")) v = v.slice(3);
    else if (v.startsWith("91") && v.length === 12) v = v.slice(2);
    else if (v.startsWith("0") && v.length === 11) v = v.slice(1);
    return v;
};

export const findSyncRecipient = async to => {
    if (!to || typeof to !== "object") return null;
    const base = { isOfficial: { $ne: true }, accountType: { $ne: "sender" } };
    if (to.email) {
        return User.findOne({
            ...base,
            email: String(to.email).trim().toLowerCase()
        }).lean();
    }
    if (to.phone) {
        const phone = normalizePhone(to.phone);
        if (!/^[6-9]\d{9}$/.test(phone)) return null;
        return User.findOne({ ...base, phoneNumber: phone }).lean();
    }
    if (to.username) {
        const uname = String(to.username).trim().toLowerCase().replace(/^@/, "");
        if (!uname) return null;
        return User.findOne({ ...base, username: uname }).lean();
    }
    return null;
};

export const buildMessageContent = async (sender, body, recipient) => {
    const isOtp = body.kind === "otp";
    const ttlSeconds = isOtp
        ? Math.min(Math.max(Number(body.ttlSeconds) || 300, 60), 900)
        : 0;
    const firstName =
        String(recipient?.fullName || "").trim().split(/\s+/)[0] || "there";

    // কাস্টম অনুমোদিত টেমপ্লেট দেওয়া থাকলে সেটা লোড করা
    let customTpl = null;
    const tplKey = String(body.template || "").trim().toLowerCase();
    if (tplKey && tplKey !== "default_otp" && tplKey !== "default_notice") {
        customTpl = await SenderTemplate.findOne({
            sender: sender._id,
            key: tplKey,
            kind: isOtp ? "otp" : "notification",
            status: "approved"
        }).lean();
        if (!customTpl) {
            const err = new Error(`Template '${tplKey}' not found or not approved yet`);
            err.status = 400;
            throw err;
        }
    }

    if (isOtp) {
        const minutes = Math.ceil(ttlSeconds / 60);
        const tplBody = customTpl?.body || DEFAULT_OTP_TEMPLATE;
        const text = renderTemplate(tplBody, {
            code: body.code,
            business: sender.name,
            minutes,
            name: firstName,
            vars: body.vars || {}
        });
        return {
            kind: "otp",
            templateKey: customTpl ? customTpl.key : "default_otp",
            title: cleanPlainText(customTpl?.title || `${sender.name} Verification Code`, 80),
            text,
            code: String(body.code),
            tag: "OTP",
            expiresAt: new Date(Date.now() + ttlSeconds * 1000)
        };
    }

    const renderedText = customTpl
        ? renderTemplate(customTpl.body, {
              business: sender.name,
              name: firstName,
              vars: body.vars || {}
          })
        : cleanPlainText(body.text || body.vars?.message || "", 500);
    const title = cleanPlainText(body.title || customTpl?.title || sender.name, 80);
    const tag = cleanPlainText(body.tag || "Update", 30) || "Update";
    return {
        kind: "business",
        templateKey: customTpl ? customTpl.key : "",
        title,
        text: renderedText,
        code: undefined,
        tag,
        expiresAt: undefined
    };
};

const maskTarget = raw => {
    const s = String(raw || "").trim();
    if (!s) return "Unknown";
    if (s.includes("@")) {
        const [local, domain] = s.split("@");
        return `${local.slice(0, 2)}***@${domain}`;
    }
    if (/^\+?\d{6,}$/.test(s)) return `******${s.slice(-4)}`;
    return `${s.slice(0, 2)}***`;
};

export const writeDeliveryLog = async ({
    sender,
    requestId,
    content,
    rawRecipient,
    channel,
    status
}) => {
    try {
        await BusinessDeliveryLog.create({
            owner: sender.owner?._id || sender.owner,
            sender: sender._id,
            senderName: sender.name || "",
            requestId,
            kind: content.kind === "otp" ? "otp" : "business",
            templateKey: content.templateKey || "",
            maskedRecipient: maskTarget(rawRecipient),
            channel,
            status,
            title: content.kind === "otp" ? "Verification Code" : String(content.title || "").slice(0, 90),
            expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
        });
    } catch (err) {
        console.error("[Vercel DeliveryLog]", err?.message || err);
    }
};

// MongoDB-তে সরাসরি oneWay DM ও Message লেখা (Render ঘুমন্ত থাকলেও সাথে সাথে সেভ হয়)
export const deliverToSyncUser = async ({ sender, recipient, content, clientMsgId }) => {
    const sid = sender.identityUser?._id || sender.identityUser || sender.owner?._id || sender.owner;
    if (!sid) {
        const err = new Error("Sender identity user is missing");
        err.status = 500;
        throw err;
    }
    const uid = recipient._id;
    const pairKey = [String(sid), String(uid)].sort().join("_");

    let conv = await Conversation.findOne({ pairKey });
    if (!conv) {
        try {
            conv = await Conversation.create({
                type: "direct",
                members: [sid, uid],
                pairKey,
                createdBy: sid,
                oneWay: true
            });
        } catch (err) {
            if (err?.code !== 11000) throw err;
            conv = await Conversation.findOne({ pairKey });
        }
    }

    let msg;
    try {
        msg = await Message.create({
            conversationId: conv._id,
            sender: sid,
            clientMsgId,
            type: "text",
            text: content.text,
            card: {
                kind: content.kind,
                title: content.title,
                body: content.text,
                tag: content.tag,
                senderName: sender.name,
                senderAvatar: sender.identityUser?.avatar || "",
                ...(content.code ? { code: content.code } : {}),
                ...(content.expiresAt ? { expiresAt: content.expiresAt } : {}),
                redacted: false
            },
            status: "sent"
        });
    } catch (err) {
        // একই Idempotency-Key দুবার এলে ডুপ্লিকেট নয়
        if (err?.code === 11000) return { message: null, conversation: conv, duplicate: true };
        throw err;
    }

    // চ্যাট লিস্টের প্রিভিউতে কখনো OTP কোড ফাঁস নয়
    const preview =
        content.kind === "otp"
            ? `Verification code from ${sender.name}`
            : `${content.title}: ${content.text}`.slice(0, 100);

    await Conversation.updateOne(
        { _id: conv._id },
        {
            $set: {
                oneWay: true,
                lastMessage: {
                    messageId: msg._id,
                    text: preview,
                    type: "text",
                    sender: sid,
                    createdAt: msg.createdAt
                }
            },
            $inc: { [`unread.${uid}`]: 1 }
        }
    );

    return { message: msg, conversation: conv, duplicate: false };
};

// ---------- Push (FCM + Web Push) সরাসরি Vercel থেকে ----------
let vapidReady = false;
const ensureVapid = () => {
    if (vapidReady) return true;
    const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return false;
    webpush.setVapidDetails(
        VAPID_SUBJECT || "mailto:support@sync.app",
        VAPID_PUBLIC_KEY,
        VAPID_PRIVATE_KEY
    );
    vapidReady = true;
    return true;
};

let fcmReady = false;
const ensureFcm = () => {
    if (fcmReady) return true;
    if (admin.apps.length > 0) {
        fcmReady = true;
        return true;
    }
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) return false;
    try {
        const creds = JSON.parse(raw);
        admin.initializeApp({ credential: admin.credential.cert(creds) });
        fcmReady = true;
        return true;
    } catch {
        return false;
    }
};

export const pushToSyncUser = async ({ recipient, sender, content, conversationId }) => {
    const subs = await PushSubscription.find({ user: recipient._id }).lean();
    if (!subs.length) return;

    const title = sender.name;
    const body =
        content.kind === "otp"
            ? `${content.code} is your ${sender.name} verification code`
            : content.text.slice(0, 140);
    const url = `/chats/${conversationId}`;

    const tasks = [];
    const fcmTokens = subs.filter(s => s.fcmToken).map(s => s.fcmToken);
    if (fcmTokens.length && ensureFcm()) {
        tasks.push(
            admin
                .messaging()
                .sendEachForMulticast({
                    tokens: fcmTokens,
                    data: {
                        type: "message",
                        title,
                        body,
                        senderName: sender.name,
                        conversationId: String(conversationId),
                        url
                    },
                    android: { priority: "high" }
                })
                .catch(err => console.error("[Vercel FCM]", err?.message || err))
        );
    }

    const webSubs = subs.filter(s => s.endpoint && s.keys?.p256dh && s.keys?.auth);
    if (webSubs.length && ensureVapid()) {
        const payload = JSON.stringify({
            title,
            body,
            icon: sender.identityUser?.avatar || "/icons/icon-192.png",
            tag: `conversation-${conversationId}`,
            data: { url, conversationId: String(conversationId) }
        });
        for (const sub of webSubs) {
            tasks.push(
                webpush
                    .sendNotification(
                        { endpoint: sub.endpoint, keys: sub.keys },
                        payload
                    )
                    .catch(() => {})
            );
        }
    }

    await Promise.allSettled(tasks);
};
