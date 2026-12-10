import { useCallback, useEffect, useState } from "react";

// In the Android app (APK), save chat images/videos/voice, stories, and wallpapers as files in the phone's private Data storage
// (WhatsApp-style): once downloaded, never needs network again and persists across app closes/tab clears.
//
// - Runs only in the APK (when @capacitor/filesystem plugin is present). No-op on PWA/website,
//   which uses the service worker's Cache Storage instead (public/service-worker.js).
// - Files are stored in the app's private Data folder (Directory.Data), requiring no storage permission.
// - Index mapping URLs to local files is stored in localStorage.
// - Images & voice: always auto-saved. Videos: auto-saved on Wi-Fi/Ethernet, saved on play over mobile data
//   (to avoid wasting mobile data).
const INDEX_KEY = "sync_native_media_v1";
const DIR = "media";
const DATA = "DATA"; // Directory.Data
const WORKERS = 3;

const capacitor = () =>
    typeof window !== "undefined" ? window.Capacitor : undefined;

let pluginRef;
const getFs = () => {
    if (pluginRef !== undefined) return pluginRef;
    pluginRef = null;
    const cap = capacitor();
    if (!cap || !cap.isNativePlatform?.()) return pluginRef;
    if (cap.Plugins?.Filesystem) {
        pluginRef = cap.Plugins.Filesystem;
    } else {
        try {
            if (
                typeof cap.registerPlugin === "function" &&
                cap.isPluginAvailable?.("Filesystem")
            ) {
                pluginRef = cap.registerPlugin("Filesystem");
            }
        } catch {
            /* ignore */
        }
    }
    return pluginRef;
};

// Inside APK with plugin available (absent in older APKs, where everything works as before)
export const hasNativeStore = () => Boolean(getFs());

// ---------- Index (url -> { f: filepath, u: file uri, k: kind, t: timestamp, b: bytes }) ----------
let index = null;
const loadIndex = () => {
    if (index) return index;
    try {
        const raw = JSON.parse(localStorage.getItem(INDEX_KEY) || "{}");
        index = raw && typeof raw === "object" ? raw : {};
    } catch {
        index = {};
    }
    return index;
};
let saveTimer = null;
const saveIndex = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        try {
            localStorage.setItem(INDEX_KEY, JSON.stringify(loadIndex()));
        } catch {
            /* ignore */
        }
    }, 300);
};

// Combine two distinct 32-bit hashes for the filename (collisions are virtually impossible)
const hashUrl = str => {
    let h1 = 0x811c9dc5;
    let h2 = 5381;
    for (let i = 0; i < str.length; i += 1) {
        const c = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
        h2 = (Math.imul(h2, 33) + c) >>> 0;
    }
    return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
};

const DEFAULT_EXT = { image: "jpg", video: "mp4", audio: "m4a", wallpaper: "jpg", story: "jpg" };
const extOf = (url, kind) => {
    try {
        const last = new URL(url).pathname.split("/").pop() || "";
        const m = last.match(/\.([a-z0-9]{2,5})$/i);
        if (m) return m[1].toLowerCase();
    } catch {
        /* ignore */
    }
    return DEFAULT_EXT[kind] || "bin";
};

// ---------- Logs & diagnostics (shown in Profile > "Saved media" card) ----------
const LOG_KEY = "sync_native_media_log";
export const logMedia = msg => {
    try {
        const arr = JSON.parse(localStorage.getItem(LOG_KEY) || "[]");
        arr.push(`${new Date().toLocaleTimeString()} ${String(msg).slice(0, 160)}`);
        localStorage.setItem(LOG_KEY, JSON.stringify(arr.slice(-25)));
    } catch {
        /* ignore */
    }
};
const errText = e => (e && (e.message || e.errorMessage || e.code)) || String(e);

// Two ways to display a local phone file in WebView:
//  "url"  : Capacitor's convertFileSrc link (fast, supports video seeking)
//  "blob" : read file into a blob: URL (fallback if convertFileSrc fails; not for large videos)
// If "url" fails, automatically switch to "blob" and remember the preference.
const MODE_KEY = "sync_native_media_mode";
let fileSrcMode = "url";
try {
    if (localStorage.getItem(MODE_KEY) === "blob") fileSrcMode = "blob";
} catch {
    /* ignore */
}
let modeSwitchedAt = 0;
const MAX_BLOB_BYTES = 40 * 1024 * 1024;
const MIME = {
    jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
    avif: "image/avif", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", "3gp": "video/3gpp",
    m4a: "audio/mp4", mp3: "audio/mpeg", ogg: "audio/ogg", aac: "audio/aac", wav: "audio/wav"
};
const blobs = new Map(); // url -> blob: object URL

