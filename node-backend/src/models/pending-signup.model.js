import mongoose from "mongoose";

// Stores new user details until OTP is verified. Real User is created only upon valid OTP.
// Password is never stored in plaintext here either (bcrypt hash), nor is OTP (HMAC hash).
const pendingSignupSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        username: { type: String, required: true, lowercase: true, trim: true },
        fullName: { type: String, required: true, trim: true },
        // Phone is optional for Business registration, so required was removed
        phoneNumber: { type: String, trim: true, default: "" },
        accountType: {
            type: String,
            enum: ["user", "business"],
            default: "user"
        },
        businessName: {
            type: String,
            trim: true,
            maxlength: 60,
            default: ""
        },
        passwordHash: { type: String, required: true },
        avatar: { type: String, default: "" },

        otpHash: { type: String, required: true },
        otpExpiresAt: { type: Date, required: true },
        attempts: { type: Number, default: 0 },

        sendCount: { type: Number, default: 1 },
        lastSentAt: { type: Date, required: true },
        ipAddress: { type: String, default: null },

        // MongoDB automatically deletes the document at this time (TTL)
        expiresAt: { type: Date, required: true }
    },
    { timestamps: true }
);

// TTL index: MongoDB deletes the document once expiresAt passes (checked every ~1 minute)
pendingSignupSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PendingSignup = mongoose.model(
    "PendingSignup",
    pendingSignupSchema
);
