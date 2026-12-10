import mongoose, { Schema } from "mongoose";

// SenderTemplate: Business custom message template (requires Admin approval when created/edited)
const senderTemplateSchema = new Schema(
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
        key: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            match: /^[a-z][a-z0-9_]{1,29}$/
        },
        kind: {
            type: String,
            enum: ["otp", "notification"],
            default: "notification"
        },
        title: {
            type: String,
            trim: true,
            maxlength: 80,
            default: ""
        },
        body: {
            type: String,
            required: true,
            trim: true,
            maxlength: 400
        },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
            index: true
        },
        note: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        },
        reviewedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        reviewedAt: {
            type: Date,
            default: null
        },
        version: {
            type: Number,
            default: 1
        }
    },
    { timestamps: true }
);

senderTemplateSchema.index({ sender: 1, key: 1 }, { unique: true });
senderTemplateSchema.index({ status: 1, createdAt: -1 });

export const SenderTemplate = mongoose.model(
    "SenderTemplate",
    senderTemplateSchema
);