const b64ToBlob = (b64, type) => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type });
};

const toSrc = uri => {
    const cap = capacitor();
    try {
        return cap && cap.convertFileSrc ? cap.convertFileSrc(uri) : "";
    } catch {
        return "";
    }
};

// Already verified in this session (file definitely exists) — no need to stat repeatedly
const verified = new Map(); // url -> src
const pending = new Map(); // url -> Promise<src>

export const peekLocalMedia = url => (url ? verified.get(url) || "" : "");

const dropEntry = async (url, deleteFile = true) => {
    const idx = loadIndex();
    const entry = idx[url];
    verified.delete(url);
    if (!entry) return;
    delete idx[url];
    saveIndex();
    if (deleteFile) {
        try {
            await getFs()?.deleteFile({ path: entry.f, directory: DATA });
        } catch {
            /* ignore */
        }
    }
};

// Remove from index if the local file fails to play (corrupted/URL broken) so it falls back to the direct URL
export const dropLocalMedia = url => dropEntry(url, true);

// Build a displayable src from an entry (according to mode). Returns "" for large videos in blob mode (falls back to direct URL).
const srcFor = async (url, entry) => {
    if (fileSrcMode === "url") return toSrc(entry.u);
    const have = blobs.get(url);
    if (have) return have;
    if ((entry.b || 0) > MAX_BLOB_BYTES) return "";
    const r = await getFs().readFile({ path: entry.f, directory: DATA });
    const ext = String(entry.f).split(".").pop().toLowerCase();
    const blob = b64ToBlob(r.data, MIME[ext] || "application/octet-stream");
    const objectUrl = URL.createObjectURL(blob);
    blobs.set(url, objectUrl);
    return objectUrl;
};

// Locally saved file on device (if present) — no network request.
// Returns "" if missing or corrupted.
export const lookupLocalMedia = async url => {
    const fs = getFs();
    if (!fs || !url) return "";
    const hit = verified.get(url);
    if (hit) return hit;
    const entry = loadIndex()[url];
    if (!entry) return "";
    try {
        const stat = await fs.stat({ path: entry.f, directory: DATA });
        if (!stat || (entry.b && stat.size && stat.size < entry.b * 0.9)) {
            throw new Error("incomplete file");
        }
    } catch (e) {
        logMedia(`missing file, will re-download: ${errText(e)}`);
        await dropEntry(url, false);
        return "";
    }
    try {
        const src = await srcFor(url, entry);
        if (src) verified.set(url, src);
        return src;
    } catch (e) {
        logMedia(`cannot open file: ${errText(e)}`);
        return "";
    }
};

// ---------- Download queue ----------
const queue = [];
let active = 0;
const pump = () => {
    while (active < WORKERS && queue.length) {
        const job = queue.shift();
        active += 1;
        job().finally(() => {
            active -= 1;
            pump();
        });
    }
};
const enqueue = fn =>
    new Promise(resolve => {
        queue.push(() => fn().then(resolve, () => resolve("")));
        pump();
    });

// downloadFile does not auto-create the `media/` folder on Android ("open failed: ENOENT"), so create it first
let dirReady = null;
const ensureDir = () => {
    if (!dirReady) {
        dirReady = getFs()
            .mkdir({ path: DIR, directory: DATA, recursive: true })
            .then(() => true)
            .catch(e => {
                // Creating may throw if the folder already exists, which is fine
                if (!/exist/i.test(errText(e))) {
                    logMedia(`mkdir failed: ${errText(e)}`);
                    dirReady = null;
                }
                return true;
            });
    }
    return dirReady;
};

