import { z } from "zod";
import { normalizeBusinessName } from "../utils/businessName.js";

// POST /api/v1/business/request
export const businessRequestSchema = z.object({
    businessName: z
        .string()
        .transform(normalizeBusinessName)
        .refine(
            v => v.length >= 2 && v.length <= 60,
            "Business name must be 2–60 characters"
        ),
    website: z
        .string()
        .trim()
        .max(200, "Website URL must be at most 200 characters")
        .optional()
        .default(""),
    description: z
        .string()
        .trim()
        .max(500, "Description must be at most 500 characters")
        .optional()
        .default("")
});

// POST /api/v1/admin/business-requests/:id/reject
export const rejectBusinessSchema = z.object({
    note: z
        .string()
        .trim()
        .max(300, "Rejection reason must be at most 300 characters")
        .optional()
        .default("")
});

// POST /api/v1/business/senders
export const createSenderSchema = z.object({
    name: z
        .string()
        .transform(normalizeBusinessName)
        .refine(
            v => v.length >= 2 && v.length <= 40,
            "Sender name must be 2–40 characters"
        ),
    domain: z
        .string()
        .trim()
        .max(120, "Domain must be at most 120 characters")
        .optional()
        .default(""),
    avatar: z.string().url("Logo must be a valid URL").optional(),
    emailFallback: z.boolean().optional().default(false)
});

// PATCH /api/v1/business/senders/:id
export const updateSenderSchema = z.object({
    name: z
        .string()
        .transform(normalizeBusinessName)
        .refine(
            v => v.length >= 2 && v.length <= 40,
            "Sender name must be 2–40 characters"
        )
        .optional(),
    domain: z
        .string()
        .trim()
        .max(120, "Domain must be at most 120 characters")
        .optional(),
    avatar: z.string().url("Logo must be a valid URL").optional(),
    emailFallback: z.boolean().optional(),
    status: z.enum(["active", "suspended"]).optional()
});
