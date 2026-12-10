import { Router } from "express";
import {
    register,
    checkUsername,
    resendOtp,
    verifyOtp,
    login,
    forgotPasswordSendOtp,
    forgotPasswordReset,
    changePassword,
    refresh,
    logout,
    getMe
} from "../controllers/auth.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
    authLimiter,
    otpSendLimiter,
    otpVerifyLimiter,
    usernameCheckLimiter
} from "../middlewares/rateLimit.middleware.js";
import {
    registerSchema,
    loginSchema,
    verifyOtpSchema,
    resendOtpSchema,
    forgotPasswordSendSchema,
    forgotPasswordResetSchema,
    changePasswordSchema
} from "../validators/auth.validator.js";

const router = Router();

// Register with OTP: send-otp -> verify-otp (use resend-otp if code does not arrive)
router.post(
    "/register/send-otp",
    otpSendLimiter,
    validate(registerSchema),
    register
);
router.post(
    "/register/resend-otp",
    otpSendLimiter,
    validate(resendOtpSchema),
    resendOtp
);
router.post(
    "/register/verify-otp",
    otpVerifyLimiter,
    validate(verifyOtpSchema),
    verifyOtp
);
// Check if username is available on the register form (no login required)
router.get("/username-available", usernameCheckLimiter, checkUsername);
// Alias for legacy frontend: this now only sends OTP and does not directly create an account
router.post("/register", otpSendLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
// Forgot password flow: send code -> reset with code + new password
router.post(
    "/forgot-password/send-otp",
    otpSendLimiter,
    validate(forgotPasswordSendSchema),
    forgotPasswordSendOtp
);
router.post(
    "/forgot-password/reset",
    otpVerifyLimiter,
    validate(forgotPasswordResetSchema),
    forgotPasswordReset
);
// Change password while logged in (incorrect current password attempts count toward authLimiter)
router.post(
    "/change-password",
    verifyJWT,
    authLimiter,
    validate(changePasswordSchema),
    changePassword
);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", verifyJWT, getMe);

export default router;
