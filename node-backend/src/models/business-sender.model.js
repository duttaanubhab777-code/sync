import mongoose from "mongoose";

// BusinessSender: an official DM identity belonging to a Business account (e.g., per website/brand)
const businessSenderSchema = new mongoose.Schema(
    {
        // Business owner User
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        // Identity User shown in chat (accountType: "sender", login disabled)
        identityUser: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 40
        },
        // Approved website domain (e.g., "acme.com") — used to verify links in messages
        domain: {
            type: String,
            trim: true,
            lowercase: true,
            maxlength: 120,
            default: ""
        },
        // Public prefix of the API key ("sk_live_ab12cd34") — for lookup and display only
        keyPrefix: {
            type: String,
            required: true,
            unique: true
        },
        // SHA-256 hash of the API key's secret part (raw key is never stored in DB)
        keyHash: {
            type: String,
            required: true,
            select: false
        },
        // AES-256-GCM encrypted key for "Copy key" in the dashboard (never plaintext; auth still uses keyHash)
        keyEncrypted: {
            type: String,
            default: "",
            select: false
        },
        // active = enabled, suspended = temporarily disabled, revoked = permanently revoked (chat history preserved)
        status: {
            type: String,
            enum: ["active", "suspended", "revoked"],
            default: "active",
            index: true
        },
        // Disabled: Sync never sends emails (Vercel API no longer reads this value)
        emailFallback: {
            type: Boolean,
            default: false
        },
        // First-party platform flag (e.g., Email Sender) — modifiable only by Super Admin or server config, never via public API
        // Unique ID of the Email Sender OTP Studio app (Phase 5 — idempotent 1-to-1 link)
        esAppId: {
            type: String,
            trim: true,
            maxlength: 64,
            default: null
        },
        isPlatformProvisioned: {
            type: Boolean,
            default: false
        },
        isFirstParty: {
            type: Boolean,
            default: false,
            index: true
        },
        // High safety ceiling for first-party senders (never unlimited)
        safetyDailyCeiling: {
            type: Number,
            default: 50000,
            min: 1000,
            max: 1000000
        },
        dailyQuota: {
            type: Number,
            default: 500,
            min: 10,
            max: 100000
        },
        lastUsedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

businessSenderSchema.index({ owner: 1, status: 1, createdAt: -1 });
businessSenderSchema.index({ esAppId: 1 }, { unique: true, sparse: true });

export const BusinessSender = mongoose.model(
    "BusinessSender",
    businessSenderSchema
);
