// Generating and parsing links embedded in QR codes.
// QR encodes a standard https link:  https://<sync-domain>/u/<username>
// This lets Google Lens, phone cameras, or any scanner open the link, while Sync's in-app scanner jumps straight into the chat.

const USERNAME_RE = /^[a-z][a-z0-9_]{2,19}$/;
export const PENDING_LINK_KEY = "sync_pending_path";

export const buildProfileLink = username =>
    `${window.location.origin}/u/${encodeURIComponent(String(username || "").toLowerCase())}`;

// Extracts username from scanned text; returns null if it's not a Sync QR
export const parseProfileLink = raw => {
    const text = String(raw || "").trim();
    if (!text || text.length > 300) return null;
    let path = "";
    try {
        path = new URL(text).pathname;
    } catch {
        return null;
    }
    const m = path.match(/^\/u\/([^/?#]+)\/?$/i);
    if (!m) return null;
    let name = "";
    try {
        name = decodeURIComponent(m[1]).toLowerCase();
    } catch {
        return null;
    }
    return USERNAME_RE.test(name) ? name : null;
};

// Remember destination when logged out so AppLayout redirects there after login
export const rememberPendingPath = path => {
    try {
        sessionStorage.setItem(PENDING_LINK_KEY, path);
    } catch {
        /* private mode: ignore */
    }
};

export const takePendingPath = () => {
    try {
        const v = sessionStorage.getItem(PENDING_LINK_KEY);
        if (v) sessionStorage.removeItem(PENDING_LINK_KEY);
        return v && v.startsWith("/u/") ? v : "";
    } catch {
        return "";
    }
};

// Gmail-style: first letter of the name; if two+ words, first letter of the first and last words (preserves Bengali conjuncts)
export const qrInitials = (name, username = "") => {
    const seg = s => {
        const text = String(s || "");
        if (typeof Intl !== "undefined" && Intl.Segmenter) {
            const it = new Intl.Segmenter(undefined, { granularity: "grapheme" })
                .segment(text)[Symbol.iterator]()
                .next();
            return it.value?.segment || "";
        }
        return Array.from(text)[0] || "";
    };
    const words = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) return (seg(words[0]) + seg(words[words.length - 1])).toUpperCase();
    if (words.length === 1) return seg(words[0]).toUpperCase();
    return seg(username).toUpperCase() || "S";
};
