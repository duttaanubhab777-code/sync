import mongoose from "mongoose";

// BusinessSender: একটা Business অ্যাকাউন্টের একেকটা অফিশিয়াল DM পরিচয় (যেমন একেকটা ওয়েবসাইট/ব্র্যান্ডের জন্য)
const businessSenderSchema = new mongoose.Schema(
    {
        // Business মালিক User
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        // চ্যাটে যে identity User হিসেবে দেখায় (accountType: "sender", লগইন বন্ধ)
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
        // অনুমোদিত ওয়েবসাইট ডোমেইন (যেমন "acme.com") — মেসেজ লিংক যাচাইয়ের জন্য
        domain: {
            type: String,
            trim: true,
            lowercase: true,
            maxlength: 120,
            default: ""
        },
        // API key-র পাবলিক প্রিফিক্স ("sk_live_ab12cd34") — শুধু খোঁজা ও দেখানোর জন্য
        keyPrefix: {
            type: String,
            required: true,
            unique: true
        },
        // API key-র secret অংশের SHA-256 hash (আসল key কখনো DB-তে থাকে না)
        keyHash: {
            type: String,
            required: true,
            select: false
        },
        // ড্যাশবোর্ডে "Copy key" করার জন্য AES-256-GCM এনক্রিপ্টেড কী (কখনো plaintext নয়, auth-এ keyHash-ই চলে)
        keyEncrypted: {
            type: String,
            default: "",
            select: false
        },
        // active = চালু, suspended = সাময়িক বন্ধ, revoked = স্থায়ীভাবে বাতিল (চ্যাট ইতিহাস বজায় থাকে)
        status: {
            type: String,
            enum: ["active", "suspended", "revoked"],
            default: "active",
            index: true
        },
        // বন্ধ রাখা হয়েছে: Sync কখনো ইমেইল পাঠায় না (Vercel API এই মান আর পড়ে না)
        emailFallback: {
            type: Boolean,
            default: false
        },
        // First-party প্ল্যাটফর্ম ফ্ল্যাগ (যেমন Email Sender) — শুধু Super Admin বা সার্ভার কনফিগ বদলাতে পারবে, কখনোই পাবলিক API দিয়ে নয়
        // Email Sender OTP Studio অ্যাপের ইউনিক আইডি (Phase 5 — idempotent 1-to-1 লিংক)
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
        // First-party সেন্ডারের জন্য উচ্চ সেফটি সিলিং (কখনো অসীম নয়)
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
