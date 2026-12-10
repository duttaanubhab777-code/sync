// Phone Back button (Android APK) and back-gesture handling.
// When Back is pressed, the APK's MainActivity calls window.__syncHandleBack():
//   true  -> handled by the web layer (closed a popup / navigated back)
//   false -> already on the home page, so the APK only minimizes the app (does not exit)

const handlers = [];

// Overlays that manage their own open state (info drawer, story viewer) register themselves here
export function pushBackHandler(fn) {
    handlers.push(fn);
    return () => {
        const i = handlers.lastIndexOf(fn);
        if (i >= 0) handlers.splice(i, 1);
    };
}

export function runBackHandlers() {
    for (let i = handlers.length - 1; i >= 0; i -= 1) {
        try {
            if (handlers[i]() === true) return true;
        } catch {
            // If one handler throws, let the remaining ones still run
        }
    }
    return false;
}

// Standard modals/sheets/menus that close when clicking the backdrop
const BACKDROPS = [
    ".sync-lightbox",
    ".sync-modal-backdrop",
    ".sync-attach-backdrop",
    ".sync-more-scrim"
].join(",");

export function closeTopOverlay() {
    const nodes = Array.from(document.querySelectorAll(BACKDROPS)).filter(
        el => !el.closest(".is-closing")
    );
    if (!nodes.length) return false;
    nodes[nodes.length - 1].click();
    return true;
}

// Routes where pressing Back minimizes the app (no prior screen to return to)
const ROOT_PATHS = new Set(["/", "/chats", "/admin", "/login"]);

export function createBackHandler(navigate) {
    return () => {
        if (runBackHandlers()) return true;
        if (closeTopOverlay()) return true;

        const idx = Number(window.history.state?.idx || 0);
        if (idx > 0) {
            navigate(-1);
            return true;
        }

        const path = window.location.pathname.replace(/\/+$/, "") || "/";
        if (ROOT_PATHS.has(path)) return false;

        // Opened directly onto an inner page (e.g., from a notification) — navigate to home
        navigate("/", { replace: true });
        return true;
    };
}

// Header ← button: goes back if there is a previous page (without growing history), otherwise goes to fallback
export function goBackOr(navigate, fallback = "/chats") {
    const idx = Number(window.history.state?.idx || 0);
    if (idx > 0) navigate(-1);
    else navigate(fallback, { replace: true });
}
