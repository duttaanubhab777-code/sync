import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "../store/authSlice.js";
import { resetChatState } from "../store/chatSlice.js";
import { clearPersistedPendingQueue, disconnectSocket } from "../services/socket.js";
import { resetOutbox } from "../services/outbox.js";
import { clearAppBadge } from "../services/appBadge.js";
import { unsubscribeDevicePush } from "../components/notifications/EnableNotifications.jsx";

// Shared logout handler used by both AppLayout (desktop rail) and ProfilePage (mobile)
export default function useSignOut() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    return useCallback(async () => {
        await unsubscribeDevicePush();
        disconnectSocket();
        clearPersistedPendingQueue();
        await resetOutbox();
        clearAppBadge();
        dispatch(resetChatState());
        await dispatch(logoutUser());
        navigate("/login", { replace: true });
    }, [dispatch, navigate]);
}
