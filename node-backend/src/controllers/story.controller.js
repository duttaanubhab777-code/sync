import { Story } from "../models/story.model.js";
import { User } from "../models/user.model.js";
import { Conversation } from "../models/conversation.model.js";
import { Message } from "../models/message.model.js";
import { Notification } from "../models/notification.model.js";
import { sendPushToUser } from "../services/push.service.js";
import crypto from "node:crypto";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertObjectId, PUBLIC_USER_FIELDS } from "../utils/helpers.js";
import { isValidCloudinaryUrl, pickMedia } from "../utils/cloudinary.js";
import { emitToUsers, getContactIds } from "../services/conversation.service.js";
import { cleanupInBackground } from "../services/cloudinaryCleanup.service.js";

const send = (res, status, data, message) =>
    res.status(status).json(new ApiResponse(status, data, message));

const optimizeAvatarForPush = url => {
    if (!url || !url.includes("/image/upload/")) return "";
    const [head, tail] = url.split("/image/upload/");
    if (/^[a-z]{1,3}_[^/]+(,[^/]+)*\//i.test(tail)) return url;
    return `${head}/image/upload/w_192,h_192,c_fill,g_face,q_auto,f_png/${tail}`;
};

// Users whose stories I can view = my contacts (direct chat partners), excluding blocked relationships
const visibleAuthorIds = async me => {
    const contacts = await getContactIds(me);
    if (contacts.length === 0) return [];
    const myBlocked = new Set((await User.findById(me).select("blockedUser").lean())?.blockedUser?.map(String) || []);
    const blockedMe = await User.find(
        { _id: { $in: contacts }, blockedUser: me },
        { _id: 1 }
    ).lean();
    const blockedMeSet = new Set(blockedMe.map(u => String(u._id)));
    return contacts.filter(id => !myBlocked.has(id) && !blockedMeSet.has(id));
};

// Summary of reactions: { "❤": 3, "😂": 1 }
const summarizeReactions = reactions => {
    const out = {};
    for (const r of reactions || []) {
        if (!r?.emoji) continue;
        out[r.emoji] = (out[r.emoji] || 0) + 1;
    }
    return out;
};

// Approximate story duration in ms: video = actual duration, image/text = max play time
const storyLengthMs = s =>
    s.type === "video" && Number(s.media?.duration) > 0
        ? Number(s.media.duration) * 1000
        : 12000;

// Reaction timeline for the author.
// New reactions store offsetMs. Pre-update reactions lack it, so estimate using time from viewer's "view start" (viewedAt)
// to reaction (reactedAt); if the estimate exceeds story duration (e.g., re-watched later and reacted),
// skip it rather than playing the animation at the wrong time.
const buildReactionTimeline = s => {
    const lenMs = storyLengthMs(s);
    const viewedAtByUser = new Map(
        (s.viewers || []).map(v => [String(v.user?._id || v.user), v.viewedAt])
    );
    const out = [];
    for (const r of s.reactions || []) {
        if (!r?.emoji || !r.user) continue;
        const userId = String(r.user?._id || r.user);
        let offsetMs = null;
        if (Number.isFinite(Number(r.offsetMs)) && r.offsetMs !== null && r.offsetMs !== undefined) {
            offsetMs = Math.max(0, Math.round(Number(r.offsetMs)));
        } else {
            const viewedAt = viewedAtByUser.get(userId);
            const est = viewedAt && r.reactedAt ? new Date(r.reactedAt) - new Date(viewedAt) : NaN;
            if (Number.isFinite(est) && est >= 0 && est <= lenMs) offsetMs = Math.round(est);
        }
        if (offsetMs === null) continue;
        out.push({ userId, emoji: r.emoji, offsetMs });
    }
    return out.sort((a, b) => a.offsetMs - b.offsetMs);
};

const toPublicStory = (s, me) => ({
    _id: s._id,
    type: s.type,
    caption: s.caption,
    backgroundColor: s.backgroundColor,
    media: s.media?.url ? s.media : null,
    createdAt: s.createdAt,
    expiresAt: s.expiresAt,
    viewCount: s.viewers?.length || 0,
    seen: (s.viewers || []).some(v => String(v.user) === me),
    reactionCount: (s.reactions || []).length,
    reactionSummary: summarizeReactions(s.reactions),
    myReaction:
        (s.reactions || []).find(r => String(r.user) === me)?.emoji || null,
    // Author only: who reacted with which emoji at which millisecond (played as an animation during story playback)
    ...(String(s.author?._id || s.author) === me
        ? { reactionTimeline: buildReactionTimeline(s) }
        : {})
});

// Deduplicate concurrent requests for the same story from the same author (double-tap/retry) so it's created only once
const creating = new Map();
const DUPLICATE_WINDOW_MS = 30 * 1000;

// POST /api/v1/stories   body: { type, caption?, backgroundColor?, media?, clientStoryId? }  (auto-deletes after 24 hours)
export const createStory = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const { type, caption, backgroundColor, media, clientStoryId } = req.body;

    let cleanMedia;
    if (type === "text") {
        if (!caption) throw new ApiError(400, "Text story needs some text");
    } else {
        cleanMedia = pickMedia(media);
        if (!cleanMedia?.url || !isValidCloudinaryUrl(cleanMedia.url)) {
            throw new ApiError(400, "Invalid media URL");
        }
    }

    const key = clientStoryId
        ? `${me}|id|${clientStoryId}`
        : `${me}|${type}|${backgroundColor}|${caption}|${cleanMedia?.url || ""}`;

    const build = async () => {
        // 1) If already created with the same clientStoryId, return that one
        if (clientStoryId) {
            const existing = await Story.findOne({
                author: me,
                clientStoryId
            }).lean();
            if (existing) return { story: existing, created: false };
        } else {
            // 2) Legacy frontend (no clientStoryId): skip creating a new one if an identical story was posted within 30 seconds
            const recent = await Story.findOne({
                author: me,
                type,
                caption,
                "media.url": cleanMedia?.url || "",
                createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) }
            })
                .sort({ createdAt: -1 })
                .lean();
            if (recent) return { story: recent, created: false };
        }

        try {
            const doc = await Story.create({
                author: me,
                type,
                caption,
                backgroundColor,
                media: cleanMedia,
                clientStoryId
            });
            return { story: doc.toObject(), created: true };
        } catch (err) {
            // If two requests arrive simultaneously, the unique index blocks one → return whichever was saved
            if (err?.code === 11000 && clientStoryId) {
                const existing = await Story.findOne({
                    author: me,
                    clientStoryId
                }).lean();
                if (existing) return { story: existing, created: false };
            }
            throw err;
        }
    };

    let job = creating.get(key);
    if (!job) {
        job = build().finally(() => creating.delete(key));
        creating.set(key, job);
    }
    const { story, created } = await job;

    // Notify contacts only when newly created, not on duplicate retries
    if (created && !job.__notified) {
        job.__notified = true;
        const contacts = await visibleAuthorIds(me);
        emitToUsers(req.app.get("io"), contacts, "story:new", {
            storyId: story._id,
            authorId: me
        });
    }
    send(
        res,
        created ? 201 : 200,
        toPublicStory(story, me),
        created ? "Story posted" : "Story already posted"
    );
});

