import React from "react";
import { Building2, ExternalLink } from "lucide-react";
import Avatar from "../Avatar.jsx";
import VerifiedBadge from "../VerifiedBadge.jsx";

const SAFE_HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_LAYOUTS = new Set(["standard", "compact", "vault", "terminal", "ticket", "editorial", "neon", "brutal", "notebook"]);


// Email/Gmail থিমের আসল ফন্ট (শুধু whitelisted টোকেন → নির্দিষ্ট ফন্ট-স্ট্যাক; কখনো raw CSS নয়)
const FONT_STACKS = {
    sans: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    display: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    serif: "'Playfair Display', Georgia, 'Times New Roman', Times, serif",
    hand: "'Caveat', 'Kalam', Georgia, cursive",
    mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace",
    rounded: "'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
};
const fontStack = k => FONT_STACKS[k] || "";

const safeHex = v => (SAFE_HEX_RE.test(String(v || "")) ? String(v) : "");
const safeHttpsUrl = raw => {
    try {
        const u = new URL(String(raw || "").trim());
        return u.protocol === "https:" ? u.toString() : "";
    } catch {
        return "";
    }
};

// পেজ-স্টাইল থিমযুক্ত পূর্ণাঙ্গ Business / Contact Form / Alert / ভবিষ্যতের যেকোনো মেইল কার্ড
export default function BusinessCard({ card, sender }) {
    const senderName = card?.senderName || sender?.fullName || "Business";
    const senderAvatar = card?.senderAvatar || sender?.avatar || "";
    const deliveredBy =
        card?.deliveredBy && card.deliveredBy !== senderName ? card.deliveredBy : "";
    const badgeVariant = card?.badgeVariant === "email_sender" ? "email_sender" : "business";
    const title = card?.headline || card?.title || "";
    const body = card?.body || "";
    const tag = card?.tag || "Business";

    const pal = card?.theme?.palette && typeof card.theme.palette === "object" ? card.theme.palette : null;
    const accent = safeHex(pal?.accentColor || card?.theme?.accentColor);
    const hasRichPalette = Boolean(pal && safeHex(pal.cardBg) && safeHex(pal.headerBg));
    const layout = SAFE_LAYOUTS.has(card?.theme?.layoutVariant)
        ? card.theme.layoutVariant
        : "";

    const ctaUrl = safeHttpsUrl(card?.cta?.url);
    const ctaLabel = card?.cta?.label ? String(card.cta.label).trim() : "";

    const fonts = card?.theme?.fonts && typeof card.theme.fonts === "object" ? card.theme.fonts : {};
    const hasFonts = Boolean(fontStack(fonts.body) || fontStack(fonts.head) || fontStack(fonts.code));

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
              "--card-accent": accent,
              ...(hasFonts
                  ? {
                        "--t-font-body": fontStack(fonts.body),
                        "--t-font-head": fontStack(fonts.head),
                        "--t-font-code": fontStack(fonts.code)
                    }
                  : {})
          }
        : accent
          ? { "--card-accent": accent }
          : undefined;

    const cardClass = [
        "sync-bizmsg-card",
        accent ? "has-theme" : "",
        hasRichPalette ? "has-page-theme" : "",
        hasRichPalette && hasFonts ? "has-fonts" : "",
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
            data-head-font={fonts.head || undefined}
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
                <span className="sync-bizmsg-tag">
                    <Building2 size={11} />
                    {tag}
                </span>
            </div>

            <div className="sync-bizmsg-page-body">
                {card?.kicker && (
                    <span className="sync-card-kicker-pill">{card.kicker}</span>
                )}
                {title && title !== senderName && (
                    <h4 className="sync-card-headline">{title}</h4>
                )}
                {card?.intro && (
                    <p className="sync-card-intro">{card.intro}</p>
                )}
                {Array.isArray(card?.fields) && card.fields.length > 0 && (
                    <div className="sync-bizmsg-fields">
                        {card.fields.map((f, idx) => {
                            const val = String(f?.value || "").trim();
                            const href = safeHttpsUrl(val);
                            const isEmail = !href && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
                            return (
                                <div key={`${f.label}-${idx}`} className="sync-bizmsg-field-row">
                                    <span className="sync-bizmsg-field-label">{f.label}</span>
                                    <span className="sync-bizmsg-field-val">
                                        {href ? (
                                            <a href={href} target="_blank" rel="noopener noreferrer">
                                                {val}
                                            </a>
                                        ) : isEmail ? (
                                            <a href={`mailto:${val}`}>{val}</a>
                                        ) : (
                                            val
                                        )}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
                {body && <p className="sync-bizmsg-body">{body}</p>}
                {ctaLabel && ctaUrl && (
                    <a
                        href={ctaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sync-card-cta-btn"
                    >
                        <span>{ctaLabel}</span>
                        <ExternalLink size={13} />
                    </a>
                )}
                {card?.footerNote && (
                    <div className="sync-otpcard-warn">{card.footerNote}</div>
                )}
            </div>
        </div>
    );
}
