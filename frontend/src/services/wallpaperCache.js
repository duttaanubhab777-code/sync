import { useEffect, useState } from "react";
import {
    ensureLocalMedia,
    hasNativeStore,
    lookupLocalMedia,
    pruneLocalMedia
} from "./nativeMedia.js";

// Persist wallpaper images permanently on device (same code for Android app + PWA + website).
//
// Previous problem: images were fetched from network every time a chat opened. On slow/unstable networks,
// loads failed with no retry, causing inconsistent display.
//
// Now: images are saved once in Cache Storage (only cleared if browser/WebView data is wiped).
// Next time chat opens, it renders instantly offline. Falls back to direct URL if Cache Storage
// is unavailable or fetch fails.
const CACHE_NAME = "sync-wallpapers-v1";

// url -> blob: object URL (in memory for this session, so subsequent lookups are instant)
const mem = new Map();
// Deduplicate concurrent fetches for the same image
const pending = new Map();

const hasCacheApi = () =>
    typeof caches !== "undefined" && typeof caches.open === "function";

const sleep = ms => new Promise(r => setTimeout(r, ms));

export const peekCachedWallpaper = url => (url ? mem.get(url) || "" : "");

const fromResponse = async res => {
    const blob = await res.blob();
    if (!blob || blob.size < 64) throw new Error("empty image");
    if (blob.type && !blob.type.startsWith("image/")) {
        throw new Error("not an image");
    }
    const objectUrl = URL.createObjectURL(blob);
    return objectUrl;
};

const download = async url => {
    let lastErr;
    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            const res = await fetch(url, { credentials: "omit" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const copy = res.clone();
            const objectUrl = await fromResponse(res);
            if (hasCacheApi()) {
                try {
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(url, copy);
                } catch {
                    /* Out of space / private mode: run from memory only */
                }
            }
            return objectUrl;
        } catch (err) {
            lastErr = err;
            await sleep(700 * (attempt + 1));
        }
    }
    throw lastErr;
};

// Prevent browser/WebView from auto-evicting our cache under low-storage pressure
let persistAsked = false;
export const requestPersistentStorage = () => {
    if (persistAsked) return;
    persistAsked = true;
    try {
        if (navigator.storage && navigator.storage.persist) {
            navigator.storage.persist().catch(() => {});
        }
    } catch {
        /* ignore */
    }
};

// Checks only for a locally saved copy (no network). Returns "" if absent.
export const lookupStoredWallpaper = async url => {
    if (!url) return "";
    const hit = mem.get(url);
    if (hit) return hit;
    // APK: saved as a file in phone Data storage (not Cache Storage)
    if (hasNativeStore()) {
        const local = await lookupLocalMedia(url);
        if (local) mem.set(url, local);
        return local;
    }
    if (!hasCacheApi()) return "";
    try {
        const cache = await caches.open(CACHE_NAME);
        const stored = await cache.match(url);
        if (!stored) return "";
        const objectUrl = await fromResponse(stored);
        mem.set(url, objectUrl);
        return objectUrl;
    } catch {
        try {
            const cache = await caches.open(CACHE_NAME);
            await cache.delete(url);
        } catch {
            /* ignore */
        }
        return "";
    }
};

// Returns locally saved copy if present; otherwise downloads and saves it. Returns "" on failure.
export const resolveWallpaper = url => {
    if (!url) return Promise.resolve("");
    const hit = mem.get(url);
    if (hit) return Promise.resolve(hit);
    if (pending.has(url)) return pending.get(url);

    const job = (async () => {
        try {
            if (hasNativeStore()) {
                const local = await ensureLocalMedia(url, "wallpaper");
                if (local) mem.set(url, local);
                return local;
            }
            if (hasCacheApi()) {
                try {
                    const cache = await caches.open(CACHE_NAME);
                    const stored = await cache.match(url);
                    if (stored) {
                        const objectUrl = await fromResponse(stored);
                        mem.set(url, objectUrl);
                        return objectUrl;
                    }
                } catch {
                    /* Saved copy corrupted: will re-download */
                    try {
                        const cache = await caches.open(CACHE_NAME);
                        await cache.delete(url);
                    } catch {
                        /* ignore */
                    }
                }
            }
            const objectUrl = await download(url);
            mem.set(url, objectUrl);
            return objectUrl;
        } catch {
            return "";
        } finally {
            pending.delete(url);
        }
    })();
    pending.set(url, job);
    return job;
};

// Clean up old cached copies of deleted/changed wallpapers
export const pruneWallpaperCache = async keepUrls => {
    const keep = keepUrls instanceof Set ? keepUrls : new Set(keepUrls);
    for (const [url, objectUrl] of mem.entries()) {
        if (!keep.has(url)) {
            if (objectUrl.startsWith("blob:")) URL.revokeObjectURL(objectUrl);
            mem.delete(url);
        }
    }
    if (hasNativeStore()) {
        await pruneLocalMedia("wallpaper", keep);
        return;
    }
    if (!hasCacheApi()) return;
    try {
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();
        await Promise.all(
            keys.filter(req => !keep.has(req.url)).map(req => cache.delete(req))
        );
    } catch {
        /* ignore */
    }
};

// Download all images in the background. Pass urls in priority order.
let prefetchRun = 0;
export const prefetchWallpapers = async urls => {
    const conn = typeof navigator !== "undefined" ? navigator.connection : null;
    const saveData = Boolean(conn && conn.saveData);
    const run = ++prefetchRun;
    const list = [...new Set(urls.filter(Boolean))];
    // Only download the first one (current wallpaper) when Data Saver is enabled
    const queue = saveData ? list.slice(0, 1) : list;
    let i = 0;
    const worker = async () => {
        while (i < queue.length && run === prefetchRun) {
            const url = queue[i];
            i += 1;
            await resolveWallpaper(url);
        }
    };
    await Promise.all([worker(), worker()]);
};

// React hook: takes an image URL and returns a displayable src.
// - Returns blob immediately if in memory
// - Otherwise checks locally saved copy first (a few ms, no network) — displays it if found
// - Only falls back to network URL if not on device at all, while saving in the background
// Previously showed direct URL on startup, causing re-downloads every time. Fixed now.
export const useCachedWallpaper = url => {
    const [resolved, setResolved] = useState({ url: "", src: "" });
    const [attempt, setAttempt] = useState(0);

    const hit = peekCachedWallpaper(url);
    const src = !url ? "" : hit || (resolved.url === url ? resolved.src : "");

    useEffect(() => {
        if (!url || peekCachedWallpaper(url)) return undefined;
        let cancelled = false;
        requestPersistentStorage();
        (async () => {
            const stored = await lookupStoredWallpaper(url);
            if (cancelled) return;
            if (stored) {
                setResolved({ url, src: stored });
                return;
            }
            // Not on device: show from network and save immediately
            setResolved({ url, src: url });
            resolveWallpaper(url);
        })();
        return () => {
            cancelled = true;
        };
    }, [url, attempt]);

    // If saved copy wasn't found, retry when back online or when app returns to foreground
    useEffect(() => {
        if (!url || peekCachedWallpaper(url)) return undefined;
        const retry = () => {
            if (document.visibilityState === "hidden") return;
            if (peekCachedWallpaper(url)) return;
            setAttempt(n => n + 1);
        };
        const timer = setTimeout(retry, 8000);
        window.addEventListener("online", retry);
        document.addEventListener("visibilitychange", retry);
        return () => {
            clearTimeout(timer);
            window.removeEventListener("online", retry);
            document.removeEventListener("visibilitychange", retry);
        };
    }, [url, attempt]);

    return src;
};