// GET /api/v1/stories   — active stories from me + contacts, grouped by author
// [{ author, stories: [...], hasUnseen, isMine }]  (mine first, then unseen first)
export const getStoryFeed = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const authors = [me, ...(await visibleAuthorIds(me))];

    const stories = await Story.find({
        author: { $in: authors },
        expiresAt: { $gt: new Date() }
    })
        .sort({ createdAt: 1 })
        .populate({ path: "author", select: PUBLIC_USER_FIELDS })
        .lean();

    const byAuthor = new Map();
    for (const s of stories) {
        if (!s.author) continue; // In case the author's account was deleted
        const key = String(s.author._id);
        if (!byAuthor.has(key)) {
            byAuthor.set(key, {
                author: s.author,
                stories: [],
                hasUnseen: false,
                isMine: key === me
            });
        }
        const group = byAuthor.get(key);
        const pub = toPublicStory(s, me);
        group.stories.push(pub);
        if (!pub.seen && !group.isMine) group.hasUnseen = true;
    }

    const groups = [...byAuthor.values()].sort((a, b) => {
        if (a.isMine !== b.isMine) return a.isMine ? -1 : 1;
        if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
        const lastA = a.stories[a.stories.length - 1].createdAt;
        const lastB = b.stories[b.stories.length - 1].createdAt;
        return new Date(lastB) - new Date(lastA);
    });
    send(res, 200, groups);
});

