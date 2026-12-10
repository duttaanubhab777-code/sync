import mongoose, { Schema } from "mongoose";

const conversationSchema = new Schema(
    {
        type: {
            type: String,
            enum: ["direct", "group"],
            default: "direct"
        },
        members: [
            {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true
            }
        ],
        // Prevent accidentally creating two separate direct chats between the same pair (e.g., "userIdA_userIdB")
        pairKey: {
            type: String
        },

        // Identifies the official Sync group (cannot be deleted or left)
        isOfficial: {
            type: Boolean,
            default: false
        },
        systemKey: {
            type: String
        },

        //whatsapp group style feature

        groupName: {
            type: String,
            trim: true,
            maxlength: 100,
            default: ""
        },

        groupIcon: {
            type: String, //cloudinary URL
            default: ""
        },

        groupDescription: {
            type: String,
            default: "",
            maxlength: 500
        },

        // Group admins: single source of truth (regular members are not listed here)
        admins: [
            {
                type: Schema.Types.ObjectId,
                ref: "User"
            }
        ],

        createdBy: {
            type: Schema.Types.ObjectId,
            ref: "User"
        },

        onlyAdminCanMessage: {
            type: Boolean,
            default: false
        },

        // One-way DM for Business Official Sender (when true, only createdBy/sender can send messages)
        oneWay: {
            type: Boolean,
            default: false
        },

        // Cached last message preview for fast rendering in the chat list
        lastMessage: {
            messageId: { type: Schema.Types.ObjectId, ref: "Message" },
            text: { type: String, default: "" },
            type: { type: String, default: "text" },
            sender: { type: Schema.Types.ObjectId, ref: "User" },
            createdAt: { type: Date }
        },
        // Message pinned at the top of the chat (one at a time)
        pinnedMessage: {
            messageId: { type: Schema.Types.ObjectId, ref: "Message" },
            text: { type: String, default: "" },
            type: { type: String, default: "text" },
            senderName: { type: String, default: "" },
            pinnedBy: { type: Schema.Types.ObjectId, ref: "User" },
            pinnedAt: { type: Date }
        },
        // Users who pinned this chat to the top of their list and users who muted notifications
        pinnedBy: [
            {
                type: Schema.Types.ObjectId,
                ref: "User"
            }
        ],
        mutedBy: [
            {
                type: Schema.Types.ObjectId,
                ref: "User"
            }
        ],
        // Unread message count per user (userId -> count)
        unread: {
            type: Map,
            of: Number,
            default: {}
        }
    },
    { timestamps: true }
);

// Index for fast loading of a user's chat list
conversationSchema.index({ members: 1, updatedAt: -1 });

// pairKey exists only on direct chats, not groups (unique check applies only when it's a string)
conversationSchema.index(
    { pairKey: 1 },
    { unique: true, partialFilterExpression: { pairKey: { $type: "string" } } }
);

// Ensure the official system group is never duplicated
conversationSchema.index(
    { systemKey: 1 },
    { unique: true, partialFilterExpression: { systemKey: { $type: "string" } } }
);

const idOf = v => String(v?._id ?? v);

conversationSchema.pre("validate", function () {
    // Deduplicate members
    const seen = new Set();
    this.members = this.members.filter(m => {
        const key = idOf(m);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });

    if (this.type === "direct") {
        if (this.members.length !== 2) {
            this.invalidate(
                "members",
                "A direct chat must have exactly 2 members"
            );
            return;
        }
        this.pairKey = this.members.map(idOf).sort().join("_");
        // Clear group-only fields on direct chats
        this.admins = [];
        this.groupName = "";
        this.groupIcon = "";
        this.groupDescription = "";
        this.onlyAdminCanMessage = false;
        return;
    }

    // ---------- group ----------
    this.pairKey = undefined;

    // The official group's createdBy is a system account, so do not add it as a member
    if (!this.isOfficial && this.createdBy && !seen.has(idOf(this.createdBy))) {
        this.members.push(this.createdBy);
        seen.add(idOf(this.createdBy));
    }

    if (!this.groupName?.trim()) {
        this.invalidate("groupName", "Group name is required");
    }
    if (!this.isOfficial && this.members.length < 2) {
        this.invalidate("members", "A group must have at least 2 members");
    }

    // Admins must be members (remove non-members from admins) + deduplicate
    const adminSeen = new Set();
    this.admins = this.admins.filter(a => {
        const key = idOf(a);
        if (!seen.has(key) || adminSeen.has(key)) return false;
        adminSeen.add(key);
        return true;
    });

    // Regular groups must always have at least one admin (official group admins come from platform roles)
    if (!this.isOfficial && this.admins.length === 0 && this.members.length > 0) {
        const creatorIsMember =
            this.createdBy && seen.has(idOf(this.createdBy));
        this.admins = [creatorIsMember ? this.createdBy : this.members[0]];
    }
});

conversationSchema.methods.isMember = function (userId) {
    return this.members.some(m => idOf(m) === String(userId));
};

conversationSchema.methods.isGroupAdmin = function (userId) {
    return (
        this.type === "group" &&
        this.admins.some(a => idOf(a) === String(userId))
    );
};

// When onlyAdminCanMessage is enabled, only group admins can send messages
conversationSchema.methods.canSendMessage = function (userId) {
    if (!this.isMember(userId)) return false;
    if (this.oneWay) {
        return String(userId) === String(this.createdBy);
    }
    if (this.type === "group" && this.onlyAdminCanMessage) {
        return this.isGroupAdmin(userId);
    }
    return true;
};

export const Conversation = mongoose.model("Conversation", conversationSchema);
