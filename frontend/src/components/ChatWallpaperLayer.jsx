import React, { useEffect, useState } from "react";
import {
    loadWallpapers,
    useWallpaper,
    wallpaperFullUrl
} from "../services/wallpaper.js";
import {
    peekCachedWallpaper,
    useCachedWallpaper
} from "../services/wallpaperCache.js";

// Synchronously check if the image is already loaded/decoded (complete = true when in HTTP cache)
const isAlreadyLoaded = src => {
    if (!src) return false;
    try {
        const img = new Image();
        img.src = src;
        return img.complete && img.naturalWidth > 0;
    } catch {
        return false;
    }
};

// Chat background wallpaper (like WhatsApp): ready on the very first frame when opening a chat.
// - No fade/delay for images saved on-device (blob) or already in browser cache
// - Subtle fade-in only for brand-new uncached images
export default function ChatWallpaperLayer() {
    const { effective, loaded, brightness } = useWallpaper();
    const url = effective ? wallpaperFullUrl(effective.url) : "";
    const src = useCachedWallpaper(url);
    const isLocal = Boolean(src) && src === peekCachedWallpaper(url);
    const [ready, setReady] = useState(() => isLocal || isAlreadyLoaded(src));

    useEffect(() => {
        if (!loaded) loadWallpapers();
    }, [loaded]);

    useEffect(() => {
        if (!src) {
            setReady(false);
            return undefined;
        }
        if (isLocal || isAlreadyLoaded(src)) {
            setReady(true);
            return undefined;
        }
        let alive = true;
        const img = new Image();
        img.onload = () => alive && setReady(true);
        img.onerror = () => alive && setReady(false);
        img.src = src;
        return () => {
            alive = false;
            img.onload = null;
            img.onerror = null;
        };
    }, [src, isLocal]);

    if (!src) return null;

    // Treated as ready during synchronous render so it appears on first paint
    const instant = ready || isLocal;

    return (
        <div
            className={`sync-wallpaper-layer ${instant ? "is-ready is-instant" : ""}`}
            style={{
                backgroundImage: `url("${src}")`,
                filter:
                    brightness < 100 ? `brightness(${brightness / 100})` : undefined
            }}
            aria-hidden="true"
        />
    );
}