// POST /api/v1/stories/:id/view   — mark story viewed (author is notified in real time)
export const viewStory = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const id = assertObjectId(req.params.id, "story id");

    const story = await Story.findOne({
        _id: id,
        expiresAt: { $gt: new Date() }
    })
        .select("author")
        .lean();
    if (!story) throw new ApiError(404, "Story not found");

    const authorId = String(story.author);
    if (authorId === me) return send(res, 200, null, "OK");

    if (!(await visibleAuthorIds(me)).includes(authorId)) {
        throw new ApiError(404, "Story not found");
    }

    const result = await Story.updateOne(
        { _id: id, "viewers.user": { $ne: me } },
        { $push: { viewers: { user: me, viewedAt: new Date() } } }
    );
    if (result.modifiedCount > 0) {
        emitToUsers(req.app.get("io"), [authorId], "story:viewed", {
            storyId: id,
            viewer: {
                _id: me,
                username: req.user.username,
                fullName: req.user.fullName,
                avatar: req.user.avatar
            },
            viewedAt: new Date()
        });
    }
    send(res, 200, null, "OK");
});

// GET /api/v1/stories/:id/viewers   — author only
export const getStoryViewers = asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, "story id");
    const story = await Story.findOne({
        _id: id,
        author: req.user._id,
        expiresAt: { $gt: new Date() }
    })
        .populate({ path: "viewers.user", select: PUBLIC_USER_FIELDS })
        .lean();
    if (!story) throw new ApiError(404, "Story not found");

    const reactionByUser = new Map(
        (story.reactions || []).map(r => [String(r.user), r.emoji])
    );
    const viewers = (story.viewers || [])
        .filter(v => v.user)
        .map(v => ({
            ...v,
            reaction: reactionByUser.get(String(v.user._id)) || null
        }))
        .sort((a, b) => new Date(b.viewedAt) - new Date(a.viewedAt));
    send(res, 200, viewers);
});

// DELETE /api/v1/stories/:id   — author only
export const deleteStory = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const id = assertObjectId(req.params.id, "story id");

    const deletedStory = await Story.findOneAndDelete({ _id: id, author: me })
        .select("media.url")
        .lean();
    if (!deletedStory) throw new ApiError(404, "Story not found");
    cleanupInBackground([deletedStory.media?.url]);

    const contacts = await visibleAuthorIds(me);
    emitToUsers(req.app.get("io"), contacts, "story:deleted", {
        storyId: id,
        authorId: me
    });
    send(res, 200, null, "Story deleted");
});

// ---------- react / reply ----------

// Verify permission to view the story and return it (cannot react/reply to own story)
const loadReachableStory = async (me, id) => {
    const story = await Story.findOne({
        _id: id,
        expiresAt: { $gt: new Date() }
    }).lean();
    if (!story) throw new ApiError(404, "Story not found");

    const authorId = String(story.author);
    if (authorId === me) {
        throw new ApiError(400, "You cannot react or reply to your own story");
    }
    if (!(await visibleAuthorIds(me)).includes(authorId)) {
        throw new ApiError(404, "Story not found");
    }
    return { story, authorId };
};

const storyThumbnail = story => {
    const url = story.media?.url;
    if (!url) return "";
    if (story.type === "image" && url.includes("/image/upload/")) {
        return url.replace(
            "/image/upload/",
            "/image/upload/w_240,h_240,c_fill,q_auto/"
        );
    }
    if (story.type === "video" && url.includes("/video/upload/")) {
        return url
            .replace(
                "/video/upload/",
                "/video/upload/so_0,w_240,h_240,c_fill,q_auto,f_jpg/"
            )
            .replace(/\.[a-z0-9]+(\?.*)?$/i, ".jpg");
    }
    return "";
};

