import webpush from "web-push";
import admin from "firebase-admin";
import { BusinessDeliveryLog, BusinessSender, CardTheme, Conversation, Message, PushSubscription, SenderTemplate, User } from "./models.js";
import { mergeThemeCatalogue } from "../../shared/card-themes.js";
import { buildCardMessage } from "./message-helpers.js";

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


let cachedThemes = null;
let cachedThemesAt = 0;
const loadMergedThemeCatalogue = async () => {
    if (cachedThemes && Date.now() - cachedThemesAt < 60_000) return cachedThemes;
    const remoteUrl = String(process.env.THEME_SERVICE_URL || "").trim().replace(/\/+$/, "");
    if (remoteUrl) {
        try {
            const ctrl = new AbortController();
            const t = setTimeout(() => ctrl.abort(), 3000);
            const r = await fetch(`${remoteUrl}/api/themes`, { signal: ctrl.signal });
            clearTimeout(t);
            if (r.ok) {
                const j = await r.json().catch(() => null);
                if (Array.isArray(j?.data?.themes) && j.data.themes.length) {
                    cachedThemes = j.data.themes;
                    cachedThemesAt = Date.now();
                    return cachedThemes;
                }
            }
        } catch {
            // fallback to DB + built-in
        }
    }
    try {
        const rows = await CardTheme.find().lean();
        cachedThemes = mergeThemeCatalogue(rows, { includeDeprecated: true });
        cachedThemesAt = Date.now();
        return cachedThemes;
    } catch {
        return mergeThemeCatalogue([], { includeDeprecated: true });
    }
};

export const buildMessageContent = async (sender, body, recipient, { trustedPlatformCall = false } = {}) => {
    const isOtp = body.kind === "otp";

    // Load custom approved template if specified
    let customTpl = null;
    const tplKey = String(body.template || "").trim().toLowerCase();
    if (tplKey && tplKey !== "default_otp" && tplKey !== "default_notice") {
        customTpl = await SenderTemplate.findOne({
            sender: sender._id,
            key: tplKey,
            kind: isOtp ? "otp" : "notification",
            status: "approved"
        }).lean();
    }

    const themeCatalogue = body.themeId ? await loadMergedThemeCatalogue() : undefined;
    return buildCardMessage({
        sender,
        body,
        recipient,
        customTpl,
        tplKey,
        trustedPlatformCall,
        ...(themeCatalogue ? { themeCatalogue } : {})
    });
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
    status,
    esAppId = ""
}) => {
    try {
        await BusinessDeliveryLog.create({
            owner: sender.owner?._id || sender.owner,
            sender: sender._id,
            senderName: content.senderName || sender.name || "",
            ...(esAppId ? { esAppId } : {}),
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

// Write oneWay DM and Message directly to MongoDB (saved immediately even when Render is asleep)
export const deliverToSyncUser = async ({ sender, recipient, content, clientMsgId, markAsMessageRequest = false }) => {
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
                oneWay: true,
                ...(markAsMessageRequest ? { messageRequest: true } : {})
            });
        } catch (err) {
            if (err?.code !== 11000) throw err;
            conv = await Conversation.findOne({ pairKey });
        }
    }

    const effectiveSenderName = content.senderName || sender.name;
    const effectiveSenderAvatar =
        content.senderAvatar !== undefined
            ? content.senderAvatar
            : sender.identityUser?.avatar || "";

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
                senderName: effectiveSenderName,
                senderAvatar: effectiveSenderAvatar,
                ...(content.badgeVariant ? { badgeVariant: content.badgeVariant } : {}),
                ...(content.theme ? { theme: content.theme } : {}),
                ...(content.cardContent?.kicker ? { kicker: content.cardContent.kicker } : {}),
                ...(content.cardContent?.headline ? { headline: content.cardContent.headline } : {}),
                ...(content.cardContent?.intro ? { intro: content.cardContent.intro } : {}),
                ...(content.cardContent?.codeLabel ? { codeLabel: content.cardContent.codeLabel } : {}),
                ...(content.cardContent?.fields?.length ? { fields: content.cardContent.fields } : {}),
                ...(content.cardContent?.footerNote ? { footerNote: content.cardContent.footerNote } : {}),
                ...(content.cta ? { cta: content.cta } : {}),
                ...(content.brandName ? { brandName: content.brandName } : {}),
                ...(content.deliveredBy ? { deliveredBy: content.deliveredBy } : {}),
                ...(content.templateFallbackFrom
                    ? { templateFallbackFrom: content.templateFallbackFrom }
                    : {}),
                ...(content.code ? { code: content.code } : {}),
                ...(content.expiresAt ? { expiresAt: content.expiresAt } : {}),
                ...(content.kind === "otp" ? { disappearsAfterHours: 24 } : {}),
                redacted: false
            },
            ...(content.kind === "otp"
                ? { otpExpireAt: new Date(Date.now() + 24 * 60 * 60 * 1000) }
                : {}),
            status: "sent"
        });
    } catch (err) {
        // Deduplicate repeated requests carrying the same Idempotency-Key
        if (err?.code === 11000) return { message: null, conversation: conv, duplicate: true };
        throw err;
    }

    // Never leak OTP codes in chat list previews
    const preview =
        content.kind === "otp"
            ? `Verification code from ${effectiveSenderName}`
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

