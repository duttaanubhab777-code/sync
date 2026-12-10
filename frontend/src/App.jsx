import React, { useEffect } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Loader2 } from "lucide-react";
import SyncLogo from "./components/SyncLogo.jsx";
import { initializeApp } from "./store/authSlice.js";
import AppLayout from "./components/AppLayout.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import StoriesPage from "./pages/StoriesPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import BusinessPage from "./pages/BusinessPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import ContactPage from "./pages/ContactPage.jsx";
import UpdatesPage from "./pages/UpdatesPage.jsx";
import UserLinkPage from "./pages/UserLinkPage.jsx";
import { rememberPendingPath } from "./utils/qrLink.js";
import UpdatePopup from "./components/UpdatePopup.jsx";
import { createBackHandler } from "./services/backNavigation.js";
import { applyBusinessSkin, isBusinessAccount } from "./utils/theme.js";

export const isPlatformAdmin = user =>
    Boolean(
        user &&
            (user.isSuperAdmin ||
                user.role === "superAdmin" ||
                user.role === "admin")
    );

export const isApprovedBusiness = user =>
    Boolean(
        user &&
            user.accountType === "business" &&
            user.businessStatus === "approved"
    );

function ProtectedRoute({ children }) {
    const { isAuthenticated, initializing, serverWaking } = useSelector(
        state => state.auth
    );
    const location = useLocation();

    if (initializing) {
        return (
            <div className="sync-splash-screen">
                <SyncLogo size="splash" />
                <h2>Sync</h2>
                <div className="sync-splash-status">
                    <Loader2 size={18} className="spin" />
                    <span>
                        {serverWaking
                            ? "Waking up the server. Please wait..."
                            : "Loading your workspace..."}
                    </span>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        // If a QR/profile link (/u/<username>) was opened while logged out, redirect back to that chat after login
        if (location.pathname.startsWith("/u/")) {
            rememberPendingPath(location.pathname);
        }
        return <Navigate to="/login" replace />;
    }

    return children;
}

function AdminRoute({ children }) {
    const user = useSelector(state => state.auth.user);
    if (!isPlatformAdmin(user)) {
        return <Navigate to="/chats" replace />;
    }
    return children;
}

function HomeRedirect() {
    const user = useSelector(state => state.auth.user);
    return (
        <Navigate to={isPlatformAdmin(user) ? "/admin" : "/chats"} replace />
    );
}

export default function App() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const user = useSelector(state => state.auth.user);
    const initializing = useSelector(state => state.auth.initializing);
    const isBusinessUser = isBusinessAccount(user);

    useEffect(() => {
        dispatch(initializeApp());
    }, [dispatch]);

    // Business accounts get the yellow theme across the app; everyone else keeps the standard UI.
    // Don't decide while initializing to avoid a theme flicker on reload —
    // keep the theme applied by index.html's script until then.
    useEffect(() => {
        if (initializing) return;
        applyBusinessSkin(isBusinessUser);
    }, [initializing, isBusinessUser]);

    // Android APK Back button: MainActivity invokes this function.
    // Closes an open popup if any, otherwise navigates back; returns false on the home screen (so the APK minimizes the app)
    useEffect(() => {
        const handler = createBackHandler(navigate);
        window.__syncHandleBack = handler;
        return () => {
            if (window.__syncHandleBack === handler) {
                delete window.__syncHandleBack;
            }
        };
    }, [navigate]);

    return (
        <>
        <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/contact" element={<ContactPage />} />

            <Route
                path="/"
                element={
                    <ProtectedRoute>
                        <AppLayout />
                    </ProtectedRoute>
                }
            >
                <Route index element={<HomeRedirect />} />
                <Route path="chats" element={<ChatPage />} />
                <Route path="chats/:chatId" element={<ChatPage />} />
                <Route path="u/:username" element={<UserLinkPage />} />
                <Route path="stories" element={<StoriesPage />} />
                <Route path="business" element={<BusinessPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="updates" element={<UpdatesPage />} />
                <Route
                    path="admin"
                    element={
                        <AdminRoute>
                            <AdminPage />
                        </AdminRoute>
                    }
                />
            </Route>

            <Route path="*" element={<HomeRedirect />} />
        </Routes>
        {/* Update popup with 5-second countdown when a new Android app version is available */}
        <UpdatePopup />
        </>
    );
}
