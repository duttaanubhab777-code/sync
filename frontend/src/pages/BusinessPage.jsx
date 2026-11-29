import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import {
    Building2,
    BadgeCheck,
    Globe,
    FileText,
    ImagePlus,
    Loader2,
    Send,
    CheckCircle2,
    Clock,
    XCircle,
    ShieldAlert,
    Lock,
    KeyRound,
    MessageSquareText,
    LayoutTemplate,
    ScrollText,
    Sparkles,
    Zap,
    ArrowRight,
    RefreshCw,
    Ban
} from "lucide-react";
import Avatar from "../components/Avatar.jsx";
import VerifiedBadge from "../components/VerifiedBadge.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { api, extractErrorMessage } from "../services/api.js";
import { uploadMediaToCloudinary } from "../services/media.js";
import { makeAvatarFile } from "../utils/image.js";
import { setCurrentUser, updateMyProfile } from "../store/authSlice.js";

const fmtDate = value => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
};

const fmtWait = seconds => {
    const s = Math.max(0, Math.floor(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.ceil((s % 3600) / 60);
    if (h >= 1) return `${h}h ${m}m`;
    return `${Math.max(1, m)} min`;
};

// আসন্ন ফিচারের তালিকা (এখনো চালু নয়, তাই তালা দেওয়া)
const ROADMAP = [
    {
        icon: MessageSquareText,
        title: "Official sender chats",
        text: "Message people from your own brand name inside Sync."
    },
    {
        icon: KeyRound,
        title: "API keys",
        text: "Send login codes and alerts straight from your website."
    },
    {
        icon: LayoutTemplate,
        title: "Message templates",
        text: "Write your own message styles for codes and updates."
    },
    {
        icon: ScrollText,
        title: "Delivery logs",
        text: "See what was sent and when, with private details hidden."
    }
];

const PITCH = [
    { icon: BadgeCheck, label: "Your own verified-style identity" },
    { icon: Zap, label: "Fast delivery from a separate service" },
    { icon: Lock, label: "Admin-reviewed, so people can trust it" }
];

// প্রোফাইল ছবি/লোগো: Business-এর জন্য বাধ্যতামূলক। না থাকলে এখানেই আপলোড করা যায়।
function LogoGate({ user, onError }) {
    const dispatch = useDispatch();
    const inputRef = useRef(null);
    const [busy, setBusy] = useState(false);

    const pick = async e => {
        const picked = e.target.files?.[0];
        e.target.value = "";
        if (!picked) return;
        setBusy(true);
        onError("");
        try {
            const file = await makeAvatarFile(picked);
            const media = await uploadMediaToCloudinary(file, undefined, {
                purpose: "avatar"
            });
            await dispatch(updateMyProfile({ avatar: media.url })).unwrap();
        } catch (err) {
            onError(
                typeof err === "string"
                    ? err
                    : err?.message || "Could not upload the picture"
            );
        } finally {
            setBusy(false);
        }
    };

    if (user?.avatar) {
        return (
            <div className="sync-biz-logo-ok">
                <Avatar
                    src={user.avatar}
                    name={user.businessName || user.fullName}
                    size={46}
                />
                <div>
                    <strong>Profile picture is set</strong>
                    <span>This is what people will see as your logo.</span>
                </div>
                <CheckCircle2 size={20} className="sync-biz-ok-icon" />
            </div>
        );
    }

    return (
        <button
            type="button"
            className="sync-biz-logo-drop"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
        >
            <span className="sync-biz-logo-drop-icon">
                {busy ? (
                    <Loader2 size={22} className="spin" />
                ) : (
                    <ImagePlus size={22} />
                )}
            </span>
            <span>
                <strong>{busy ? "Uploading…" : "Add your logo or profile picture"}</strong>
                <small>Required — an admin needs it to approve your business.</small>
            </span>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={pick}
            />
        </button>
    );
}

function RequestForm({ user, info, onSubmitted }) {
    const dispatch = useDispatch();
    const [name, setName] = useState(
        info?.request?.businessName || user?.businessName || ""
    );
    const [website, setWebsite] = useState(info?.request?.website || "");
    const [description, setDescription] = useState(
        info?.request?.description || ""
    );
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [wait, setWait] = useState(info?.retryAfterSeconds || 0);

    useEffect(() => {
        setWait(info?.retryAfterSeconds || 0);
    }, [info?.retryAfterSeconds]);

    useEffect(() => {
        if (wait <= 0) return undefined;
        const t = setInterval(() => setWait(w => (w > 0 ? w - 1 : 0)), 1000);
        return () => clearInterval(t);
    }, [wait > 0]); // eslint-disable-line react-hooks/exhaustive-deps

    const cleanName = name.replace(/\s+/g, " ").trim();
    const canSend =
        cleanName.length >= 2 && Boolean(user?.avatar) && wait <= 0 && !busy;

    const submit = async e => {
        e.preventDefault();
        if (!canSend) return;
        setBusy(true);
        setError("");
        try {
            const res = await api.post("/api/v1/business/request", {
                businessName: cleanName,
                website: website.trim(),
                description: description.trim()
            });
            const next = res.data?.data?.user;
            if (next) dispatch(setCurrentUser(next));
            onSubmitted();
        } catch (err) {
            setError(extractErrorMessage(err, "Could not send the request"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="sync-biz-card sync-biz-form" onSubmit={submit}>
            <div className="sync-biz-card-head">
                <span className="sync-biz-card-icon">
                    <Building2 size={20} />
                </span>
                <div>
                    <h3>Request a Business account</h3>
                    <p>An admin will review it. You can keep using Sync as usual meanwhile.</p>
                </div>
            </div>

            {error && <div className="sync-alert error">{error}</div>}

            <LogoGate user={user} onError={setError} />

            <div className="sync-field">
                <label htmlFor="biz-name">Business name</label>
                <div className="sync-input-icon">
                    <Building2 size={18} />
                    <input
                        id="biz-name"
                        type="text"
                        value={name}
                        maxLength={60}
                        placeholder="Acme Stores"
                        onChange={e => setName(e.target.value)}
                        required
                    />
                </div>
            </div>

            <div className="sync-field">
                <label htmlFor="biz-site">Website (optional)</label>
                <div className="sync-input-icon">
                    <Globe size={18} />
                    <input
                        id="biz-site"
                        type="text"
                        inputMode="url"
                        value={website}
                        maxLength={200}
                        placeholder="acme.com"
                        autoCapitalize="none"
                        onChange={e => setWebsite(e.target.value)}
                    />
                </div>
            </div>

            <div className="sync-field">
                <label htmlFor="biz-desc">What does your business do? (optional)</label>
                <div className="sync-input-icon is-area">
                    <FileText size={18} />
                    <textarea
                        id="biz-desc"
                        rows={3}
                        maxLength={500}
                        value={description}
                        placeholder="A short line helps the admin approve faster."
                        onChange={e => setDescription(e.target.value)}
                    />
                </div>
                <span className="sync-biz-counter">{description.length}/500</span>
            </div>

            {wait > 0 && (
                <div className="sync-alert error">
                    <Clock size={16} />
                    <span>Your last request was declined. You can apply again in {fmtWait(wait)}.</span>
                </div>
            )}

            <button type="submit" className="sync-btn primary full lg" disabled={!canSend}>
                {busy ? (
                    <>
                        <Loader2 size={18} className="spin" />
                        <span>Sending…</span>
                    </>
                ) : (
                    <>
                        <Send size={18} />
                        <span>Send for review</span>
                    </>
                )}
            </button>
        </form>
    );
}

function Timeline({ info, user }) {
    const created = info?.request?.createdAt;
    return (
        <ol className="sync-biz-timeline">
            <li className="is-done">
                <span className="sync-biz-tl-dot">
                    <CheckCircle2 size={16} />
                </span>
                <div>
                    <strong>Request sent</strong>
                    <small>{fmtDate(created) || "Your request is in the queue"}</small>
                </div>
            </li>
            <li className={user?.avatar ? "is-done" : "is-todo"}>
                <span className="sync-biz-tl-dot">
                    {user?.avatar ? <CheckCircle2 size={16} /> : <ImagePlus size={15} />}
                </span>
                <div>
                    <strong>Logo added</strong>
                    <small>{user?.avatar ? "Looks good" : "Add a picture so an admin can approve you"}</small>
                </div>
            </li>
            <li className="is-active">
                <span className="sync-biz-tl-dot">
                    <Clock size={16} />
                </span>
                <div>
                    <strong>Admin review</strong>
                    <small>An admin is checking your details</small>
                </div>
            </li>
            <li className="is-todo">
                <span className="sync-biz-tl-dot">
                    <BadgeCheck size={16} />
                </span>
                <div>
                    <strong>Approved</strong>
                    <small>You will get a message from Sync</small>
                </div>
            </li>
        </ol>
    );
}

export default function BusinessPage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const user = useSelector(state => state.auth.user);

    const [info, setInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(
        location.state?.avatarUploadFailed
            ? "Your account is ready, but the picture could not be uploaded. Please add it below."
            : ""
    );
    const [confirmCancel, setConfirmCancel] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const justRegistered = Boolean(location.state?.justRegistered);

    const load = useCallback(
        async ({ quiet = false } = {}) => {
            if (!quiet) setLoading(true);
            try {
                const [reqRes, meRes] = await Promise.all([
                    api.get("/api/v1/business/request"),
                    api.get("/api/v1/auth/me")
                ]);
                setInfo(reqRes.data?.data || null);
                // Admin approve করে থাকলে সাথে সাথে নতুন অবস্থা দেখা যায়
                if (meRes.data?.data) dispatch(setCurrentUser(meRes.data.data));
            } catch (err) {
                setError(extractErrorMessage(err, "Could not load your business status"));
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [dispatch]
    );

    useEffect(() => {
        load();
    }, [load]);

    const status = info?.status ?? user?.businessStatus ?? "none";

    // অপেক্ষার সময় ৩০ সেকেন্ড পরপর (ও অ্যাপে ফিরলে) চুপচাপ আবার দেখা
    useEffect(() => {
        if (status !== "pending") return undefined;
        const t = setInterval(() => load({ quiet: true }), 30000);
        const onVisible = () => {
            if (document.visibilityState === "visible") load({ quiet: true });
        };
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            clearInterval(t);
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, [status, load]);

    const cancelRequest = async () => {
        setCancelling(true);
        try {
            const res = await api.delete("/api/v1/business/request");
            if (res.data?.data?.user) dispatch(setCurrentUser(res.data.data.user));
            setConfirmCancel(false);
            await load({ quiet: true });
        } catch (err) {
            setError(extractErrorMessage(err, "Could not cancel the request"));
            setConfirmCancel(false);
        } finally {
            setCancelling(false);
        }
    };

    const businessName = user?.businessName || info?.businessName || "Your business";

    return (
        <div className="sync-biz-page">
            <div className="sync-biz-container">
                {/* ---------- Hero ---------- */}
                <section className={`sync-biz-hero is-${status}`}>
                    <span className="sync-biz-orb o1" aria-hidden="true" />
                    <span className="sync-biz-orb o2" aria-hidden="true" />
                    <span className="sync-biz-orb o3" aria-hidden="true" />

                    <div className="sync-biz-hero-main">
                        {status === "approved" || status === "pending" || status === "suspended" ? (
                            <div className="sync-biz-hero-id">
                                <div className="sync-biz-ring">
                                    <Avatar src={user?.avatar} name={businessName} size={84} />
                                </div>
                                <div className="sync-biz-hero-text">
                                    <span className={`sync-biz-status is-${status}`}>
                                        {status === "approved" && (
                                            <>
                                                <BadgeCheck size={14} /> Approved
                                            </>
                                        )}
                                        {status === "pending" && (
                                            <>
                                                <Clock size={14} /> In review
                                            </>
                                        )}
                                        {status === "suspended" && (
                                            <>
                                                <Ban size={14} /> Paused
                                            </>
                                        )}
                                    </span>
                                    <h1>
                                        {businessName}
                                        {status === "approved" && (
                                            <VerifiedBadge variant="business" size={22} />
                                        )}
                                    </h1>
                                    <p>@{user?.username}</p>
                                </div>
                            </div>
                        ) : (
                            <div className="sync-biz-hero-pitch">
                                <span className="sync-biz-eyebrow">
                                    <Sparkles size={14} /> Sync for Business
                                </span>
                                <h1>Reach people from inside Sync</h1>
                                <p>
                                    Get a Business account for your brand. After an admin approves it,
                                    you can message people as your own official sender.
                                </p>
                                <ul className="sync-biz-pitch">
                                    {PITCH.map(p => {
                                        const Icon = p.icon;
                                        return (
                                            <li key={p.label}>
                                                <Icon size={16} />
                                                <span>{p.label}</span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}
                    </div>
                </section>

                {error && (
                    <div className="sync-alert error">
                        <ShieldAlert size={16} />
                        <span>{error}</span>
                    </div>
                )}

                {loading && !info ? (
                    <div className="sync-biz-loading">
                        <Loader2 size={22} className="spin" />
                        <span>Loading…</span>
                    </div>
                ) : (
                    <>
                        {/* ---------- Pending ---------- */}
                        {status === "pending" && (
                            <>
                                {justRegistered && (
                                    <div className="sync-alert success">
                                        <CheckCircle2 size={16} />
                                        <span>
                                            Your account is created. It is now waiting for admin review.
                                        </span>
                                    </div>
                                )}
                                <section className="sync-biz-card">
                                    <div className="sync-biz-card-head">
                                        <span className="sync-biz-card-icon is-amber">
                                            <Clock size={20} />
                                        </span>
                                        <div>
                                            <h3>Your request is being reviewed</h3>
                                            <p>
                                                You can chat, post stories and use Sync normally while you
                                                wait. This page updates by itself.
                                            </p>
                                        </div>
                                    </div>

                                    {!user?.avatar && (
                                        <LogoGate user={user} onError={setError} />
                                    )}

                                    <Timeline info={info} user={user} />

                                    {info?.request && (
                                        <dl className="sync-biz-facts">
                                            <div>
                                                <dt>Business name</dt>
                                                <dd>{info.request.businessName}</dd>
                                            </div>
                                            {info.request.website && (
                                                <div>
                                                    <dt>Website</dt>
                                                    <dd>{info.request.website}</dd>
                                                </div>
                                            )}
                                            {info.request.description && (
                                                <div>
                                                    <dt>About</dt>
                                                    <dd>{info.request.description}</dd>
                                                </div>
                                            )}
                                        </dl>
                                    )}

                                    <div className="sync-biz-actions">
                                        <button
                                            type="button"
                                            className="sync-btn secondary"
                                            onClick={() => {
                                                setRefreshing(true);
                                                load({ quiet: true });
                                            }}
                                            disabled={refreshing}
                                        >
                                            <RefreshCw size={16} className={refreshing ? "spin" : ""} />
                                            <span>Check status</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="sync-btn ghost"
                                            onClick={() => setConfirmCancel(true)}
                                        >
                                            <XCircle size={16} />
                                            <span>Cancel request</span>
                                        </button>
                                    </div>
                                </section>
                            </>
                        )}

                        {/* ---------- Approved ---------- */}
                        {status === "approved" && (
                            <>
                                <section className="sync-biz-card sync-biz-welcome">
                                    <div className="sync-biz-card-head">
                                        <span className="sync-biz-card-icon is-gold">
                                            <BadgeCheck size={20} />
                                        </span>
                                        <div>
                                            <h3>You are an approved Business</h3>
                                            <p>
                                                {user?.businessApprovedAt
                                                    ? `Approved on ${fmtDate(user.businessApprovedAt)}. `
                                                    : ""}
                                                Your gold badge and Business interface are active across Sync.
                                            </p>
                                        </div>
                                    </div>
                                    <div className="sync-biz-preview-strip">
                                        <Avatar
                                            src={user?.avatar}
                                            name={businessName}
                                            size={48}
                                        />
                                        <div>
                                            <strong>
                                                {businessName}
                                                <VerifiedBadge variant="business" size={16} />
                                            </strong>
                                            <small>
                                                @{user?.username} · Verified Sync Business
                                            </small>
                                        </div>
                                        <button
                                            type="button"
                                            className="sync-btn secondary sm"
                                            onClick={() => navigate("/profile")}
                                        >
                                            Edit profile
                                        </button>
                                    </div>
                                </section>

                                <section className="sync-biz-card">
                                    <div className="sync-biz-card-head">
                                        <span className="sync-biz-card-icon">
                                            <Zap size={20} />
                                        </span>
                                        <div>
                                            <h3>Business tools</h3>
                                            <p>These arrive in the next updates. Nothing for you to set up yet.</p>
                                        </div>
                                    </div>
                                    <div className="sync-biz-roadmap">
                                        {ROADMAP.map(item => {
                                            const Icon = item.icon;
                                            return (
                                                <div className="sync-biz-tile" key={item.title}>
                                                    <span className="sync-biz-tile-icon">
                                                        <Icon size={18} />
                                                    </span>
                                                    <div>
                                                        <strong>{item.title}</strong>
                                                        <small>{item.text}</small>
                                                    </div>
                                                    <span className="sync-biz-soon">
                                                        <Lock size={11} /> Soon
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            </>
                        )}

                        {/* ---------- Suspended ---------- */}
                        {status === "suspended" && (
                            <section className="sync-biz-card is-warning">
                                <div className="sync-biz-card-head">
                                    <span className="sync-biz-card-icon is-amber">
                                        <Ban size={20} />
                                    </span>
                                    <div>
                                        <h3>Your Business account is paused</h3>
                                        <p>
                                            An admin has paused it for now. Your normal Sync account works as
                                            usual. If you think this is a mistake, please contact support.
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="sync-btn secondary"
                                    onClick={() => navigate("/contact")}
                                >
                                    <span>Contact support</span>
                                    <ArrowRight size={16} />
                                </button>
                            </section>
                        )}

                        {/* ---------- Rejected ---------- */}
                        {status === "rejected" && (
                            <section className="sync-biz-card is-danger">
                                <div className="sync-biz-card-head">
                                    <span className="sync-biz-card-icon is-red">
                                        <XCircle size={20} />
                                    </span>
                                    <div>
                                        <h3>Your last request was not approved</h3>
                                        <p>
                                            {info?.request?.note
                                                ? `Reason: ${info.request.note}`
                                                : "You can fix the details and apply again."}
                                        </p>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* ---------- Request form (none / rejected) ---------- */}
                        {(status === "none" || status === "rejected") && (
                            <RequestForm
                                key={info?.request?.id || "new"}
                                user={user}
                                info={info}
                                onSubmitted={() => load({ quiet: true })}
                            />
                        )}
                    </>
                )}

                {confirmCancel && (
                    <ConfirmDialog
                        icon={XCircle}
                        title="Cancel your business request?"
                        message="Your account stays as a normal Sync account. You can send a new request any time."
                        confirmLabel="Cancel request"
                        cancelLabel="Keep it"
                        busy={cancelling}
                        onConfirm={cancelRequest}
                        onCancel={() => setConfirmCancel(false)}
                    />
                )}
            </div>
        </div>
    );
}
