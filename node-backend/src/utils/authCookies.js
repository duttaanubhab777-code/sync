import jwt from "jsonwebtoken";

const isProd = () =>
    process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

const baseOptions = () => ({
    httpOnly: true,
    secure: isProd(),
    sameSite: "lax"
});

// Cookie expiration is derived directly from the token's exp claim
const maxAgeOf = token => {
    const exp = jwt.decode(token)?.exp;
    return exp ? Math.max(exp * 1000 - Date.now(), 0) : undefined;
};

export const setAuthCookies = (res, { accessToken, refreshToken }) => {
    res.cookie("accessToken", accessToken, {
        ...baseOptions(),
        path: "/",
        maxAge: maxAgeOf(accessToken)
    });
    // Browser will only send the refresh token on the /api/v1/auth path
    if (refreshToken) {
        res.cookie("refreshToken", refreshToken, {
            ...baseOptions(),
            path: "/api/v1/auth",
            maxAge: maxAgeOf(refreshToken)
        });
    }
};

export const clearAuthCookies = res => {
    res.clearCookie("accessToken", { ...baseOptions(), path: "/" });
    res.clearCookie("refreshToken", { ...baseOptions(), path: "/api/v1/auth" });
};
