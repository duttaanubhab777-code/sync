import mongoose, { Schema } from "mongoose";
import { pickContact, pickLocation } from "../utils/attachments.js";

const messageSchema = new Schema(
    {
        conversationId: {
            type: Schema.Types.ObjectId,
            ref: "Conversation",
            required: true
        },
        sender: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        // Unique ID sent by the frontend (prevents duplicate message saves on network issues)
        clientMsgId: {
            type: String,
            required: true
        },
        type: {
            type: String,
            enum: ["text", "image", "video", "audio", "file", "location", "contact", "poll"],
            default: "text"
        },
        text: {
            type: String,
            trim: true,
            maxlength: 4000,
            default: ""
        },
        // Renders special card palettes for official welcome and broadcast messages
        card: {
            kind: { type: String, enum: ["welcome", "broadcast", "business", "otp"] },
            name: { type: String, trim: true, maxlength: 100 },
            title: { type: String, trim: true, maxlength: 120 },
            body: { type: String, trim: true, maxlength: 1500 },
            tag: { type: String, trim: true, maxlength: 40 },
            senderName: { type: String, trim: true, maxlength: 60 },
            senderAvatar: { type: String, trim: true, maxlength: 500 },
            code: { type: String, trim: true, maxlength: 16 },
            fields: [{ label: String, value: String, _id: false }],
            expiresAt: { type: Date },
            disappearsAfterHours: { type: Number },
            redacted: { type: Boolean, default: false }
        },
        // Set only on OTP messages — MongoDB TTL index automatically deletes the entire OTP message after 24 hours (no cronjob)
        otpExpireAt: { type: Date },
        // Group poll question and options
        poll: {
            question: { type: String, trim: true, maxlength: 200 },
            allowMultiple: { type: Boolean, default: false },
            options: [
                {
                    _id: false,
                    id: { type: String, required: true },
                    text: { type: String, trim: true, maxlength: 100 },
                    votes: [{ type: Schema.Types.ObjectId, ref: "User" }]
                }
            ]
        },
        // Message reactions (emoji + who reacted)
        reactions: [
            {
                _id: false,
                emoji: { type: String, required: true, maxlength: 16 },
                user: { type: Schema.Types.ObjectId, ref: "User", required: true },
                createdAt: { type: Date, default: Date.now }
            }
        ],
        editedAt: {
            type: Date,
            default: null
        },
        forwarded: {
            type: Boolean,
            default: false
        },
        media: {
            url: { type: String },
            publicId: { type: String },
            mime: { type: String },
            fileName: { type: String, trim: true, maxlength: 180 },
            bytes: { type: Number },
            width: { type: Number },
            height: { type: Number },
            duration: { type: Number }
        },
        // Coordinates and address for location messages
        location: {
            lat: { type: Number, min: -90, max: 90 },
            lng: { type: Number, min: -180, max: 180 },
            accuracy: { type: Number, min: 0 },
            address: { type: String, trim: true, maxlength: 240 }
        },
        // Name and phone number for contact cards
        contact: {
            name: { type: String, trim: true, maxlength: 100 },
            phones: [{ type: String, trim: true, maxlength: 32 }]
        },

        //whatsapp style swipe reply to feature

        replyTo: {
            type: Schema.Types.ObjectId,
            ref: "Message",
            default: null
        },
        // Small snapshot of the story when replying to it (remains visible in chat even after the story expires)
        storyReply: {
            storyId: { type: Schema.Types.ObjectId },
            authorId: { type: Schema.Types.ObjectId, ref: "User" },
            type: { type: String, enum: ["text", "image", "video"] },
            caption: { type: String, maxlength: 160 },
            backgroundColor: { type: String },
            thumbnail: { type: String }
        },
        status: {
            type: String,
            enum: ["sent", "delivered", "seen"],
            default: "sent"
        },

        deliveredTo: [
            {
                user: { type: Schema.Types.ObjectId, ref: "User" },
                deliveredAt: { type: Date, default: Date.now }
            }
        ],
        seenBy: [
            {
                user: { type: Schema.Types.ObjectId, ref: "User" },
                seenAt: { type: Date, default: Date.now }
            }
        ],
        // "Delete for everyone" sets this flag instead of removing the document
        deletedForEveryone: {
            type: Boolean,
            default: false
        },
        hidden: {
            type: Boolean,
            default: false
        }
    },
    { timestamps: true }
);

// Text messages require content, location/contact require their own payloads, and media types require media.url
messageSchema.pre("validate", function () {
    if (this.deletedForEveryone) return;
    if (this.type === "text") {
        if (!this.text?.trim()) {
            this.invalidate("text", "Text message cannot be empty");
        }
    } else if (this.type === "location") {
        const clean = pickLocation(this.location);
        if (!clean) {
            this.invalidate(
                "location",
                "Location message requires valid latitude (-90..90) and longitude (-180..180)"
            );
        } else {
            this.location = clean;
        }
    } else if (this.type === "contact") {
        const clean = pickContact(this.contact);
        if (!clean) {
            this.invalidate(
                "contact",
                "Contact message requires a valid name and at least one valid phone number"
            );
        } else {
            this.contact = clean;
        }
    } else if (this.type === "poll") {
        const q = String(this.poll?.question || "").trim();
        const opts = Array.isArray(this.poll?.options) ? this.poll.options : [];
        if (!q || opts.length < 2 || opts.length > 6) {
            this.invalidate(
                "poll",
                "Poll requires a question and 2 to 6 options"
            );
        }
    } else if (!this.media?.url) {
        this.invalidate("media.url", `${this.type} message requires media.url`);
    }
});

// Index for paginating older chat messages
messageSchema.index({ conversationId: 1, _id: -1 });

// Check whether another message still references the same file before deleting media
messageSchema.index(
    { "media.url": 1 },
    { partialFilterExpression: { "media.url": { $type: "string" } } }
);

// Unique index for idempotency so the same message is never saved twice
messageSchema.index({ sender: 1, clientMsgId: 1 }, { unique: true });

messageSchema.index({ otpExpireAt: 1 }, { expireAfterSeconds: 0 });

export const Message = mongoose.model("Message", messageSchema);
