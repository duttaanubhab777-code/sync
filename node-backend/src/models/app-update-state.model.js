import mongoose, { Schema } from "mongoose";

// Latest Android build for which an update notification was sent (prevents sending duplicates for the same build).
// Single document only (key = "android").
const appUpdateStateSchema = new Schema(
    {
        key: { type: String, required: true, unique: true },
        lastNotifiedBuild: { type: Number, default: 0 },
        lastNotifiedAt: { type: Date, default: null },
        lastResult: {
            sent: { type: Number, default: 0 },
            total: { type: Number, default: 0 }
        }
    },
    { timestamps: true }
);

export const AppUpdateState = mongoose.model(
    "AppUpdateState",
    appUpdateStateSchema
);
