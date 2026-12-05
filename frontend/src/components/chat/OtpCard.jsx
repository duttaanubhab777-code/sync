import React, { useEffect, useState } from "react";
import { Check, Clock, Copy, ShieldCheck } from "lucide-react";
import Avatar from "../Avatar.jsx";
import VerifiedBadge from "../VerifiedBadge.jsx";

const SAFE_HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_LAYOUTS = new Set(["standard", "compact", "vault", "terminal", "ticket", "editorial", "neon", "brutal"]);

const safeHex = v => (SAFE_HEX_RE.test(String(v || "")) ? String(v) : "");

const fmtCountdown = seconds => {
    const s = Math.max(0, Math.floor(seconds));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
};

// পেজ-স্টাইল থিমযুক্ত Business / Email Sender OTP কার্ড (শুধু নিরাপদ #RRGGBB টোকেন, কখনো raw HTML/CSS নয়)
export default function OtpCard({ card, sender }) {
    const senderName = card?.senderName || sender?.fullName || "Business";
    const senderAvatar = card?.senderAvatar || sender?.avatar || "";
    const deliveredBy =
        card?.deliveredBy && card.deliveredBy !== senderName ? card.deliveredBy : "";
    const badgeVariant = card?.badgeVariant === "email_sender" ? "email_sender" : "business";
    const expiresMs = card?.expiresAt ? new Date(card.expiresAt).getTime() : 0;

    const pal = card?.theme?.palette && typeof card.theme.palette === "object" ? card.theme.palette : null;
    const accent = safeHex(pal?.accentColor || card?.theme?.accentColor);
    const hasRichPalette = Boolean(pal && safeHex(pal.cardBg) && safeHex(pal.headerBg));
    const layout = SAFE_LAYOUTS.has(card?.theme?.layoutVariant)
        ? card.theme.layoutVariant
        : "";

    const themeStyle = hasRichPalette
        ? {
              "--t-card-bg": safeHex(pal.cardBg),
              "--t-card-text": safeHex(pal.cardText),
              "--t-muted-text": safeHex(pal.mutedText),
              "--t-header-bg": safeHex(pal.headerBg),
              "--t-header-bg2": safeHex(pal.headerBg2 || pal.headerBg),
              "--t-header-text": safeHex(pal.headerText),
              "--t-code-bg": safeHex(pal.codeBoxBg),
              "--t-code-border": safeHex(pal.codeBoxBorder),
              "--t-code-text": safeHex(pal.codeText),
              "--t-accent": safeHex(pal.accentColor),
              "--t-accent-text": safeHex(pal.accentText),
              "--t-notice-bg": safeHex(pal.noticeBg),
              "--t-notice-border": safeHex(pal.noticeBorder),
              "--t-notice-text": safeHex(pal.noticeText),
              "--t-border": safeHex(pal.borderColor || pal.accentColor),
              "--card-accent": accent
          }
        : accent
          ? { "--card-accent": accent }
          : undefined;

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
        hasRichPalette ? "has-page-theme" : "",
        layout ? `is-layout-${layout}` : ""
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div
            className={cardClass}
            style={themeStyle}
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

            <div className="sync-otpcard-page-body">
                {hasRichPalette && (
                    <div className="sync-otpcard-kicker">VERIFICATION CODE</div>
                )}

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
        </div>
    );
}
