import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    MessageCircle,
    Aperture,
    UserRound,
    Building2,
    BadgeCheck,
    Clock,
    ShieldCheck,
    Crown,
    Power,
    WifiOff,
    Loader2
} from "lucide-react";
import Avatar from "./Avatar.jsx";
import SyncLogo from "./SyncLogo.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import NoticePopup from "./NoticePopup.jsx";
import MoreMenu from "./MoreMenu.jsx";
import EnableNotifications from "./notifications/EnableNotifications.jsx";
import useSignOut from "../hooks/useSignOut.js";
import useAppBadge from "../hooks/useAppBadge.js";
import { forceLogout } from "../store/authSlice.js";
import { fetchConversations, resetChatState } from "../store/chatSlice.js";
import { fetchStories } from "../store/storySlice.js";
import { connectSocket, disconnectSocket } from "../services/socket.js";
import { ReactionDefs } from "./story/ReactionIcon.jsx";
import { startOutbox, resetOutbox } from "../services/outbox.js";
import { isPlatformAdmin, isApprovedBusiness } from "../App.jsx";
import { loadWallpapers } from "../services/wallpaper.js";
import { clearAppBadge } from "../services/appBadge.js";
import { useAppUpdates, isAndroidApp } from "../services/appUpdate.js";
import { takePendingPath } from "../utils/qrLink.js";
import { api } from "../services/api.js";

