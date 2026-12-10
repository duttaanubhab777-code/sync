import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    Search,
    UserPlus,
    Users,
    QrCode,
    Mic,
    Trash2,
    Info,
    ArrowLeft,
    Check,
    CheckCheck,
    Clock,
    AlertCircle,
    X,
    Lock,
    Loader2,
    MessageSquare,
    LogOut,
    Pin,
    BellOff,
    Forward
} from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import SyncBrandBar from "../components/SyncBrandBar.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import MessagePreview from "../components/MessagePreview.jsx";
import LinkPreviewCard from "../components/LinkPreviewCard.jsx";
import LocationCard from "../components/chat/LocationCard.jsx";
import ContactCard from "../components/chat/ContactCard.jsx";
import DocumentCard from "../components/chat/DocumentCard.jsx";
import WelcomeCard from "../components/chat/WelcomeCard.jsx";
import BroadcastCard from "../components/chat/BroadcastCard.jsx";
import BusinessCard from "../components/chat/BusinessCard.jsx";
import OtpCard from "../components/chat/OtpCard.jsx";
import PollCard from "../components/chat/PollCard.jsx";
import CreatePollModal from "../components/chat/CreatePollModal.jsx";
import ForwardModal from "../components/chat/ForwardModal.jsx";
import VerifiedBadge from "../components/VerifiedBadge.jsx";
import { api } from "../services/api.js";
import MessageGesture from "../components/chat/MessageGesture.jsx";
import MessageActionSheet from "../components/chat/MessageActionSheet.jsx";
import { VoicePlayer, VideoPlayer } from "../components/MediaPlayers.jsx";
import {
    ActivityBubble,
    ActivityLabel
} from "../components/ActivityIndicator.jsx";
import useSignOut from "../hooks/useSignOut.js";
import {
    NewDirectChatModal,
    NewGroupChatModal,
    ChatInfoDrawer
} from "../components/Modals.jsx";
import {
    fetchMessages,
    pinConversationMessage,
    setActiveConversation,
    setReplyTo
} from "../store/chatSlice.js";
import {
    deleteSocketMessage,
    editSocketMessage,
    emitMessageSeen,
    emitTypingStart,
    emitTypingStop,
    reactSocketMessage,
    sendSocketMessage,
    voteSocketPoll
} from "../services/socket.js";
import { enqueueMediaMessage } from "../services/outbox.js";
import UploadBubbleOverlay from "../components/chat/UploadBubbleOverlay.jsx";
import CompressingCard from "../components/chat/CompressingCard.jsx";
import MoreMenu from "../components/MoreMenu.jsx";
import QrCodeModal from "../components/QrCodeModal.jsx";
import ChatFab from "../components/ChatFab.jsx";
import ChatWallpaperLayer from "../components/ChatWallpaperLayer.jsx";
import { useAppUpdates, isAndroidApp } from "../services/appUpdate.js";
import { pushBackHandler, goBackOr } from "../services/backNavigation.js";
import {
    formatBytes,
    formatChatListTime,
    formatDateDivider,
    formatLastSeen,
    formatTime,
    generateClientMsgId
} from "../utils/format.js";
import { LocalImg } from "../components/LocalImg.jsx";
import ChatComposer from "../components/chat/ChatComposer.jsx";
import VideoTrimmer from "../components/VideoTrimmer.jsx";
import ReactionIcon from "../components/story/ReactionIcon.jsx";
import { canTrimVideo, CHAT_VIDEO_MAX_SECONDS } from "../utils/video.js";
import { detectMessageTypeFromFile } from "../services/media.js";

