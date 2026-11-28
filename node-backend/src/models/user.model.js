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

        phoneNumber: {
            type: String, // phone number  string beacuse +91 etc
            required: true,
            unique: true,
            trim: true,
            index: true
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

// validate এর আগেই role ঠিক করা হয়, যাতে role/isSuperAdmin কখনো অসঙ্গত না হয়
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
