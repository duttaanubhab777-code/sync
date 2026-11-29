import mongoose from "mongoose";

// "আমাকে Business করুন" অনুরোধ (সরাসরি Business রেজিস্ট্রেশন ও সাধারণ ইউজারের upgrade — দুটোই এখানে জমা হয়)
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
        // signup = রেজিস্ট্রেশনের সময় সরাসরি Business বেছে নিয়েছে; upgrade = পরে প্রোফাইল/Business পেজ থেকে আবেদন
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
        // reject হলে অ্যাডমিনের দেওয়া কারণ
        note: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        }
    },
    { timestamps: true }
);

// একজন ইউজারের একসাথে একটাই pending অনুরোধ থাকতে পারবে
businessRequestSchema.index(
    { user: 1 },
    { unique: true, partialFilterExpression: { status: "pending" } }
);
businessRequestSchema.index({ status: 1, createdAt: -1 });

export const BusinessRequest = mongoose.model(
    "BusinessRequest",
    businessRequestSchema
);