// ---------- Push (FCM + Web Push) directly from Vercel ----------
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

    const effectiveName = content.senderName || sender.name;
    const title = effectiveName;
    const body =
        content.kind === "otp"
            ? `${content.code} is your ${effectiveName} verification code`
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
                        senderName: effectiveName,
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
            icon: content.senderAvatar || sender.identityUser?.avatar || "/icons/icon-192.png",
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

// Dedicated verified Sync chat for Contact Form messages ("Contact Forms") — auto-created on first use, then reused
const DEDICATED_CHANNELS = {
    contact_form: {
        name: "Contact Forms",
        username: "contact_forms_sync",
        email: "contact-forms@sync-business.internal",
        domain: "email-sender-vercel-receiver.vercel.app"
    }
};

export const ensureDedicatedChannelSender = async (platformSender, channelKey) => {
    const spec = DEDICATED_CHANNELS[channelKey];
    if (!spec) return null;

    let existing = await BusinessSender.findOne({
        platformChannel: channelKey,
        status: "approved"
    })
        .populate("identityUser owner")
        .lean();
    if (existing?.identityUser) return existing;

    const ownerId = platformSender.owner?._id || platformSender.owner || platformSender.identityUser?._id;
    const avatar = platformSender.identityUser?.avatar || "";

    let identityUser = await User.findOne({ username: spec.username });
    if (!identityUser) {
        try {
            identityUser = await User.create({
                username: spec.username,
                fullName: spec.name,
                email: spec.email,
                avatar,
                accountType: "business",
                businessStatus: "approved",
                businessName: spec.name,
                isOfficial: true
            });
        } catch (err) {
            if (err?.code !== 11000) throw err;
            identityUser = await User.findOne({ username: spec.username });
        }
    }
    if (!identityUser) return null;

    try {
        await BusinessSender.findOneAndUpdate(
            { platformChannel: channelKey },
            {
                $setOnInsert: {
                    owner: ownerId,
                    identityUser: identityUser._id,
                    name: spec.name,
                    domain: spec.domain,
                    status: "approved",
                    platformChannel: channelKey,
                    isPlatformProvisioned: true,
                    isFirstParty: false,
                    dailyQuota: 100000
                }
            },
            { upsert: true, new: true }
        );
    } catch (err) {
        if (err?.code !== 11000) throw err;
    }

    return BusinessSender.findOne({ platformChannel: channelKey })
        .populate("identityUser owner")
        .lean();
};

// Real-time Push notification to all Sync Admins / Super Admins when a new OTP App verification or domain verify request arrives
export const notifySyncAdmins = async ({ title, body, url = "/admin?tab=business" }) => {
    try {
        const admins = await User.find({
            role: { $in: ["admin", "superAdmin"] },
            isBlocked: { $ne: true }
        })
            .select("_id fullName")
            .lean();
        if (!admins.length) return 0;

        const fakeSender = { name: title || "Sync Admin Alert", identityUser: { avatar: "" } };
        const fakeContent = {
            kind: "business",
            title: String(title || "New Business Request").slice(0, 90),
            text: String(body || "Open Admin → Business to review.").slice(0, 220),
            tag: "Admin"
        };
        await Promise.allSettled(
            admins.map(adminUser =>
                pushToSyncUser({
                    recipient: adminUser,
                    sender: fakeSender,
                    content: fakeContent,
                    conversationId: ""
                })
            )
        );
        return admins.length;
    } catch (err) {
        console.warn("[Sync Admin Push]", err?.message || err);
        return 0;
    }
};
