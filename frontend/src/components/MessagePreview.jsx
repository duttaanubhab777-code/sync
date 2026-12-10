import React from "react";
import {
    Image as ImageIcon,
    Video,
    Mic,
    FileText,
    MapPin,
    UserRound,
    Ban
} from "lucide-react";
import PollIcon from "./chat/PollIcon.jsx";

// Professional SVG icon + label instead of "[AUDIO]" or emoji in chat list / reply previews
const TYPE_META = {
    image: { Icon: ImageIcon, label: "Photo" },
    video: { Icon: Video, label: "Video" },
    audio: { Icon: Mic, label: "Voice message" },
    file: { Icon: FileText, label: "Document" },
    location: { Icon: MapPin, label: "Location" },
    contact: { Icon: UserRound, label: "Contact" },
    poll: { Icon: PollIcon, label: "Poll" }
};

const stripLeadingSymbol = s =>
    String(s || "")
        .replace(/^(📍|👤|📎|📊)\s*/u, "")
        .replace(/^Contact:\s*/i, "")
        .trim();

// Infers media type from both legacy and new stored text formats
export const resolvePreview = ({ type, text, deleted } = {}) => {
    const raw = String(text || "");
    if (deleted || raw === "This message was deleted") {
        return { Icon: Ban, label: "This message was deleted", detail: "" };
    }

    let kind = type && type !== "text" ? type : null;
    const bracket = raw.match(/^\[([A-Za-z]+)\]$/);
    if (bracket) kind = bracket[1].toLowerCase();
    else if (!kind && raw.startsWith("📍")) kind = "location";
    else if (!kind && raw.startsWith("👤")) kind = "contact";
    else if (!kind && raw.startsWith("📎")) kind = "file";
    else if (!kind && raw.startsWith("📊")) kind = "poll";

    const meta = kind && TYPE_META[kind];
    if (!meta) return null;

    let detail = "";
    if (!bracket && kind !== "image" && kind !== "video" && kind !== "audio") {
        detail = stripLeadingSymbol(raw);
        // No need to display default "Location" / "Attachment" labels separately
        if (/^(Location|Attachment|Contact|Poll)$/i.test(detail)) detail = "";
    }
    return { Icon: meta.Icon, label: meta.label, detail };
};

export default function MessagePreview({
    type,
    text,
    deleted,
    fallback = "",
    size = 15
}) {
    const info = resolvePreview({ type, text, deleted });
    if (!info) return <>{text || fallback}</>;
    const { Icon, label, detail } = info;
    return (
        <span className="sync-preview-chip">
            <Icon size={size} strokeWidth={2} aria-hidden="true" />
            <span className="sync-preview-label">
                {detail ? detail : label}
            </span>
        </span>
    );
}