const downloadOnce = async (url, kind) => {
    const fs = getFs();
    await ensureDir();
    const file = `${DIR}/${hashUrl(url)}.${extOf(url, kind)}`;
    try {
        await fs.downloadFile({ url, path: file, directory: DATA, recursive: true });
    } catch (e) {
        logMedia(`download failed: ${errText(e)}`);
        throw e;
    }
    const { uri } = await fs.getUri({ path: file, directory: DATA });
    let bytes = 0;
    try {
        const st = await fs.stat({ path: file, directory: DATA });
        bytes = Number(st?.size) || 0;
    } catch {
        /* ignore */
    }
    if (!bytes) {
        try {
            await fs.deleteFile({ path: file, directory: DATA });
        } catch {
            /* ignore */
        }
        throw new Error("empty download");
    }
    const entry = { f: file, u: uri, k: kind, t: Date.now(), b: bytes };
    loadIndex()[url] = entry;
    saveIndex();
    logMedia(`saved ${kind} ${Math.round(bytes / 1024)}KB`);
    let src = "";
    try {
        src = await srcFor(url, entry);
    } catch (e) {
        logMedia(`saved but cannot open: ${errText(e)}`);
    }
    if (src) verified.set(url, src);
    // Saved, but no displayable src right now (large video, blob mode) — treat save as successful and return "ok"
    return src || "saved";
};

