import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
    AtSign,
    BadgeCheck,
    Ban,
    Building2,
    CheckCircle2,
    Clock,
    Globe,
    ImageOff,
    Loader2,
    Mail,
    Phone,
    RefreshCw,
    RotateCcw,
    ShieldAlert,
    X,
    XCircle,
    LayoutTemplate
} from "lucide-react";
import Avatar from "./Avatar.jsx";
import VerifiedBadge from "./VerifiedBadge.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import { api, extractErrorMessage } from "../services/api.js";

const FILTERS = [
    { id: "pending", label: "Pending", icon: Clock },
    { id: "approved", label: "Approved", icon: BadgeCheck },
    { id: "rejected", label: "Rejected", icon: XCircle }
];

const fmt = value => {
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

// Compact modal for entering a rejection reason (styled to match the app instead of native prompt)
function RejectDialog({ row, busy, onCancel, onConfirm }) {
    const [note, setNote] = useState("");
    useEffect(() => {
        const onKey = e => {
            if (e.key === "Escape" && !busy) onCancel();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [busy, onCancel]);

    return createPortal(
        <div
            className="sync-modal-backdrop sync-confirm-backdrop"
            onClick={() => !busy && onCancel()}
            role="presentation"
        >
            <div
                className="sync-modal-card is-confirm sync-biz-reject"
                role="dialog"
                aria-modal="true"
                aria-label="Reject business request"
                onClick={e => e.stopPropagation()}
            >
                <div className="sync-confirm-icon">
                    <XCircle size={28} />
                </div>
                <h3>Reject {row.businessName}?</h3>
                <p>The owner will get a message from Sync. A short reason helps them fix it.</p>
                <textarea
                    className="sync-biz-reject-note"
                    rows={3}
                    maxLength={300}
                    value={note}
                    autoFocus
                    placeholder="Reason (optional) — for example: logo is unclear"
                    onChange={e => setNote(e.target.value)}
                />
                <span className="sync-biz-counter">{note.length}/300</span>
                <div className="sync-confirm-actions">
                    <button
                        type="button"
                        className="sync-btn secondary lg"
                        onClick={onCancel}
                        disabled={busy}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="sync-btn danger-solid lg"
                        onClick={() => onConfirm(note.trim())}
                        disabled={busy}
                    >
                        {busy ? <Loader2 size={16} className="spin" /> : <XCircle size={16} />}
                        <span>Reject</span>
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}

// Admin / Super Admin: view, approve, reject, suspend / restore Business requests
export default function BusinessRequestsAdmin({
    flashSuccess,
    flashError,
    onCountsChange
}) {
    const [filter, setFilter] = useState("pending");
    const [rows, setRows] = useState([]);
    const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [confirm, setConfirm] = useState(null); // { kind, row }
    const [rejecting, setRejecting] = useState(null);
    const [adminSubTab, setAdminSubTab] = useState("accounts"); // accounts | templates
    const [tplRows, setTplRows] = useState([]);
    const [tplCounts, setTplCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
    const [tplFilter, setTplFilter] = useState("pending");
    const [tplLoading, setTplLoading] = useState(false);
    const [appRows, setAppRows] = useState([]);
    const [appCounts, setAppCounts] = useState({ pending: 0, approved: 0, rejected: 0, revoked: 0 });
    const [appFilter, setAppFilter] = useState("pending");
    const [appLoading, setAppLoading] = useState(false);

    const loadAppLinks = useCallback(async () => {
        setAppLoading(true);
        try {
            const res = await api.get("/api/v1/admin/app-links", {
                params: { status: appFilter }
            });
            const data = res.data?.data || {};
            setAppRows(Array.isArray(data.appLinks) ? data.appLinks : []);
            if (data.counts) setAppCounts(data.counts);
        } catch (err) {
            flashError?.(extractErrorMessage(err, "Could not load OTP Studio apps"));
        } finally {
            setAppLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appFilter]);

    useEffect(() => {
        loadAppLinks();
    }, [loadAppLinks]);

    const reviewAppLink = async (app, action) => {
        setBusyId(app.id);
        try {
            await api.post(`/api/v1/admin/app-links/${app.id}/${action}`, {});
            flashSuccess?.(`${app.name} ${action === "approve" ? "approved & sender created" : `${action}d`}`);
            await loadAppLinks();
        } catch (err) {
            flashError?.(extractErrorMessage(err, `Could not ${action} app`));
        } finally {
            setBusyId(null);
        }
    };

    const loadTemplates = useCallback(async () => {
        setTplLoading(true);
        try {
            const res = await api.get("/api/v1/admin/business-templates", {
                params: { status: tplFilter }
            });
            const data = res.data?.data || {};
            setTplRows(Array.isArray(data.templates) ? data.templates : []);
            if (data.counts) setTplCounts(data.counts);
        } catch (err) {
            flashError?.(extractErrorMessage(err, "Could not load templates"));
        } finally {
            setTplLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tplFilter]);

    useEffect(() => {
        loadTemplates();
    }, [loadTemplates]);

    const reviewTemplate = async (tpl, action, note = "") => {
        setBusyId(tpl.id);
        try {
            await api.post(
                `/api/v1/admin/business-templates/${tpl.id}/${action}`,
                action === "reject" ? { note } : {}
            );
            flashSuccess?.(`Template "${tpl.key}" ${action}ed`);
            await loadTemplates();
        } catch (err) {
            flashError?.(extractErrorMessage(err, "Template action failed"));
        } finally {
            setBusyId(null);
        }
    };

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get("/api/v1/admin/business-requests", {
                params: { status: filter, page, limit: 20 }
            });
            const data = res.data?.data || {};
            setRows(Array.isArray(data.requests) ? data.requests : []);
            setPages(data.pages || 1);
            if (data.counts) {
                setCounts(data.counts);
                onCountsChange?.(data.counts);
            }
        } catch (err) {
            flashError?.(extractErrorMessage(err, "Could not load business requests"));
        } finally {
            setLoading(false);
        }
        // flashError is recreated every render, so only reload when filter/page changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filter, page]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        const totalPending =
            Number(counts.pending || 0) +
            Number(tplCounts.pending || 0) +
            Number(appCounts.pending || 0);
        onCountsChange?.({ pending: totalPending });
        window.dispatchEvent(
            new CustomEvent("sync:admin-badge-refresh", { detail: { pending: totalPending } })
        );
    }, [counts.pending, tplCounts.pending, appCounts.pending, onCountsChange]);

    const act = async (row, path, okMessage, body) => {
        setBusyId(row.id);
        try {
            await api.post(path, body || {});
            flashSuccess?.(okMessage);
            await load();
        } catch (err) {
            flashError?.(extractErrorMessage(err, "Action failed"));
        } finally {
            setBusyId(null);
            setConfirm(null);
            setRejecting(null);
        }
    };

    const runConfirm = () => {
        if (!confirm) return;
        const { kind, row } = confirm;
        if (kind === "approve") {
            act(row, `/api/v1/admin/business-requests/${row.id}/approve`, `${row.businessName} approved`);
        } else if (kind === "suspend") {
            act(row, `/api/v1/admin/business/${row.user?._id}/suspend`, `${row.businessName} suspended`);
        } else if (kind === "restore") {
            act(row, `/api/v1/admin/business/${row.user?._id}/restore`, `${row.businessName} restored`);
        }
    };

    return (
        <section className="sync-admin-section sync-bizadm">
            <div className="sync-admin-section-head">
                <div>
                    <h3>Business requests</h3>
                    <p className="sync-muted">
                        Check the logo and name before approving. Approved businesses get a gold badge.
                    </p>
                </div>
                <button
                    type="button"
                    className="sync-btn secondary sm"
                    onClick={load}
                    disabled={loading}
                >
                    <RefreshCw size={15} className={loading ? "spin" : ""} />
                    <span>Refresh</span>
                </button>
            </div>

            <div className="sync-docs-tabs" style={{ marginBottom: 14 }} role="tablist">
                <button
                    type="button"
                    role="tab"
                    aria-selected={adminSubTab === "accounts"}
                    className={`sync-docs-pill${adminSubTab === "accounts" ? " is-active" : ""}`}
                    onClick={() => setAdminSubTab("accounts")}
                >
                    <Building2 size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                    Business Accounts
                    {counts.pending > 0 && (
                        <span style={{ marginLeft: 6, padding: "1px 7px", borderRadius: 999, fontSize: 11, fontWeight: 800, background: "#ef4444", color: "#fff" }}>
                            {counts.pending}
                        </span>
                    )}
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={adminSubTab === "templates"}
                    className={`sync-docs-pill${adminSubTab === "templates" ? " is-active" : ""}`}
                    onClick={() => setAdminSubTab("templates")}
                >
                    <LayoutTemplate size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                    Templates
                    {tplCounts.pending > 0 && (
                        <span style={{ marginLeft: 6, padding: "1px 7px", borderRadius: 999, fontSize: 11, fontWeight: 800, background: "#ef4444", color: "#fff" }}>
                            {tplCounts.pending}
                        </span>
                    )}
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={adminSubTab === "apps"}
                    className={`sync-docs-pill${adminSubTab === "apps" ? " is-active" : ""}`}
                    onClick={() => setAdminSubTab("apps")}
                >
                    <Mail size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                    OTP Apps
                    {(appCounts.pending ?? 0) > 0 && (
                        <span style={{ marginLeft: 6, padding: "1px 7px", borderRadius: 999, fontSize: 11, fontWeight: 800, background: "#ef4444", color: "#fff" }}>
                            {appCounts.pending}
                        </span>
                    )}
                </button>
            </div>

            {adminSubTab === "apps" ? (
                <div>
                    <div className="sync-bizadm-filters" role="tablist">
                        {[
                            ...FILTERS,
                            { id: "revoked", label: "Revoked", icon: Ban }
                        ].map(f => {
                            const Icon = f.icon;
                            return (
                                <button
                                    key={f.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={appFilter === f.id}
                                    className={`sync-bizadm-filter ${appFilter === f.id ? "active" : ""} is-${f.id}`}
                                    onClick={() => setAppFilter(f.id)}
                                >
                                    <Icon size={15} />
                                    <span>{f.label}</span>
                                    <b>{appCounts[f.id] ?? 0}</b>
                                </button>
                            );
                        })}
                    </div>
                    {appLoading && appRows.length === 0 ? (
                        <div className="sync-biz-loading">
                            <Loader2 size={20} className="spin" />
                            <span>Loading OTP Studio apps…</span>
                        </div>
                    ) : appRows.length === 0 ? (
                        <div className="sync-empty-hint sync-bizadm-empty">
                            <Mail size={24} />
                            <span>No {appFilter} OTP Studio apps.</span>
                        </div>
                    ) : (
                        <div className="sync-bizadm-list">
                            {appRows.map(a => (
                                <article key={a.id} className="sync-bizadm-card">
                                    <div className="sync-bizadm-row">
                                        <Avatar src={a.logoUrl} name={a.name} size={42} />
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                                <strong>{a.name}</strong>
                                                {a.verification === "approved" && <VerifiedBadge variant="business" size={14} />}
                                                <span className={`sync-bizadm-pill is-${a.verification}`}>
                                                    {a.verification}
                                                </span>
                                            </div>
                                            <div style={{ fontSize: 12, opacity: 0.78, marginTop: 3, display: "flex", gap: 10, flexWrap: "wrap" }}>
                                                <span><Globe size={12} style={{ verticalAlign: "-2px" }} /> {a.domain}</span>
                                                {a.esOwnerEmail && <span><Mail size={12} style={{ verticalAlign: "-2px" }} /> {a.esOwnerEmail}</span>}
                                            </div>
                                            <div style={{ fontSize: 11.5, marginTop: 5, display: "flex", gap: 8, flexWrap: "wrap" }}>
                                                <span style={{ color: a.domainVerified ? "#22c55e" : "#f59e0b", fontWeight: 600 }}>
                                                    {a.domainVerified ? "Domain Verified (.well-known)" : "Domain Not Verified"}
                                                </span>
                                                {a.flags?.nameConflict && (
                                                    <span style={{ color: "#ef4444", fontWeight: 600 }}>Name conflict with existing sender</span>
                                                )}
                                                {a.flags?.needsNameReview && (
                                                    <span style={{ color: "#f59e0b", fontWeight: 600 }}>Sensitive name keyword</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="sync-bizadm-actions" style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
                                        {a.verification !== "approved" && (
                                            <button
                                                type="button"
                                                className="sync-btn primary sm"
                                                disabled={busyId === a.id || !a.domainVerified}
                                                title={!a.domainVerified ? "Domain must be verified first" : "Approve & create dedicated Sync sender"}
                                                onClick={() => reviewAppLink(a, "approve")}
                                            >
                                                {busyId === a.id ? <Loader2 size={14} className="spin" /> : <CheckCircle2 size={14} />}
                                                <span>Approve</span>
                                            </button>
                                        )}
                                        {a.verification === "pending" && (
                                            <button
                                                type="button"
                                                className="sync-btn danger sm"
                                                disabled={busyId === a.id}
                                                onClick={() => reviewAppLink(a, "reject")}
                                            >
                                                <XCircle size={14} />
                                                <span>Reject</span>
                                            </button>
                                        )}
                                        {a.verification === "approved" && (
                                            <button
                                                type="button"
                                                className="sync-btn danger sm"
                                                disabled={busyId === a.id}
                                                onClick={() => reviewAppLink(a, "revoke")}
                                            >
                                                <Ban size={14} />
                                                <span>Revoke</span>
                                            </button>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            ) : adminSubTab === "templates" ? (
                <div>
                    <div className="sync-bizadm-filters" role="tablist">
                        {FILTERS.map(f => {
                            const Icon = f.icon;
                            return (
                                <button
                                    key={f.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={tplFilter === f.id}
                                    className={`sync-bizadm-filter ${tplFilter === f.id ? "active" : ""} is-${f.id}`}
                                    onClick={() => setTplFilter(f.id)}
                                >
                                    <Icon size={15} />
                                    <span>{f.label}</span>
                                    <b>{tplCounts[f.id] ?? 0}</b>
                                </button>
                            );
                        })}
                    </div>
                    {tplLoading && tplRows.length === 0 ? (
                        <div className="sync-biz-loading">
                            <Loader2 size={20} className="spin" />
                            <span>Loading templates…</span>
                        </div>
                    ) : tplRows.length === 0 ? (
                        <div className="sync-empty-hint sync-bizadm-empty">
                            <LayoutTemplate size={24} />
                            <span>No {tplFilter} templates.</span>
                        </div>
                    ) : (
                        <div className="sync-bizadm-list">
                            {tplRows.map(t => (
                                <article key={t.id} className="sync-bizadm-card">
                                    <div className="sync-tpl-head">
                                        <div>
                                            <code>{t.key}</code>
                                            <span className="sync-tpl-kind">{t.kind.toUpperCase()}</span>
                                            <span className="sync-tpl-sender">
                                                {t.senderName} (@{t.ownerUsername})
                                            </span>
                                        </div>
                                        <span className={`sync-bizadm-pill is-${t.status}`}>
                                            {t.status}
                                        </span>
                                    </div>
                                    {t.title && <strong className="sync-tpl-title">{t.title}</strong>}
                                    <p className="sync-bizadm-desc">{t.body}</p>
                                    {t.variables?.length > 0 && (
                                        <div className="sync-tpl-varchips">
                                            {t.variables.map(v => (
                                                <span key={v} className="sync-tpl-chip">
                                                    {`{{${v}}}`}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    {t.status === "pending" && (
                                        <div className="sync-bizadm-actions">
                                            <button
                                                type="button"
                                                className="sync-btn primary sm"
                                                disabled={busyId === t.id}
                                                onClick={() => reviewTemplate(t, "approve")}
                                            >
                                                <CheckCircle2 size={15} />
                                                <span>Approve</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="sync-btn secondary sm"
                                                disabled={busyId === t.id}
                                                onClick={() => reviewTemplate(t, "reject", "Does not meet template policy")}
                                            >
                                                <XCircle size={15} />
                                                <span>Reject</span>
                                            </button>
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
            <>
            <div className="sync-bizadm-filters" role="tablist">
                {FILTERS.map(f => {
                    const Icon = f.icon;
                    return (
                        <button
                            key={f.id}
                            type="button"
                            role="tab"
                            aria-selected={filter === f.id}
                            className={`sync-bizadm-filter ${filter === f.id ? "active" : ""} is-${f.id}`}
                            onClick={() => {
                                setFilter(f.id);
                                setPage(1);
                            }}
                        >
                            <Icon size={15} />
                            <span>{f.label}</span>
                            <b>{counts[f.id] ?? 0}</b>
                        </button>
                    );
                })}
            </div>

            {loading && rows.length === 0 ? (
                <div className="sync-biz-loading">
                    <Loader2 size={20} className="spin" />
                    <span>Loading…</span>
                </div>
            ) : rows.length === 0 ? (
                <div className="sync-empty-hint sync-bizadm-empty">
                    <Building2 size={26} />
                    <span>
                        {filter === "pending"
                            ? "No requests waiting. You are all caught up."
                            : `No ${filter} requests yet.`}
                    </span>
                </div>
            ) : (
                <div className="sync-bizadm-list">
                    {rows.map(row => {
                        const busy = busyId === row.id;
                        const suspended = row.userStatus === "suspended";
                        return (
                            <article
                                key={row.id}
                                className={`sync-bizadm-card${suspended ? " is-suspended" : ""}`}
                            >
                                <div className="sync-bizadm-top">
                                    <div className="sync-bizadm-logo">
                                        {row.user?.avatar ? (
                                            <Avatar
                                                src={row.user.avatar}
                                                name={row.businessName}
                                                size={58}
                                            />
                                        ) : (
                                            <span className="sync-bizadm-nologo">
                                                <ImageOff size={22} />
                                            </span>
                                        )}
                                    </div>
                                    <div className="sync-bizadm-title">
                                        <h4>
                                            {row.businessName}
                                            {row.status === "approved" && !suspended && (
                                                <VerifiedBadge variant="business" size={17} />
                                            )}
                                        </h4>
                                        <span className="sync-muted">
                                            {row.source === "signup" ? "Registered as Business" : "Upgrade request"}
                                            {" · "}
                                            {fmt(row.createdAt)}
                                        </span>
                                    </div>
                                    <span className={`sync-bizadm-pill is-${suspended ? "suspended" : row.status}`}>
                                        {suspended ? "Suspended" : row.status}
                                    </span>
                                </div>

                                {(row.flags?.noLogo || row.flags?.nameReview) && (
                                    <div className="sync-bizadm-flags">
                                        {row.flags.noLogo && (
                                            <span className="is-bad">
                                                <ImageOff size={13} /> No logo
                                            </span>
                                        )}
                                        {row.flags.nameReview && (
                                            <span className="is-warn">
                                                <ShieldAlert size={13} /> Name needs a careful look
                                            </span>
                                        )}
                                    </div>
                                )}

                                {row.description && (
                                    <p className="sync-bizadm-desc">{row.description}</p>
                                )}

                                <div className="sync-admin-user-meta">
                                    {row.user && (
                                        <>
                                            <span className="sync-adm-chip">
                                                <AtSign size={13} />
                                                {row.user.username}
                                            </span>
                                            <span className="sync-adm-chip">
                                                <Mail size={13} />
                                                {row.user.email}
                                            </span>
                                            {row.user.phoneNumber && (
                                                <span className="sync-adm-chip">
                                                    <Phone size={13} />
                                                    {row.user.phoneNumber}
                                                </span>
                                            )}
                                        </>
                                    )}
                                    {row.website && (
                                        <a
                                            className="sync-adm-chip is-link"
                                            href={row.website}
                                            target="_blank"
                                            rel="noopener noreferrer nofollow"
                                        >
                                            <Globe size={13} />
                                            {row.website.replace(/^https?:\/\//, "")}
                                        </a>
                                    )}
                                </div>

                                {row.status === "rejected" && row.note && (
                                    <p className="sync-bizadm-note">Reason given: {row.note}</p>
                                )}
                                {row.status !== "pending" && row.reviewedAt && (
                                    <p className="sync-muted sync-bizadm-reviewed">
                                        Reviewed {fmt(row.reviewedAt)}
                                        {row.reviewedBy ? ` by @${row.reviewedBy}` : ""}
                                    </p>
                                )}

                                <div className="sync-bizadm-actions">
                                    {row.status === "pending" && (
                                        <>
                                            <button
                                                type="button"
                                                className="sync-btn primary sm"
                                                disabled={busy || row.flags?.noLogo}
                                                title={row.flags?.noLogo ? "The owner must add a logo first" : ""}
                                                onClick={() => setConfirm({ kind: "approve", row })}
                                            >
                                                {busy ? (
                                                    <Loader2 size={15} className="spin" />
                                                ) : (
                                                    <CheckCircle2 size={15} />
                                                )}
                                                <span>{row.flags?.noLogo ? "No logo yet" : "Approve"}</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="sync-btn secondary sm"
                                                disabled={busy}
                                                onClick={() => setRejecting(row)}
                                            >
                                                <XCircle size={15} />
                                                <span>Reject</span>
                                            </button>
                                        </>
                                    )}
                                    {row.status === "approved" && !suspended && (
                                        <button
                                            type="button"
                                            className="sync-btn secondary sm"
                                            disabled={busy}
                                            onClick={() => setConfirm({ kind: "suspend", row })}
                                        >
                                            <Ban size={15} />
                                            <span>Suspend</span>
                                        </button>
                                    )}
                                    {row.status === "approved" && suspended && (
                                        <button
                                            type="button"
                                            className="sync-btn primary sm"
                                            disabled={busy}
                                            onClick={() => setConfirm({ kind: "restore", row })}
                                        >
                                            <RotateCcw size={15} />
                                            <span>Restore</span>
                                        </button>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {pages > 1 && (
                <div className="sync-bizadm-pager">
                    <button
                        type="button"
                        className="sync-btn secondary sm"
                        disabled={page <= 1 || loading}
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                    >
                        Previous
                    </button>
                    <span className="sync-muted">
                        Page {page} of {pages}
                    </span>
                    <button
                        type="button"
                        className="sync-btn secondary sm"
                        disabled={page >= pages || loading}
                        onClick={() => setPage(p => Math.min(pages, p + 1))}
                    >
                        Next
                    </button>
                </div>
            )}

            </>
            )}

            {confirm && (
                <ConfirmDialog
                    icon={confirm.kind === "suspend" ? Ban : BadgeCheck}
                    tone={confirm.kind === "suspend" ? "danger" : "primary"}
                    title={
                        confirm.kind === "approve"
                            ? `Approve ${confirm.row.businessName}?`
                            : confirm.kind === "suspend"
                              ? `Suspend ${confirm.row.businessName}?`
                              : `Restore ${confirm.row.businessName}?`
                    }
                    message={
                        confirm.kind === "approve"
                            ? "It becomes a Business account with a gold badge, and the owner gets a message from Sync."
                            : confirm.kind === "suspend"
                              ? "Business tools are paused right away. The owner's normal Sync account keeps working."
                              : "Business tools are turned back on for this account."
                    }
                    confirmLabel={
                        confirm.kind === "approve"
                            ? "Approve"
                            : confirm.kind === "suspend"
                              ? "Suspend"
                              : "Restore"
                    }
                    busy={busyId === confirm.row.id}
                    onConfirm={runConfirm}
                    onCancel={() => setConfirm(null)}
                />
            )}

            {rejecting && (
                <RejectDialog
                    row={rejecting}
                    busy={busyId === rejecting.id}
                    onCancel={() => setRejecting(null)}
                    onConfirm={note =>
                        act(
                            rejecting,
                            `/api/v1/admin/business-requests/${rejecting.id}/reject`,
                            `${rejecting.businessName} rejected`,
                            { note }
                        )
                    }
                />
            )}
        </section>
    );
}
