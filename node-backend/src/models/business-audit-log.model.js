import mongoose from "mongoose";

// Privileged Business পরিবর্তনের অডিট লগ (first-party ফ্ল্যাগ, verification স্টেট পরিবর্তন ইত্যাদি)
const businessAuditLogSchema = new mongoose.Schema(
    {
        actor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        targetType: {
            type: String,
            enum: ["sender", "business_user", "template", "app_link"],
            required: true
        },
        targetId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            index: true
        },
        action: {
            type: String,
            required: true,
            trim: true,
            maxlength: 80
        },
        before: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },
        after: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },
        note: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        }
    },
    { timestamps: true }
);

businessAuditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

export const BusinessAuditLog = mongoose.model(
    "BusinessAuditLog",
    businessAuditLogSchema
);
