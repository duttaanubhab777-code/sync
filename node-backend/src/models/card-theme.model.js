import mongoose from "mongoose";

// Central Sync card theme registry overrides/custom themes (safe tokens only, never raw HTML/CSS)
const cardThemeSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            maxlength: 40
        },
        version: {
            type: Number,
            default: 1,
            min: 1
        },
        // Must be marked deprecated before deleting
        status: {
            type: String,
            enum: ["active", "deprecated", "deleted"],
            default: "active",
            index: true
        },
        label: { type: String, required: true, trim: true, maxlength: 50 },
        tag: { type: String, trim: true, maxlength: 40, default: "" },
        desc: { type: String, trim: true, maxlength: 140, default: "" },
        accentColor: { type: String, required: true, trim: true, maxlength: 7 },
        icon: { type: String, default: "sparkles", maxlength: 30 },
        layoutVariant: { type: String, default: "standard", maxlength: 30 },
        palette: { type: mongoose.Schema.Types.Mixed, default: null },
        fonts: { type: mongoose.Schema.Types.Mixed, default: null },
        otpTemplate: { type: String, default: "", maxlength: 400 },
        deprecatedAt: { type: Date, default: null },
        deletedAt: { type: Date, default: null },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
    },
    { timestamps: true }
);

export const CardTheme = mongoose.model("CardTheme", cardThemeSchema);
