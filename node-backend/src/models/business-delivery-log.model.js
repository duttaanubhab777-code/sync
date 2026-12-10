import mongoose, { Schema } from "mongoose";

// BusinessDeliveryLog: safe log of every Business message (masked recipient, never OTP codes)
const businessDeliveryLogSchema = new Schema(
    {
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        sender: {
            type: Schema.Types.ObjectId,
            ref: "BusinessSender",
            required: true,
            index: true
        },
        senderName: {
            type: String,
            trim: true,
            maxlength: 60,
            default: ""
        },
        requestId: {
            type: String,
            trim: true,
            maxlength: 120,
            index: true
        },
        kind: {
            type: String,
            enum: ["otp", "business"],
            default: "business"
        },
        templateKey: {
            type: String,
            trim: true,
            maxlength: 40,
            default: ""
        },
        // Privacy: always masked (e.g., d***@gmail.com or ******3210)
        maskedRecipient: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },
        channel: {
            type: String,
            enum: ["sync", "email", "none"],
            default: "sync"
        },
        status: {
            type: String,
            enum: ["delivered", "queued", "skipped"],
            default: "delivered"
        },
        title: {
            type: String,
            trim: true,
            maxlength: 90,
            default: ""
        },
        // Old logs are automatically deleted after 90 days
        expiresAt: {
            type: Date,
            default: () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
        }
    },
    { timestamps: true }
);

businessDeliveryLogSchema.index({ owner: 1, createdAt: -1 });
businessDeliveryLogSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const BusinessDeliveryLog = mongoose.model(
    "BusinessDeliveryLog",
    businessDeliveryLogSchema
);
