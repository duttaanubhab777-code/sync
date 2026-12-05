import { connectDb } from "../../lib/db.js";
import { CardTheme } from "../../lib/models.js";
import {
    DEFAULT_CARD_THEME_ID,
    computeCatalogueEtag,
    mergeThemeCatalogue
} from "../../../shared/card-themes.js";

// GET /api/v1/themes — ভার্সনযুক্ত Sync কার্ড থিম ক্যাটালগ (ETag + 304 সাপোর্ট, কোনো সিক্রেট নেই)
export default async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "If-None-Match, Authorization");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "GET") return res.status(405).end();

    try {
        const includeDeprecated =
            String(req.query?.includeDeprecated || "false").toLowerCase() === "true";

        let overrides = [];
        try {
            await connectDb();
            overrides = await CardTheme.find().lean();
        } catch (dbErr) {
            // DB সাময়িকভাবে অপ্রাপ্য হলেও built-in থিম ক্যাটালগ দিয়ে নিরাপদে উত্তর দেবে
            console.warn("[Sync Themes API] DB read skipped, serving built-in catalogue:", dbErr?.message || dbErr);
        }

        const themes = mergeThemeCatalogue(overrides, { includeDeprecated });
        const etag = computeCatalogueEtag(themes);

        res.setHeader("ETag", etag);
        res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");

        const ifNoneMatch = String(req.headers?.["if-none-match"] || "").trim();
        if (ifNoneMatch && ifNoneMatch === etag) {
            return res.status(304).end();
        }

        return res.status(200).json({
            success: true,
            data: {
                defaultThemeId: DEFAULT_CARD_THEME_ID,
                etag,
                count: themes.length,
                themes
            }
        });
    } catch (err) {
        console.error("[Sync Themes API]", err?.message || err);
        return res.status(500).json({
            success: false,
            message: "Failed to load card themes"
        });
    }
}
