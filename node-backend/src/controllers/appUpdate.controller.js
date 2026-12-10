import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { checkAndNotifyAndroidUpdate } from "../services/appUpdateNotify.service.js";

// Android APK releases are hosted on GitHub Releases (built by GitHub Actions).
// The app and web fetch the latest version, "What's new", and previous version history from this endpoint.
// The browser does not call api.github.com directly (to avoid CSP issues and rate limits); the server caches it.
const REPO = (process.env.GITHUB_REPO || "duttaanubhab777-code/sync").trim();
// Cache was previously 10 minutes, so even after a new release (e.g., v1.0.10), the app kept showing the old v1.0.9 for a long time.
// Now the cache is shorter (2 minutes), and tapping "Check again" (?fresh=1) bypasses the cache to fetch directly from GitHub.
const CACHE_MS = 2 * 60 * 1000;
const FRESH_MIN_GAP_MS = 15 * 1000; // Avoid hitting GitHub rate limits if ?fresh=1 is spammed
const HISTORY_LIMIT = 15;

let cache = { at: 0, data: null };
let inflightFetch = null;

// Extract build number (42) from "Sync Android v1.0.42" or tag "android-v1.0.42"
const buildOf = release => {
    const hay = `${release.name || ""} ${release.tag_name || ""}`;
    const m = /v?1\.0\.(\d+)/.exec(hay);
    return m ? Number(m[1]) : 0;
};

// Extract lines from the "### What's new" section of the release body (excluding commit hashes)
const changesOf = body => {
    const text = String(body || "");
    const start = text.search(/###\s*What'?s new/i);
    if (start === -1) return [];
    const rest = text.slice(start).split("\n").slice(1);
    const out = [];
    for (const line of rest) {
        if (/^#{1,6}\s/.test(line)) break;
        const m = /^\s*[-*]\s+(.*)$/.exec(line);
        if (!m) continue;
        const clean = m[1].replace(/\s*\(`?[0-9a-f]{6,40}`?\)\s*$/i, "").trim();
        if (clean) out.push(clean.slice(0, 200));
    }
    return out.slice(0, 20);
};

const toClientRelease = r => {
    const build = buildOf(r);
    const apk = (r.assets || []).find(a => /\.apk$/i.test(a.name || ""));
    return {
        build,
        version: `1.0.${build}`,
        publishedAt: r.published_at || r.created_at || null,
        changes: changesOf(r.body),
        downloadUrl: apk?.browser_download_url || "",
        sizeBytes: apk?.size || 0
    };
};

const fetchFromGitHub = async () => {
    const headers = {
        Accept: "application/vnd.github+json",
        "User-Agent": "sync-app-updates"
    };
    if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }
    const res = await fetch(
        `https://api.github.com/repos/${REPO}/releases?per_page=30`,
        { headers, signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) throw new Error(`GitHub responded ${res.status}`);
    const list = await res.json();

    const releases = (Array.isArray(list) ? list : [])
        .filter(r => !r.draft && /^android-/i.test(r.tag_name || ""))
        .map(toClientRelease)
        .filter(r => r.build > 0 && r.downloadUrl)
        // Deduplicate identical builds (old android-latest and new tag) to keep only one
        .filter((r, i, arr) => arr.findIndex(x => x.build === r.build) === i)
        .sort((a, b) => b.build - a.build);

    return {
        latest: releases[0] || null,
        history: releases.slice(0, HISTORY_LIMIT),
        // Always points to the latest APK
        latestDownloadUrl: `https://github.com/${REPO}/releases/latest/download/Sync.apk`,
        releasesUrl: `https://github.com/${REPO}/releases`
    };
};

// ---------- Fallback when GitHub API fails (rate limit / timeout) ----------
// When GitHub API quota ran out (60/hr unauthenticated, easily exhausted on Render's shared IP), previously only the build number
// was retrieved, leaving "What's new" for v1.0.12 empty and showing "Improvements and bug fixes".
// Now the releases.atom feed is parsed: it does not consume API quota and provides "What's new" and dates for every release.
const API_BLOCK_MS = 5 * 60 * 1000;
let apiBlockedUntil = 0;

const decodeEntities = t =>
    String(t || "")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#0*39;|&#x27;|&apos;/gi, "'")
        .replace(/&amp;/g, "&");

// Extract "What's new" <li> items from the (escaped) HTML in the atom entry
export const changesFromHtml = html => {
    const h = decodeEntities(html);
    const sec =
        /<h[1-6][^>]*>\s*What(?:'|’|&#0*39;|&apos;)?s new\s*<\/h[1-6]>([\s\S]*?)(?=<h[1-6][\s>]|$)/i.exec(
            h
        );
    if (!sec) return [];
    const out = [];
    const re = /<li[^>]*>([\s\S]*?)<\/li>/gi;
    let m;
    while ((m = re.exec(sec[1]))) {
        const text = decodeEntities(m[1].replace(/<[^>]+>/g, ""))
            .replace(/\s+/g, " ")
            .replace(/\s*\(`?[0-9a-f]{6,40}`?\)\s*$/i, "")
            .trim();
        if (text) out.push(text.slice(0, 200));
    }
    return out.slice(0, 20);
};

export const parseReleasesAtom = xml => {
    const entries = String(xml || "").match(/<entry>[\s\S]*?<\/entry>/g) || [];
    const releases = [];
    for (const e of entries) {
        const href =
            /<link[^>]*rel="alternate"[^>]*href="([^"]+)"/.exec(e)?.[1] || "";
        const tag = decodeURIComponent(href.split("/releases/tag/")[1] || "");
        if (!/^android-/i.test(tag)) continue;
        const title = decodeEntities(/<title>([\s\S]*?)<\/title>/.exec(e)?.[1]);
        const build = buildOf({ name: title, tag_name: tag });
        if (!build) continue;
        const content =
            /<content[^>]*>([\s\S]*?)<\/content>/.exec(e)?.[1] || "";
        releases.push({
            build,
            version: `1.0.${build}`,
            publishedAt: /<updated>([^<]+)<\/updated>/.exec(e)?.[1] || null,
            changes: changesFromHtml(content),
            // Asset name in the workflow is always Sync.apk
            downloadUrl: `https://github.com/${REPO}/releases/download/${tag}/Sync.apk`,
            sizeBytes: 0
        });
    }
    return releases
        .filter((r, i, arr) => arr.findIndex(x => x.build === r.build) === i)
        .sort((a, b) => b.build - a.build);
};

