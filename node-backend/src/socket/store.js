// userId (String) -> count of currently connected sockets/tabs
const onlineCounts = new Map();

export const addUserConnection = userId => {
    const key = String(userId);
    const current = onlineCounts.get(key) || 0;
    const nextCount = current + 1;
    onlineCounts.set(key, nextCount);

    // Transitioned from 0 to 1, meaning the user just came online
    return { isFirstConnection: current === 0, count: nextCount };
};

export const removeUserConnection = userId => {
    const key = String(userId);
    const current = onlineCounts.get(key) || 0;

    if (current <= 1) {
        onlineCounts.delete(key);
        // All devices/tabs closed; user is now completely offline
        return { isCompletelyOffline: true, count: 0 };
    }
    const nextCount = current - 1;
    onlineCounts.set(key, nextCount);
    return { isCompletelyOffline: false, count: nextCount };
};

export const isUserOnline = userId => {
    return (onlineCounts.get(String(userId)) || 0) > 0;
};

export const getOnlineUserIds = () => {
    return Array.from(onlineCounts.keys());
};
