// Verify the URL actually belongs to our Cloudinary account (blocks spoofed/malicious links)
// Allowed: https://res.cloudinary.com/<CLOUD_NAME>/(image|video|raw)/upload/...
// Phase 1-2 change: in production, reject all URLs if CLOUDINARY_CLOUD_NAME is not set,
// and block /fetch/ or /private/ URLs (which could proxy images from external sites).
const isProduction = () =>
    process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

export const isValidCloudinaryUrl = url => {
    if (!url || typeof url !== "string") return false;
    let u;
    try {
        u = new URL(url);
    } catch {
        return false;
    }
    if (u.protocol !== "https:" || u.hostname !== "res.cloudinary.com") {
        return false;
    }
    // Disallow URLs with user:pass@ credentials or non-standard ports
    if (u.username || u.password || u.port) return false;

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    if (!cloudName) {
        // Allow any Cloudinary account in local development if unset, never in production
        if (isProduction()) return false;
        return /^\/[^/]+\/(image|video|raw)\/upload\//.test(u.pathname);
    }
    return u.pathname.startsWith(`/${cloudName}/`)
        ? /^\/(image|video|raw)\/upload\//.test(
              u.pathname.slice(cloudName.length + 1)
          )
        : false;
};

// Strip path traversal, control chars, and HTML injection from filenames
export const sanitizeFileName = name => {
    if (typeof name !== "string") return "";
    // Strip HTML tags first, then extract only the trailing filename segment if a path is present
    const withoutTags = name.replace(/<[^>]*>/g, "");
    const base = withoutTags.split(/[\\/]/).pop() || "";
    const cleaned = base
        // eslint-disable-next-line no-control-regex
        .replace(/[\x00-\x1f\x7f]/g, "")
        .replace(/[<>:"'`|?*]/g, "")
        .replace(/\.\.+/g, ".")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^\.+/, "")
        .slice(0, 180)
        .trim();
    return cleaned;
};

// Whitelist only required fields from client-supplied media objects
export const pickMedia = media => {
    if (!media || typeof media !== "object") return undefined;
    const out = {};
    for (const k of ["url", "publicId", "mime"]) {
        if (typeof media[k] === "string") out[k] = media[k];
    }
    if (typeof media.fileName === "string") {
        const cleanName = sanitizeFileName(media.fileName);
        if (cleanName) out.fileName = cleanName;
    }
    for (const k of ["bytes", "width", "height", "duration"]) {
        const n = Number(media[k]);
        if (Number.isFinite(n) && n >= 0) out[k] = n;
    }
    return out;
};
