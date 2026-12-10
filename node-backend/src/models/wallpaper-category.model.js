import mongoose, { Schema } from "mongoose";

// Wallpaper category (Super Hero, Nature...).
// Lower order appears first. New categories are always appended at the end.
// isSystem = true marks the pinned first category (Super Hero), which cannot be deleted.
const wallpaperCategorySchema = new Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 30 },
        order: { type: Number, default: 0, index: true },
        isSystem: { type: Boolean, default: false },
        createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null }
    },
    { timestamps: true }
);

export const WallpaperCategory = mongoose.model("WallpaperCategory", wallpaperCategorySchema);

// Pre-seeded categories on first startup (Super Hero first, remaining ones in arbitrary order)
export const DEFAULT_WALLPAPER_CATEGORIES = [
    "Super Hero",
    "Nature",
    "Anime",
    "Cars & Bikes",
    "Space",
    "Dark & Minimal",
    "Love",
    "Gaming",
    "Islamic",
    "Abstract"
];