// Returns the locally saved copy; downloads and saves it if missing. Returns "" on failure (falls back to direct URL).
export const ensureLocalMedia = (url, kind = "image") => {
    if (!getFs() || !url || !/^https?:\/\//i.test(url)) return Promise.resolve("");
    if (pending.has(url)) return pending.get(url);
    const job = (async () => {
        const had = Boolean(loadIndex()[url]);
        const stored = await lookupLocalMedia(url);
        if (stored) return stored;
        // File exists but cannot be displayed in this mode (e.g., large video): do not re-download
        if (had && loadIndex()[url]) return "";
        for (let attempt = 0; attempt < 3; attempt += 1) {
            const src = await enqueue(() => downloadOnce(url, kind));
            if (src) return src === "saved" ? "" : src;
            await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
        }
        return "";
    })().finally(() => pending.delete(url));
    pending.set(url, job);
    return job;
};

// Free up space by deleting files (of this kind) not in keep. If olderThanMs is given, delete only older ones.
export const pruneLocalMedia = async (kind, keepUrls, olderThanMs = 0) => {
    if (!getFs()) return;
    const keep = keepUrls instanceof Set ? keepUrls : new Set(keepUrls || []);
    const now = Date.now();
    const idx = loadIndex();
    for (const url of Object.keys(idx)) {
        const e = idx[url];
        if (e.k !== kind || keep.has(url)) continue;
        if (olderThanMs && now - e.t < olderThanMs) continue;
        // eslint-disable-next-line no-await-in-loop
        await dropEntry(url);
    }
};

// Whether videos can be auto-saved (true on Wi-Fi/Ethernet)
const onUnmetered = () => {
    try {
        const t = navigator.connection && navigator.connection.type;
        return t === "wifi" || t === "ethernet";
    } catch {
        return false;
    }
};

// Stories expire after 24 hours, so story files older than 2 days are deleted on app launch
if (typeof window !== "undefined") {
    setTimeout(() => {
        pruneLocalMedia("story", [], 2 * 24 * 60 * 60 * 1000).catch(() => {});
    }, 8000);
}

const giveUp = new Set(); // Use the direct URL only for items that failed to play from local storage in this session

// React hook: takes a url and returns a displayable src.
// - PWA/website (or older APK): direct url (cached by service worker)
// - APK: checks locally saved file first (a few ms) — uses it if present, no network needed.
//   If not cached, shows the url and saves it so it loads from the file next time.
// Returns: [src, saveNow, onError] — for video on mobile data, calling saveNow() on play starts saving.
// onError: local file failed to play. First retry in "blob" mode; if that also fails, fall back to direct URL for this file only
// (avoids deleting and re-downloading the file repeatedly).
export const useLocalMedia = (url, kind = "image") => {
    const native = hasNativeStore();
    const [state, setState] = useState({ url: "", src: "" });
    const [tick, setTick] = useState(0);

    useEffect(() => {
        if (!native || !url) return undefined;
        let cancelled = false;
        (async () => {
            if (giveUp.has(url)) {
                setState({ url, src: url });
                return;
            }
            const stored = await lookupLocalMedia(url);
            if (cancelled) return;
            if (stored) {
                setState({ url, src: stored });
                return;
            }
            setState({ url, src: url });
            if (kind !== "video" || onUnmetered()) ensureLocalMedia(url, kind);
        })();
        return () => {
            cancelled = true;
        };
    }, [native, url, kind, tick]);

    const saveNow = useCallback(() => {
        if (native && url && !giveUp.has(url)) ensureLocalMedia(url, kind);
    }, [native, url, kind]);

    const onError = useCallback(() => {
        if (!native || !url) return;
        if (!giveUp.has(url) && state.src !== url) {
            // Local file (src) failed to play
            if (fileSrcMode === "url") {
                fileSrcMode = "blob";
                modeSwitchedAt = Date.now();
                try {
                    localStorage.setItem(MODE_KEY, "blob");
                } catch {
                    /* ignore */
                }
                verified.clear();
                logMedia("convertFileSrc failed → switching to blob mode");
                setTick(n => n + 1);
                return;
            }
            if (Date.now() - modeSwitchedAt < 4000) {
                setTick(n => n + 1);
                return;
            }
            giveUp.add(url);
            verified.delete(url);
            logMedia("local file failed in blob mode, using remote for this item");
            setState({ url, src: url });
        }
    }, [native, url, state.src]);

    if (!url) return ["", saveNow, onError];
    if (!native) return [url, saveNow, onError];
    return [state.url === url ? state.src : peekLocalMedia(url), saveNow, onError];
};

// ---------- Diagnostics (Profile "Saved media" card) ----------
export const getMediaDiagnostics = () => {
    const idx = loadIndex();
    const urls = Object.keys(idx);
    let bytes = 0;
    const kinds = {};
    for (const u of urls) {
        bytes += idx[u].b || 0;
        kinds[idx[u].k] = (kinds[idx[u].k] || 0) + 1;
    }
    let log = [];
    try {
        log = JSON.parse(localStorage.getItem(LOG_KEY) || "[]");
    } catch {
        /* ignore */
    }
    return {
        plugin: hasNativeStore(),
        mode: fileSrcMode,
        files: urls.length,
        kinds,
        mb: Math.round((bytes / 1048576) * 10) / 10,
        log
    };
};

export const testNativeSave = async () => {
    if (!hasNativeStore()) return "Filesystem plugin not available (install the new APK)";
    const url = `${window.location.origin}/icons/icon-192.png?t=${Date.now()}`;
    try {
        const src = await ensureLocalMedia(url, "image");
        if (!src) return "download or open failed — see log";
        const ok = await new Promise(resolve => {
            const img = new Image();
            img.onload = () => resolve(true);
            img.onerror = () => resolve(false);
            img.src = src;
        });
        return ok
            ? `OK: saved and displayed (mode: ${fileSrcMode})`
            : `saved, but WebView cannot display it (mode: ${fileSrcMode})`;
    } catch (e) {
        return `error: ${errText(e)}`;
    }
};

export const clearNativeMedia = async () => {
    const idx = loadIndex();
    for (const u of Object.keys(idx)) {
        // eslint-disable-next-line no-await-in-loop
        await dropEntry(u, true);
    }
    blobs.clear();
    giveUp.clear();
};

// ---------- Pre-download in advance (e.g., as soon as the story list arrives) ----------
// Displays instantly when opened, without needing network a second time.
// - APK: saves as a file in the phone's Data storage
// - PWA/website: fetching lets the service worker cache it automatically
// Skips downloading when Data Saver is enabled; videos only on Wi-Fi/Ethernet (or desktop where connection type is unknown).
const prefetched = new Set();
export const prefetchMedia = items => {
    try {
        const conn = navigator.connection;
        if (conn && conn.saveData) return;
        const unknown = !conn || !conn.type;
        const videoOk = onUnmetered() || (!hasNativeStore() && unknown);
        for (const item of items || []) {
            const url = item && item.url;
            const kind = (item && item.kind) || "image";
            if (!url || !/^https?:\/\//i.test(url) || prefetched.has(url)) continue;
            if (kind === "video" && !videoOk) continue;
            prefetched.add(url);
            if (hasNativeStore()) {
                ensureLocalMedia(url, kind);
            } else {
                fetch(url, { mode: "cors", credentials: "omit" })
                    .then(r => r.blob())
                    .catch(() => prefetched.delete(url));
            }
        }
    } catch {
        /* ignore */
    }
};
