// Android APK-র User-Agent-এ "SyncApp/1.0.<build>" থাকে (GitHub Actions বসায়)।
//  - ওয়েব/PWA/অন্য ক্লায়েন্ট      -> null  (অ্যাপ নয়, কিছু রেকর্ড হয় না)
//  - পুরনো APK ("SyncApp/1.0")      -> 0     (build নম্বর নেই, সবচেয়ে পুরনো ধরা হয়)
//  - নতুন APK ("SyncApp/1.0.32")    -> 32
export const parseAppBuild = userAgent => {
    const m = /SyncApp\/1\.0(?:\.(\d+))?(?![\d.])/.exec(String(userAgent || ""));
    if (!m) return null;
    return m[1] ? Number(m[1]) : 0;
};

// latest থেকে কত build পিছিয়ে: build অজানা (null) বা latest অজানা হলে null
export const buildsBehind = (build, latestBuild) => {
    if (build === null || build === undefined) return null;
    if (!latestBuild) return null;
    return Math.max(Number(latestBuild) - Number(build), 0);
};
