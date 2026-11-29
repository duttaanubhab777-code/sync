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
    XCircle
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

// reject-এর কারণ লেখার ছোট পপআপ (native prompt নয়, অ্যাপের নিজের স্টাইলে)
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

// Admin / Super Admin: Business অনুরোধ দেখা, approve, reject, suspend / restore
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
        // flashError প্রতি রেন্ডারে নতুন ফাংশন, তাই শুধু filter/page বদলালে লোড
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filter, page]);

    useEffect(() => {
        load();
    }, [load]);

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
