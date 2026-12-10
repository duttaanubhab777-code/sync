import { useSyncExternalStore } from "react";
import { api, extractErrorMessage } from "./api.js";
import {
    prefetchWallpapers,
    pruneWallpaperCache,
    resolveWallpaper as resolveWallpaperImage
} from "./wallpaperCache.js";

// Client store for chat wallpapers (shared global state, lightweight without Redux).
// - wallpapers : all wallpapers uploaded by admins
// - defaultId  : the wallpaper set as default by admin
// - myChoice   : user's chosen wallpaper (null = "Default", i.e., follows admin's default)
const CACHE_KEY = "sync_wallpaper_cache_v1";

const readCache = () => {
    try {
        const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
        if (raw && Array.isArray(raw.wallpapers)) {
            return {
                ...raw,
                categories: Array.isArray(raw.categories) ? raw.categories : [],
                loaded: false
            };
        }
    } catch {
        /* ignore */
    }
    return null;
};

let state = readCache() || {
    wallpapers: [],
    categories: [],
    defaultId: null,
    myChoice: null,
    loaded: false
};

// Chat wallpaper brightness (saved on this device). Default 100 = full brightness
export const MIN_WALLPAPER_BRIGHTNESS = 20;
const BRIGHTNESS_KEY = "sync_wallpaper_brightness";

const readBrightness = () => {
    try {
        const n = Number(localStorage.getItem(BRIGHTNESS_KEY));
        if (Number.isFinite(n) && n >= MIN_WALLPAPER_BRIGHTNESS && n <= 100) {
            return Math.round(n);
        }
    } catch {
        /* ignore */
    }
    return 100;
};

state = { ...state, brightness: readBrightness() };

const listeners = new Set();

const setState = next => {
    state = { ...state, ...next };
    try {
        localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({
                wallpapers: state.wallpapers,
                categories: state.categories,
                defaultId: state.defaultId,
                myChoice: state.myChoice
            })
        );
    } catch {
        /* storage full / private mode */
    }
    listeners.forEach(fn => fn());
};

const subscribe = fn => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

// Active wallpaper to display: user's choice (if it still exists), else admin's default, else none
export const resolveWallpaper = s => {
    const chosen = s.myChoice && s.wallpapers.find(w => w._id === s.myChoice);
    if (chosen) return chosen;
    return s.wallpapers.find(w => w._id === s.defaultId) || null;
};

let inflight = null;
let lastLoadOk = false;

// After list loads: download current wallpaper first, then the rest (full + thumbnail) to device
const warmCache = () => {
    const list = state.wallpapers;
    if (!list.length) return;
    const current = resolveWallpaper(state);
    const def = list.find(w => w._id === state.defaultId);
    const ordered = [current, def, ...list].filter(Boolean);
    const fulls = ordered.map(w => wallpaperFullUrl(w.url));
    const thumbs = list.map(w => wallpaperThumbUrl(w.url));
    const keep = new Set([...fulls, ...thumbs]);
    pruneWallpaperCache(keep).finally(() => {
        prefetchWallpapers([fulls[0], ...thumbs, ...fulls]);
    });
};

export const loadWallpapers = async () => {
    if (inflight) return inflight;
    inflight = (async () => {
        try {
            const res = await api.get("/api/v1/wallpapers");
            const d = res.data?.data || {};
            setState({
                wallpapers: Array.isArray(d.wallpapers) ? d.wallpapers : [],
                categories: Array.isArray(d.categories) ? d.categories : [],
                defaultId: d.defaultId || null,
                myChoice: d.myChoice || null,
                loaded: true
            });
            lastLoadOk = true;
            warmCache();
        } catch {
            // Offline: keep using previous cache (listener below will retry when back online)
            lastLoadOk = false;
            setState({ loaded: true });
            // If a previously saved list exists, at least ensure its images are cached
            warmCache();
        } finally {
            inflight = null;
        }
    })();
    return inflight;
};

// Refetch when back online or app returns to foreground if the previous load failed
if (typeof window !== "undefined") {
    const retryIfNeeded = () => {
        if (document.visibilityState === "hidden") return;
        if (!lastLoadOk) loadWallpapers();
    };
    window.addEventListener("online", retryIfNeeded);
    document.addEventListener("visibilitychange", retryIfNeeded);
}

export const setWallpaperBrightness = value => {
    const v = Math.min(
        100,
        Math.max(MIN_WALLPAPER_BRIGHTNESS, Math.round(Number(value) || 100))
    );
    try {
        if (v === 100) localStorage.removeItem(BRIGHTNESS_KEY);
        else localStorage.setItem(BRIGHTNESS_KEY, String(v));
    } catch {
        /* ignore */
    }
    setState({ brightness: v });
};

// Change user's wallpaper. id = null means "Default"
export const chooseWallpaper = async id => {
    const previous = state.myChoice;
    setState({ myChoice: id || null }); // Update immediately for instant feedback
    try {
        await api.put("/api/v1/wallpapers/me", { wallpaperId: id || null });
    } catch (err) {
        setState({ myChoice: previous });
        throw new Error(extractErrorMessage(err, "Could not change the wallpaper"));
    }
};

// When an admin makes a change over socket
export const handleWallpaperChanged = () => {
    loadWallpapers();
};

export const useWallpaper = () => {
    const snap = useSyncExternalStore(subscribe, () => state);
    return {
        ...snap,
        effective: resolveWallpaper(snap)
    };
};

// ---------- Fetch lightweight Cloudinary images (faster load, less data) ----------
// Leave untouched if transformation is already present
const withTransform = (url, transform) => {
    if (!url || !url.includes("/image/upload/")) return url || "";
    const [head, tail] = url.split("/image/upload/");
    if (/^[a-z]{1,3}_[^/]+(,[^/]+)*\//i.test(tail)) return url;
    return `${head}/image/upload/${transform}/${tail}`;
};

// Full-size chat background (1080px wide is enough on phones, larger on desktop)
export const wallpaperFullUrl = url => {
    // Based on screen.width so window resizing doesn't change the URL and trigger re-downloads
    const screenW =
        typeof window !== "undefined" && window.screen
            ? Math.max(window.screen.width || 0, window.innerWidth || 0)
            : 0;
    const wide = screenW > 900 ? 1600 : 1080;
    return withTransform(url, `f_auto,q_auto,w_${wide},c_limit`);
};

// Small thumbnail for picker (portrait phone aspect)
export const wallpaperThumbUrl = url =>
    withTransform(url, "f_auto,q_auto,w_360,h_640,c_fill,g_auto");

// On app startup (before opening chat), load the current wallpaper from the device's saved copy
// into memory so entering a chat has zero delay.
if (typeof window !== "undefined") {
    try {
        const current = resolveWallpaper(state);
        if (current) {
            const full = wallpaperFullUrl(current.url);
            resolveWallpaperImage(full);
            // Load the rest later in the background
            prefetchWallpapers(
                [full, ...state.wallpapers.map(w => wallpaperFullUrl(w.url))]
            );
        }
    } catch {
        /* ignore */
    }
}
