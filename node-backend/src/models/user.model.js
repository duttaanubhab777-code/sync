import mongoose from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import {
    getAccessSecret,
    getRefreshSecret,
    getAccessExpiry
} from "../utils/token.js";
import { isSuperAdminEmail } from "../utils/superAdmin.js";

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true
        },
        fullName: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        // সাধারণ ইউজারের ফোন বাধ্যতামূলক; Business ও sender-এর ঐচ্ছিক (partial unique index db.js-এ)
        phoneNumber: {
            type: String,
            trim: true,
            default: undefined
        },
        password: {
            type: String,
            required: true
        },

        avatar: {
            type: String, //cloudnary URL
            default: ""
        },

        lastSeen: { type: Date, default: null },

        blockedUser: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],

        ipAddress: {
            type: String,
            default: null
        },
        loginHistory: {
            type: [
                {
                    ipAddress: { type: String },
                    loginTime: { type: Date, default: Date.now }
                }
            ],
            select: false
        },
        role: {
            type: String,
            enum: ["user", "admin", "superAdmin"],
            default: "user",
            index: true
        },
        isSuperAdmin: {
            type: Boolean,
            default: false
        },
        isBlocked: {
            type: Boolean,
            default: false
        },
        // Sync-এর অফিশিয়াল সিস্টেম অ্যাকাউন্ট (লগইন করা যায় না, ভেরিফায়েড ব্যাজ থাকে)
        isOfficial: {
            type: Boolean,
            default: false,
            index: true
        },

        // Business অ্যাকাউন্ট ফিল্ডসমূহ ("user" = সাধারণ, "business" = Business মালিক, "sender" = official DM পরিচয়)
        accountType: {
            type: String,
            enum: ["user", "business", "sender"],
            default: "user",
            index: true
        },
        businessStatus: {
            type: String,
            enum: ["none", "pending", "approved", "rejected", "suspended"],
            default: "none",
            index: true
        },
        businessName: {
            type: String,
            trim: true,
            maxlength: 60,
            default: ""
        },
        businessApprovedAt: {
            type: Date,
            default: null
        },
        senderLimit: {
            type: Number,
            default: 5
        },
        ownerBusiness: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // Android অ্যাপের কোন build-এ ইউজার সর্বশেষ দেখা গেছে (User-Agent "SyncApp/1.0.<build>" থেকে)।
        // null = অ্যাপে কখনো দেখা যায়নি (ওয়েব ইউজার বা পুরনো ডাটা), 0 = build নম্বরহীন খুব পুরনো APK।
        // শুধু অ্যাপের রিকোয়েস্টে বদলায়, তাই একই ইউজার ওয়েবে ঢুকলেও এটা মুছে যায় না।
        androidBuild: { type: Number, default: null, index: true },
        androidSeenAt: { type: Date, default: null },

        // ইউজারের বেছে নেওয়া chat wallpaper (Wallpaper-এর _id)।
        // null মানে কিছু বাছেনি, তাই admin-এর default wallpaper-ই দেখবে (default বদলালে সাথে সাথে বদলাবে)।
        wallpaperChoice: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Wallpaper",
            default: null
        },

        //whatsapp style bio

        about: {
            type: String,
            default: "Hello ! I am using Sync 😃",
            maxlength: 140
        },

        // পাসওয়ার্ড শেষ কখন বদলেছে: এর আগে ইস্যু হওয়া সব access token অকেজো হয়ে যায়
        passwordChangedAt: { type: Date, default: null },

        // প্রতিটা ডিভাইসের refresh token-এর SHA-256 hash (সর্বোচ্চ ৫টা), যাতে এক ডিভাইসে লগইন করলে আরেকটা লগআউট না হয়
        refreshTokens: {
            type: [String],
            default: [],
            select: false
        }
    },
    { timestamps: true }
);

// validate এর আগেই role ও phone নিয়ম ঠিক করা হয়
userSchema.pre("validate", function () {
    // SUPER_ADMIN_EMAILS (.env) তালিকার ইমেইলে register বা save করলেই Super Admin
    if (isSuperAdminEmail(this.email)) {
        this.isSuperAdmin = true;
    }

    // Super Admin not blocked
    if (this.isSuperAdmin) {
        this.role = "superAdmin";
        this.isBlocked = false;
    }

    // কখনো খালি স্ট্রিং "" সংরক্ষণ নয় (নইলে partial unique index-এ duplicate হবে)
    if (this.phoneNumber === "" || this.phoneNumber === null) {
        this.phoneNumber = undefined;
    }

    // সাধারণ ইউজার ও admin-এর ফোন লাগবেই; Business, sender ও official Sync-এর ঐচ্ছিক
    const phoneOptional =
        this.accountType === "business" ||
        this.accountType === "sender" ||
        this.isOfficial;
    if (!phoneOptional && !this.phoneNumber) {
        this.invalidate("phoneNumber", "Phone number is required");
    }
});

userSchema.pre("save", async function () {
    // OTP দিয়ে register হলে password আগেই hash করা থাকে, তাই আবার hash করা হবে না
    if (!this.isModified("password") || this.$locals?.skipHash) return;

    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

// Node ও Python দুই সার্ভিসেই যেন একই token কাজ করে, তাই payload-এ id আর _id দুটোই আছে
userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            id: this._id.toString(),
            _id: this._id.toString(),
            email: this.email,
            username: this.username,
            fullName: this.fullName
        },
        getAccessSecret(),
        { expiresIn: getAccessExpiry() }
    );
};

userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        {
            id: this._id.toString(),
            _id: this._id.toString(),
            // refresh token যেন access token হিসেবে চলতে না পারে
            tokenType: "refresh"
        },
        getRefreshSecret(),
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY || "30d",
            jwtid: randomUUID()
        }
    );
};

// আগের বানান-ভুল নামগুলোও রাখা হলো, যাতে কোথাও পুরনো নামে কল করলে এরর না দেয়
userSchema.methods.genarateAccessToken = userSchema.methods.generateAccessToken;
userSchema.methods.genarateRefreshToken =
    userSchema.methods.generateRefreshToken;

userSchema.plugin(mongooseAggregatePaginate);

export const User = mongoose.model("User", userSchema);
