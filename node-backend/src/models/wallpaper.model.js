import mongoose, { Schema } from "mongoose";

// Chat wallpaper uploaded by Admin / Super Admin.
// "default" is not in a separate collection; it lives on the wallpaper's isDefault flag.
// User's own choice is stored in User.wallpaperChoice (null means "following default").
const wallpaperSchema = new Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 40 },
        image: {
            url: { type: String, required: true },
            publicId: { type: String, default: "" },
            width: { type: Number, default: 0 },
            height: { type: Number, default: 0 }
        },
        // Category reference. null means uncategorized (legacy uploaded wallpapers)
        category: { type: Schema.Types.ObjectId, ref: "WallpaperCategory", default: null, index: true },
        isDefault: { type: Boolean, default: false, index: true },
        // Timestamp when set as default, so if multiple isDefault flags ever exist, the most recent one wins
        defaultSetAt: { type: Date, default: null },
        createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
    },
    { timestamps: true }
);

wallpaperSchema.index({ createdAt: -1 });

export const Wallpaper = mongoose.model("Wallpaper", wallpaperSchema);
