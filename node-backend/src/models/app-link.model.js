import mongoose from "mongoose";
import { VERIFICATION_STATES } from "../../../shared/app-verification.js";

// Email Sender OTP Studio অ্যাপ ↔ Sync লিংক ও ভেরিফিকেশন রেকর্ড (ইউনিক esAppId দিয়ে idempotent)
const appLinkSchema = new mongoose.Schema(
    {
        esAppId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            maxlength: 64
        },
        esOwnerId: {
            type: String,
            required: true,
            trim: true,
            maxlength: 64,
            index: true
        },
        esOwnerEmail: {
            type: String,
            trim: true,
            lowercase: true,
            maxlength: 160,
            default: ""
        },
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 60
        },
        domain: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 120,
            index: true
        },
        logoUrl: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        },
        websiteUrl: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        },
        // প্রতি অ্যাপে অপ্ট-ইন টগল (ডিফল্ট off)
        syncDeliveryEnabled: {
            type: Boolean,
            default: false
        },
        // শুধু সার্ভার বা অ্যাডমিন বদলাতে পারবে — অ্যাপ মালিক কখনো সরাসরি approved করতে পারবে না
        verification: {
            type: String,
            enum: VERIFICATION_STATES,
            default: "auto_approved",
            index: true
        },
        domainVerifyToken: {
            type: String,
            default: ""
        },
        domainVerified: {
            type: Boolean,
            default: false
        },
        domainVerifiedAt: {
            type: Date,
            default: null
        },
        domainVerifyMethod: {
            type: String,
            enum: ["none", "well_known", "dns_txt"],
            default: "none"
        },
        // অন্য মালিকের একই নামের সেন্ডার থাকলে অটো-মার্জ নয় — অ্যাডমিন রিভিউতে যাবে
        nameConflictWithSender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "BusinessSender",
            default: null
        },
        // Phase 5-এ approved হলে নিজস্ব BusinessSender এখানে লিংক হবে
        linkedSender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "BusinessSender",
            default: null
        },
        reviewNote: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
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
        requestedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

appLinkSchema.index({ verification: 1, createdAt: 1 });

export const AppLink = mongoose.model("AppLink", appLinkSchema);
