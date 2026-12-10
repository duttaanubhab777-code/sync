import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    Check,
    Loader2,
    RefreshCw,
    Search,
    Send,
    Smartphone,
    X
} from "lucide-react";
import Avatar from "./Avatar.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import { api, extractErrorMessage } from "../services/api.js";
import { formatIST } from "./LoginHistoryAdmin.jsx";

const FILTERS = [
    { id: "all", label: "All" },
    { id: "outdated", label: "Outdated" },
    { id: "current", label: "Up to date" },
    { id: "appUnknown", label: "App · version unknown" },
    { id: "webOnly", label: "Web only" }
];

const statusText = u => {
    if (u.status === "appUnknown") return "Has the app · version not recorded yet";
    if (u.status === "webOnly") return "No Android app";
    if (u.status === "current") return "Up to date";
    return `${u.behind} version${u.behind === 1 ? "" : "s"} behind`;
};

// Admin / Super Admin: see which Android build each user is on, how far behind latest, and send update notices (from official Sync, not in groups)
export default function AppVersionsAdmin({ flashError, flashSuccess }) {
    const [filter, setFilter] = useState("all");
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(() => new Set());
    // null | "outdated" | "appUnknown" = everyone in that cohort across all pages (server builds the list)
    const [allTarget, setAllTarget] = useState(null);
    const [composeOpen, setComposeOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [sending, setSending] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 350);
        return () => clearTimeout(t);
    }, [searchInput]);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get("/api/v1/admin/app-versions", {
                params: { filter, search, page, limit: 20 }
            });
            setData(res.data?.data || null);
        } catch (err) {
            flashError?.(extractErrorMessage(err, "Could not load app versions"));
        } finally {
            setLoading(false);
        }
        // flashError is recreated every render, so omit it from dependencies
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filter, search, page]);

    useEffect(() => {
        load();
    }, [load]);

    const latest = data?.latest || null;
    const summary = data?.summary;
    const users = useMemo(() => data?.users || [], [data]);
    const groupCount = filter === "outdated" ? summary?.outdated : filter === "appUnknown" ? summary?.appUnknown : 0;
    const selectedCount = allTarget ? groupCount || 0 : selected.size;

    const clearSelection = () => {
        setSelected(new Set());
        setAllTarget(null);
    };

    const changeFilter = id => {
        setFilter(id);
        setPage(1);
        clearSelection();
    };

    const toggle = id => {
        setAllTarget(null);
        setSelected(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    // Cannot send update messages to users who are already up to date or web-only (no app)
    const canSelect = u => u.status === "outdated" || u.status === "appUnknown";
    const eligible = users.filter(canSelect);
    const pageAllSelected =
        eligible.length > 0 && eligible.every(u => selected.has(String(u._id)));
    const togglePage = () => {
        setAllTarget(null);
        setSelected(prev => {
            const next = new Set(prev);
            for (const u of eligible) {
                if (pageAllSelected) next.delete(String(u._id));
                else next.add(String(u._id));
            }
            return next;
        });
    };

    const openCompose = () => {
        setTitle(latest ? `Sync ${latest.version} is available` : "A new Sync update is available");
        setBody(
            [
                "A newer version of the Sync Android app is ready. Updating gives you the latest fixes and features.",
                latest?.downloadUrl ? `\nDownload: ${latest.downloadUrl}` : "",
                "\nIt installs over your current app, so you won't lose anything."
            ]
                .filter(Boolean)
                .join("\n")
        );
        setComposeOpen(true);
    };

    const send = async () => {
        setSending(true);
        try {
            const payload = {
                title: title.trim(),
                body: body.trim(),
                ...(allTarget
                    ? { target: allTarget }
                    : { userIds: [...selected] })
            };
            const res = await api.post("/api/v1/admin/app-versions/notify", payload);
            flashSuccess?.(res.data?.message || "Update message sent");
            setConfirmOpen(false);
            setComposeOpen(false);
            clearSelection();
        } catch (err) {
            setConfirmOpen(false);
            flashError?.(extractErrorMessage(err, "Could not send the message"));
        } finally {
            setSending(false);
        }
    };

    const canCompose = selectedCount > 0;
    const maxSpread = Math.max(1, ...(data?.spread || []).map(s => s.count));

    return (
        <section className="sync-admin-section">
            <div className="sync-admin-section-head">
                <div>
                    <h3>
                        <Smartphone size={18} /> App versions
                    </h3>
                    <p className="sync-muted">
                        Which Android build each user is on, and how far behind the
                        latest release they are. Message selected users from the
                        official <strong>Sync</strong> account (personal chat, not the
                        group). Every Android build, old ones too, reports its version when the
                        app is opened, so people move from &quot;version unknown&quot; to a real
                        version after their next launch. Users with the app installed but not
                        opened since this feature went live show as &quot;App · version unknown&quot;.
                    </p>
                </div>
                <button
                    type="button"
                    className="sync-btn ghost sm"
                    onClick={load}
                    disabled={loading}
                >
                    {loading ? (
                        <Loader2 size={15} className="spin" />
                    ) : (
                        <RefreshCw size={15} />
                    )}
                    <span>Refresh</span>
                </button>
            </div>

            <div className="sync-appver-stats">
                <div className="sync-appver-stat is-latest">
                    <small>Latest release</small>
                    <strong>{latest ? `v${latest.version}` : "Unknown"}</strong>
                </div>
                <div className="sync-appver-stat">
                    <small>Up to date</small>
                    <strong>{summary?.current ?? "–"}</strong>
                </div>
                <div className="sync-appver-stat is-warn">
                    <small>Outdated</small>
                    <strong>{summary?.outdated ?? "–"}</strong>
                </div>
                <div className="sync-appver-stat is-warn">
                    <small>App · version unknown</small>
                    <strong>{summary?.appUnknown ?? "–"}</strong>
                </div>
                <div className="sync-appver-stat">
                    <small>Web only</small>
                    <strong>{summary?.webOnly ?? "–"}</strong>
                </div>
            </div>

            {data?.spread?.length > 0 && (
                <div className="sync-appver-spread" aria-label="Users per version">
                    {data.spread.map(s => (
                        <div className="sync-appver-spread-row" key={s.build}>
                            <span className="sync-appver-spread-ver">v{s.version}</span>
                            <span className="sync-appver-spread-bar">
                                <i
                                    className={s.behind > 0 ? "is-old" : ""}
                                    style={{ width: `${(s.count / maxSpread) * 100}%` }}
                                />
                            </span>
                            <span className="sync-appver-spread-n">{s.count}</span>
                        </div>
                    ))}
                </div>
            )}

            <div className="sync-appver-toolbar">
                <div className="sync-filter-pills" role="tablist">
                    {FILTERS.map(f => (
                        <button
                            key={f.id}
                            type="button"
                            className={`sync-filter-pill ${filter === f.id ? "active" : ""}`}
                            onClick={() => changeFilter(f.id)}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
                <label className="sync-appver-search">
                    <Search size={15} />
                    <input
                        type="search"
                        placeholder="Search name or username"
                        value={searchInput}
                        onChange={e => setSearchInput(e.target.value)}
                    />
                </label>
            </div>

            {users.length > 0 && (
                <div className="sync-appver-selectbar">
                    <label className="sync-checkbox-row">
                        <input
                            type="checkbox"
                            checked={pageAllSelected && !allTarget}
                            disabled={eligible.length === 0}
                            onChange={togglePage}
                        />
                        <span>Select this page (needs update only)</span>
                    </label>
                    {(filter === "outdated" || filter === "appUnknown") &&
                        groupCount > users.length && (
                            <button
                                type="button"
                                className={`sync-btn ghost sm ${allTarget ? "is-open" : ""}`}
                                onClick={() => {
                                    setSelected(new Set());
                                    setAllTarget(v => (v ? null : filter));
                                }}
                            >
                                <Check size={14} />
                                <span>
                                    {allTarget
                                        ? `All ${groupCount} selected`
                                        : `Select all ${groupCount}`}
                                </span>
                            </button>
                        )}
                    {selectedCount > 0 && (
                        <button
                            type="button"
                            className="sync-btn ghost sm"
                            onClick={clearSelection}
                        >
                            <X size={14} />
                            <span>Clear</span>
                        </button>
                    )}
                    <button
                        type="button"
                        className="sync-btn primary sm sync-appver-send"
                        onClick={openCompose}
                        disabled={!canCompose}
                    >
                        <Send size={14} />
                        <span>
                            {canCompose
                                ? `Message ${selectedCount} user${selectedCount === 1 ? "" : "s"}`
                                : "Select users to message"}
                        </span>
                    </button>
                </div>
            )}

            {composeOpen && (
                <div className="sync-profile-card sync-appver-compose">
                    <div className="sync-admin-section-head">
                        <h3>
                            <Send size={16} /> Message from Sync → {selectedCount} user
                            {selectedCount === 1 ? "" : "s"}
                        </h3>
                        <button
                            type="button"
                            className="sync-icon-btn xs"
                            onClick={() => setComposeOpen(false)}
                            aria-label="Close"
                        >
                            <X size={16} />
                        </button>
                    </div>
                    <p className="sync-muted">
                        Sent to each selected person&apos;s personal Sync chat with a
                        push notification. It is not posted in the Sync group.
                    </p>
                    <div className="sync-field">
                        <label>Title *</label>
                        <input
                            type="text"
                            maxLength={120}
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                        />
                    </div>
                    <div className="sync-field">
                        <label>Message *</label>
                        <textarea
                            rows={6}
                            maxLength={1500}
                            value={body}
                            onChange={e => setBody(e.target.value)}
                        />
                    </div>
                    <button
                        type="button"
                        className="sync-btn primary full"
                        disabled={!title.trim() || !body.trim()}
                        onClick={() => setConfirmOpen(true)}
                    >
                        <Send size={15} />
                        <span>Review &amp; send</span>
                    </button>
                </div>
            )}

            {loading && users.length === 0 ? (
                <p className="sync-muted sync-loginlog-state">
                    <Loader2 size={16} className="spin" /> Loading…
                </p>
            ) : users.length === 0 ? (
                <p className="sync-muted sync-loginlog-state">
                    {filter === "outdated" && !latest
                        ? "The latest release could not be found right now, so nobody can be compared. Try Refresh in a minute."
                        : "No users match this view."}
                </p>
            ) : (
                <ul className="sync-appver-list">
                    {users.map((u, i) => {
                        const id = String(u._id);
                        const selectable = canSelect(u);
                        const checked = selectable && (allTarget ? u.status === allTarget : selected.has(id));
                        return (
                            <li
                                key={id}
                                className={`sync-appver-row is-${u.status}`}
                                style={{ "--i": Math.min(i, 12) }}
                            >
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={Boolean(allTarget) || !selectable}
                                    onChange={() => toggle(id)}
                                    title={selectable ? undefined : "No update needed"}
                                    aria-label={`Select ${u.fullName || u.username}`}
                                />
                                <span className="sync-appver-who">
                                    <Avatar
                                        src={u.avatar}
                                        name={u.fullName || u.username}
                                        size={38}
                                    />
                                    <span className="sync-loginlog-name">
                                        <strong>{u.fullName || u.username}</strong>
                                        <small>@{u.username}</small>
                                    </span>
                                </span>
                                <span className="sync-appver-meta">
                                    <span className="sync-appver-chip">
                                        {u.version ? `v${u.version}` : "—"}
                                    </span>
                                    <span className={`sync-appver-badge is-${u.status}`}>
                                        {statusText(u)}
                                    </span>
                                    <small className="sync-muted">
                                        {u.appSeenAt
                                            ? `Opened app ${formatIST(u.appSeenAt)}`
                                            : "Version not recorded yet (opens the app → appears here)"}
                                    </small>
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}

            {data && data.pages > 1 && (
                <div className="sync-appver-pager">
                    <button
                        type="button"
                        className="sync-btn ghost sm"
                        disabled={page <= 1 || loading}
                        onClick={() => setPage(p => Math.max(p - 1, 1))}
                    >
                        Previous
                    </button>
                    <span className="sync-muted">
                        Page {data.page} of {data.pages} · {data.total} users
                    </span>
                    <button
                        type="button"
                        className="sync-btn ghost sm"
                        disabled={page >= data.pages || loading}
                        onClick={() => setPage(p => p + 1)}
                    >
                        Next
                    </button>
                </div>
            )}

            {confirmOpen && (
                <ConfirmDialog
                    icon={Send}
                    title={`Send to ${selectedCount} user${selectedCount === 1 ? "" : "s"}?`}
                    message="The official Sync account will message them now and send a push notification. This can't be unsent."
                    confirmLabel="Send message"
                    tone="primary"
                    busy={sending}
                    onConfirm={send}
                    onCancel={() => !sending && setConfirmOpen(false)}
                />
            )}
        </section>
    );
}
