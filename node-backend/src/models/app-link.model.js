import mongoose from "mongoose";
import { VERIFICATION_STATES } from "../../../shared/app-verification.js";

// Email Sender OTP Studio app ↔ Sync link and verification record (idempotent via unique esAppId)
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
        // Per-app opt-in toggle (default off)
        syncDeliveryEnabled: {
            type: Boolean,
            default: false
        },
        // Only the server or an admin can change this — app owners can never self-approve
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
        // Do not auto-merge if another owner has a sender with the same name — route to admin review
        nameConflictWithSender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "BusinessSender",
            default: null
        },
        // Linked to its own BusinessSender here once approved in Phase 5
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
