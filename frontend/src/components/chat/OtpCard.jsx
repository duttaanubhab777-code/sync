import React, { useEffect, useState } from "react";
import { Check, Clock, Copy, ShieldCheck } from "lucide-react";
import Avatar from "../Avatar.jsx";
import VerifiedBadge from "../VerifiedBadge.jsx";

const fmtCountdown = seconds => {
    const s = Math.max(0, Math.floor(seconds));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
};

// Business Official Sender থেকে পাঠানো OTP কার্ড (বড় কোড, Copy বাটন, লাইভ কাউন্টডাউন ও স্থির নিরাপত্তা বার্তা)
export default function OtpCard({ card, sender }) {
    const senderName = card?.senderName || sender?.fullName || "Business";
    const senderAvatar = card?.senderAvatar || sender?.avatar || "";
    const deliveredBy =
        card?.deliveredBy && card.deliveredBy !== senderName ? card.deliveredBy : "";
    const expiresMs = card?.expiresAt ? new Date(card.expiresAt).getTime() : 0;

    const [now, setNow] = useState(() => Date.now());
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!expiresMs || card?.redacted) return undefined;
        if (expiresMs <= Date.now()) return undefined;
        const t = setInterval(() => {
            const cur = Date.now();
            setNow(cur);
            if (cur >= expiresMs) clearInterval(t);
        }, 1000);
        return () => clearInterval(t);
    }, [expiresMs, card?.redacted]);

    const secondsLeft = expiresMs ? Math.max(0, Math.ceil((expiresMs - now) / 1000)) : 0;
    const expired = Boolean(card?.redacted || (expiresMs && secondsLeft <= 0));
    const code = expired ? "••••••" : card?.code || "";

    const copyCode = async () => {
        if (expired || !code) return;
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // ignore
        }
    };

    return (
        <div className={`sync-bizmsg-card is-otp${expired ? " is-expired" : ""}`}>
            <div className="sync-bizmsg-head">
                <div className="sync-bizmsg-brand">
                    <Avatar src={senderAvatar} name={senderName} size={24} />
                    <span className="sync-bizmsg-name">
                        {senderName}
                        <VerifiedBadge variant={card?.badgeVariant === "email_sender" ? "email_sender" : "business"} size={14} />
                        {deliveredBy && (
                            <span style={{ fontSize: "11px", opacity: 0.72, fontWeight: 400, marginLeft: 4 }}>
                                via {deliveredBy}
                            </span>
                        )}
                    </span>
                </div>
                <span className="sync-bizmsg-tag is-otp">
                    <ShieldCheck size={11} />
                    OTP
                </span>
            </div>

            <div className="sync-otpcard-code-row">
                <code className="sync-otpcard-code">{code || "••••••"}</code>
                {!expired && code && (
                    <button
                        type="button"
                        className={`sync-otpcard-copy${copied ? " is-copied" : ""}`}
                        onClick={copyCode}
                    >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copied ? "Copied" : "Copy"}</span>
                    </button>
                )}
            </div>

            {!expired && card?.body && (
                <p className="sync-bizmsg-body">{card.body}</p>
            )}

            <div className="sync-otpcard-meta">
                <Clock size={12} />
                <span>
                    {expired
                        ? "Code expired"
                        : secondsLeft > 0
                          ? `Expires in ${fmtCountdown(secondsLeft)}`
                          : "Verification code"}
                </span>
            </div>

            <p className="sync-otpcard-warn">
                Never share this code with anyone. No company will ask you to forward it.
            </p>
        </div>
    );
}
