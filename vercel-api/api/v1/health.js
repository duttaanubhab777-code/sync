import { connectDb } from "../../lib/db.js";
import { parseBoolFlag } from "../../lib/message-helpers.js";

// GET /api/v1/health — checks Atlas connectivity, Vercel region, and Phase 1 feature flags (no secrets)
export default async function handler(req, res) {
    if (req.method !== "GET") return res.status(405).end();
    try {
        await connectDb();
        return res.status(200).json({
            success: true,
            service: "sync-business-api",
            dbConnected: true,
            region: process.env.VERCEL_REGION || "local",
            features: {
                perMessageBrand: parseBoolFlag(process.env.SYNC_ENABLE_PER_MESSAGE_BRAND, false),
                brandLogo: parseBoolFlag(process.env.SYNC_ENABLE_BRAND_LOGO, false),
                templateFallback: parseBoolFlag(process.env.SYNC_TEMPLATE_FALLBACK_ENABLED, false),
                platformLimits: parseBoolFlag(process.env.SYNC_PHASE2_PLATFORM_LIMITS_ENABLED, false),
                themes: parseBoolFlag(process.env.SYNC_PHASE3_THEMES_ENABLED, false),
                appLinks: parseBoolFlag(process.env.SYNC_PHASE4_APP_LINKS_ENABLED, false),
                ownSender: parseBoolFlag(process.env.SYNC_PHASE5_OWN_SENDER_ENABLED, false),
                provisioningConfigured: Boolean(String(process.env.SYNC_PROVISIONING_KEY || "").trim()),
                firstPartyConfigured: Boolean(
                    String(process.env.SYNC_FIRST_PARTY_KEY_PREFIXES || "").trim()
                )
            },
            timestamp: new Date().toISOString()
        });
    } catch (err) {
        return res.status(503).json({
            success: false,
            service: "sync-business-api",
            dbConnected: false,
            message: err?.message || "Database unavailable"
        });
    }
}
