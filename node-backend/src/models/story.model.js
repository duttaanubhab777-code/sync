import mongoose, { Schema } from "mongoose";
const storySchema = new Schema(
    {
        author: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        type: {
            type: String,
            enum: ["text", "image", "video"],
            required: true
        },
        // Text status content or photo caption

        caption: {
            type: String,
            trim: true,
            maxlength: 700,
            default: ""
        },
        // Background color for text status (e.g., "#0F4C3A")
        backgroundColor: {
            type: String,
            default: "#0F4C3A"
        },
        media: {
            url: { type: String, default: "" },
            publicId: { type: String, default: "" },
            mime: { type: String, default: "" },
            duration: { type: Number, default: 0 }
        },
        // Unique ID to prevent double-posting (sent from frontend)
        clientStoryId: { type: String, default: undefined },
        // Who viewed the status and when
        viewers: [
            {
                user: { type: Schema.Types.ObjectId, ref: "User" },
                viewedAt: { type: Date, default: Date.now }
            }
        ],
        // Who reacted with which emoji (one reaction per user)
        reactions: [
            {
                user: { type: Schema.Types.ObjectId, ref: "User" },
                emoji: { type: String, maxlength: 16 },
                reactedAt: { type: Date, default: Date.now },
                // Millisecond offset into the story when the reaction was sent (author sees the animation at that moment)
                offsetMs: { type: Number, min: 0 }
            }
        ],
        // Timestamp set to exactly 24 hours from creation
        expiresAt: {
            type: Date,
            required: true,
            default: () => new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
    },
    { timestamps: true }
);
// Text status requires text; image/video status requires media.url
storySchema.pre("validate", function () {
    if (this.type === "text") {
        if (!this.caption?.trim()) {
            this.invalidate("caption", "Text story needs some text");
        }
    } else if (!this.media?.url) {
        this.invalidate("media.url", `${this.type} story requires media.url`);
    }
});

// MongoDB TTL Index: automatically deletes the document once expiresAt is reached!
// Delay TTL by 1 hour: lets cloudinaryCleanup.service sweeper delete media first after expiry, then removes the document
storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });
// Prevent duplicate saves of the same clientStoryId for the same author (partial since legacy stories lack this field)
storySchema.index(
    { author: 1, clientStoryId: 1 },
    {
        unique: true,
        partialFilterExpression: { clientStoryId: { $type: "string" } }
    }
);
export const Story = mongoose.model("Story", storySchema);