const fetchFromAtom = async () => {
    const res = await fetch(`https://github.com/${REPO}/releases.atom`, {
        headers: {
            "User-Agent": "sync-app-updates",
            Accept: "application/atom+xml"
        },
        signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) throw new Error(`releases.atom responded ${res.status}`);
    const releases = parseReleasesAtom(await res.text());
    if (!releases.length)
        throw new Error("releases.atom had no android releases");
    return {
        latest: releases[0],
        history: releases.slice(0, HISTORY_LIMIT),
        latestDownloadUrl: `https://github.com/${REPO}/releases/latest/download/Sync.apk`,
        releasesUrl: `https://github.com/${REPO}/releases`
    };
};

// Last resort: extract only the build number from the github.com/<repo>/releases/latest redirect
const latestBuildFromRedirect = async () => {
    const res = await fetch(`https://github.com/${REPO}/releases/latest`, {
        redirect: "manual",
        headers: { "User-Agent": "sync-app-updates" },
        signal: AbortSignal.timeout(6000)
    });
    const loc = res.headers.get("location") || "";
    const m = /android-v1\.0\.(\d+)/i.exec(loc);
    return m ? Number(m[1]) : 0;
};

const refreshCache = async () => {
    if (inflightFetch) return inflightFetch;
    inflightFetch = (async () => {
        try {
            // 1) GitHub API (most complete info, including APK size). Fall back straight to atom if it failed recently
            if (Date.now() >= apiBlockedUntil) {
                try {
                    cache = { at: Date.now(), data: await fetchFromGitHub() };
                    return;
                } catch (err) {
                    apiBlockedUntil = Date.now() + API_BLOCK_MS;
                    console.warn(
                        "[app-updates] GitHub API failed:",
                        err.message
                    );
                }
            }
            // 2) releases.atom
            try {
                cache = { at: Date.now(), data: await fetchFromAtom() };
                return;
            } catch (err) {
                console.warn(
                    "[app-updates] atom fallback failed:",
                    err.message
                );
            }
            // 3) Build number only
            try {
                const build = await latestBuildFromRedirect();
                const known = cache.data?.latest?.build || 0;
                if (build > known) {
                    const base = cache.data || {
                        history: [],
                        latestDownloadUrl: `https://github.com/${REPO}/releases/latest/download/Sync.apk`,
                        releasesUrl: `https://github.com/${REPO}/releases`
                    };
                    const latest = {
                        build,
                        version: `1.0.${build}`,
                        publishedAt: null,
                        changes: [],
                        downloadUrl: base.latestDownloadUrl,
                        sizeBytes: 0
                    };
                    cache = {
                        at: Date.now() - CACHE_MS + 30 * 1000,
                        data: {
                            ...base,
                            latest,
                            history: [latest, ...base.history]
                        }
                    };
                    return;
                }
            } catch (err) {
                console.warn(
                    "[app-updates] redirect fallback failed:",
                    err.message
                );
            }
            if (!cache.data)
                throw new ApiError(
                    502,
                    "Could not check for updates right now"
                );
            // Keep serving stale cache and retry after 1 minute
            cache = { ...cache, at: Date.now() - CACHE_MS + 60 * 1000 };
        } finally {
            inflightFetch = null;
        }
    })();
    return inflightFetch;
};

// GET /api/v1/updates (public)
export const getAppUpdates = asyncHandler(async (req, res) => {
    const age = Date.now() - cache.at;
    const wantsFresh = req.query.fresh === "1" && age > FRESH_MIN_GAP_MS;
    const fresh = cache.data && age < CACHE_MS && !wantsFresh;
    if (!fresh) await refreshCache();
    // Prevent browsers/proxies from caching this response, otherwise new versions appear delayed
    res.set("Cache-Control", "no-store");
    res.status(200).json(new ApiResponse(200, cache.data, "success"));
});

// Latest Android release (from cache; directly from GitHub if fresh = true).
// Used by the update notification service.
export const getLatestRelease = async ({ fresh = false } = {}) => {
    const age = Date.now() - cache.at;
    if (!cache.data || age >= CACHE_MS || (fresh && age > FRESH_MIN_GAP_MS)) {
        await refreshCache();
    }
    return cache.data?.latest || null;
};

// POST /api/v1/updates/notify
// Called by GitHub Actions after publishing a new APK release (header: x-update-secret).
// The server fetches the latest release directly from GitHub instead of trusting the request body.
export const notifyAppUpdate = asyncHandler(async (req, res) => {
    const secret = String(process.env.APP_UPDATE_NOTIFY_SECRET || "").trim();
    const given = String(req.get("x-update-secret") || "").trim();
    if (!secret || given !== secret) {
        throw new ApiError(401, "Invalid update secret");
    }
    const result = await checkAndNotifyAndroidUpdate({ fresh: true });
    res.status(200).json(new ApiResponse(200, result, "success"));
});
