import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
    BadgeCheck,
    Check,
    CheckCircle2,
    Clock,
    LayoutTemplate,
    Loader2,
    Pencil,
    Plus,
    RefreshCw,
    ShieldAlert,
    Trash2,
    X,
    XCircle
} from "lucide-react";
import ConfirmDialog from "./ConfirmDialog.jsx";
import { api, extractErrorMessage } from "../services/api.js";

const VARS_HELP = ["{{code}}", "{{business}}", "{{minutes}}", "{{name}}", "{{vars.orderId}}"];
const PREVIEW_CTX = {
    code: "493021",
    business: "Email Sender",
    minutes: "5",
    name: "Anubhab",
    "vars.orderId": "#1042",
    "vars.message": "Your order has shipped!"
};

const renderPreview = (body, senderName) =>
    String(body || "").replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_, k) => {
        if (k === "business") return senderName || "Your Brand";
        return PREVIEW_CTX[k] || `[${k}]`;
    });

function TemplateFormModal({ initial, senders, busy, onCancel, onSave }) {
    const isEdit = Boolean(initial);
    const [senderId, setSenderId] = useState(
        initial?.senderId || senders[0]?.id || ""
    );
    const [key, setKey] = useState(initial?.key || "");
    const [kind, setKind] = useState(initial?.kind || "notification");
    const [title, setTitle] = useState(initial?.title || "");
    const [body, setBody] = useState(
        initial?.body ||
            "Hi {{name}}, your {{business}} order {{vars.orderId}} has been shipped."
    );
    const [error, setError] = useState("");

    const activeSenderName =
        senders.find(s => s.id === senderId)?.name || initial?.senderName || "Your Brand";

    const livePreview = useMemo(
        () => renderPreview(body, activeSenderName),
        [body, activeSenderName]
    );

    const insertVar = token => setBody(prev => `${prev}${prev.endsWith(" ") || !prev ? "" : " "}${token}`);

    const submit = e => {
        e.preventDefault();
        setError("");
        const cleanKey = key.trim().toLowerCase();
        if (!isEdit && !/^[a-z][a-z0-9_]{1,29}$/.test(cleanKey)) {
            setError("Key must be 2–30 lowercase letters, numbers, or _ (e.g. order_shipped)");
            return;
        }
        if (/[<>]/.test(title + body)) {
            setError("HTML tags (< or >) are not allowed");
            return;
        }
        if (kind === "otp" && !/\{\{\s*code\s*\}\}/.test(body)) {
            setError("OTP templates must include {{code}}");
            return;
        }
        onSave({
            ...(isEdit ? {} : { senderId, key: cleanKey }),
            kind,
            title: title.trim(),
            body: body.trim()
        });
    };

    return createPortal(
        <div
            className="sync-modal-backdrop sync-confirm-backdrop"
            onClick={() => !busy && onCancel()}
            role="presentation"
        >
            <form
                className="sync-modal-card sync-sender-modal"
                role="dialog"
                aria-modal="true"
                aria-label={isEdit ? "Edit template" : "Create message template"}
                onClick={e => e.stopPropagation()}
                onSubmit={submit}
            >
                <div className="sync-sender-modal-head">
                    <h3>{isEdit ? `Edit "${initial.key}"` : "New message template"}</h3>
                    <button
                        type="button"
                        className="sync-icon-btn"
                        onClick={onCancel}
                        disabled={busy}
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {error && <div className="sync-alert error">{error}</div>}

                {!isEdit && senders.length > 1 && (
                    <div className="sync-field">
                        <label htmlFor="tpl-sender">Sender</label>
                        <select
                            id="tpl-sender"
                            className="sync-tpl-select"
                            value={senderId}
                            onChange={e => setSenderId(e.target.value)}
                        >
                            {senders.map(s => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div className="sync-tpl-row">
                    {!isEdit && (
                        <div className="sync-field">
                            <label htmlFor="tpl-key">Template key</label>
                            <input
                                id="tpl-key"
                                type="text"
                                maxLength={30}
                                placeholder="order_shipped"
                                value={key}
                                onChange={e =>
                                    setKey(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
                                }
                                required
                            />
                        </div>
                    )}
                    <div className="sync-field">
                        <label htmlFor="tpl-kind">Type</label>
                        <select
                            id="tpl-kind"
                            className="sync-tpl-select"
                            value={kind}
                            onChange={e => setKind(e.target.value)}
                        >
                            <option value="notification">Alert / Notification</option>
                            <option value="otp">OTP Code</option>
                        </select>
                    </div>
                </div>

                <div className="sync-field">
                    <label htmlFor="tpl-title">
                        Card title <span className="sync-optional-tag">Optional</span>
                    </label>
                    <input
                        id="tpl-title"
                        type="text"
                        maxLength={80}
                        placeholder="Order update"
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                    />
                </div>

                <div className="sync-field">
                    <label htmlFor="tpl-body">Message body (plain text + placeholders)</label>
                    <textarea
                        id="tpl-body"
                        rows={3}
                        maxLength={400}
                        value={body}
                        onChange={e => setBody(e.target.value)}
                        required
                    />
                    <div className="sync-tpl-varchips">
                        {VARS_HELP.map(v => (
                            <button
                                key={v}
                                type="button"
                                className="sync-tpl-chip"
                                onClick={() => insertVar(v)}
                            >
                                + {v}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="sync-tpl-preview">
                    <span>Live preview</span>
                    {title && <strong>{title}</strong>}
                    <p>{livePreview || "Type your template body above…"}</p>
                </div>

                <div className="sync-confirm-actions">
                    <button
                        type="button"
                        className="sync-btn secondary"
                        onClick={onCancel}
                        disabled={busy}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="sync-btn biz-gold"
                        disabled={busy || !body.trim()}
                    >
                        {busy ? <Loader2 size={15} className="spin" /> : <Check size={15} />}
                        <span>{isEdit ? "Save & submit" : "Submit for review"}</span>
                    </button>
                </div>
            </form>
        </div>,
        document.body
    );
}

export default function BusinessTemplatesPanel() {
    const [templates, setTemplates] = useState([]);
    const [senders, setSenders] = useState([]);
    const [defaults, setDefaults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busyId, setBusyId] = useState(null);
    const [modal, setModal] = useState(null);
    const [confirmDel, setConfirmDel] = useState(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await api.get("/api/v1/business/templates");
            const data = res.data?.data || {};
            setTemplates(Array.isArray(data.templates) ? data.templates : []);
            setSenders(Array.isArray(data.senders) ? data.senders : []);
            setDefaults(Array.isArray(data.defaults) ? data.defaults : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Could not load templates"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const flash = msg => {
        setNotice(msg);
        setTimeout(() => setNotice(cur => (cur === msg ? "" : cur)), 3500);
    };

    const handleSave = async payload => {
        const isEdit = modal?.mode === "edit";
        setBusyId(isEdit ? modal.template.id : "new");
        setError("");
        try {
            if (isEdit) {
                const res = await api.patch(
                    `/api/v1/business/templates/${modal.template.id}`,
                    payload
                );
                const updated = res.data?.data?.template;
                if (updated) {
                    setTemplates(prev => prev.map(t => (t.id === updated.id ? updated : t)));
                }
                flash("Template updated & sent for admin review");
            } else {
                const res = await api.post("/api/v1/business/templates", payload);
                const created = res.data?.data?.template;
                if (created) setTemplates(prev => [created, ...prev]);
                flash("Template submitted for admin review");
            }
            setModal(null);
        } catch (err) {
            setError(extractErrorMessage(err, "Could not save template"));
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async () => {
        if (!confirmDel) return;
        setBusyId(confirmDel.id);
        try {
            await api.delete(`/api/v1/business/templates/${confirmDel.id}`);
            setTemplates(prev => prev.filter(t => t.id !== confirmDel.id));
            setConfirmDel(null);
            flash("Template deleted");
        } catch (err) {
            setError(extractErrorMessage(err, "Could not delete template"));
            setConfirmDel(null);
        } finally {
            setBusyId(null);
        }
    };

    return (
        <section className="sync-biz-card">
            <div className="sync-senders-top">
                <div className="sync-biz-card-head">
                    <span className="sync-biz-card-icon">
                        <LayoutTemplate size={20} />
                    </span>
                    <div>
                        <h3>Message Templates</h3>
                        <p>
                            Write reusable plain-text templates with placeholders. New templates go
                            live once an admin approves them.
                        </p>
                    </div>
                </div>
                <div className="sync-senders-top-actions">
                    <button
                        type="button"
                        className="sync-btn secondary sm"
                        onClick={load}
                        disabled={loading}
                        title="Refresh templates"
                    >
                        <RefreshCw size={14} className={loading ? "spin" : ""} />
                    </button>
                    <button
                        type="button"
                        className="sync-btn biz-gold sm"
                        disabled={senders.length === 0}
                        onClick={() => setModal({ mode: "create" })}
                    >
                        <Plus size={15} />
                        <span>New Template</span>
                    </button>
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

            {loading && templates.length === 0 ? (
                <div className="sync-biz-loading">
                    <Loader2 size={18} className="spin" />
                    <span>Loading templates…</span>
                </div>
            ) : (
                <div className="sync-tpl-list">
                    {defaults.map(d => (
                        <article key={d.key} className="sync-tpl-item is-builtin">
                            <div className="sync-tpl-head">
                                <div>
                                    <code>{d.key}</code>
                                    <span className="sync-tpl-kind">{d.kind.toUpperCase()}</span>
                                </div>
                                <span className="sync-tpl-status is-approved">
                                    <BadgeCheck size={12} /> Built-in
                                </span>
                            </div>
                            <p className="sync-tpl-body">{d.body}</p>
                        </article>
                    ))}

                    {templates.map(t => (
                        <article key={t.id} className="sync-tpl-item">
                            <div className="sync-tpl-head">
                                <div>
                                    <code>{t.key}</code>
                                    <span className="sync-tpl-kind">{t.kind.toUpperCase()}</span>
                                    {t.senderName && (
                                        <span className="sync-tpl-sender">{t.senderName}</span>
                                    )}
                                </div>
                                <span className={`sync-tpl-status is-${t.status}`}>
                                    {t.status === "approved" && <BadgeCheck size={12} />}
                                    {t.status === "pending" && <Clock size={12} />}
                                    {t.status === "rejected" && <XCircle size={12} />}
                                    {t.status}
                                </span>
                            </div>
                            {t.title && <strong className="sync-tpl-title">{t.title}</strong>}
                            <p className="sync-tpl-body">{t.body}</p>
                            {t.status === "rejected" && t.note && (
                                <p className="sync-bizadm-note">Reason: {t.note}</p>
                            )}
                            <div className="sync-tpl-actions">
                                <button
                                    type="button"
                                    className="sync-btn secondary sm"
                                    disabled={busyId === t.id}
                                    onClick={() => setModal({ mode: "edit", template: t })}
                                >
                                    <Pencil size={13} />
                                    <span>Edit</span>
                                </button>
                                <button
                                    type="button"
                                    className="sync-btn ghost sm sync-sender-revoke-btn"
                                    disabled={busyId === t.id}
                                    onClick={() => setConfirmDel(t)}
                                >
                                    <Trash2 size={13} />
                                    <span>Delete</span>
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {modal && (
                <TemplateFormModal
                    initial={modal.mode === "edit" ? modal.template : null}
                    senders={senders}
                    busy={busyId === "new" || busyId === modal.template?.id}
                    onCancel={() => setModal(null)}
                    onSave={handleSave}
                />
            )}

            {confirmDel && (
                <ConfirmDialog
                    icon={Trash2}
                    tone="danger"
                    title={`Delete template "${confirmDel.key}"?`}
                    message="Any API call referencing this template key will stop working."
                    confirmLabel="Delete"
                    busy={busyId === confirmDel.id}
                    onConfirm={handleDelete}
                    onCancel={() => setConfirmDel(null)}
                />
            )}
        </section>
    );
}
