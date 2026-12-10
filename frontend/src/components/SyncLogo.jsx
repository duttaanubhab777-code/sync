import React from "react";

// size: mini | bar | nav | auth | splash | hero | stage | cover
// glow: soft ambient glow behind the logo (no box/background)
// spin: rotates the logo on the loading splash
export default function SyncLogo({
    size = "auth",
    glow = false,
    spin = false,
    className = ""
}) {
    const classes = [
        "sync-brand-mark",
        `sync-brand-mark--${size}`,
        glow ? "has-glow" : "",
        spin ? "is-spinning" : "",
        className
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <span className={classes} role="img" aria-label="Sync">
            <img
                src="/logo-mark.webp"
                alt=""
                width="128"
                height="128"
                draggable="false"
                decoding="async"
            />
        </span>
    );
}
