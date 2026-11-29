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
        meta.setAttribute(
            "content",
            enabled ? THEME_COLOR_BUSINESS : THEME_COLOR_DEFAULT
        );
    }
}
