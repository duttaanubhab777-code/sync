import mongoose from "mongoose";

// Holds the OTP during "Forgot password". Never stored in plaintext (HMAC hash).
// One document per email; automatically deleted by MongoDB TTL on expiry.
const passwordResetSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        otpHash: { type: String, required: true },
        otpExpiresAt: { type: Date, required: true },
        attempts: { type: Number, default: 0 },

        sendCount: { type: Number, default: 1 },
        lastSentAt: { type: Date, required: true },
        ipAddress: { type: String, default: null },

        expiresAt: { type: Date, required: true }
    },
    { timestamps: true }
);

passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordReset = mongoose.model(
    "PasswordReset",
    passwordResetSchema
);
