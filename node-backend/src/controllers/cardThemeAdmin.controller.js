import { CardTheme } from "../models/card-theme.model.js";
import { BusinessAuditLog } from "../models/business-audit-log.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    DEFAULT_CARD_THEME_ID,
    computeCatalogueEtag,
    mergeThemeCatalogue,
    sanitizeThemeId,
    validateThemeTokens
} from "../../../shared/card-themes.js";

// GET /api/v1/admin/card-themes — list all themes (active + deprecated)
export const listAdminCardThemes = asyncHandler(async (req, res) => {
    const overrides = await CardTheme.find().lean();
    const themes = mergeThemeCatalogue(overrides, { includeDeprecated: true });
    const etag = computeCatalogueEtag(themes);
    res.status(200).json(
        new ApiResponse(200, {
            defaultThemeId: DEFAULT_CARD_THEME_ID,
            etag,
            count: themes.length,
            themes
        })
    );
});

// PUT /api/v1/admin/card-themes/:id — create or update a theme (auto-increments version + audit log)
export const upsertAdminCardTheme = asyncHandler(async (req, res) => {
    const id = sanitizeThemeId(req.params.id);
    if (!id) throw new ApiError(400, "Invalid theme id");

    const { errors, clean } = validateThemeTokens({ ...req.body, id });
    if (errors.length) {
        throw new ApiError(400, errors.join("; "));
    }

    const existing = await CardTheme.findOne({ id });
    const before = existing
        ? { version: existing.version, status: existing.status, accentColor: existing.accentColor }
        : null;

    const nextVersion = existing ? (existing.version || 1) + 1 : 1;
    const doc = await CardTheme.findOneAndUpdate(
        { id },
        {
            $set: {
                ...clean,
                version: nextVersion,
                status: "active",
                deprecatedAt: null,
                deletedAt: null,
                updatedBy: req.user._id
            }
        },
        { upsert: true, new: true }
    );

    await BusinessAuditLog.create({
        actor: req.user._id,
        targetType: "template",
        targetId: doc._id,
        action: existing ? "update_card_theme" : "create_card_theme",
        before,
        after: { version: doc.version, status: doc.status, accentColor: doc.accentColor },
        note: `theme:${id}`
    });

    res.status(200).json(new ApiResponse(200, { theme: doc }, "Card theme saved"));
});

// POST /api/v1/admin/card-themes/:id/deprecate — mark as deprecated before deleting
export const deprecateAdminCardTheme = asyncHandler(async (req, res) => {
    const id = sanitizeThemeId(req.params.id);
    if (!id) throw new ApiError(400, "Invalid theme id");
    if (id === DEFAULT_CARD_THEME_ID) {
        throw new ApiError(400, `Default theme '${DEFAULT_CARD_THEME_ID}' cannot be deprecated`);
    }

    const overrides = await CardTheme.find().lean();
    const merged = mergeThemeCatalogue(overrides, { includeDeprecated: true });
    const current = merged.find(t => t.id === id);
    if (!current) throw new ApiError(404, "Card theme not found");

    const doc = await CardTheme.findOneAndUpdate(
        { id },
        {
            $set: {
                label: current.label,
                tag: current.tag || "",
                desc: current.desc || "",
                accentColor: current.accentColor,
                icon: current.icon,
                layoutVariant: current.layoutVariant,
                version: (current.version || 1) + 1,
                status: "deprecated",
                deprecatedAt: new Date(),
                updatedBy: req.user._id
            }
        },
        { upsert: true, new: true }
    );

    await BusinessAuditLog.create({
        actor: req.user._id,
        targetType: "template",
        targetId: doc._id,
        action: "deprecate_card_theme",
        before: { status: current.status, version: current.version },
        after: { status: "deprecated", version: doc.version },
        note: `theme:${id}`
    });

    res.status(200).json(new ApiResponse(200, { theme: doc }, "Card theme deprecated"));
});

// DELETE /api/v1/admin/card-themes/:id — only deprecated themes can be deleted (direct deletion of active themes is blocked)
export const deleteAdminCardTheme = asyncHandler(async (req, res) => {
    const id = sanitizeThemeId(req.params.id);
    if (!id) throw new ApiError(400, "Invalid theme id");
    if (id === DEFAULT_CARD_THEME_ID) {
        throw new ApiError(400, `Default theme '${DEFAULT_CARD_THEME_ID}' cannot be deleted`);
    }

    const existing = await CardTheme.findOne({ id });
    if (!existing || existing.status !== "deprecated") {
        throw new ApiError(
            409,
            "Theme must be deprecated before it can be deleted. Call /deprecate first."
        );
    }

    existing.status = "deleted";
    existing.deletedAt = new Date();
    existing.updatedBy = req.user._id;
    await existing.save();

    await BusinessAuditLog.create({
        actor: req.user._id,
        targetType: "template",
        targetId: existing._id,
        action: "delete_card_theme",
        before: { status: "deprecated", version: existing.version },
        after: { status: "deleted", version: existing.version },
        note: `theme:${id}`
    });

    res.status(200).json(
        new ApiResponse(200, { id, status: "deleted" }, "Card theme deleted (existing pinned messages remain intact)")
    );
});
