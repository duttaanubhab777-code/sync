// Tokens issued before a password change (iat in seconds) are invalidated.
// Tokens issued in the same second are considered valid (floored to seconds), so the token
// returned right after change-password is not immediately invalidated.
export const isTokenStale = (decoded, passwordChangedAt) => {
    if (!passwordChangedAt || !decoded?.iat) return false;
    const changedSec = Math.floor(new Date(passwordChangedAt).getTime() / 1000);
    return Number.isFinite(changedSec) && changedSec > decoded.iat;
};
