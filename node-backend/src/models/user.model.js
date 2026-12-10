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

        // Phone is required for regular users; optional for Business and sender accounts (partial unique index in db.js)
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
        // Sync's official system account (cannot log in, displays verified badge)
        isOfficial: {
            type: Boolean,
            default: false,
            index: true
        },

        // Business account fields ("user" = regular, "business" = Business owner, "sender" = official DM identity)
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

        // Latest Android app build the user was seen on (from User-Agent "SyncApp/1.0.<build>").
        // null = never seen on app (web user or legacy data), 0 = very old APK without build number.
        // Updated only on app requests, so logging in on web does not overwrite it.
        androidBuild: { type: Number, default: null, index: true },
        androidSeenAt: { type: Date, default: null },

        // User's chosen chat wallpaper (Wallpaper _id).
        // null means no custom choice, so it follows the admin's default wallpaper (updates immediately when default changes).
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

        // Last password change timestamp: all access tokens issued before this are invalidated
        passwordChangedAt: { type: Date, default: null },

        // SHA-256 hashes of per-device refresh tokens (max 5), so logging in on one device doesn't log out another
        refreshTokens: {
            type: [String],
            default: [],
            select: false
        }
    },
    { timestamps: true }
);

// Normalize role and phone rules before validation
userSchema.pre("validate", function () {
    // Automatically promote to Super Admin on register/save if email is in SUPER_ADMIN_EMAILS (.env)
    if (isSuperAdminEmail(this.email)) {
        this.isSuperAdmin = true;
    }

    // Super Admin not blocked
    if (this.isSuperAdmin) {
        this.role = "superAdmin";
        this.isBlocked = false;
    }

    // Never store an empty string "" (otherwise it triggers duplicate errors on the partial unique index)
    if (this.phoneNumber === "" || this.phoneNumber === null) {
        this.phoneNumber = undefined;
    }

    // Phone is required for regular users and admins; optional for Business, sender, and official Sync accounts
    const phoneOptional =
        this.accountType === "business" ||
        this.accountType === "sender" ||
        this.isOfficial;
    if (!phoneOptional && !this.phoneNumber) {
        this.invalidate("phoneNumber", "Phone number is required");
    }
});

userSchema.pre("save", async function () {
    // Password is already hashed when registering via OTP, so skip hashing again
    if (!this.isModified("password") || this.$locals?.skipHash) return;

    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

// Include both id and _id in the payload so the same token works across both Node and Python services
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
            // Prevent refresh tokens from being accepted as access tokens
            tokenType: "refresh"
        },
        getRefreshSecret(),
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY || "30d",
            jwtid: randomUUID()
        }
    );
};

// Retain previously misspelled names so legacy callers do not break
userSchema.methods.genarateAccessToken = userSchema.methods.generateAccessToken;
userSchema.methods.genarateRefreshToken =
    userSchema.methods.generateRefreshToken;

userSchema.plugin(mongooseAggregatePaginate);

export const User = mongoose.model("User", userSchema);
