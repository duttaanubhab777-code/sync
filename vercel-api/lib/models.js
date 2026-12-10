import mongoose, { Schema } from "mongoose";

// Exact same collection and field names as Render's node-backend (lightweight definitions for Vercel)
const getModel = (name, schema, collection) =>
    mongoose.models[name] || mongoose.model(name, schema, collection);

const userSchema = new Schema(
    {
        username: String,
        fullName: String,
        email: String,
        phoneNumber: String,
        avatar: String,
        isBlocked: Boolean,
        isOfficial: Boolean,
        accountType: String,
        businessStatus: String,
        businessName: String,
        blockedUser: [{ type: Schema.Types.ObjectId, ref: "User" }]
    },
    { timestamps: true, strict: false }
);

const senderSchema = new Schema(
    {
        owner: { type: Schema.Types.ObjectId, ref: "User" },
        identityUser: { type: Schema.Types.ObjectId, ref: "User" },
        name: String,
        domain: String,
        keyPrefix: String,
        keyHash: String,
        status: String,
        emailFallback: Boolean,
        esAppId: String,
        platformChannel: String,
        isPlatformProvisioned: Boolean,
        isFirstParty: Boolean,
        safetyDailyCeiling: Number,
        dailyQuota: Number,
        lastUsedAt: Date
    },
    { timestamps: true, strict: false }
);

const conversationSchema = new Schema(
    {
        type: { type: String, default: "direct" },
        members: [{ type: Schema.Types.ObjectId, ref: "User" }],
        pairKey: String,
        createdBy: { type: Schema.Types.ObjectId, ref: "User" },
        oneWay: { type: Boolean, default: false },
        messageRequest: { type: Boolean, default: false },
        messageRequestAcceptedAt: { type: Date, default: null },
        mutedBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
        lastMessage: {
            messageId: { type: Schema.Types.ObjectId, ref: "Message" },
            text: { type: String, default: "" },
            type: { type: String, default: "text" },
            sender: { type: Schema.Types.ObjectId, ref: "User" },
            createdAt: { type: Date }
        },
        unread: { type: Map, of: Number, default: {} }
    },
    { timestamps: true, strict: false }
);

const messageSchema = new Schema(
    {
        conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
        sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
        clientMsgId: { type: String, required: true },
        type: { type: String, default: "text" },
        text: { type: String, default: "" },
        card: {
            kind: String,
            title: String,
            body: String,
            tag: String,
            senderName: String,
            senderAvatar: String,
            badgeVariant: String,
            brandName: String,
            deliveredBy: String,
            templateFallbackFrom: String,
            theme: {
                id: String,
                version: Number,
                accentColor: String,
                icon: String,
                layoutVariant: String,
                palette: Schema.Types.Mixed,
                fonts: Schema.Types.Mixed,
                fallbackFrom: String
            },
            kicker: String,
            headline: String,
            intro: String,
            codeLabel: String,
            fields: [{ label: String, value: String, _id: false }],
            footerNote: String,
            cta: { label: String, url: String },
            code: String,
            expiresAt: Date,
            disappearsAfterHours: Number,
            redacted: { type: Boolean, default: false }
        },
        otpExpireAt: { type: Date },
        status: { type: String, default: "sent" },
        deletedForEveryone: { type: Boolean, default: false }
    },
    { timestamps: true, strict: false }
);
messageSchema.index({ otpExpireAt: 1 }, { expireAfterSeconds: 0 });

const pushSubSchema = new Schema(
    {
        user: { type: Schema.Types.ObjectId, ref: "User" },
        kind: String,
        fcmToken: String,
        endpoint: String,
        keys: { p256dh: String, auth: String }
    },
    { timestamps: true, strict: false }
);

// Vercel is stateless, so atomic rate limits are tracked via a MongoDB TTL collection
const rateCounterSchema = new Schema({
    key: { type: String, required: true, unique: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true }
});
rateCounterSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const User = getModel("User", userSchema, "users");
export const BusinessSender = getModel("BusinessSender", senderSchema, "businesssenders");
export const Conversation = getModel("Conversation", conversationSchema, "conversations");
export const Message = getModel("Message", messageSchema, "messages");
export const PushSubscription = getModel(
    "PushSubscription",
    pushSubSchema,
    "pushsubscriptions"
);
export const RateCounter = getModel("RateCounter", rateCounterSchema, "ratecounters");

const senderTemplateSchema = new Schema(
    {
        owner: { type: Schema.Types.ObjectId, ref: "User" },
        sender: { type: Schema.Types.ObjectId, ref: "BusinessSender" },
        key: String,
        kind: String,
        title: String,
        body: String,
        status: String
    },
    { timestamps: true, strict: false }
);

const deliveryLogSchema = new Schema(
    {
        owner: { type: Schema.Types.ObjectId, ref: "User" },
        sender: { type: Schema.Types.ObjectId, ref: "BusinessSender" },
        senderName: String,
        esAppId: String,
        requestId: String,
        kind: String,
        templateKey: String,
        maskedRecipient: String,
        channel: String,
        status: String,
        title: String,
        expiresAt: Date
    },
    { timestamps: true, strict: false }
);

export const SenderTemplate = getModel("SenderTemplate", senderTemplateSchema, "sendertemplates");
export const BusinessDeliveryLog = getModel("BusinessDeliveryLog", deliveryLogSchema, "businessdeliverylogs");

const cardThemeSchema = new Schema(
    {
        id: { type: String, required: true, unique: true },
        version: { type: Number, default: 1 },
        status: { type: String, default: "active" },
        label: String,
        tag: String,
        desc: String,
        accentColor: String,
        icon: String,
        layoutVariant: String,
        palette: Schema.Types.Mixed,
        fonts: Schema.Types.Mixed,
        otpTemplate: String,
        deprecatedAt: Date,
        deletedAt: Date
    },
    { timestamps: true, strict: false }
);
export const CardTheme = getModel("CardTheme", cardThemeSchema, "cardthemes");

const appLinkSchema = new Schema(
    {
        esAppId: { type: String, required: true, unique: true },
        esOwnerId: { type: String, required: true },
        esOwnerEmail: String,
        name: String,
        domain: String,
        logoUrl: String,
        websiteUrl: String,
        syncDeliveryEnabled: { type: Boolean, default: false },
        verification: { type: String, default: "auto_approved" },
        domainVerifyToken: String,
        domainVerified: { type: Boolean, default: false },
        domainVerifiedAt: Date,
        domainVerifyMethod: { type: String, default: "none" },
        nameConflictWithSender: { type: Schema.Types.ObjectId, ref: "BusinessSender", default: null },
        linkedSender: { type: Schema.Types.ObjectId, ref: "BusinessSender", default: null },
        reviewNote: String,
        reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
        reviewedAt: Date,
        requestedAt: Date
    },
    { timestamps: true, strict: false }
);
export const AppLink = getModel("AppLink", appLinkSchema, "applinks");
