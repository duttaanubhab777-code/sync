// Simple helper to toggle the yellow Business account theme.
// The theme only applies when <html data-skin="business"> is set (styles/business-theme.css);
// Nothing changes in the UI for regular users.
const SKIN_KEY = "sync_skin";
const SKIN_BUSINESS = "business";
const THEME_COLOR_DEFAULT = "#031512";
const THEME_COLOR_BUSINESS = "#0c0c0d";

export const isBusinessAccount = user =>
    Boolean(user && user.accountType === "business");

export function applyBusinessSkin(enabled) {
    const root = document.documentElement;
    if (enabled) root.setAttribute("data-skin", SKIN_BUSINESS);
    else root.removeAttribute("data-skin");

    // Applies the theme before first paint on reload (read by the inline script in index.html)
    try {
        if (enabled) localStorage.setItem(SKIN_KEY, SKIN_BUSINESS);
        else localStorage.removeItem(SKIN_KEY);
    } catch {
        // Safe if storage is unavailable; reload may just briefly flash green
    }

    // Browser/Android status bar color
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        const light = root.getAttribute("data-theme") === "light";
        meta.setAttribute(
            "content",
            light ? "#eef6f2" : enabled ? THEME_COLOR_BUSINESS : THEME_COLOR_DEFAULT
        );
    }
}

// ---------------------------------------------------------------------------
// Light / Dark / System theme (<html data-theme="light"|"dark">)
// ---------------------------------------------------------------------------
const THEME_KEY = "sync_theme"; // "light" | "dark" | "system"
const LIGHT_COLOR = "#eef6f2";

export const getThemePref = () => {
    try {
        const v = localStorage.getItem(THEME_KEY);
        return v === "light" || v === "dark" ? v : "system";
    } catch {
        return "system";
    }
};

const systemPrefersLight = () =>
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: light)").matches;

export const resolveTheme = pref =>
    pref === "system" ? (systemPrefersLight() ? "light" : "dark") : pref;

function paintTheme(theme) {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    const cs = document.querySelector('meta[name="color-scheme"]');
    if (cs) cs.setAttribute("content", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        const biz = root.getAttribute("data-skin") === "business";
        meta.setAttribute(
            "content",
            theme === "light" ? LIGHT_COLOR : biz ? THEME_COLOR_BUSINESS : THEME_COLOR_DEFAULT
        );
    }
}

// When origin = {x, y} (px) is provided, the new theme expands radially from that point
export function setThemePref(pref, origin) {
    try {
        if (pref === "system") localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, pref);
    } catch {
        // If storage is unavailable, applies only for the current session
    }
    const next = resolveTheme(pref);
    const root = document.documentElement;
    const reduce =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !reduce && root.getAttribute("data-theme") !== next) {
        if (origin) {
            root.style.setProperty("--tx", `${(origin.x / window.innerWidth) * 100}%`);
            root.style.setProperty("--ty", `${(origin.y / window.innerHeight) * 100}%`);
        }
        document.startViewTransition(() => paintTheme(next));
    } else {
        paintTheme(next);
    }
}

// Run once on app startup; in System mode, updates automatically when OS theme changes
export function initTheme() {
    paintTheme(resolveTheme(getThemePref()));
    if (window.matchMedia) {
        const mq = window.matchMedia("(prefers-color-scheme: light)");
        const onChange = () => {
            if (getThemePref() === "system") paintTheme(resolveTheme("system"));
        };
        if (mq.addEventListener) mq.addEventListener("change", onChange);
    }
}
