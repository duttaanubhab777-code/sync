import { connectDb } from "../../lib/db.js";

// GET /api/v1/health — Atlas সংযোগ ও Vercel রিজিয়ন যাচাই
export default async function handler(req, res) {
    if (req.method !== "GET") return res.status(405).end();
    try {
        await connectDb();
        return res.status(200).json({
            success: true,
            service: "sync-business-api",
            dbConnected: true,
            region: process.env.VERCEL_REGION || "local",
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
