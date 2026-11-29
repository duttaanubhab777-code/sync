import React, { useCallback, useEffect, useState } from "react";
import {
    Bell,
    Loader2,
    Mail,
    MessageSquareText,
    RefreshCw,
    ScrollText,
    ShieldAlert,
    ShieldCheck
} from "lucide-react";
import { api, extractErrorMessage } from "../services/api.js";

const fmtTime = value => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit"
    });
};

export default function BusinessLogsPanel() {
    const [logs, setLogs] = useState([]);
    const [summary, setSummary] = useState({ total: 0, otp: 0, business: 0 });
    const [filter, setFilter] = useState("all"); // all | otp | business
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await api.get("/api/v1/business/logs");
            const data = res.data?.data || {};
            setLogs(Array.isArray(data.logs) ? data.logs : []);
            if (data.summary) setSummary(data.summary);
        } catch (err) {
            setError(extractErrorMessage(err, "Could not load delivery logs"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const visible =
        filter === "all" ? logs : logs.filter(l => l.kind === filter);

    return (
        <section className="sync-biz-card">
            <div className="sync-senders-top">
                <div className="sync-biz-card-head">
                    <span className="sync-biz-card-icon">
                        <ScrollText size={20} />
                    </span>
                    <div>
                        <h3>Delivery Logs</h3>
                        <p>
                            Last 100 messages sent by your senders (including earlier history).
                            Recipient details are masked and OTP codes are never stored in logs.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    className="sync-btn secondary sm"
                    onClick={load}
                    disabled={loading}
                >
                    <RefreshCw size={14} className={loading ? "spin" : ""} />
                    <span>Refresh</span>
                </button>
            </div>

            <div className="sync-docs-tabs" role="tablist" aria-label="Filter delivery logs">
                <button
                    type="button"
                    role="tab"
                    aria-selected={filter === "all"}
                    className={`sync-docs-pill${filter === "all" ? " is-active" : ""}`}
                    onClick={() => setFilter("all")}
                >
                    All ({summary.total})
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={filter === "otp"}
                    className={`sync-docs-pill${filter === "otp" ? " is-active" : ""}`}
                    onClick={() => setFilter("otp")}
                >
                    OTP ({summary.otp})
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={filter === "business"}
                    className={`sync-docs-pill${filter === "business" ? " is-active" : ""}`}
                    onClick={() => setFilter("business")}
                >
                    Alerts ({summary.business})
                </button>
            </div>

            {error && (
                <div className="sync-alert error">
                    <ShieldAlert size={16} />
                    <span>{error}</span>
                </div>
            )}

            {loading && logs.length === 0 ? (
                <div className="sync-biz-loading">
                    <Loader2 size={18} className="spin" />
                    <span>Loading delivery logs…</span>
                </div>
            ) : visible.length === 0 ? (
                <div className="sync-sender-empty">
                    <ScrollText size={24} />
                    <strong>No deliveries yet</strong>
                    <p>Messages sent through your API keys will appear here automatically.</p>
                </div>
            ) : (
                <div className="sync-log-list">
                    {visible.map(row => (
                        <div key={row.id} className="sync-log-row">
                            <span
                                className={`sync-log-icon is-${row.kind}`}
                                aria-hidden="true"
                            >
                                {row.kind === "otp" ? (
                                    <ShieldCheck size={15} />
                                ) : (
                                    <Bell size={15} />
                                )}
                            </span>
                            <div className="sync-log-main">
                                <div className="sync-log-top">
                                    <strong>{row.title}</strong>
                                    <span className={`sync-log-ch is-${row.channel}`}>
                                        {row.channel === "email" ? (
                                            <>
                                                <Mail size={11} /> Email
                                            </>
                                        ) : row.channel === "sync" ? (
                                            <>
                                                <MessageSquareText size={11} /> Sync DM
                                            </>
                                        ) : (
                                            "Skipped"
                                        )}
                                    </span>
                                </div>
                                <div className="sync-log-sub">
                                    <span>{row.maskedRecipient}</span>
                                    <span>·</span>
                                    <span>{row.senderName}</span>
                                    <span>·</span>
                                    <span>{fmtTime(row.createdAt)}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
