import { useEffect } from "react";
import { useSelector } from "react-redux";
import { setAppBadge } from "../services/appBadge.js";

// Sums unread counts across all chats and sets the app icon badge.
// No-op until the chat list loads for the first time, otherwise opening the app would prematurely clear the previous badge.
export default function useAppBadge() {
    const conversations = useSelector(state => state.chat.conversations);
    const loaded = useSelector(state => state.chat.conversationsLoaded);

    const total = conversations.reduce(
        (acc, c) => acc + Math.max(0, Number(c.unread || 0)),
        0
    );

    useEffect(() => {
        if (!loaded) return;
        setAppBadge(total);
    }, [total, loaded]);
}
