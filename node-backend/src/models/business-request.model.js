import mongoose from "mongoose";

// "Make me a Business" requests (both direct Business registrations and regular user upgrades are stored here)
const businessRequestSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        businessName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 60
        },
        website: {
            type: String,
            trim: true,
            maxlength: 200,
            default: ""
        },
        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },
        // signup = chose Business directly during registration; upgrade = applied later from profile/Business page
        source: {
            type: String,
            enum: ["signup", "upgrade"],
            default: "upgrade"
        },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
            index: true
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        reviewedAt: {
            type: Date,
            default: null
        },
        // Reason provided by admin on rejection
        note: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        }
    },
    { timestamps: true }
);

// A user can have at most one pending request at a time
businessRequestSchema.index(
    { user: 1 },
    { unique: true, partialFilterExpression: { status: "pending" } }
);
businessRequestSchema.index({ status: 1, createdAt: -1 });

export const BusinessRequest = mongoose.model(
    "BusinessRequest",
    businessRequestSchema
);
