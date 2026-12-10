import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
    EllipsisVertical,
    Volume2,
    VolumeX,
    Download,
    Mail,
    LogOut,
    QrCode,
    Image as ImageIcon,
    Sun,
    Moon,
    Monitor
} from "lucide-react";
import { getThemePref, setThemePref } from "../utils/theme.js";
import { isSoundEnabled, setSoundEnabled } from "../services/sounds.js";
import WallpaperPicker from "./WallpaperPicker.jsx";
import QrCodeModal from "./QrCodeModal.jsx";

// Groups secondary items into a single ⋮ menu to save navbar space.
// Bottom sheet on mobile; compact popover below the button on desktop.
// Uses a Portal because the sidebar's `contain: paint` clips fixed-position layers.
export default function MoreMenu({ onSignOut, hasUpdate = false, className = "" }) {
    const navigate = useNavigate();
    const btnRef = useRef(null);
    const [open, setOpen] = useState(false);
    const [closing, setClosing] = useState(false);
    const [pos, setPos] = useState({ top: 0, right: 0 });
    const [soundOn, setSoundOn] = useState(isSoundEnabled());
    const [showWallpaper, setShowWallpaper] = useState(false);
    const [showQr, setShowQr] = useState(false);
    const [themePref, setThemePrefState] = useState(getThemePref());

    const close = useCallback(() => {
        setClosing(true);
        setTimeout(() => {
            setOpen(false);
            setClosing(false);
        }, 150);
    }, []);

    const toggle = () => {
        if (open) {
            close();
            return;
        }
        const r = btnRef.current?.getBoundingClientRect();
        if (r) {
            setPos({
                top: Math.round(r.bottom + 8),
                right: Math.max(8, Math.round(window.innerWidth - r.right))
            });
        }
        setSoundOn(isSoundEnabled());
        setOpen(true);
    };

    useEffect(() => {
        if (!open) return undefined;
        const onKey = e => e.key === "Escape" && close();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open, close]);

    const go = path => {
        close();
        setTimeout(() => navigate(path), 120);
    };

    const toggleSound = () => {
        const next = !soundOn;
        setSoundEnabled(next);
        setSoundOn(next);
    };

    const pickTheme = (pref, e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setThemePref(pref, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
        setThemePrefState(pref);
    };
    const THEMES = [
        ["light", "Light", Sun],
        ["dark", "Dark", Moon],
        ["system", "Auto", Monitor]
    ];

    return (
        <>
            <button
                ref={btnRef}
                type="button"
                className={`sync-more-btn ${open ? "is-open" : ""} ${className}`}
                onClick={toggle}
                aria-label="More options"
                aria-haspopup="menu"
                aria-expanded={open}
                title="More"
            >
                <EllipsisVertical size={20} />
                {hasUpdate && <span className="sync-update-dot" />}
            </button>

            {open &&
                createPortal(
                    <div className={`sync-more-layer ${closing ? "is-closing" : ""}`}>
                        <div className="sync-more-scrim" onClick={close} />
                        <div
                            className="sync-more-panel"
                            role="menu"
                            style={{ "--mm-top": `${pos.top}px`, "--mm-right": `${pos.right}px` }}
                        >
                            <span className="sync-more-grab" aria-hidden="true" />

                            <div
                                className="sync-theme-seg"
                                role="radiogroup"
                                aria-label="Theme"
                                style={{ "--i": THEMES.findIndex(t => t[0] === themePref) }}
                            >
                                {THEMES.map(([key, label, Icon]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        role="radio"
                                        aria-checked={themePref === key}
                                        className={themePref === key ? "is-on" : ""}
                                        onClick={e => pickTheme(key, e)}
                                    >
                                        <Icon size={15} />
                                        {label}
                                    </button>
                                ))}
                            </div>

                            <button type="button" role="menuitem" className="sync-more-item" onClick={toggleSound}>
                                <span className="sync-more-ico">
                                    {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
                                </span>
                                <span className="sync-more-text">Message sounds</span>
                                <span className={`sync-more-switch ${soundOn ? "on" : ""}`} aria-hidden="true">
                                    <i />
                                </span>
                            </button>

                            <button
                                type="button"
                                role="menuitem"
                                className="sync-more-item"
                                onClick={() => {
                                    close();
                                    setTimeout(() => setShowQr(true), 120);
                                }}
                            >
                                <span className="sync-more-ico">
                                    <QrCode size={18} />
                                </span>
                                <span className="sync-more-text">QR code &amp; scan</span>
                            </button>

                            <button
                                type="button"
                                role="menuitem"
                                className="sync-more-item"
                                onClick={() => {
                                    close();
                                    setTimeout(() => setShowWallpaper(true), 120);
                                }}
                            >
                                <span className="sync-more-ico">
                                    <ImageIcon size={18} />
                                </span>
                                <span className="sync-more-text">Chat wallpaper</span>
                            </button>

                            <button type="button" role="menuitem" className="sync-more-item" onClick={() => go("/updates")}>
                                <span className="sync-more-ico">
                                    <Download size={18} />
                                    {hasUpdate && <span className="sync-update-dot" />}
                                </span>
                                <span className="sync-more-text">App updates</span>
                                {hasUpdate && <span className="sync-more-tag">New</span>}
                            </button>

                            <button type="button" role="menuitem" className="sync-more-item" onClick={() => go("/contact")}>
                                <span className="sync-more-ico">
                                    <Mail size={18} />
                                </span>
                                <span className="sync-more-text">Contact Sync</span>
                            </button>

                            <span className="sync-more-sep" aria-hidden="true" />

                            <button
                                type="button"
                                role="menuitem"
                                className="sync-more-item is-danger"
                                onClick={() => {
                                    close();
                                    setTimeout(() => onSignOut?.(), 120);
                                }}
                            >
                                <span className="sync-more-ico">
                                    <LogOut size={18} />
                                </span>
                                <span className="sync-more-text">Sign out</span>
                            </button>
                        </div>
                    </div>,
                    document.body
                )}

            {showWallpaper && <WallpaperPicker onClose={() => setShowWallpaper(false)} />}
            {showQr && <QrCodeModal onClose={() => setShowQr(false)} />}
        </>
    );
}
