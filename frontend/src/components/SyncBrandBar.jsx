import React from "react";
import SyncLogo from "./SyncLogo.jsx";

// Logo + gradient "Sync" wordmark (used in mobile chat/story headers)
export default function SyncBrandBar({ className = "" }) {
    return (
        <div className={`sync-brandbar ${className}`.trim()}>
            <SyncLogo size="bar" />
            <span className="sync-brandbar-name">Sync</span>
        </div>
    );
}
