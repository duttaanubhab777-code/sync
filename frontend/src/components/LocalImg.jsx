import React from "react";
import { useLocalMedia } from "../services/nativeMedia.js";

// Like <img>/<video>: serves local saved file on phone (APK) if available, or direct URL on PWA/web (cached by service worker)
export function LocalImg({ url, kind = "image", alt = "", ...rest }) {
    const [src, , onError] = useLocalMedia(url, kind);
    if (!src) return null;
    return <img src={src} alt={alt} {...rest} onError={onError} />;
}

// Story videos: auto-save on Wi-Fi, save on play over mobile data
export function LocalVideo({ url, onPlay, ...rest }) {
    const [src, save, onError] = useLocalMedia(url, "video");
    if (!src) return null;
    return (
        <video
            src={src}
            {...rest}
            onError={onError}
            onPlay={e => {
                save();
                if (onPlay) onPlay(e);
            }}
        />
    );
}
