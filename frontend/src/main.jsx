import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { store } from "./store/index.js";
import App from "./App.jsx";
import "./index.css";
import "./styles/native-app.css";
import { initViewportHeight } from "./utils/viewport.js";
import { requestPersistentStorage } from "./services/wallpaperCache.js";
import { hasNativeStore } from "./services/nativeMedia.js";
import { initTheme } from "./utils/theme.js";

// Set viewport height (--app-h) first so layout and scrolling work reliably even on older WebViews
initViewportHeight();

// Apply Light/Dark/System theme before first paint
initTheme();

// Android APK (SyncApp/ in User-Agent): disable long-press text selection, copy/share bar, and context menu.
// Allow selection only inside inputs/textareas so message long-press (hold) animations work smoothly.
if (/SyncApp\//.test(navigator.userAgent || "")) {
    const root = document.documentElement;
    root.classList.add("sync-native");
    const EDITABLE =
        'input,textarea,[contenteditable="true"],[contenteditable=""]';
    const isEditable = target => {
        const el =
            target && target.nodeType === 3 ? target.parentElement : target;
        return Boolean(el && el.closest && el.closest(EDITABLE));
    };
    document.addEventListener("contextmenu", e => {
        if (!isEditable(e.target)) e.preventDefault();
    });
    document.addEventListener("selectstart", e => {
        if (!isEditable(e.target)) e.preventDefault();
    });
    // Immediately clear selection if a WebView bypasses the rules above
    document.addEventListener("selectionchange", () => {
        const sel = window.getSelection && window.getSelection();
        if (!sel || sel.isCollapsed || !sel.anchorNode) return;
        if (!isEditable(sel.anchorNode)) sel.removeAllRanges();
    });
}

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <Provider store={store}>
            <BrowserRouter>
                <App />
            </BrowserRouter>
        </Provider>
    </React.StrictMode>
);

// Boot splash from index.html (logo + animation).
// - Shown for at least SPLASH_MIN_MS on launch in both PWA and Android app
// - Skipped within the same session (e.g., on reload), going straight into the app
// - Includes a failsafe so the position:fixed overlay never gets stuck even if React fails to mount
const SPLASH_MIN_MS = 2400;
const SPLASH_MAX_MS = 6000;
const SPLASH_KEY = "sync_splash_seen";

let splashSeen = false;
try {
    splashSeen = sessionStorage.getItem(SPLASH_KEY) === "1";
    sessionStorage.setItem(SPLASH_KEY, "1");
} catch {
    // If storage is disabled, splash shows every time — safe to ignore
}

let splashHidden = false;
const hideBootSplash = () => {
    if (splashHidden) return;
    splashHidden = true;
    const boot = document.getElementById("boot");
    if (!boot) return;
    boot.classList.add("is-gone");
    setTimeout(() => boot.remove(), 600);
};

if (splashSeen) {
    requestAnimationFrame(() => requestAnimationFrame(hideBootSplash));
} else {
    // Wait out the remaining SPLASH_MIN_MS elapsed since page load started
    const elapsed = typeof performance !== "undefined" ? performance.now() : 0;
    setTimeout(hideBootSplash, Math.max(0, SPLASH_MIN_MS - elapsed));
}
setTimeout(hideBootSplash, SPLASH_MAX_MS);

// Android app: native splash (round logo on dark background) stays visible until the web page paints;
// hide it here to prevent a white flash. Otherwise it auto-hides after capacitor.config.json's launchShowDuration.
const hideNativeSplash = () => {
    try {
        const cap = window.Capacitor;
        const plugin = cap && cap.Plugins && cap.Plugins.SplashScreen;
        if (plugin && typeof plugin.hide === "function") plugin.hide();
    } catch {
        // Plugin isn't present on web/PWA — safe to ignore
    }
};
requestAnimationFrame(() => requestAnimationFrame(hideNativeSplash));

// Persist images/app files on-device (Android app + PWA + website):
// - Register the service worker on startup so app files and images (avatars, chat, stories, wallpapers) are cached even if notifications are off
// - Request persistent storage so the OS doesn't evict the cache automatically under low storage
requestPersistentStorage();
if (import.meta.env.PROD && "serviceWorker" in navigator) {
    const register = () =>
        navigator.serviceWorker
            .register("/service-worker.js", {
                scope: "/",
                updateViaCache: "none"
            })
            .catch(() => {});
    // Notify the service worker when APK + Filesystem plugin is available so images/videos aren't saved twice
    const tellWorker = () =>
        navigator.serviceWorker.ready
            .then(reg =>
                (reg.active || navigator.serviceWorker.controller)?.postMessage({
                    type: hasNativeStore() ? "NATIVE_STORE" : "NO_NATIVE_STORE"
                })
            )
            .catch(() => {});
    if (document.readyState === "complete") register().then(tellWorker);
    else {
        window.addEventListener(
            "load",
            () => register().then(tellWorker),
            { once: true }
        );
    }
}