const MESSAGE_URL_REGEX = /https?:\/\/[^\s<>"']+/gi;

function MessageLinkContent({ text }) {
    const matches = [...String(text || "").matchAll(MESSAGE_URL_REGEX)];
    if (!matches.length) return <>{text}</>;

    const parts = [];
    let cursor = 0;
    const links = [];

    matches.forEach((match, index) => {
        const rawUrl = match[0];
        const trailing = rawUrl.match(/[),.!?;:]+$/)?.[0] || "";
        const href = trailing ? rawUrl.slice(0, -trailing.length) : rawUrl;
        let parsed;
        try {
            parsed = new URL(href);
            if (!["http:", "https:"].includes(parsed.protocol)) return;
        } catch {
            return;
        }
        if (match.index > cursor) parts.push(text.slice(cursor, match.index));
        parts.push(
            <a
                key={`message-link-${index}`}
                href={parsed.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={event => event.stopPropagation()}
                className="sync-message-link"
            >
                {href}
            </a>,
            trailing
        );
        links.push({ href: parsed.href, host: parsed.hostname });
        cursor = match.index + rawUrl.length;
    });

    if (!links.length) return <>{text}</>;
    if (cursor < text.length) parts.push(text.slice(cursor));

    const preview = links[0];
    // WhatsApp-style: card on top, message text below it
    return (
        <>
            <LinkPreviewCard href={preview.href} host={preview.host} />
            {parts}
        </>
    );
}

// Ticks: unlike WhatsApp, rendered in distinct colors inside a small capsule so they stay legible on green bubbles
//   ⏱ sending  ·  ✓ white = sent to server  ·  ✓✓ white = delivered  ·  ✓✓ gold = seen
function StatusTick({ status, optimistic, failed }) {
    if (failed) {
        return (
            <span className="sync-tick failed" title="Failed to send">
                <AlertCircle size={14} />
            </span>
        );
    }
    if (optimistic) {
        return (
            <span className="sync-tick pending" title="Sending...">
                <Clock size={13} />
            </span>
        );
    }
    if (status === "seen") {
        return (
            <span className="sync-tick seen" title="Seen">
                <CheckCheck size={16} strokeWidth={2.6} />
            </span>
        );
    }
    if (status === "delivered") {
        return (
            <span className="sync-tick delivered" title="Delivered">
                <CheckCheck size={16} strokeWidth={2.4} />
            </span>
        );
    }
    return (
        <span className="sync-tick sent" title="Sent">
            <Check size={15} strokeWidth={2.6} />
        </span>
    );
}

const formatReplySnippet = target => {
    if (!target) return "";
    if (target.deletedForEveryone) return "This message was deleted";
    if (target.text) return target.text;
    if (target.type === "location") {
        return target.location?.address
            ? `📍 ${target.location.address}`
            : "📍 Location";
    }
    if (target.type === "contact") {
        return target.contact?.name
            ? `👤 Contact: ${target.contact.name}`
            : "👤 Contact";
    }
    if (target.type === "file") {
        return target.media?.fileName
            ? `📎 ${target.media.fileName}`
            : "📎 Attachment";
    }
    if (target.type === "poll") {
        return target.poll?.question
            ? `📊 ${target.poll.question}`
            : "📊 Poll";
    }
    return `[${String(target.type || "media").toUpperCase()}]`;
};


// Show reply quotes with an icon for media, or plain text for text messages
function ReplySnippet({ target }) {
    if (!target) return null;
    if (target.deletedForEveryone) {
        return <MessagePreview deleted />;
    }
    if (target.text) return <>{target.text}</>;
    return (
        <MessagePreview
            type={target.type}
            text={formatReplySnippet(target)}
        />
    );
}

// Individual row in the message list. Wrapped in memo so recording/typing state changes (even if ChatPage re-renders)
// do not re-render rows — only when its own msg or relevant prop changes.
const EMPTY_MEMBERS = [];

const MessageRow = React.memo(function MessageRow({
    msg,
    prevCreatedAt,
    myId,
    isGroup,
    members,
    highlighted,
    welcomeName,
    onReply,
    onLongPress,
    onOpenReactions,
    onOpenLightbox,
    registerRow
}) {
    const senderId = String(msg.sender?._id ?? msg.sender);
    const isMine = senderId === myId;
    const curDate = formatDateDivider(msg.createdAt);
    const prevDate = prevCreatedAt ? formatDateDivider(prevCreatedAt) : "";
    const showDateDivider = curDate && curDate !== prevDate;

    return (
        <>
            {showDateDivider && (
                <div className="sync-date-divider">
                    <span>{curDate}</span>
                </div>
            )}

            <div
                ref={el => registerRow(msg._id, el)}
            >
            <MessageGesture
                className={`sync-msg-row ${
                    isMine ? "outgoing" : "incoming"
                } ${
                    highlighted
                        ? "is-highlighted"
                        : ""
                }`}
                disabled={Boolean(
                    msg.deletedForEveryone ||
                        msg.optimistic ||
                        msg.failed ||
                        !msg._id
                )}
                onReply={() => onReply(msg)}
                onLongPress={() => onLongPress(msg)}
            >
                <div
                    className={`sync-msg-bubble ${
                        msg.deletedForEveryone
                            ? "deleted"
                            : ""
                    } ${
                        !msg.deletedForEveryone &&
                        msg.card?.kind === "welcome"
                            ? "has-welcome-card"
                            : !msg.deletedForEveryone &&
                                msg.card?.kind ===
                                    "broadcast"
                              ? "has-broadcast-card"
                              : ""
                    }`}
                >
                    {msg.forwarded &&
                        !msg.deletedForEveryone && (
                            <div className="sync-msg-forwarded">
                                <Forward size={12} />
                                <span>Forwarded</span>
                            </div>
                        )}
                    {isGroup &&
                        !isMine && (
                            <div className="sync-msg-sender-name sync-name-with-badge">
                                <span className="sync-name-text">
                                    {msg.sender
                                        ?.fullName ||
                                        msg.sender
                                            ?.username ||
                                        "Member"}
                                </span>
                                {msg.sender
                                    ?.isOfficial && (
                                    <VerifiedBadge
                                        variant="official"
                                        size={13}
                                    />
                                )}
                            </div>
                        )}

                    {msg.storyReply &&
                        !msg.deletedForEveryone && (
                            <div className="sync-msg-story-quote">
                                <div
                                    className="story-thumb"
                                    style={
                                        msg
                                            .storyReply
                                            .thumbnail
                                            ? {
                                                  backgroundImage: `url(${msg.storyReply.thumbnail})`
                                              }
                                            : {
                                                  backgroundColor:
                                                      msg
                                                          .storyReply
                                                          .backgroundColor ||
                                                      "#0F4C3A"
                                              }
                                    }
                                >
                                    {!msg
                                        .storyReply
                                        .thumbnail &&
                                        msg
                                            .storyReply
                                            .type ===
                                            "text" &&
                                        (msg
                                            .storyReply
                                            .caption ||
                                            "")}
                                </div>
                                <div className="story-meta">
                                    <span className="story-label">
                                        {isMine
                                            ? "You replied to a story"
                                            : "Replied to your story"}
                                    </span>
                                    <span className="story-text">
                                        {msg
                                            .storyReply
                                            .caption ||
                                            (msg
                                                .storyReply
                                                .type ===
                                            "video"
                                                ? "Video story"
                                                : "Photo story")}
                                    </span>
                                </div>
                            </div>
                        )}

                    {msg.replyTo &&
                        !msg.deletedForEveryone && (
                            <div className="sync-msg-reply-quote">
                                <span className="reply-bar" />
                                <div className="reply-content">
                                    <p>
                                        <ReplySnippet
                                            target={
                                                msg.replyTo
                                            }
                                        />
                                    </p>
                                </div>
                            </div>
                        )}

                    {!msg.deletedForEveryone &&
                        msg.type === "image" &&
                        msg.media?.url && (
                            <div className="sync-msg-media-img">
                                <LocalImg
                                    url={
                                        msg.media
                                            .url
                                    }
                                    alt="attachment"
                                    loading="lazy"
                                    onClick={() =>
                                        onOpenLightbox(msg.media.url)
                                    }
                                />
                            </div>
                        )}

                    {!msg.deletedForEveryone &&
                        msg.type === "video" &&
                        msg.media?.url && (
                            <VideoPlayer
                                src={msg.media.url}
                                duration={
                                    msg.media
                                        .duration
                                }
                                width={
                                    msg.media.width
                                }
                                height={
                                    msg.media.height
                                }
                            />
                        )}

                    {!msg.deletedForEveryone &&
                        msg.type === "audio" &&
                        msg.media?.url && (
                            <VoicePlayer
                                src={msg.media.url}
                                duration={
                                    msg.media
                                        .duration
                                }
                            />
                        )}

                    {!msg.deletedForEveryone &&
                        msg.type === "file" &&
                        msg.media?.url && (
                            <DocumentCard
                                media={msg.media}
                            />
                        )}

                    {!msg.deletedForEveryone &&
                        msg.type === "location" &&
                        msg.location && (
                            <LocationCard
                                location={
                                    msg.location
                                }
                            />
                        )}

                    {!msg.deletedForEveryone &&
                        msg.type === "contact" &&
                        msg.contact && (
                            <ContactCard
                                contact={
                                    msg.contact
                                }
                            />
                        )}

                    {!msg.deletedForEveryone &&
                    msg.type === "poll" &&
                    msg.poll ? (
                        <PollCard
                            poll={msg.poll}
                            myId={myId}
                            members={members}
                            disabled={Boolean(
                                msg.optimistic ||
                                    msg.failed
                            )}
                            onVote={optionId =>
                                voteSocketPoll(
                                    msg._id,
                                    optionId
                                )
                            }
                        />
                    ) : !msg.deletedForEveryone &&
                      msg.card?.kind === "welcome" ? (
                        <WelcomeCard
                            name={
                                msg.card?.name || welcomeName
                            }
                        />
                    ) : !msg.deletedForEveryone &&
                      msg.card?.kind ===
                          "broadcast" ? (
                        <BroadcastCard
                            card={msg.card}
                        />
                    ) : !msg.deletedForEveryone &&
                      msg.card?.kind === "otp" ? (
                        <OtpCard
                            card={msg.card}
                            sender={msg.sender}
                        />
                    ) : !msg.deletedForEveryone &&
                      msg.card?.kind === "business" ? (
                        <BusinessCard
                            card={msg.card}
                            sender={msg.sender}
                        />
                    ) : (
                        (msg.text ||
                            msg.deletedForEveryone) && (
                            <div className="sync-msg-text">
                                {msg.deletedForEveryone
                                    ? <MessagePreview deleted />
                                    : <MessageLinkContent text={msg.text} />}
                            </div>
                        )
                    )}

                    {msg.uploadLocal &&
                        (msg.optimistic || msg.failed) && (
                            <UploadBubbleOverlay
                                clientMsgId={msg.clientMsgId}
                            />
                        )}

                    {!msg.deletedForEveryone &&
                        Array.isArray(
                            msg.reactions
                        ) &&
                        msg.reactions.length > 0 && (() => {
                            const counts = new Map();
                            for (const r of msg.reactions) {
                                const cur = counts.get(
                                    r.emoji
                                ) || {
                                    count: 0,
                                    mine: false
                                };
                                cur.count += 1;
                                if (
                                    String(
                                        r.user
                                            ?._id ??
                                            r.user
                                    ) === myId
                                ) {
                                    cur.mine = true;
                                }
                                counts.set(
                                    r.emoji,
                                    cur
                                );
                            }
                            return (
                                <div className="sync-msg-reactions">
                                    {[
                                        ...counts.entries()
                                    ].map(
                                        ([
                                            emoji,
                                            info
                                        ]) => (
                                            <button
                                                key={
                                                    emoji
                                                }
                                                type="button"
                                                className={`sync-reaction-pill ${
                                                    info.mine
                                                        ? "mine"
                                                        : ""
                                                }`}
                                                title="See who reacted"
                                                onClick={e => {
                                                    e.stopPropagation();
                                                    onOpenReactions(msg);
                                                }}
                                            >
                                                <span className="sync-pill-emoji">
                                                    <ReactionIcon
                                                        emoji={
                                                            emoji
                                                        }
                                                    />
                                                </span>
                                                {info.count >
                                                    1 && (
                                                    <span>
                                                        {
                                                            info.count
                                                        }
                                                    </span>
                                                )}
                                            </button>
                                        )
                                    )}
                                </div>
                            );
                        })()}

                    <div className="sync-msg-meta">
                        {msg.editedAt &&
                            !msg.deletedForEveryone && (
                                <span className="sync-msg-edited">
                                    Edited
                                </span>
                            )}
                        <span className="sync-msg-time">
                            {formatTime(
                                msg.createdAt
                            )}
                        </span>
                        {isMine &&
                            !msg.deletedForEveryone && (
                                <StatusTick
                                    status={
                                        msg.status
                                    }
                                    optimistic={
                                        msg.optimistic
                                    }
                                    failed={
                                        msg.failed
                                    }
                                />
                            )}
                    </div>
                </div>
            </MessageGesture>
            </div>
        </>
    );
});

export default function ChatPage() {
    const { chatId: conversationId } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const signOut = useSignOut();
    const [confirmLogout, setConfirmLogout] = useState(false);
    // Pre-send video trim queue for chat: items not yet enqueued (the trim editor opens for the first item)
    const [trimQueue, setTrimQueue] = useState([]);
    const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState(null);
    const [deletingMsg, setDeletingMsg] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const handleConfirmLogout = async () => {
        setLoggingOut(true);
        await signOut();
    };

    const currentUser = useSelector(state => state.auth.user);
    const {
        conversations,
        conversationsLoading,
        activeConversationId,
        messagesByConv,
        onlineUsers,
        lastSeenByUser,
        typingByConv,
        replyingToByConv
    } = useSelector(state => state.chat);

    const myId = String(currentUser?._id || "");

    const [searchText, setSearchText] = useState("");
    const [filterTab, setFilterTab] = useState("all");
    const [showNewDirect, setShowNewDirect] = useState(false);
    const [showQr, setShowQr] = useState(false);
    const [showNewGroup, setShowNewGroup] = useState(false);
    const [showInfoDrawer, setShowInfoDrawer] = useState(false);

    const [draftText, setDraftText] = useState("");
    const convListRef = useRef(null);
    const { hasUpdate } = useAppUpdates({ autoLoad: isAndroidApp });
    const composerInputRef = useRef(null);
    // Message whose long-press menu is open (Reply / React / Edit / Forward / Pin / Info / Delete)
    const [sheetMsg, setSheetMsg] = useState(null);
    // Which sheet view to open: "menu" | "reactions" (when tapping a reaction pill)
    const [sheetView, setSheetView] = useState("menu");
    const [editingMsg, setEditingMsg] = useState(null);
    const [forwardMsg, setForwardMsg] = useState(null);
    const [showCreatePoll, setShowCreatePoll] = useState(false);
    const [showChatSearch, setShowChatSearch] = useState(false);
    const [chatSearchQuery, setChatSearchQuery] = useState("");
    const [chatSearchResults, setChatSearchResults] = useState([]);
    const [chatSearching, setChatSearching] = useState(false);
    const [highlightedMsgId, setHighlightedMsgId] = useState(null);
    const msgRowRefs = useRef(new Map());
    useEffect(() => {
        setSheetMsg(null);
        setEditingMsg(null);
        setShowChatSearch(false);
        setChatSearchQuery("");
        setChatSearchResults([]);
        setHighlightedMsgId(null);
    }, [activeConversationId]);
    const [composerError, setComposerError] = useState("");

    // Keep MessageRow (React.memo) callbacks stable, otherwise memoization will break
    const handleRowReply = useCallback(
        msg => {
            dispatch(
                setReplyTo({
                    conversationId: activeConversationId,
                    message: msg
                })
            );
            composerInputRef.current?.focus();
        },
        [dispatch, activeConversationId]
    );
    const handleRowLongPress = useCallback(msg => {
        setSheetView("menu");
        setSheetMsg(msg);
    }, []);
    const handleRowOpenReactions = useCallback(msg => {
        setSheetView("reactions");
        setSheetMsg(msg);
    }, []);
    const registerMsgRow = useCallback((id, el) => {
        if (!id) return;
        const key = String(id);
        if (el) msgRowRefs.current.set(key, el);
        else msgRowRefs.current.delete(key);
    }, []);

    // In-chat message search (250ms debounce)
    useEffect(() => {
        if (!showChatSearch || !activeConversationId) return;
        const q = chatSearchQuery.trim();
        if (q.length < 2) {
            setChatSearchResults([]);
            return;
        }
        const t = setTimeout(async () => {
            setChatSearching(true);
            try {
                const res = await api.get(
                    `/api/v1/chats/${activeConversationId}/search?q=${encodeURIComponent(q)}`
                );
                setChatSearchResults(res.data?.data?.messages || []);
            } catch {
                setChatSearchResults([]);
            } finally {
                setChatSearching(false);
            }
        }, 250);
        return () => clearTimeout(t);
    }, [showChatSearch, chatSearchQuery, activeConversationId]);

    const jumpToMessage = msgId => {
        const key = String(msgId || "");
        const el = msgRowRefs.current.get(key);
        if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            setHighlightedMsgId(key);
            setTimeout(() => {
                setHighlightedMsgId(cur => (cur === key ? null : cur));
            }, 2200);
        }
    };
    const [showMicrophoneHelp, setShowMicrophoneHelp] = useState(false);
    const [showAttachSheet, setShowAttachSheet] = useState(false);
    const [lightboxUrl, setLightboxUrl] = useState(null);

    // Pressing the phone's Back button closes the info drawer first (instead of leaving the page / closing the app)
    useEffect(() => {
        if (!showInfoDrawer) return undefined;
        return pushBackHandler(() => {
            setShowInfoDrawer(false);
            return true;
        });
    }, [showInfoDrawer]);

    // Handle to start recording inside ChatComposer (for the mic permission dialog's "Try Again" button)
    const voiceApiRef = useRef(null);
    const messagesEndRef = useRef(null);
    const typingStopTimerRef = useRef(null);
    const isTypingSentRef = useRef(false);

    useEffect(() => {
        setShowAttachSheet(false);
        if (conversationId) {
            dispatch(setActiveConversation(conversationId));
        } else {
            dispatch(setActiveConversation(null));
            setShowInfoDrawer(false);
        }
    }, [conversationId, dispatch]);

    const activeConversation = useMemo(
        () =>
            conversations.find(
                c => String(c._id) === String(activeConversationId)
            ) || null,
        [conversations, activeConversationId]
    );

    const activeBucket = activeConversationId
        ? messagesByConv[String(activeConversationId)]
        : null;
    const messages = activeBucket?.items || [];
    const replyingTo = activeConversationId
        ? replyingToByConv[String(activeConversationId)]
        : null;

    useEffect(() => {
        if (!activeConversationId) return;
        const bucket = messagesByConv[String(activeConversationId)];
        if (!bucket?.loadedOnce && !bucket?.loading) {
            dispatch(fetchMessages({ conversationId: activeConversationId }));
        }
        emitMessageSeen(activeConversationId);
    }, [activeConversationId, dispatch]);

    useEffect(() => {
        if (!activeConversationId || messages.length === 0) return;
        const lastMsg = messages[messages.length - 1];
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

        const senderId = String(lastMsg.sender?._id ?? lastMsg.sender);
        if (senderId !== myId && !String(lastMsg._id).startsWith("temp_")) {
            emitMessageSeen(activeConversationId, lastMsg._id);
        }
    }, [messages.length, activeConversationId, myId]);

    const filteredConversations = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return conversations.filter(c => {
            if (filterTab === "unread" && !(Number(c.unread) > 0)) return false;
            if (filterTab === "groups" && c.type !== "group") return false;
            if (!q) return true;
            const title =
                c.type === "group"
                    ? c.groupName
                    : c.partner?.fullName || c.partner?.username || "";
            const lastText = c.lastMessage?.text || "";
            return (
                title.toLowerCase().includes(q) ||
                lastText.toLowerCase().includes(q)
            );
        });
    }, [conversations, searchText, filterTab]);

    const getConvDisplay = conv => {
        if (conv.type === "group") {
            const isOfficialGroup = Boolean(conv.isOfficial);
            return {
                title: conv.groupName || "Unnamed Group",
                avatar: conv.groupIcon || "",
                isGroup: true,
                isOfficialGroup,
                isOfficialAccount: false,
                isBusinessAccount: false,
                online: false,
                subtitle: isOfficialGroup
                    ? `Official Group · ${(conv.members || []).length} members`
                    : `${(conv.members || []).length} members`
            };
        }
        const p = conv.partner || {};
        const isOfficialAccount = Boolean(p.isOfficial);
        const isBusinessAccount =
            !isOfficialAccount &&
            (p.accountType === "sender" ||
                (p.accountType === "business" && p.businessStatus === "approved"));
        const pId = String(p._id || "");
        const isOnline = isOfficialAccount
            ? false
            : Boolean(onlineUsers[pId] ?? p.online);
        const lastSeen = lastSeenByUser[pId] || p.lastSeen;
        return {
            title: p.fullName || p.username || "Sync User",
            avatar: p.avatar || "",
            isGroup: false,
            isOfficialGroup: false,
            isOfficialAccount,
            isBusinessAccount,
            online: isOnline,
            subtitle: isOfficialAccount
                ? "Official Sync account"
                : isOnline
                  ? "Online"
                  : formatLastSeen(lastSeen)
        };
    };

    // Who is doing what: { activity: "typing" | "recording", names: [...] } or null
    // If someone is recording voice at the same time, prioritize showing that
    const getTypingInfo = convId => {
        const map = typingByConv[String(convId)] || {};
        const entries = Object.entries(map)
            .filter(([uid]) => uid !== myId)
            .map(([, v]) =>
                typeof v === "string" ? { name: v, activity: "typing" } : v
            );
        if (entries.length === 0) return null;
        const recording = entries.filter(e => e.activity === "recording");
        const picked = recording.length > 0 ? recording : entries;
        return {
            activity: recording.length > 0 ? "recording" : "typing",
            names: picked.map(e => e.name)
        };
    };

    const canSendInActive = useMemo(() => {
        if (!activeConversation) return false;
        if (activeConversation.oneWay) return false;
        if (
            activeConversation.type === "direct" &&
            activeConversation.partner?.isOfficial
        ) {
            return false;
        }
        if (
            activeConversation.type === "group" &&
            activeConversation.onlyAdminCanMessage
        ) {
            return (activeConversation.admins || []).some(
                a => String(a) === myId
            );
        }
        return true;
    }, [activeConversation, myId]);

    const lastTypingEmitRef = useRef(0);

    const handleTypingChange = val => {
        setDraftText(val);
        if (!activeConversationId) return;

        // Stop typing indicator immediately when all text is cleared
        if (val.trim().length === 0) {
            if (typingStopTimerRef.current) {
                clearTimeout(typingStopTimerRef.current);
                typingStopTimerRef.current = null;
            }
            if (isTypingSentRef.current) {
                isTypingSentRef.current = false;
                emitTypingStop(activeConversationId);
            }
            return;
        }

        // Re-send every 2.5 seconds while typing, otherwise the indicator disappears on the other side after 4.5 seconds
        const now = Date.now();
        if (
            !isTypingSentRef.current ||
            now - lastTypingEmitRef.current > 2500
        ) {
            isTypingSentRef.current = true;
            lastTypingEmitRef.current = now;
            emitTypingStart(activeConversationId, "typing");
        }

        if (typingStopTimerRef.current) {
            clearTimeout(typingStopTimerRef.current);
        }
        typingStopTimerRef.current = setTimeout(() => {
            if (isTypingSentRef.current && activeConversationId) {
                isTypingSentRef.current = false;
                emitTypingStop(activeConversationId);
            }
        }, 2000);
    };

    const handleSendText = async e => {
        e?.preventDefault();
        const text = draftText.trim();
        if (!text || !activeConversationId || !canSendInActive) return;

        // When in edit mode, update the existing message instead of sending a new one
        if (editingMsg) {
            const targetId = editingMsg._id;
            setEditingMsg(null);
            setDraftText("");
            setComposerError("");
            const ack = await editSocketMessage(targetId, text);
            if (!ack?.ok) {
                setComposerError(
                    ack?.error === "EDIT_WINDOW_EXPIRED"
                        ? "Messages can only be edited within 15 minutes"
                        : ack?.error || "Could not edit message"
                );
            }
            return;
        }

        setDraftText("");
        setComposerError("");
        if (isTypingSentRef.current) {
            isTypingSentRef.current = false;
            emitTypingStop(activeConversationId);
        }

        const replyTarget = replyingTo;
        if (replyTarget) {
            dispatch(
                setReplyTo({
                    conversationId: activeConversationId,
                    message: null
                })
            );
        }

        const ack = await sendSocketMessage({
            conversationId: activeConversationId,
            clientMsgId: generateClientMsgId(),
            type: "text",
            text,
            replyToMessage: replyTarget
        });

        if (ack && !ack.ok && !ack.queued) {
            setComposerError(`Message error: ${ack.error || "Failed"}`);
        }
    };

    // Enqueue one or more files into the background queue. Messages appear immediately in chat (with preview)
    // and uploading/sending runs outside the page: continues even if you leave the chat, minimize the app, or lose network.
    // When options.asDocument = true (from the Document button), skip compression/trimming and send the original file
    // For videos (non-Document), open the trim editor first (WhatsApp-style); Done sends the trimmed clip, Cancel discards that video
    const needsTrim = item => !item.asDocument && detectMessageTypeFromFile(item.file) === "video" && canTrimVideo();

    // Process queued items in order; pause and open the editor when an item requires trimming
    const processItems = items => {
        let rest = items;
        while (rest.length > 0) {
            const item = rest[0];
            if (needsTrim(item)) {
                setTrimQueue(rest);
                return;
            }
            rest = rest.slice(1);
            enqueueMediaMessage({
                file: item.file,
                conversationId: item.conversationId,
                caption: item.caption,
                replyToMessage: item.replyTo,
                asDocument: item.asDocument
            });
        }
        setTrimQueue([]);
    };

    const handleFilesSelected = (selectedFiles, options = {}) => {
        const files = Array.from(selectedFiles || []).filter(Boolean);
        if (files.length === 0 || !activeConversationId || !canSendInActive) return;

        const targetConvId = activeConversationId;
        let pendingCaption = draftText.trim();
        let pendingReply = replyingTo;
        setComposerError("");

        const items = [];
        for (const file of files) {
            const replyForThis = pendingReply;
            if (replyForThis) {
                pendingReply = null;
                dispatch(setReplyTo({ conversationId: targetConvId, message: null }));
            }
            const captionForThis = pendingCaption;
            if (captionForThis) {
                pendingCaption = "";
                setDraftText("");
            }
            items.push({
                file,
                conversationId: targetConvId,
                caption: captionForThis,
                replyTo: replyForThis,
                asDocument: Boolean(options?.asDocument)
            });
        }
        processItems(items);
    };

    const handleChatTrimDone = result => {
        const [item, ...rest] = trimQueue;
        if (item) {
            enqueueMediaMessage({
                file: item.file,
                conversationId: item.conversationId,
                caption: item.caption,
                replyToMessage: item.replyTo,
                asDocument: false,
                trim: result?.trimmed ? { start: result.start, end: result.end } : null
            });
        }
        processItems(rest);
    };

    const handleChatTrimCancel = () => {
        processItems(trimQueue.slice(1));
    };

    const handleSendLocation = async locationData => {
        if (!locationData || !activeConversationId || !canSendInActive) return;
        setComposerError("");
        const replyTarget = replyingTo;
        if (replyTarget) {
            dispatch(
                setReplyTo({
                    conversationId: activeConversationId,
                    message: null
                })
            );
        }
        const caption = draftText.trim();
        if (caption) setDraftText("");

        const ack = await sendSocketMessage({
            conversationId: activeConversationId,
            clientMsgId: generateClientMsgId(),
            type: "location",
            text: caption,
            location: locationData,
            replyToMessage: replyTarget
        });
        if (ack && !ack.ok && !ack.queued) {
            setComposerError(`Location error: ${ack.error || "Failed to send"}`);
        }
    };

    const handleSendContact = async contactData => {
        if (!contactData || !activeConversationId || !canSendInActive) return;
        setComposerError("");
        const replyTarget = replyingTo;
        if (replyTarget) {
            dispatch(
                setReplyTo({
                    conversationId: activeConversationId,
                    message: null
                })
            );
        }

        const ack = await sendSocketMessage({
            conversationId: activeConversationId,
            clientMsgId: generateClientMsgId(),
            type: "contact",
            text: "",
            contact: contactData,
            replyToMessage: replyTarget
        });
        if (ack && !ack.ok && !ack.queued) {
            setComposerError(`Contact error: ${ack.error || "Failed to send"}`);
        }
    };

    const handleCreatePoll = async pollData => {
        if (!activeConversationId || !canSendInActive) return;
        const ack = await sendSocketMessage({
            conversationId: activeConversationId,
            clientMsgId: generateClientMsgId(),
            type: "poll",
            poll: pollData
        });
        if (ack && !ack.ok && !ack.queued) {
            throw new Error(ack.error || "Could not send poll");
        }
    };

    const handleReactMessage = async (msgId, emoji) => {
        if (!msgId || !emoji) return;
        const ack = await reactSocketMessage(msgId, emoji);
        if (!ack?.ok) {
            setComposerError(ack?.error || "Could not react to message");
        }
    };

    const handleTogglePinMessage = async msg => {
        if (!activeConversationId || !msg?._id) return;
        const alreadyPinned =
            String(activeConversation?.pinnedMessage?.messageId || "") ===
            String(msg._id);
        try {
            await dispatch(
                pinConversationMessage({
                    conversationId: activeConversationId,
                    messageId: alreadyPinned ? null : msg._id
                })
            ).unwrap();
        } catch (err) {
            setComposerError(
                typeof err === "string" ? err : "Could not update pinned message"
            );
        }
    };

    const handleDeleteMessage = msgId => {
        setConfirmDeleteMsgId(msgId);
    };

    const handleConfirmDeleteMessage = async () => {
        const msgId = confirmDeleteMsgId;
        if (!msgId) return;
        setDeletingMsg(true);
        const ack = await deleteSocketMessage(msgId);
        if (!ack?.ok) {
            setComposerError(ack?.error || "Could not delete message");
        }
        setDeletingMsg(false);
        setConfirmDeleteMsgId(null);
    };

    const handleLoadOlder = () => {
        if (
            !activeConversationId ||
            !activeBucket?.hasMore ||
            !activeBucket?.nextBefore ||
            activeBucket.loading
        ) {
            return;
        }
        dispatch(
            fetchMessages({
                conversationId: activeConversationId,
                before: activeBucket.nextBefore
            })
        );
    };

    const activeDisplay = activeConversation
        ? getConvDisplay(activeConversation)
        : null;
    const activeTypingInfo = activeConversationId
        ? getTypingInfo(activeConversationId)
        : null;
    const activeIsGroup = activeConversation?.type === "group";

    // Scroll down when a typing bubble appears if already near the bottom
    const typingBubbleShown = Boolean(activeTypingInfo);
    const typingBubbleKind = activeTypingInfo?.activity || "";
    useEffect(() => {
        if (!typingBubbleShown) return;
        const end = messagesEndRef.current;
        const viewport = end?.parentElement;
        if (!viewport) return;
        const gap =
            viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
        if (gap < 240) end.scrollIntoView({ behavior: "smooth", block: "end" });
    }, [typingBubbleShown, typingBubbleKind]);

    return (
        <div
            className={`sync-chat-layout ${
                activeConversationId ? "has-active-chat" : ""
            }`}
        >
            <section className="sync-chat-sidebar">
                <div className="sync-pane-header">
                    <SyncBrandBar className="sync-pane-brand" />
                    <h2>Chats</h2>
                    <div className="sync-header-actions">
                        {/* Shown as direct buttons on desktop where space permits; placed in a floating button on mobile */}
                        <button
                            type="button"
                            className="sync-icon-btn sync-desk-only"
                            title="New Direct Chat"
                            aria-label="New Direct Chat"
                            onClick={() => setShowNewDirect(true)}
                        >
                            <UserPlus size={19} />
                        </button>
                        <button
                            type="button"
                            className="sync-icon-btn sync-desk-only"
                            title="Create Group"
                            aria-label="Create Group"
                            onClick={() => setShowNewGroup(true)}
                        >
                            <Users size={19} />
                        </button>
                        <button
                            type="button"
                            className="sync-icon-btn sync-desk-only"
                            title="QR code & scan"
                            aria-label="QR code and scan"
                            onClick={() => setShowQr(true)}
                        >
                            <QrCode size={19} />
                        </button>
                        <MoreMenu
                            hasUpdate={hasUpdate}
                            onSignOut={() => setConfirmLogout(true)}
                        />
                    </div>
                </div>

                <div className="sync-sidebar-controls">
                    <div className="sync-search-input-wrap">
                        <Search size={16} />
                        <input
                            type="text"
                            placeholder="Search chats or messages..."
                            value={searchText}
                            onChange={e => setSearchText(e.target.value)}
                        />
                    </div>

                    <div className="sync-filter-pills">
                        {["all", "unread", "groups"].map(tab => (
                            <button
                                key={tab}
                                type="button"
                                className={`sync-filter-pill ${
                                    filterTab === tab ? "active" : ""
                                }`}
                                onClick={() => setFilterTab(tab)}
                            >
                                {tab === "all"
                                    ? "All"
                                    : tab === "unread"
                                      ? "Unread"
                                      : "Groups"}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="sync-conv-list" ref={convListRef}>
                    {conversationsLoading && conversations.length === 0 && (
                        <div aria-busy="true" aria-label="Loading conversations">
                            {[0, 1, 2, 3, 4, 5].map(n => (
                                <div className="sync-skeleton-row" key={n}>
                                    <div className="sync-skel avatar" />
                                    <div className="sync-skel-lines">
                                        <div className="sync-skel line" />
                                        <div className="sync-skel line short" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {!conversationsLoading &&
                        filteredConversations.length === 0 && (
                            <div className="sync-empty-hint">
                                <p>No conversations found.</p>
                                <button
                                    type="button"
                                    className="sync-btn primary sm mt-2"
                                    onClick={() => setShowNewDirect(true)}
                                >
                                    <UserPlus size={15} /> Start a Chat
                                </button>
                            </div>
                        )}

                    {filteredConversations.map((conv, convIndex) => {
                        const info = getConvDisplay(conv);
                        const isSelected =
                            String(conv._id) === String(activeConversationId);
                        const typingInfo = getTypingInfo(conv._id);
                        const unread = Number(conv.unread || 0);

                        return (
                            <div
                                key={conv._id}
                                style={{ "--i": Math.min(convIndex, 12) }}
                                className={`sync-conv-row ${
                                    isSelected ? "active" : ""
                                }`}
                                onClick={() => navigate(`/chats/${conv._id}`)}
                            >
                                <Avatar
                                    src={info.avatar}
                                    name={info.title}
                                    size={48}
                                    isGroup={info.isGroup}
                                    showOnline={
                                        !info.isGroup && !info.isOfficialAccount
                                    }
                                    online={info.online}
                                />

                                <div className="sync-conv-main">
                                    <div className="sync-conv-top">
                                        <span className="sync-conv-name sync-name-with-badge">
                                            <span className="sync-name-text">
                                                {info.title}
                                            </span>
                                            {info.isOfficialGroup && (
                                                <VerifiedBadge
                                                    variant="group"
                                                    size={15}
                                                />
                                            )}
                                            {info.isOfficialAccount && (
                                                <VerifiedBadge
                                                    variant="official"
                                                    size={15}
                                                />
                                            )}
                                            {info.isBusinessAccount && (
                                                <VerifiedBadge
                                                    variant="business"
                                                    size={15}
                                                />
                                            )}
                                        </span>
                                        <span
                                            className={`sync-conv-time ${
                                                unread > 0 ? "unread" : ""
                                            }`}
                                        >
                                            {formatChatListTime(
                                                conv.lastMessage?.createdAt ||
                                                    conv.updatedAt
                                            )}
                                        </span>
                                    </div>

                                    <div className="sync-conv-bottom">
                                        <span
                                            className={`sync-conv-preview ${
                                                typingInfo ? "typing" : ""
                                            }`}
                                        >
                                            {typingInfo ? (
                                                <ActivityLabel
                                                    info={typingInfo}
                                                    isGroup={
                                                        conv.type === "group"
                                                    }
                                                />
                                            ) : (
                                                conv.lastMessage ? (
                                                    <MessagePreview
                                                        type={
                                                            conv.lastMessage
                                                                .type
                                                        }
                                                        text={
                                                            conv.lastMessage
                                                                .text
                                                        }
                                                        fallback="No messages yet"
                                                    />
                                                ) : (
                                                    "No messages yet"
                                                )
                                            )}
                                        </span>
                                        {(conv.isPinned || conv.isMuted) && (
                                            <span className="sync-conv-flags">
                                                {conv.isPinned && (
                                                    <Pin
                                                        size={12}
                                                        className="is-pinned"
                                                        title="Pinned chat"
                                                    />
                                                )}
                                                {conv.isMuted && (
                                                    <BellOff
                                                        size={12}
                                                        title="Notifications muted"
                                                    />
                                                )}
                                            </span>
                                        )}
                                        {unread > 0 && (
                                            <span className="sync-unread-badge">
                                                {unread > 99 ? "99+" : unread}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <ChatFab
                    scrollRef={convListRef}
                    onNewChat={() => setShowNewDirect(true)}
                    onNewGroup={() => setShowNewGroup(true)}
                    onQr={() => setShowQr(true)}
                />
            </section>

            <section className="sync-chat-stage">
                {!activeConversation ? (
                    <div className="sync-stage-placeholder">
                        <div className="sync-placeholder-circle">
                            <MessageSquare size={36} />
                        </div>
                        <h3>Sync Web Messenger</h3>
                        <p>
                            Select a conversation from the left or start a new
                            direct/group chat to begin messaging in real time.
                        </p>
                        <div className="sync-placeholder-actions">
                            <button
                                type="button"
                                className="sync-btn primary"
                                onClick={() => setShowNewDirect(true)}
                            >
                                <UserPlus size={16} /> New Direct Chat
                            </button>
                            <button
                                type="button"
                                className="sync-btn secondary"
                                onClick={() => setShowNewGroup(true)}
                            >
                                <Users size={16} /> New Group
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="sync-active-chat-wrap">
                        <ChatWallpaperLayer />
                        <header className="sync-chat-header">
                            <div
                                className="sync-chat-header-left"
                                onClick={() => setShowInfoDrawer(v => !v)}
                            >
                                <button
                                    type="button"
                                    className="sync-icon-btn mobile-back"
                                    onClick={e => {
                                        e.stopPropagation();
                                        goBackOr(navigate, "/chats");
                                    }}
                                >
                                    <ArrowLeft size={20} />
                                </button>
                                <Avatar
                                    src={activeDisplay.avatar}
                                    name={activeDisplay.title}
                                    size={42}
                                    isGroup={activeDisplay.isGroup}
                                    showOnline={
                                        !activeDisplay.isGroup &&
                                        !activeDisplay.isOfficialAccount
                                    }
                                    online={activeDisplay.online}
                                />
                                <div className="sync-header-meta">
                                    <div className="sync-header-title sync-name-with-badge">
                                        <span className="sync-name-text">
                                            {activeDisplay.title}
                                        </span>
                                        {activeDisplay.isOfficialGroup && (
                                            <VerifiedBadge
                                                variant="group"
                                                size={17}
                                            />
                                        )}
                                        {activeDisplay.isOfficialAccount && (
                                            <VerifiedBadge
                                                variant="official"
                                                size={17}
                                            />
                                        )}
                                        {activeDisplay.isBusinessAccount && (
                                            <VerifiedBadge
                                                variant="business"
                                                size={17}
                                            />
                                        )}
                                    </div>
                                    <div
                                        className={`sync-header-sub ${
                                            activeTypingInfo ? "typing" : ""
                                        }`}
                                    >
                                        {activeTypingInfo ? (
                                            <ActivityLabel
                                                info={activeTypingInfo}
                                                isGroup={activeIsGroup}
                                            />
                                        ) : (
                                            activeDisplay.subtitle
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="sync-chat-header-right">
                                <button
                                    type="button"
                                    className={`sync-icon-btn ${
                                        showChatSearch ? "active" : ""
                                    }`}
                                    title="Search in chat"
                                    aria-label="Search in chat"
                                    onClick={() => setShowChatSearch(v => !v)}
                                >
                                    <Search size={19} />
                                </button>
                                <button
                                    type="button"
                                    className={`sync-icon-btn ${
                                        showInfoDrawer ? "active" : ""
                                    }`}
                                    title="Conversation Info"
                                    aria-label="Conversation Info"
                                    onClick={() => setShowInfoDrawer(v => !v)}
                                >
                                    <Info size={20} />
                                </button>
                                <MoreMenu
                                    hasUpdate={hasUpdate}
                                    onSignOut={() => setConfirmLogout(true)}
                                    className="sync-chat-more-btn"
                                />
                            </div>
                        </header>

                        {showChatSearch && (
                            <div className="sync-inchat-search">
                                <div className="sync-inchat-search-row">
                                    <div className="sync-search-input-wrap">
                                        <Search size={15} />
                                        <input
                                            type="text"
                                            placeholder="Search messages in this chat..."
                                            value={chatSearchQuery}
                                            onChange={e =>
                                                setChatSearchQuery(e.target.value)
                                            }
                                            autoFocus
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        className="sync-icon-btn xs"
                                        onClick={() => {
                                            setShowChatSearch(false);
                                            setChatSearchQuery("");
                                            setChatSearchResults([]);
                                        }}
                                        aria-label="Close search"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                                {chatSearching && (
                                    <div className="sync-muted">Searching...</div>
                                )}
                                {!chatSearching &&
                                    chatSearchQuery.trim().length >= 2 &&
                                    chatSearchResults.length === 0 && (
                                        <div className="sync-muted">
                                            No matching messages found.
                                        </div>
                                    )}
                                {chatSearchResults.length > 0 && (
                                    <div className="sync-inchat-results">
                                        {chatSearchResults.map(m => (
                                            <button
                                                key={m._id}
                                                type="button"
                                                className="sync-inchat-result-item"
                                                onClick={() => {
                                                    jumpToMessage(m._id);
                                                    setShowChatSearch(false);
                                                }}
                                            >
                                                <div className="sync-inchat-result-top">
                                                    <strong>
                                                        {m.sender?.fullName ||
                                                            m.sender?.username ||
                                                            "Member"}
                                                    </strong>
                                                    <span>
                                                        {formatChatListTime(
                                                            m.createdAt
                                                        )}
                                                    </span>
                                                </div>
                                                <div className="sync-inchat-result-text">
                                                    {m.type === "poll" ? (
                                                        <MessagePreview
                                                            type="poll"
                                                            text={`📊 ${m.poll?.question || "Poll"}`}
                                                        />
                                                    ) : (
                                                        m.text ||
                                                        m.media?.fileName ||
                                                        ""
                                                    )}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {activeConversation?.pinnedMessage?.messageId && (
                            <div
                                className="sync-pinned-bar"
                                onClick={() =>
                                    jumpToMessage(
                                        activeConversation.pinnedMessage
                                            .messageId
                                    )
                                }
                            >
                                <span className="sync-pinned-accent" />
                                <div className="sync-pinned-body">
                                    <span className="sync-pinned-label">
                                        <Pin size={12} /> Pinned message
                                        {activeConversation.pinnedMessage
                                            .senderName
                                            ? ` · ${activeConversation.pinnedMessage.senderName}`
                                            : ""}
                                    </span>
                                    <span className="sync-pinned-text">
                                        {activeConversation.pinnedMessage.text}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    className="sync-icon-btn xs"
                                    title="Unpin message"
                                    onClick={e => {
                                        e.stopPropagation();
                                        dispatch(
                                            pinConversationMessage({
                                                conversationId:
                                                    activeConversationId,
                                                messageId: null
                                            })
                                        );
                                    }}
                                >
                                    <X size={15} />
                                </button>
                            </div>
                        )}

                        <div className="sync-messages-viewport">
                            {activeBucket?.hasMore && (
                                <div className="sync-load-more-wrap">
                                    <button
                                        type="button"
                                        className="sync-btn secondary xs"
                                        onClick={handleLoadOlder}
                                        disabled={activeBucket.loading}
                                    >
                                        {activeBucket.loading
                                            ? "Loading..."
                                            : "Load older messages"}
                                    </button>
                                </div>
                            )}

                            {activeBucket?.loading && messages.length === 0 && (
                                <div className="sync-empty-hint">
                                    <Loader2 size={20} className="spin" />{" "}
                                    Loading messages...
                                </div>
                            )}

                            {!activeBucket?.loading &&
                                messages.length === 0 && (
                                    <div className="sync-empty-chat-badge">
                                        Say hello! Messages are synced in real
                                        time across your devices.
                                    </div>
                                )}

                            {messages.map((msg, idx) => (
                                <MessageRow
                                    key={msg._id || msg.clientMsgId}
                                    msg={msg}
                                    prevCreatedAt={
                                        idx > 0 ? messages[idx - 1].createdAt : null
                                    }
                                    myId={myId}
                                    isGroup={activeConversation.type === "group"}
                                    members={activeConversation?.members || EMPTY_MEMBERS}
                                    highlighted={highlightedMsgId === String(msg._id)}
                                    welcomeName={currentUser?.fullName || ""}
                                    onReply={handleRowReply}
                                    onLongPress={handleRowLongPress}
                                    onOpenReactions={handleRowOpenReactions}
                                    onOpenLightbox={setLightboxUrl}
                                    registerRow={registerMsgRow}
                                />
                            ))}

                            <ActivityBubble
                                info={activeTypingInfo}
                                isGroup={activeIsGroup}
                            />

                            <div ref={messagesEndRef} />

                            {sheetMsg && (() => {
                                const sheetIsMine =
                                    String(
                                        sheetMsg.sender?._id ?? sheetMsg.sender
                                    ) === myId;
                                const canEditSheet =
                                    sheetIsMine &&
                                    sheetMsg.type === "text" &&
                                    !sheetMsg.card?.kind &&
                                    !sheetMsg.deletedForEveryone &&
                                    Date.now() -
                                        new Date(
                                            sheetMsg.createdAt
                                        ).getTime() <=
                                        15 * 60 * 1000;
                                const canForwardSheet =
                                    !sheetMsg.deletedForEveryone &&
                                    sheetMsg.type !== "poll" &&
                                    !sheetMsg.card?.kind;
                                const sheetPinned =
                                    String(
                                        activeConversation?.pinnedMessage
                                            ?.messageId || ""
                                    ) === String(sheetMsg._id);
                                return (
                                    <MessageActionSheet
                                        message={sheetMsg}
                                        isMine={sheetIsMine}
                                        myId={myId}
                                        isPinned={sheetPinned}
                                        canEdit={canEditSheet}
                                        canForward={canForwardSheet}
                                        canPin={!sheetMsg.deletedForEveryone}
                                        members={activeConversation?.members || []}
                                        initialView={sheetView}
                                        preview={
                                            <ReplySnippet target={sheetMsg} />
                                        }
                                        onClose={() => setSheetMsg(null)}
                                        onReply={() => {
                                            setEditingMsg(null);
                                            dispatch(
                                                setReplyTo({
                                                    conversationId:
                                                        activeConversationId,
                                                    message: sheetMsg
                                                })
                                            );
                                            composerInputRef.current?.focus();
                                        }}
                                        onReact={emoji =>
                                            handleReactMessage(
                                                sheetMsg._id,
                                                emoji
                                            )
                                        }
                                        onEdit={() => {
                                            dispatch(
                                                setReplyTo({
                                                    conversationId:
                                                        activeConversationId,
                                                    message: null
                                                })
                                            );
                                            setEditingMsg(sheetMsg);
                                            setDraftText(sheetMsg.text || "");
                                            composerInputRef.current?.focus();
                                        }}
                                        onForward={() =>
                                            setForwardMsg(sheetMsg)
                                        }
                                        onTogglePin={() =>
                                            handleTogglePinMessage(sheetMsg)
                                        }
                                        onDelete={() =>
                                            handleDeleteMessage(sheetMsg._id)
                                        }
                                    />
                                );
                            })()}
                        </div>

                        <footer className="sync-composer-wrap">
                            {showMicrophoneHelp && (
                                <div
                                    className="sync-permission-backdrop"
                                    role="presentation"
                                    onClick={() => setShowMicrophoneHelp(false)}
                                >
                                    <section
                                        className="sync-permission-card"
                                        role="dialog"
                                        aria-modal="true"
                                        aria-labelledby="sync-mic-title"
                                        onClick={event => event.stopPropagation()}
                                    >
                                        <div className="sync-permission-icon">
                                            <Mic size={25} />
                                        </div>
                                        <h3 id="sync-mic-title">Allow microphone access</h3>
                                        <p>
                                            Sync needs microphone permission to record voice messages.
                                            Tap Try Again and choose Allow in your browser prompt.
                                        </p>
                                        <div className="sync-permission-help">
                                            <strong>Not seeing an Allow prompt?</strong>
                                            <span>
                                                In Chrome, tap the site icon beside the address bar,
                                                open Permissions or Site settings, set Microphone to Allow,
                                                then return to Sync.
                                            </span>
                                        </div>
                                        <div className="sync-permission-actions">
                                            <button
                                                type="button"
                                                className="sync-btn ghost"
                                                onClick={() => setShowMicrophoneHelp(false)}
                                            >
                                                Not now
                                            </button>
                                            <button
                                                type="button"
                                                className="sync-btn primary"
                                                onClick={() => voiceApiRef.current?.start()}
                                            >
                                                <Mic size={16} /> Try Again
                                            </button>
                                        </div>
                                    </section>
                                </div>
                            )}
                            {composerError && (
                                <div className="sync-composer-banner error">
                                    <span>{composerError}</span>
                                    <button
                                        type="button"
                                        onClick={() => setComposerError("")}
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            )}

                            <CompressingCard conversationId={activeConversationId} />

                            {editingMsg && (
                                <div className="sync-reply-banner">
                                    <div className="reply-banner-text">
                                        <strong>Editing message</strong>
                                        <p>{editingMsg.text}</p>
                                    </div>
                                    <button
                                        type="button"
                                        className="sync-icon-btn xs"
                                        onClick={() => {
                                            setEditingMsg(null);
                                            setDraftText("");
                                        }}
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            )}

                            {replyingTo && !editingMsg && (
                                <div className="sync-reply-banner">
                                    <div className="reply-banner-text">
                                        <strong>
                                            Replying to{" "}
                                            {replyingTo.sender?.fullName ||
                                                "message"}
                                        </strong>
                                        <p>
                                            <ReplySnippet target={replyingTo} />
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        className="sync-icon-btn xs"
                                        onClick={() =>
                                            dispatch(
                                                setReplyTo({
                                                    conversationId:
                                                        activeConversationId,
                                                    message: null
                                                })
                                            )
                                        }
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            )}

                            {!canSendInActive && (
                                activeDisplay?.isOfficialAccount ? (
                                    <div className="sync-official-readonly-bar">
                                        <VerifiedBadge
                                            variant="official"
                                            size={16}
                                        />
                                        <span>
                                            Official Sync account — welcome
                                            messages &amp; updates only
                                        </span>
                                    </div>
                                ) : activeConversation?.oneWay ? (
                                    <div className="sync-official-readonly-bar">
                                        <VerifiedBadge
                                            variant="business"
                                            size={16}
                                        />
                                        <span>
                                            Official Business sender — replies are disabled
                                        </span>
                                    </div>
                                ) : (
                                    <div className="sync-admin-only-bar">
                                        <Lock size={15} />
                                        <span>
                                            Only group admins can send messages
                                            in this group
                                        </span>
                                    </div>
                                )
                            )}

                            <ChatComposer
                                canSendInActive={canSendInActive}
                                activeConversationId={activeConversationId}
                                replyingTo={replyingTo}
                                activeIsGroup={activeIsGroup}
                                draftText={draftText}
                                composerInputRef={composerInputRef}
                                typingStopTimerRef={typingStopTimerRef}
                                isTypingSentRef={isTypingSentRef}
                                voiceApiRef={voiceApiRef}
                                showAttachSheet={showAttachSheet}
                                setShowAttachSheet={setShowAttachSheet}
                                setComposerError={setComposerError}
                                setShowMicrophoneHelp={setShowMicrophoneHelp}
                                setShowCreatePoll={setShowCreatePoll}
                                onTypingChange={handleTypingChange}
                                onSendText={handleSendText}
                                onFilesSelected={handleFilesSelected}
                                onSendLocation={handleSendLocation}
                                onSendContact={handleSendContact}
                            />
                        </footer>
                    </div>
                )}

                {showInfoDrawer && activeConversation && (
                    <ChatInfoDrawer
                        conversation={activeConversation}
                        onClose={() => setShowInfoDrawer(false)}
                    />
                )}
            </section>

            {showQr && <QrCodeModal onClose={() => setShowQr(false)} />}

            {showNewDirect && (
                <NewDirectChatModal
                    onClose={() => setShowNewDirect(false)}
                    onChatReady={conv => navigate(`/chats/${conv._id}`)}
                />
            )}

            {showNewGroup && (
                <NewGroupChatModal
                    onClose={() => setShowNewGroup(false)}
                    onGroupReady={conv => navigate(`/chats/${conv._id}`)}
                />
            )}

            {showCreatePoll && (
                <CreatePollModal
                    onClose={() => setShowCreatePoll(false)}
                    onCreate={handleCreatePoll}
                />
            )}

            {forwardMsg && (
                <ForwardModal
                    message={forwardMsg}
                    onClose={() => setForwardMsg(null)}
                />
            )}

            {lightboxUrl && (
                <div
                    className="sync-lightbox"
                    onClick={() => setLightboxUrl(null)}
                >
                    <button
                        type="button"
                        className="sync-icon-btn light lightbox-close"
                        onClick={() => setLightboxUrl(null)}
                    >
                        <X size={24} />
                    </button>
                    <LocalImg url={lightboxUrl} alt="Full view" />
                </div>
            )}

            {confirmDeleteMsgId && (
                <ConfirmDialog
                    icon={Trash2}
                    title="Delete this message?"
                    message="This message will be removed for everyone in this chat."
                    confirmLabel="Delete"
                    busy={deletingMsg}
                    onConfirm={handleConfirmDeleteMessage}
                    onCancel={() => setConfirmDeleteMsgId(null)}
                />
            )}

            {trimQueue.length > 0 && (
                <VideoTrimmer
                    key={`${trimQueue[0].file.name}-${trimQueue[0].file.size}-${trimQueue[0].file.lastModified}-${trimQueue.length}`}
                    file={trimQueue[0].file}
                    maxSeconds={CHAT_VIDEO_MAX_SECONDS}
                    onCancel={handleChatTrimCancel}
                    onDone={handleChatTrimDone}
                />
            )}

            {confirmLogout && (
                <ConfirmDialog
                    icon={LogOut}
                    title="Sign out of Sync?"
                    message="You will need to sign in again to read your chats and stories."
                    confirmLabel="Sign out"
                    busy={loggingOut}
                    onConfirm={handleConfirmLogout}
                    onCancel={() => setConfirmLogout(false)}
                />
            )}
        </div>
    );
}
