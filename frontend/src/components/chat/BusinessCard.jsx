import React from "react";
import { Building2 } from "lucide-react";
import Avatar from "../Avatar.jsx";
import VerifiedBadge from "../VerifiedBadge.jsx";

const SAFE_HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_LAYOUTS = new Set(["standard", "compact", "vault", "terminal", "ticket", "editorial", "neon", "brutal"]);

// Business Official Sender থেকে পাঠানো অর্ডার আপডেট, অ্যালার্ট বা নোটিফিকেশন কার্ড
export default function BusinessCard({ card, sender }) {
    const senderName = card?.senderName || sender?.fullName || "Business";
    const senderAvatar = card?.senderAvatar || sender?.avatar || "";
    const deliveredBy =
        card?.deliveredBy && card.deliveredBy !== senderName ? card.deliveredBy : "";
    const badgeVariant = card?.badgeVariant === "email_sender" ? "email_sender" : "business";
    const title = card?.title || "";
    const body = card?.body || "";
    const tag = card?.tag || "Business";

    const accent = SAFE_HEX_RE.test(String(card?.theme?.accentColor || ""))
        ? card.theme.accentColor
        : "";
    const layout = SAFE_LAYOUTS.has(card?.theme?.layoutVariant)
        ? card.theme.layoutVariant
        : "";

    const cardClass = [
        "sync-bizmsg-card",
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
                <span className="sync-bizmsg-tag">
                    <Building2 size={11} />
                    {tag}
                </span>
            </div>
            {title && title !== senderName && (
                <h4 className="sync-bizmsg-title">{title}</h4>
            )}
            {body && <p className="sync-bizmsg-body">{body}</p>}
        </div>
    );
}
