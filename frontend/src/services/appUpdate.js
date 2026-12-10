import { useEffect, useSyncExternalStore } from "react";
import { api } from "./api.js";

// The Android app appends "SyncApp/1.0.<build>" to User-Agent (build number is set by GitHub Actions).
// Older APKs only have "SyncApp/1.0", so assume build = 0 to prompt an update.
const UA = typeof navigator !== "undefined" ? navigator.userAgent : "";
export const isAndroidApp = /SyncApp\//.test(UA);
export const installedBuild = (() => {
    const m = /SyncApp\/1\.0\.(\d+)/.exec(UA);
    return m ? Number(m[1]) : 0;
})();

const CACHE_MS = 60 * 1000; // Was 5 minutes previously, which delayed detecting new versions

let state = { status: "idle", data: null, error: "" };
let lastAt = 0;
let inflight = null;
const listeners = new Set();

const emit = patch => {
    state = { ...state, ...patch };
    listeners.forEach(fn => fn());
};
const subscribe = fn => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};
const getSnapshot = () => state;

export function loadUpdates(force = false) {
    if (inflight) return inflight;
    if (!force && state.data && Date.now() - lastAt < CACHE_MS) {
        return Promise.resolve(state.data);
    }
    if (!state.data) emit({ status: "loading", error: "" });
    inflight = api
        .get("/api/v1/updates", {
            // When force is true, bypass the server cache and fetch the latest release directly from GitHub;
            // `_` changes on every request so no cache (browser/proxy) returns a stale response
            params: force
                ? { fresh: 1, _: Date.now() }
                : { _: Math.floor(Date.now() / 60000) }
        })
        .then(res => {
            lastAt = Date.now();
            emit({ status: "ready", data: res.data?.data || null, error: "" });
        })
        .catch(() => {
            emit({
                status: state.data ? "ready" : "error",
                error: "Could not check for updates. Please try again."
            });
        })
        .finally(() => {
            inflight = null;
        });
    return inflight;
}

export function useAppUpdates({ autoLoad = true } = {}) {
    const s = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

    useEffect(() => {
        if (autoLoad) loadUpdates();
    }, [autoLoad]);

    // Re-check when returning from background (catches new releases if the app has been open a long time)
    useEffect(() => {
        if (!autoLoad) return;
        const onVisible = () => {
            if (document.visibilityState === "visible") loadUpdates();
        };
        document.addEventListener("visibilitychange", onVisible);
        return () =>
            document.removeEventListener("visibilitychange", onVisible);
    }, [autoLoad]);

    const latest = s.data?.latest || null;
    return {
        status: s.status,
        error: s.error,
        latest,
        history: s.data?.history || [],
        latestDownloadUrl: s.data?.latestDownloadUrl || "",
        releasesUrl: s.data?.releasesUrl || "",
        isAndroidApp,
        installedBuild,
        hasUpdate: Boolean(
            isAndroidApp && latest && latest.build > installedBuild
        ),
        refresh: () => loadUpdates(true)
    };
}

// Links to external hosts open in the Android system browser (Capacitor's default behavior),
// the browser downloads the APK, and the user taps the file to install it once finished.
export function openDownload(url) {
    if (!url) return;
    if (isAndroidApp) {
        window.location.href = url;
    } else {
        window.open(url, "_blank", "noopener");
    }
}

const dateFmt = new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
});
export const formatReleaseDate = iso => {
    if (!iso) return "";
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : dateFmt.format(d);
};
export const formatSize = bytes =>
    bytes > 0 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : "";
