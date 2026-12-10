import { Router } from "express";
import { verifyJWT, verifyAdmin, verifySuperAdmin } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validator.middleware.js";
import { createAdminSchema } from "../validators/auth.validator.js";
import { rejectBusinessSchema } from "../validators/business.validator.js";
import {
    getStats,
    listUsers,
    createAdmin,
    blockUserByAdmin,
    unblockUserByAdmin,
    setUserRole,
    deleteUserByAdmin,
    listMedia,
    removeChatMedia,
    removeStoryMedia,
    listGroups,
    deleteGroupByAdmin,
    listLoginHistory,
    broadcastFromSync,
    createUserByAdmin,
    listAppVersions,
    notifyUsersToUpdate
} from "../controllers/admin.controller.js";
import {
    listBusinessRequests,
    approveBusinessRequest,
    rejectBusinessRequest,
    suspendBusiness,
    restoreBusiness,
    listBusinessTemplates,
    approveBusinessTemplate,
    rejectBusinessTemplate,
    listAllBusinessSenders,
    setSenderFirstParty,
    listBusinessAuditLogs
} from "../controllers/businessAdmin.controller.js";
import { createNotice, listNotices, deleteNotice } from "../controllers/notice.controller.js";
import {
    listAdminAppLinks,
    approveAdminAppLink,
    rejectAdminAppLink,
    revokeAdminAppLink
} from "../controllers/appLinkAdmin.controller.js";
import {
    listAdminCardThemes,
    upsertAdminCardTheme,
    deprecateAdminCardTheme,
    deleteAdminCardTheme
} from "../controllers/cardThemeAdmin.controller.js";
import {
    adminListWallpapers,
    createWallpaper,
    renameWallpaper,
    moveWallpapers,
    setDefaultWallpaper,
    deleteWallpaper,
    createWallpaperCategory,
    renameWallpaperCategory,
    deleteWallpaperCategory
} from "../controllers/wallpaper.controller.js";

const router = Router();

// Accessible only to platform Admin or Super Admin (not group admins)
router.use(verifyJWT, verifyAdmin);

router.get("/stats", getStats);

router.get("/users", listUsers);
// Last 20 logins (with IP and timestamp): visible to both Admin and Super Admin
router.get("/login-history", listLoginHistory);
router.post("/users/:id/block", blockUserByAdmin);
router.delete("/users/:id/block", unblockUserByAdmin);
router.delete("/users/:id", deleteUserByAdmin);
// Creating new admins and promoting/removing admins is restricted to Super Admin only
router.post("/admins", verifySuperAdmin, validate(createAdminSchema), createAdmin);
router.post("/users", verifySuperAdmin, validate(createAdminSchema), createUserByAdmin);
router.patch("/users/:id/role", verifySuperAdmin, setUserRole);

// Business account requests and management (Admin and Super Admin)
router.get("/business-requests", listBusinessRequests);
router.post("/business-requests/:id/approve", approveBusinessRequest);
router.post(
    "/business-requests/:id/reject",
    validate(rejectBusinessSchema),
    rejectBusinessRequest
);
router.post("/business/:userId/suspend", suspendBusiness);
router.post("/business/:userId/restore", restoreBusiness);
router.get("/business-templates", listBusinessTemplates);
router.post("/business-templates/:id/approve", approveBusinessTemplate);
router.post("/business-templates/:id/reject", validate(rejectBusinessSchema), rejectBusinessTemplate);
router.get("/business-senders", listAllBusinessSenders);
router.patch("/business-senders/:id/first-party", verifySuperAdmin, setSenderFirstParty);

// Sync card theme registry (Admin + Super Admin, deprecation required before delete)
router.get("/card-themes", listAdminCardThemes);
router.put("/card-themes/:id", upsertAdminCardTheme);
router.post("/card-themes/:id/deprecate", deprecateAdminCardTheme);
router.delete("/card-themes/:id", deleteAdminCardTheme);

// Email Sender OTP Studio app verification queue (shared admin queue)
router.get("/app-links", listAdminAppLinks);
router.post("/app-links/:id/approve", approveAdminAppLink);
router.post("/app-links/:id/reject", rejectAdminAppLink);
router.post("/app-links/:id/revoke", revokeAdminAppLink);
router.get("/business-audit-logs", listBusinessAuditLogs);

router.get("/media", listMedia);
router.delete("/media/chat/:id", removeChatMedia);
router.delete("/media/story/:id", removeStoryMedia);

router.get("/groups", listGroups);
router.delete("/groups/:id", deleteGroupByAdmin);

router.get("/notices", listNotices);
router.post("/notices", createNotice);
router.delete("/notices/:id", deleteNotice);
router.post("/broadcast", broadcastFromSync);

// Track which Android app version each user is on + send Sync messages to outdated users (Admin and Super Admin)
router.get("/app-versions", listAppVersions);
router.post("/app-versions/notify", notifyUsersToUpdate);

// Chat wallpaper: both Admin and Super Admin can add/set default/delete
// "/wallpapers/default" must be defined before "/wallpapers/:id"
router.get("/wallpapers", adminListWallpapers);
router.post("/wallpapers", createWallpaper);
router.put("/wallpapers/default", setDefaultWallpaper);
router.patch("/wallpapers/move", moveWallpapers);
router.patch("/wallpapers/:id", renameWallpaper);
router.delete("/wallpapers/:id", deleteWallpaper);

// Wallpaper categories: add / rename / delete
router.post("/wallpaper-categories", createWallpaperCategory);
router.patch("/wallpaper-categories/:id", renameWallpaperCategory);
router.delete("/wallpaper-categories/:id", deleteWallpaperCategory);

export default router;