export default function AppLayout() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const signOut = useSignOut();
    useAppBadge(); // অ্যাপ আইকনে unread badge
    const { hasUpdate } = useAppUpdates({ autoLoad: isAndroidApp });

    const { user, isAuthenticated, serverWaking } = useSelector(
        state => state.auth
    );
    const { conversations, socketConnected, reconnecting } = useSelector(
        state => state.chat
    );
    const { storyGroups } = useSelector(state => state.story);

    const [confirmLogout, setConfirmLogout] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    // লগইন ছাড়া QR লিংক (/u/<username>) খুলেছিল, এখন লগইন হয়ে গেছে: ওই চ্যাটে পাঠানো
    useEffect(() => {
        if (!isAuthenticated) return;
        const pending = takePendingPath();
        if (pending && pending !== location.pathname) {
            navigate(pending, { replace: true });
        }
        // শুধু প্রথমবার লগইন-পরবর্তী মাউন্টে চালানো দরকার
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthenticated]);

    const isAdmin = isPlatformAdmin(user);
    const [adminPendingCount, setAdminPendingCount] = useState(0);

    useEffect(() => {
        if (!isAdmin) {
            setAdminPendingCount(0);
            return undefined;
        }
        let alive = true;
        const loadPending = () => {
            api.get("/api/v1/admin/stats")
                .then(res => {
                    const n = Number(res?.data?.data?.business?.pending || 0);
                    if (alive) setAdminPendingCount(Number.isFinite(n) ? n : 0);
                })
                .catch(() => {});
        };
        loadPending();
        const timer = setInterval(loadPending, 60000);
        const onRefresh = e => {
            if (typeof e?.detail?.pending === "number") {
                setAdminPendingCount(e.detail.pending);
            } else {
                loadPending();
            }
        };
        window.addEventListener("sync:admin-badge-refresh", onRefresh);
        window.addEventListener("focus", loadPending);
        return () => {
            alive = false;
            clearInterval(timer);
            window.removeEventListener("sync:admin-badge-refresh", onRefresh);
            window.removeEventListener("focus", loadPending);
        };
    }, [isAdmin]);
    const isSuperAdmin = Boolean(
        user?.isSuperAdmin || user?.role === "superAdmin"
    );
    const isBusiness = isApprovedBusiness(user);
    const isBusinessPending = user?.businessStatus === "pending";

    const totalUnread = conversations.reduce(
        (acc, c) => acc + Number(c.unread || 0),
        0
    );

    const hasUnseenStories = storyGroups.some(g => !g.isMine && g.hasUnseen);

    // মোবাইলে চ্যাট খোলা থাকলে নিচের নেভ লুকিয়ে composer-কে জায়গা দেওয়া হয়
    const inChat = /^\/chats\/[^/]+/.test(location.pathname);

    useEffect(() => {
        if (!isAuthenticated) return;
        dispatch(fetchConversations());
        dispatch(fetchStories());
        loadWallpapers(); // wallpaper তালিকা আনা + সব ছবি ডিভাইসে নামিয়ে রাখা
        connectSocket();
        // আগের অসমাপ্ত আপলোড (অ্যাপ বন্ধ/ক্র্যাশের আগের) আবার চালু
        startOutbox();

        return () => {
            disconnectSocket();
        };
    }, [isAuthenticated, dispatch]);

    useEffect(() => {
        const handleUnauthorized = () => {
            disconnectSocket();
            resetOutbox();
            clearAppBadge();
            dispatch(resetChatState());
            dispatch(forceLogout());
            navigate("/login", { replace: true });
        };
        window.addEventListener("sync:unauthorized", handleUnauthorized);
        return () =>
            window.removeEventListener("sync:unauthorized", handleUnauthorized);
    }, [dispatch, navigate]);

    const handleConfirmLogout = async () => {
        setLoggingOut(true);
        await signOut();
    };

    const navClass = ({ isActive }) =>
        `sync-nav-item ${isActive ? "active" : ""}`;

    return (
        <div
            className={`sync-app-shell ${inChat ? "in-chat" : ""} ${
                isBusiness ? "is-business" : ""
            }`.trim()}
        >
            <ReactionDefs />
            {serverWaking && (
                <div className="sync-top-banner waking">
                    <Loader2 size={16} className="spin" />
                    <span>Waking up the server. This may take a few seconds.</span>
                </div>
            )}
            {!serverWaking && !socketConnected && reconnecting && (
                <div className="sync-top-banner offline">
                    <WifiOff size={15} />
                    <span>Connection lost. Trying to reconnect...</span>
                </div>
            )}

            {!location.pathname.startsWith("/chats") && location.pathname !== "/stories" && (
                <header className="sync-global-topbar" aria-label="Quick actions">
                    <div className="sync-global-topbar-spacer" />
                    <div className="sync-global-topbar-actions">
                        {(isBusiness || isBusinessPending) && (
                            <button
                                type="button"
                                className={`sync-biz-shell-pill${
                                    isBusinessPending ? " is-pending" : ""
                                }`}
                                onClick={() => navigate("/business")}
                                title={
                                    isBusiness
                                        ? `${user?.businessName || "Business"} workspace`
                                        : "Business request in review"
                                }
                            >
                                {isBusiness ? (
                                    <BadgeCheck size={14} />
                                ) : (
                                    <Clock size={14} />
                                )}
                                <span>
                                    {isBusiness
                                        ? user?.businessName || "Business"
                                        : "Business · In review"}
                                </span>
                            </button>
                        )}
                        <MoreMenu
                            hasUpdate={hasUpdate}
                            onSignOut={() => setConfirmLogout(true)}
                        />
                    </div>
                </header>
            )}

            <div className="sync-main-frame">
                <aside className="sync-nav-rail">
                    <div className="sync-nav-brand">
                        <SyncLogo size="nav" glow />
                    </div>

                    <nav className="sync-nav-links" aria-label="Main">
                        {isAdmin && (
                            <NavLink
                                to="/admin"
                                className={navClass}
                                title={
                                    isSuperAdmin
                                        ? "Super Admin Dashboard"
                                        : "Admin Dashboard"
                                }
                            >
                                <div className="sync-nav-icon-wrap">
                                    {isSuperAdmin ? (
                                        <Crown size={23} />
                                    ) : (
                                        <ShieldCheck size={23} />
                                    )}
                                    {adminPendingCount > 0 ? (
                                        <span className="sync-nav-badge">
                                            {adminPendingCount > 99 ? "99+" : adminPendingCount}
                                        </span>
                                    ) : (
                                        <span className="sync-nav-dot admin-dot" />
                                    )}
                                </div>
                                <span className="sync-nav-label">
                                    {isSuperAdmin ? "Super" : "Admin"}
                                </span>
                            </NavLink>
                        )}

                        <NavLink to="/chats" className={navClass} title="Chats">
                            <div className="sync-nav-icon-wrap">
                                <MessageCircle size={23} />
                                {totalUnread > 0 && (
                                    <span className="sync-nav-badge">
                                        {totalUnread > 99 ? "99+" : totalUnread}
                                    </span>
                                )}
                            </div>
                            <span className="sync-nav-label">Chats</span>
                        </NavLink>

                        <NavLink
                            to="/stories"
                            className={navClass}
                            title="Stories"
                        >
                            <div className="sync-nav-icon-wrap">
                                <Aperture size={23} />
                                {hasUnseenStories && (
                                    <span className="sync-nav-dot" />
                                )}
                            </div>
                            <span className="sync-nav-label">Stories</span>
                        </NavLink>

                        <NavLink
                            to="/business"
                            className={navClass}
                            title={
                                isBusiness
                                    ? `${user?.businessName || "Business"} Dashboard`
                                    : "Sync for Business"
                            }
                        >
                            <div className="sync-nav-icon-wrap">
                                <Building2 size={23} />
                                {(isBusiness || isBusinessPending) && (
                                    <span className="sync-nav-dot biz-dot" />
                                )}
                            </div>
                            <span className="sync-nav-label">Business</span>
                        </NavLink>

                        <NavLink
                            to="/profile"
                            className={navClass}
                            title="Profile"
                        >
                            <div className="sync-nav-icon-wrap">
                                <UserRound size={23} />
                            </div>
                            <span className="sync-nav-label">Profile</span>
                        </NavLink>
                    </nav>

                    <div className="sync-nav-footer">
                        <EnableNotifications />
                        <button
                            type="button"
                            className="sync-nav-logout"
                            onClick={() => setConfirmLogout(true)}
                            title="Sign out"
                            aria-label="Sign out"
                        >
                            <Power size={19} />
                        </button>
                        <button
                            type="button"
                            className="sync-nav-user-btn"
                            onClick={() => navigate("/profile")}
                            title={
                                isBusiness
                                    ? `${user?.businessName || user?.fullName} (Business)`
                                    : user?.fullName || "My profile"
                            }
                            aria-label="My profile"
                        >
                            <Avatar
                                src={user?.avatar}
                                name={
                                    isBusiness
                                        ? user?.businessName || user?.fullName
                                        : user?.fullName || user?.username
                                }
                                size={38}
                                showOnline
                                online={socketConnected}
                            />
                        </button>
                    </div>
                </aside>

                <main className="sync-workspace">
                    <Outlet context={{ hasUpdate, onSignOut: () => setConfirmLogout(true) }} />
                </main>
            </div>

            {/* ৫ সেকেন্ড কাউন্টডাউন সহ গ্লোবাল Notice Popup */}
            <NoticePopup />

            {confirmLogout && (
                <ConfirmDialog
                    icon={Power}
                    title="Sign out of Sync?"
                    message="You will need to sign in again to read your chats and stories."
                    confirmLabel="Sign out"
                    busy={loggingOut}
                    onConfirm={handleConfirmLogout}
                    onCancel={() => setConfirmLogout(false)}
                />
            )}
        </div>
    );
}
