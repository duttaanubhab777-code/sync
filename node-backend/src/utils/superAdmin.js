// Super Admin list comes strictly from .env (cannot be modified via DB or any API).
// SUPER_ADMIN_EMAILS=a@gmail.com,b@gmail.com
// Legacy single SUPER_ADMIN_EMAIL is also supported; if both exist, both are included.

export const getSuperAdminEmails = () => {
    const raw = [process.env.SUPER_ADMIN_EMAILS, process.env.SUPER_ADMIN_EMAIL]
        .filter(Boolean)
        .join(",");
    return [
        ...new Set(
            raw
                .split(/[,;\s]+/)
                .map(e => e.trim().toLowerCase())
                .filter(Boolean)
        )
    ];
};

export const isSuperAdminEmail = email =>
    Boolean(email) &&
    getSuperAdminEmails().includes(String(email).trim().toLowerCase());
