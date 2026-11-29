import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
    AlertTriangle,
    AtSign,
    Check,
    CheckCircle2,
    Copy,
    Globe,
    ImagePlus,
    KeyRound,
    Loader2,
    Mail,
    MessageSquareText,
    PauseCircle,
    Pencil,
    PlayCircle,
    Plus,
    RefreshCw,
    RotateCw,
    ShieldAlert,
    Trash2,
    X
} from "lucide-react";
import Avatar from "./Avatar.jsx";
import VerifiedBadge from "./VerifiedBadge.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import { api, extractErrorMessage } from "../services/api.js";
import { uploadMediaToCloudinary } from "../services/media.js";
import { makeAvatarFile } from "../utils/image.js";

const fmtDate = value => {
    if (!value) return "Never used";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "Never used";
    return d.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit"
    });
};

// একবার দেখানো API Key পপআপ (তৈরি বা rotate করার পরপরই আসে)
function ApiKeyModal({ senderName, apiKey, onClose }) {
    const [copied, setCopied] = useState(false);

    const copyKey = async () => {
        try {
            await navigator.clipboard.writeText(apiKey);
            setCopied(true);
            setTimeout(() => setCopied(false), 2200);
        } catch {
            // fallback: সিলেক্ট করে কপি করা যাবে
        }
    };

    return createPortal(
        <div
            className="sync-modal-backdrop sync-confirm-backdrop"
            role="presentation"
        >
            <div
                className="sync-modal-card sync-apikey-modal"
                role="dialog"
                aria-modal="true"
                aria-label="Your new API key"
                onClick={e => e.stopPropagation()}
            >
                <div className="sync-apikey-head">
                    <span className="sync-biz-card-icon is-gold">
                        <KeyRound size={20} />
                    </span>
                    <div>
                        <h3>API key for {senderName}</h3>
                        <p>Copy and store this key now — you will not see it again.</p>
                    </div>
                </div>

                <div className="sync-apikey-box">
                    <code>{apiKey}</code>
                    <button
                        type="button"
                        className={`sync-btn ${copied ? "primary" : "biz-gold"} sm`}
                        onClick={copyKey}
                    >
                        {copied ? <Check size={15} /> : <Copy size={15} />}
                        <span>{copied ? "Copied" : "Copy"}</span>
                    </button>
                </div>

                <div className="sync-apikey-warn">
                    <AlertTriangle size={16} />
                    <span>
                        Keep this key strictly on your backend server (<code>Authorization: Bearer …</code>).
                        Never put it in browser or mobile app code.
                    </span>
                </div>

                <button
                    type="button"
                    className="sync-btn secondary full"
                    onClick={onClose}
                >
                    <CheckCircle2 size={16} />
                    <span>I have saved this key</span>
                </button>
            </div>
        </div>,
        document.body
    );
}

