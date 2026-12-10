// Unread badge on the app icon (WhatsApp-style).
// - Android app: sets the count on the launcher icon via native bridge (SyncNativeNotif.setBadge)
// - PWA / browser: Badging API (navigator.setAppBadge) + "(3) Sync" in the tab title
const BASE_TITLE = "Sync";
let lastCount = null;

const clamp = n => Math.max(0, Math.min(99999, Math.floor(Number(n) || 0)));

export function setAppBadge(count) {
    const n = clamp(count);
    if (n === lastCount) return;
    lastCount = n;

    // Inside the Android app
    try {
        const bridge = window.SyncNativeNotif;
        if (bridge && typeof bridge.setBadge === "function") bridge.setBadge(n);
    } catch {
        // ignore
    }

    // PWA / browser (not supported on all devices, so wrapped in try/catch)
    try {
        if (n > 0 && typeof navigator.setAppBadge === "function") {
            navigator.setAppBadge(n).catch(() => {});
        } else if (n === 0 && typeof navigator.clearAppBadge === "function") {
            navigator.clearAppBadge().catch(() => {});
        }
    } catch {
        // ignore
    }

    // Tab / window title
    try {
        document.title = n > 0 ? `(${n > 99 ? "99+" : n}) ${BASE_TITLE}` : BASE_TITLE;
    } catch {
        // ignore
    }
}

export const clearAppBadge = () => setAppBadge(0);

// Ensure it still updates if the same count arrives again after logout
export const resetAppBadgeCache = () => {
    lastCount = null;
};
