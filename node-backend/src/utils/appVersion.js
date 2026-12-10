// Android APK User-Agent contains "SyncApp/1.0.<build>" (injected by GitHub Actions).
//  - Web/PWA/other clients        -> null  (not the app, nothing recorded)
//  - Legacy APK ("SyncApp/1.0")   -> 0     (no build number, treated as oldest)
//  - New APK ("SyncApp/1.0.32")   -> 32
export const parseAppBuild = userAgent => {
    const m = /SyncApp\/1\.0(?:\.(\d+))?(?![\d.])/.exec(String(userAgent || ""));
    if (!m) return null;
    return m[1] ? Number(m[1]) : 0;
};

// Builds behind latest: returns null if current build or latest is unknown
export const buildsBehind = (build, latestBuild) => {
    if (build === null || build === undefined) return null;
    if (!latestBuild) return null;
    return Math.max(Number(latestBuild) - Number(build), 0);
};
