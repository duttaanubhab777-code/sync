// Business অ্যাকাউন্টের হলুদ থিম চালু/বন্ধ করার সহজ হেলপার।
// থিমটা শুধু <html data-skin="business"> থাকলে লাগে (styles/business-theme.css);
// সাধারণ ইউজারের UI-তে কিছুই বদলায় না।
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

    // রিলোডে প্রথম আঁকার আগেই থিম বসানোর জন্য (index.html-এর ছোট স্ক্রিপ্ট এটা পড়ে)
    try {
        if (enabled) localStorage.setItem(SKIN_KEY, SKIN_BUSINESS);
        else localStorage.removeItem(SKIN_KEY);
    } catch {
        // storage বন্ধ থাকলে সমস্যা নেই, শুধু রিলোডে প্রথম ঝলকে সবুজ দেখাতে পারে
    }

    // ব্রাউজার/অ্যান্ড্রয়েডের স্ট্যাটাস বারের রঙ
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
// Light / Dark / System থিম (<html data-theme="light"|"dark">)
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

// origin = {x, y} (px) দিলে সেখান থেকে বৃত্তাকারে নতুন থিম ছড়িয়ে পড়ে
export function setThemePref(pref, origin) {
    try {
        if (pref === "system") localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, pref);
    } catch {
        // storage বন্ধ থাকলে শুধু এই সেশনে কাজ করবে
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

// অ্যাপ শুরুতে একবার; System মোডে OS বদলালে নিজে বদলায়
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
