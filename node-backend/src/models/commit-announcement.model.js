import mongoose, { Schema } from "mongoose";

// Tracks announcements sent from GitHub commits so the same commit is never announced twice
const commitAnnouncementSchema = new Schema(
    {
        sha: { type: String, required: true, unique: true, index: true },
        // When a single summary covers multiple commits, the remaining SHAs are also stored here
        subject: { type: String, default: "", maxlength: 200 },
        tag: { type: String, default: "Update", maxlength: 40 },
        deliveredCount: { type: Number, default: 0 },
        groupPosted: { type: Boolean, default: false },
        announcedAt: { type: Date, default: Date.now }
    },
    { timestamps: false }
);

export const CommitAnnouncement =
    mongoose.models.CommitAnnouncement ||
    mongoose.model("CommitAnnouncement", commitAnnouncementSchema);
