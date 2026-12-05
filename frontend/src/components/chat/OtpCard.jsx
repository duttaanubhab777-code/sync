import React, { useEffect, useState } from "react";
import { Check, Clock, Copy, ShieldCheck } from "lucide-react";
import Avatar from "../Avatar.jsx";
import VerifiedBadge from "../VerifiedBadge.jsx";

const SAFE_HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_LAYOUTS = new Set(["standard", "compact", "vault", "terminal", "ticket", "editorial", "neon", "brutal"]);

const fmtCountdown = seconds => {
    const s = Math.max(0, Math.floor(seconds));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
};

// Business Official Sender থেকে পাঠানো OTP কার্ড (বড় কোড, Copy বাটন, লাইভ কাউন্টডাউন, পিন করা থিম টোকেন)
export default function OtpCard({ card, sender }) {
    const senderName = card?.senderName || sender?.fullName || "Business";
    const senderAvatar = card?.senderAvatar || sender?.avatar || "";
    const deliveredBy =
        card?.deliveredBy && card.deliveredBy !== senderName ? card.deliveredBy : "";
    const badgeVariant = card?.badgeVariant === "email_sender" ? "email_sender" : "business";
    const expiresMs = card?.expiresAt ? new Date(card.expiresAt).getTime() : 0;

    // নিরাপদ থিম টোকেন যাচাই (শুধু whitelisted hex ও layoutVariant, কখনো raw CSS/HTML নয়)
    const accent = SAFE_HEX_RE.test(String(card?.theme?.accentColor || ""))
        ? card.theme.accentColor
        : "";
    const layout = SAFE_LAYOUTS.has(card?.theme?.layoutVariant)
        ? card.theme.layoutVariant
        : "";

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

    const cardClass = [
        "sync-bizmsg-card is-otp",
        expired ? "is-expired" : "",
        accent ? "has-theme" : "",
        layout ? `is-layout-${layout}` : ""
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div
            className={cardClass}
            style={accent ? { "--card-accent": accent } : undefined}
            data-theme-id={card?.theme?.id || undefined}
            data-theme-ver={card?.theme?.version || undefined}
        >
            <div className="sync-bizmsg-head">
                <div className="sync-bizmsg-brand">
                    <Avatar src={senderAvatar} name={senderName} size={24} />
                    <div className="sync-bizmsg-brand-text">
                        <span className="sync-bizmsg-name">
                            {senderName}
                            <VerifiedBadge variant={badgeVariant} size={14} />
                        </span>
                        {deliveredBy && (
                            <span className="sync-bizmsg-via">via {deliveredBy}</span>
                        )}
                    </div>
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
