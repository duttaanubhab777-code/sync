import { z } from "zod";
import { normalizeBusinessName } from "../utils/businessName.js";

export const normalizePhone = value => {
    let v = value.replace(/[\s\-()]/g, "");
    if (v.startsWith("+91")) v = v.slice(3);
    else if (v.startsWith("91") && v.length === 12) v = v.slice(2);
    else if (v.startsWith("0") && v.length === 11) v = v.slice(1);
    return v;
};

const INDIAN_PHONE_RE = /^[6-9]\d{9}$/;

const baseUserFields = {
    username: z
        .string()
        .trim()
        .toLowerCase()
        .min(3, "Username must be at least 3 characters")
        .max(20, "Username must be at most 20 characters")
        .regex(
            /^[a-z][a-z0-9_]*$/,
            "Username must start with a letter and use only letters, numbers, underscore"
        ),

    fullName: z
        .string()
        .trim()
        .min(3, "Full name must be at least 3 characters")
        .max(50, "Full name must be at most 50 characters"),

    email: z.string().trim().toLowerCase().email("Enter a valid email address"),

    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(64, "Password must be at most 64 characters")
};

export const registerSchema = z
    .object({
        ...baseUserFields,
        accountType: z.enum(["user", "business"]).default("user"),
        businessName: z
            .string()
            .optional()
            .transform(v => (v ? normalizeBusinessName(v) : "")),
        phoneNumber: z
            .string()
            .trim()
            .optional()
            .transform(v => (v ? normalizePhone(v) : undefined)),
        avatar: z.string().url("Avatar must be a valid URL").optional()
    })
    .superRefine((v, ctx) => {
        if (v.accountType === "business") {
            if (!v.businessName || v.businessName.length < 2) {
                ctx.addIssue({
                    code: "custom",
                    path: ["businessName"],
                    message: "Business name must be at least 2 characters"
                });
            } else if (v.businessName.length > 60) {
                ctx.addIssue({
                    code: "custom",
                    path: ["businessName"],
                    message: "Business name must be at most 60 characters"
                });
            }
            // Phone is optional for Business accounts; validate format only if provided
            if (v.phoneNumber && !INDIAN_PHONE_RE.test(v.phoneNumber)) {
                ctx.addIssue({
                    code: "custom",
                    path: ["phoneNumber"],
                    message: "Enter a valid 10-digit Indian mobile number"
                });
            }
        } else if (!v.phoneNumber || !INDIAN_PHONE_RE.test(v.phoneNumber)) {
            ctx.addIssue({
                code: "custom",
                path: ["phoneNumber"],
                message: "Enter a valid 10-digit Indian mobile number"
            });
        }
    });

// Phone is required when Super Admin creates a new Admin or regular User; avatar is not required
export const createAdminSchema = z.object({
    ...baseUserFields,
    phoneNumber: z
        .string()
        .trim()
        .transform(normalizePhone)
        .refine(
            v => INDIAN_PHONE_RE.test(v),
            "Enter a valid 10-digit Indian mobile number"
        )
});

export const loginSchema = z.object({
    identifier: z
        .string()
        .trim()
        .min(1, "Username, email or phone number is required")
        .transform(v => {
            if (v.includes("@")) return v.toLowerCase();
            if (/^\+?[\d\s\-()]+$/.test(v)) return normalizePhone(v);
            return v.toLowerCase();
        }),

    password: z.string().min(1, "Password is required")
});

// ---------- Register with OTP ----------
const emailField = z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address");

// POST /api/v1/auth/register/verify-otp
export const verifyOtpSchema = z.object({
    email: emailField,
    otp: z
        .string()
        .trim()
        .regex(/^\d{6}$/, "Enter the 6-digit code")
});

// POST /api/v1/auth/register/resend-otp
export const resendOtpSchema = z.object({ email: emailField });

// ---------- Forgot / Change Password ----------
const newPasswordField = z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(64, "Password must be at most 64 characters");

// POST /api/v1/auth/forgot-password/send-otp
export const forgotPasswordSendSchema = z.object({ email: emailField });

// POST /api/v1/auth/forgot-password/reset
export const forgotPasswordResetSchema = z.object({
    email: emailField,
    otp: z
        .string()
        .trim()
        .regex(/^\d{6}$/, "Enter the 6-digit code"),
    newPassword: newPasswordField
});

// POST /api/v1/auth/change-password   (while logged in)
export const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, "Current password is required"),
        newPassword: newPasswordField
    })
    .refine(v => v.currentPassword !== v.newPassword, {
        message: "New password must be different from the current one",
        path: ["newPassword"]
    });
