import React from "react";
import { Building2 } from "lucide-react";
import Avatar from "../Avatar.jsx";
import VerifiedBadge from "../VerifiedBadge.jsx";

// Business Official Sender থেকে পাঠানো অর্ডার আপডেট, অ্যালার্ট বা নোটিফিকেশন কার্ড
export default function BusinessCard({ card, sender }) {
    const senderName = card?.senderName || sender?.fullName || "Business";
    const senderAvatar = card?.senderAvatar || sender?.avatar || "";
    const deliveredBy =
        card?.deliveredBy && card.deliveredBy !== senderName ? card.deliveredBy : "";
    const title = card?.title || "";
    const body = card?.body || "";
    const tag = card?.tag || "Business";

    return (
        <div className="sync-bizmsg-card">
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