// POST /api/v1/stories/:id/react   body: { emoji }   (empty/null emoji removes the reaction)
export const reactToStory = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const id = assertObjectId(req.params.id, "story id");
    const emoji = (req.body.emoji || "").trim();
    const offsetMs = Math.max(0, Math.round(Number(req.body.offsetMs) || 0));

    const { authorId } = await loadReachableStory(me, id);
    const io = req.app.get("io");
    const now = new Date();

    // Reacting also counts as "viewed"
    const viewedNow = await Story.updateOne(
        { _id: id, "viewers.user": { $ne: me } },
        { $push: { viewers: { user: me, viewedAt: now } } }
    );
    const actor = {
        _id: me,
        username: req.user.username,
        fullName: req.user.fullName,
        avatar: req.user.avatar
    };
    if (viewedNow.modifiedCount > 0) {
        emitToUsers(io, [authorId], "story:viewed", {
            storyId: id,
            viewer: actor,
            viewedAt: now
        });
    }

    let changed = false;
    if (!emoji) {
        const r = await Story.updateOne(
            { _id: id },
            { $pull: { reactions: { user: me } } }
        );
        changed = r.modifiedCount > 0;
    } else {
        const updated = await Story.updateOne(
            {
                _id: id,
                reactions: {
                    $elemMatch: { user: req.user._id, emoji: { $ne: emoji } }
                }
            },
            {
                $set: {
                    "reactions.$.emoji": emoji,
                    "reactions.$.reactedAt": now,
                    "reactions.$.offsetMs": offsetMs
                }
            }
        );
        changed = updated.modifiedCount > 0;
        if (!changed) {
            const pushed = await Story.updateOne(
                { _id: id, "reactions.user": { $ne: me } },
                { $push: { reactions: { user: me, emoji, reactedAt: now, offsetMs } } }
            );
            changed = pushed.modifiedCount > 0;
        }
    }

    const fresh = await Story.findById(id).select("reactions").lean();
    const reactionCount = fresh?.reactions?.length || 0;
    const reactionSummary = summarizeReactions(fresh?.reactions);

    if (changed) {
        emitToUsers(io, [authorId], "story:reacted", {
            storyId: id,
            user: actor,
            emoji: emoji || null,
            reactedAt: now,
            offsetMs,
            reactionCount,
            reactionSummary
        });

        if (emoji) {
            const title = req.user.fullName || "Someone";
            const body = `Reacted ${emoji} to your story`;
            const senderAvatar = optimizeAvatarForPush(req.user.avatar);
            Promise.allSettled([
                Notification.create({
                    recipient: authorId,
                    actor: me,
                    type: "message",
                    title,
                    body,
                    data: { storyId: id, url: "/stories" }
                }),
                sendPushToUser(authorId, {
                    type: "message",
                    title,
                    body,
                    messageText: body,
                    senderName: title,
                    senderAvatar,
                    icon: senderAvatar || "/icons/icon-192.png",
                    tag: `story-react-${id}`,
                    data: { storyId: id, url: "/stories" }
                })
            ]).catch(() => {});
        }
    }

    send(res, 200, { myReaction: emoji || null, reactionCount }, "OK");
});

// POST /api/v1/stories/:id/reply   body: { text }  — sends a message in direct chat with the story author
export const replyToStory = asyncHandler(async (req, res) => {
    const me = String(req.user._id);
    const id = assertObjectId(req.params.id, "story id");
    const text = req.body.text;

    const { story, authorId } = await loadReachableStory(me, id);

    const pairKey = [me, authorId].sort().join("_");
    const conv = await Conversation.findOne({ type: "direct", pairKey });
    if (!conv) throw new ApiError(404, "Chat not found");

    let msg = await Message.create({
        conversationId: conv._id,
        sender: me,
        clientMsgId: `story_${id}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
        type: "text",
        text,
        storyReply: {
            storyId: story._id,
            authorId: story.author,
            type: story.type,
            caption: (story.caption || "").slice(0, 160),
            backgroundColor: story.backgroundColor,
            thumbnail: storyThumbnail(story)
        },
        status: "sent"
    });
    msg = await msg.populate([
        { path: "sender", select: "username fullName avatar" },
        {
            path: "replyTo",
            select: "text type sender media.url deletedForEveryone"
        }
    ]);

    await Conversation.updateOne(
        { _id: conv._id },
        {
            $set: {
                lastMessage: {
                    messageId: msg._id,
                    text: text.slice(0, 100),
                    type: "text",
                    sender: me,
                    createdAt: msg.createdAt
                }
            },
            $inc: { [`unread.${authorId}`]: 1 }
        }
    );

    emitToUsers(req.app.get("io"), [me, authorId], "message:new", {
        message: msg,
        conversationId: String(conv._id)
    });

    const title = req.user.fullName || "New message";
    const body = `Replied to your story: ${text.slice(0, 120)}`;
    const senderAvatar = optimizeAvatarForPush(req.user.avatar);
    const data = {
        conversationId: String(conv._id),
        messageId: String(msg._id),
        url: `/chats/${conv._id}`
    };
    Promise.allSettled([
        Notification.create({
            recipient: authorId,
            actor: me,
            type: "message",
            title,
            body,
            data
        }),
        sendPushToUser(authorId, {
            type: "message",
            title,
            body,
            messageText: body,
            senderName: title,
            senderAvatar,
            icon: senderAvatar || "/icons/icon-192.png",
            tag: `conversation-${conv._id}`,
            data
        })
    ]).catch(() => {});

    send(res, 201, msg, "Reply sent");
});