// নতুন Sender বানানো বা এডিট করার পপআপ
function SenderFormModal({ initial, user, busy, onCancel, onSave }) {
    const isEdit = Boolean(initial);
    const [name, setName] = useState(initial?.name || "");
    const [domain, setDomain] = useState(initial?.domain || "");
    const [avatar, setAvatar] = useState(
        initial?.identity?.avatar || user?.avatar || ""
    );
    const [emailFallback, setEmailFallback] = useState(
        initial ? Boolean(initial.emailFallback) : true
    );
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const fileRef = useRef(null);

    useEffect(() => {
        const onKey = e => {
            if (e.key === "Escape" && !busy && !uploading) onCancel();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [busy, uploading, onCancel]);

    const pickLogo = async e => {
        const picked = e.target.files?.[0];
        e.target.value = "";
        if (!picked) return;
        setUploading(true);
        setError("");
        try {
            const file = await makeAvatarFile(picked);
            const media = await uploadMediaToCloudinary(file, undefined, {
                purpose: "avatar"
            });
            setAvatar(media.url);
        } catch (err) {
            setError(err?.message || "Could not upload logo");
        } finally {
            setUploading(false);
        }
    };

    const submit = e => {
        e.preventDefault();
        const cleanName = name.replace(/\s+/g, " ").trim();
        if (cleanName.length < 2) {
            setError("Sender name must be at least 2 characters");
            return;
        }
        onSave({
            name: cleanName,
            domain: domain.trim(),
            avatar: avatar || undefined,
            emailFallback
        });
    };

    return createPortal(
        <div
            className="sync-modal-backdrop sync-confirm-backdrop"
            onClick={() => !busy && !uploading && onCancel()}
            role="presentation"
        >
            <form
                className="sync-modal-card sync-sender-modal"
                role="dialog"
                aria-modal="true"
                aria-label={isEdit ? "Edit sender" : "Create official sender"}
                onClick={e => e.stopPropagation()}
                onSubmit={submit}
            >
                <div className="sync-sender-modal-head">
                    <h3>{isEdit ? `Edit ${initial.name}` : "Create official sender"}</h3>
                    <button
                        type="button"
                        className="sync-icon-btn"
                        onClick={onCancel}
                        disabled={busy || uploading}
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {error && <div className="sync-alert error">{error}</div>}

                <div className="sync-sender-logo-row">
                    <Avatar src={avatar} name={name || "Sender"} size={56} />
                    <div className="sync-sender-logo-meta">
                        <strong>Sender logo</strong>
                        <small>Shown in users&apos; chat list and message cards</small>
                    </div>
                    <button
                        type="button"
                        className="sync-btn secondary sm"
                        onClick={() => fileRef.current?.click()}
                        disabled={uploading || busy}
                    >
                        {uploading ? (
                            <Loader2 size={14} className="spin" />
                        ) : (
                            <ImagePlus size={14} />
                        )}
                        <span>{uploading ? "Uploading…" : "Change"}</span>
                    </button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={pickLogo}
                    />
                </div>

                <div className="sync-field">
                    <label htmlFor="sender-name">Sender name</label>
                    <div className="sync-input-icon">
                        <MessageSquareText size={17} />
                        <input
                            id="sender-name"
                            type="text"
                            maxLength={40}
                            placeholder="Acme Auth or Acme Orders"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            required
                            autoFocus
                        />
                    </div>
                </div>

                <div className="sync-field">
                    <label htmlFor="sender-domain">
                        Website domain <span className="sync-optional-tag">Optional</span>
                    </label>
                    <div className="sync-input-icon">
                        <Globe size={17} />
                        <input
                            id="sender-domain"
                            type="text"
                            maxLength={120}
                            placeholder="acme.com"
                            autoCapitalize="none"
                            value={domain}
                            onChange={e => setDomain(e.target.value)}
                        />
                    </div>
                </div>

                <label className="sync-sender-toggle">
                    <input
                        type="checkbox"
                        checked={emailFallback}
                        onChange={e => setEmailFallback(e.target.checked)}
                    />
                    <div>
                        <strong>Email fallback</strong>
                        <small>
                            Deliver via email when the recipient does not have a Sync account yet.
                        </small>
                    </div>
                </label>

                <div className="sync-confirm-actions">
                    <button
                        type="button"
                        className="sync-btn secondary"
                        onClick={onCancel}
                        disabled={busy || uploading}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="sync-btn biz-gold"
                        disabled={busy || uploading || name.trim().length < 2}
                    >
                        {busy ? (
                            <Loader2 size={15} className="spin" />
                        ) : isEdit ? (
                            <Check size={15} />
                        ) : (
                            <Plus size={15} />
                        )}
                        <span>{isEdit ? "Save changes" : "Create & get key"}</span>
                    </button>
                </div>
            </form>
        </div>,
        document.body
    );
}

export default function BusinessSendersPanel({ user }) {
    const [senders, setSenders] = useState([]);
    const [limit, setLimit] = useState(user?.senderLimit ?? 5);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busyId, setBusyId] = useState(null);

    const [formModal, setFormModal] = useState(null); // null | { mode: "create" } | { mode: "edit", sender }
    const [revealedKey, setRevealedKey] = useState(null); // { senderName, apiKey }
    const [sessionKeys, setSessionKeys] = useState({}); // { [senderId]: fullApiKey } — শুধু এই সেশনে তৈরি/rotate করা key
    const [copiedId, setCopiedId] = useState(null);
    const [confirm, setConfirm] = useState(null); // { kind: "rotate" | "copyRotate" | "revoke", sender }

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await api.get("/api/v1/business/senders");
            const data = res.data?.data || {};
            setSenders(Array.isArray(data.senders) ? data.senders : []);
            if (typeof data.limit === "number") setLimit(data.limit);
        } catch (err) {
            setError(extractErrorMessage(err, "Could not load your senders"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const flash = msg => {
        setNotice(msg);
        setTimeout(() => setNotice(cur => (cur === msg ? "" : cur)), 4000);
    };

    const handleSaveForm = async payload => {
        const isEdit = formModal?.mode === "edit";
        setBusyId(isEdit ? formModal.sender.id : "new");
        setError("");
        try {
            if (isEdit) {
                const res = await api.patch(
                    `/api/v1/business/senders/${formModal.sender.id}`,
                    payload
                );
                const updated = res.data?.data?.sender;
                if (updated) {
                    setSenders(prev =>
                        prev.map(s => (s.id === updated.id ? updated : s))
                    );
                }
                setFormModal(null);
                flash("Sender updated");
            } else {
                const res = await api.post("/api/v1/business/senders", payload);
                const { sender, apiKey } = res.data?.data || {};
                if (sender) setSenders(prev => [sender, ...prev]);
                setFormModal(null);
                if (apiKey) {
                    if (sender?.id) {
                        setSessionKeys(prev => ({ ...prev, [sender.id]: apiKey }));
                    }
                    setRevealedKey({
                        senderName: sender?.name || payload.name,
                        apiKey
                    });
                }
            }
        } catch (err) {
            setError(extractErrorMessage(err, "Could not save sender"));
        } finally {
            setBusyId(null);
        }
    };

    const togglePause = async sender => {
        const nextStatus = sender.status === "active" ? "suspended" : "active";
        setBusyId(sender.id);
        setError("");
        try {
            const res = await api.patch(`/api/v1/business/senders/${sender.id}`, {
                status: nextStatus
            });
            const updated = res.data?.data?.sender;
            if (updated) {
                setSenders(prev =>
                    prev.map(s => (s.id === updated.id ? updated : s))
                );
            }
            flash(
                nextStatus === "active"
                    ? `${sender.name} resumed`
                    : `${sender.name} paused`
            );
        } catch (err) {
            setError(extractErrorMessage(err, "Could not update sender status"));
        } finally {
            setBusyId(null);
        }
    };

    const runConfirm = async () => {
        if (!confirm) return;
        const { kind, sender } = confirm;
        setBusyId(sender.id);
        setError("");
        try {
            if (kind === "rotate" || kind === "copyRotate") {
                const res = await api.post(
                    `/api/v1/business/senders/${sender.id}/rotate-key`
                );
                const { sender: updated, apiKey } = res.data?.data || {};
                if (updated) {
                    setSenders(prev =>
                        prev.map(s => (s.id === updated.id ? updated : s))
                    );
                }
                setConfirm(null);
                if (apiKey) {
                    setSessionKeys(prev => ({ ...prev, [sender.id]: apiKey }));
                    if (kind === "copyRotate") {
                        try {
                            await navigator.clipboard.writeText(apiKey);
                            setCopiedId(sender.id);
                            setTimeout(() => setCopiedId(c => (c === sender.id ? null : c)), 2200);
                            flash(`New API key for ${sender.name} copied to clipboard`);
                        } catch {
                            // clipboard বন্ধ থাকলে modal থেকেই কপি করা যাবে
                        }
                    }
                    setRevealedKey({ senderName: sender.name, apiKey });
                }
            } else if (kind === "revoke") {
                await api.delete(`/api/v1/business/senders/${sender.id}`);
                setSenders(prev => prev.filter(s => s.id !== sender.id));
                setConfirm(null);
                flash(`${sender.name} revoked`);
            }
        } catch (err) {
            setError(extractErrorMessage(err, "Action failed"));
            setConfirm(null);
        } finally {
            setBusyId(null);
        }
    };

    const copySenderKey = async sender => {
        setError("");
        let fullKey = sessionKeys[sender.id];
        if (!fullKey) {
            setBusyId(sender.id);
            try {
                const res = await api.get(`/api/v1/business/senders/${sender.id}/key`);
                fullKey = res.data?.data?.apiKey || "";
                if (fullKey) {
                    setSessionKeys(prev => ({ ...prev, [sender.id]: fullKey }));
                }
            } catch (err) {
                setError(
                    extractErrorMessage(
                        err,
                        "Could not read this key. Click Rotate key once to save a copyable key."
                    )
                );
                return;
            } finally {
                setBusyId(null);
            }
        }
        if (!fullKey) return;
        try {
            await navigator.clipboard.writeText(fullKey);
            setCopiedId(sender.id);
            setTimeout(() => setCopiedId(c => (c === sender.id ? null : c)), 2200);
            flash(`API key for ${sender.name} copied (key unchanged)`);
        } catch {
            setRevealedKey({ senderName: sender.name, apiKey: fullKey });
        }
    };

    const canCreate = senders.length < limit;

    return (
        <section className="sync-biz-card sync-senders-card">
            <div className="sync-senders-top">
                <div className="sync-biz-card-head">
                    <span className="sync-biz-card-icon is-gold">
                        <KeyRound size={20} />
                    </span>
                    <div>
                        <h3>Official Senders &amp; API Keys</h3>
                        <p>
                            Each sender appears as its own verified DM identity inside Sync with
                            a dedicated server API key.
                        </p>
                    </div>
                </div>
                <div className="sync-senders-top-actions">
                    <button
                        type="button"
                        className="sync-btn secondary sm"
                        onClick={load}
                        disabled={loading}
                        title="Refresh senders"
                    >
                        <RefreshCw size={14} className={loading ? "spin" : ""} />
                    </button>
                    <button
                        type="button"
                        className="sync-btn biz-gold sm"
                        disabled={!canCreate}
                        title={
                            canCreate
                                ? "Create a new official sender"
                                : `Sender limit (${limit}) reached`
                        }
                        onClick={() => setFormModal({ mode: "create" })}
                    >
                        <Plus size={15} />
                        <span>New Sender</span>
                    </button>
                </div>
            </div>

            <div className="sync-sender-quota">
                <span>
                    Senders used: <strong>{senders.length}</strong> / {limit}
                </span>
                <div className="sync-sender-quota-bar" aria-hidden="true">
                    <span
                        style={{
                            width: `${Math.min(100, (senders.length / Math.max(1, limit)) * 100)}%`
                        }}
                    />
                </div>
            </div>

            {error && (
                <div className="sync-alert error">
                    <ShieldAlert size={16} />
                    <span>{error}</span>
                </div>
            )}
            {notice && (
                <div className="sync-alert success">
                    <CheckCircle2 size={16} />
                    <span>{notice}</span>
                </div>
            )}

            {loading && senders.length === 0 ? (
                <div className="sync-biz-loading">
                    <Loader2 size={20} className="spin" />
                    <span>Loading senders…</span>
                </div>
            ) : senders.length === 0 ? (
                <div className="sync-sender-empty">
                    <MessageSquareText size={26} />
                    <strong>No senders yet</strong>
                    <p>Create your first Official Sender to get an API key.</p>
                    <button
                        type="button"
                        className="sync-btn biz-gold sm"
                        onClick={() => setFormModal({ mode: "create" })}
                    >
                        <Plus size={15} />
                        <span>Create first sender</span>
                    </button>
                </div>
            ) : (
                <div className="sync-sender-list">
                    {senders.map(s => {
                        const busy = busyId === s.id;
                        const paused = s.status !== "active";
                        return (
                            <article
                                key={s.id}
                                className={`sync-sender-item${paused ? " is-paused" : ""}`}
                            >
                                <div className="sync-sender-item-head">
                                    <Avatar
                                        src={s.identity?.avatar || user?.avatar}
                                        name={s.name}
                                        size={46}
                                    />
                                    <div className="sync-sender-item-info">
                                        <h4>
                                            {s.name}
                                            <VerifiedBadge variant="business" size={15} />
                                        </h4>
                                        <div className="sync-sender-meta">
                                            {s.identity?.username && (
                                                <span>
                                                    <AtSign size={12} />
                                                    {s.identity.username}
                                                </span>
                                            )}
                                            {s.domain && (
                                                <span>
                                                    <Globe size={12} />
                                                    {s.domain}
                                                </span>
                                            )}
                                            <span>
                                                <Mail size={12} />
                                                {s.emailFallback
                                                    ? "Email fallback on"
                                                    : "Sync only"}
                                            </span>
                                        </div>
                                    </div>
                                    <span
                                        className={`sync-sender-status is-${
                                            paused ? "paused" : "active"
                                        }`}
                                    >
                                        {paused ? "Paused" : "Active"}
                                    </span>
                                </div>

                                <div className="sync-sender-keybar">
                                    <div className="sync-sender-keybar-top">
                                        <span className="sync-sender-prefix">
                                            <KeyRound size={13} />
                                            <code>{s.keyPrefix}_••••••••••••••••</code>
                                        </span>
                                        <button
                                            type="button"
                                            className={`sync-sender-copy-btn${
                                                copiedId === s.id ? " is-copied" : ""
                                            }`}
                                            disabled={busy}
                                            onClick={() => copySenderKey(s)}
                                            title="Copy your current API key (does not change key)"
                                        >
                                            {copiedId === s.id ? (
                                                <Check size={13} />
                                            ) : (
                                                <Copy size={13} />
                                            )}
                                            <span>
                                                {copiedId === s.id ? "Copied" : "Copy key"}
                                            </span>
                                        </button>
                                    </div>
                                    <small>
                                        Quota: {s.dailyQuota}/day · Last used:{" "}
                                        {fmtDate(s.lastUsedAt)}
                                    </small>
                                </div>

                                <div className="sync-sender-actions">
                                    <button
                                        type="button"
                                        className="sync-btn secondary sm"
                                        disabled={busy}
                                        onClick={() =>
                                            setConfirm({ kind: "rotate", sender: s })
                                        }
                                    >
                                        <RotateCw size={14} />
                                        <span>Rotate key</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="sync-btn secondary sm"
                                        disabled={busy}
                                        onClick={() => togglePause(s)}
                                    >
                                        {paused ? (
                                            <PlayCircle size={14} />
                                        ) : (
                                            <PauseCircle size={14} />
                                        )}
                                        <span>{paused ? "Resume" : "Pause"}</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="sync-btn ghost sm"
                                        disabled={busy}
                                        onClick={() =>
                                            setFormModal({ mode: "edit", sender: s })
                                        }
                                    >
                                        <Pencil size={14} />
                                        <span>Edit</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="sync-btn ghost sm sync-sender-revoke-btn"
                                        disabled={busy}
                                        onClick={() =>
                                            setConfirm({ kind: "revoke", sender: s })
                                        }
                                    >
                                        <Trash2 size={14} />
                                        <span>Revoke</span>
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {formModal && (
                <SenderFormModal
                    initial={formModal.mode === "edit" ? formModal.sender : null}
                    user={user}
                    busy={busyId === "new" || busyId === formModal.sender?.id}
                    onCancel={() => setFormModal(null)}
                    onSave={handleSaveForm}
                />
            )}

            {revealedKey && (
                <ApiKeyModal
                    senderName={revealedKey.senderName}
                    apiKey={revealedKey.apiKey}
                    onClose={() => setRevealedKey(null)}
                />
            )}

            {confirm && (
                <ConfirmDialog
                    icon={
                        confirm.kind === "copyRotate"
                            ? Copy
                            : confirm.kind === "rotate"
                              ? RotateCw
                              : Trash2
                    }
                    tone={confirm.kind === "copyRotate" ? "primary" : "danger"}
                    title={
                        confirm.kind === "copyRotate"
                            ? `Generate & copy key for ${confirm.sender.name}?`
                            : confirm.kind === "rotate"
                              ? `Rotate API key for ${confirm.sender.name}?`
                              : `Revoke ${confirm.sender.name}?`
                    }
                    message={
                        confirm.kind === "copyRotate"
                            ? "For security, Sync only stores a hash of your key. This will generate a fresh API key, copy it to your clipboard, and disable any previous key."
                            : confirm.kind === "rotate"
                              ? "The current key stops working right away and a new key will be shown once."
                              : "The API key is disabled permanently. Existing chat history for users stays safe."
                    }
                    confirmLabel={
                        confirm.kind === "copyRotate"
                            ? "Generate & Copy"
                            : confirm.kind === "rotate"
                              ? "Rotate key"
                              : "Revoke sender"
                    }
                    busy={busyId === confirm.sender.id}
                    onConfirm={runConfirm}
                    onCancel={() => setConfirm(null)}
                />
            )}
        </section>
    );
}
