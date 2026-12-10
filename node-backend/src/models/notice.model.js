import mongoose, { Schema } from "mongoose";

// Notice sent by Admin/Super Admin (shown to everyone as a popup)
const noticeSchema = new Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 120 },
        body: { type: String, required: true, trim: true, maxlength: 1000 },
        // Optional image (Cloudinary URL)
        image: {
            url: { type: String, default: "" },
            publicId: { type: String, default: "" }
        },
        // Optional: shows a live countdown in the popup (e.g., "Offer ends in ...")
        countdownTo: { type: Date, default: null },
        // Sent by (platform admin / super admin)
        createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
        // Notice is no longer shown after this time (and auto-deleted via TTL index)
        expiresAt: { type: Date, required: true, index: true }
    },
    { timestamps: true }
);

noticeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 }); // Sweeper deletes the image first
noticeSchema.index({ createdAt: -1 });

export const Notice = mongoose.model("Notice", noticeSchema);

// Tracks who tapped "OK" on which notice. Separate collection to keep the notice document from bloating
const noticeAckSchema = new Schema(
    {
        notice: { type: Schema.Types.ObjectId, ref: "Notice", required: true },
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        // Automatically expires alongside the notice
        expiresAt: { type: Date, required: true }
    },
    { timestamps: true }
);

noticeAckSchema.index({ notice: 1, user: 1 }, { unique: true });
noticeAckSchema.index({ user: 1 });
noticeAckSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const NoticeAck = mongoose.model("NoticeAck", noticeAckSchema);
