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

// platform Admin বা Super Admin ছাড়া কেউ ঢুকতে পারবে না (group admin-ও না)
router.use(verifyJWT, verifyAdmin);

router.get("/stats", getStats);

router.get("/users", listUsers);
// শেষ ২০টা লগইন (IP ও সময় সহ): Admin ও Super Admin দুজনেই দেখতে পারবে
router.get("/login-history", listLoginHistory);
router.post("/users/:id/block", blockUserByAdmin);
router.delete("/users/:id/block", unblockUserByAdmin);
router.delete("/users/:id", deleteUserByAdmin);
// নতুন admin বানানো এবং admin বানানো/সরানো শুধু Super Admin পারবে
router.post("/admins", verifySuperAdmin, validate(createAdminSchema), createAdmin);
router.post("/users", verifySuperAdmin, validate(createAdminSchema), createUserByAdmin);
router.patch("/users/:id/role", verifySuperAdmin, setUserRole);

// Business অ্যাকাউন্ট অনুরোধ ও পরিচালনা (Admin ও Super Admin)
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

// Sync কার্ড থিম রেজিস্ট্রি (Admin + Super Admin, delete-এর আগে deprecate বাধ্যতামূলক)
router.get("/card-themes", listAdminCardThemes);
router.put("/card-themes/:id", upsertAdminCardTheme);
router.post("/card-themes/:id/deprecate", deprecateAdminCardTheme);
router.delete("/card-themes/:id", deleteAdminCardTheme);

// Email Sender OTP Studio অ্যাপ ভেরিফিকেশন কিউ (শেয়ার্ড অ্যাডমিন কিউ)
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

// Android অ্যাপের কোন ইউজার কোন ভার্সনে + আপডেট না করা ইউজারদের Sync থেকে মেসেজ (Admin ও Super Admin)
router.get("/app-versions", listAppVersions);
router.post("/app-versions/notify", notifyUsersToUpdate);

// চ্যাট wallpaper: Admin ও Super Admin দুজনেই যোগ/default/মোছা করতে পারবে
// "/wallpapers/default" অবশ্যই "/wallpapers/:id"-এর আগে থাকতে হবে
router.get("/wallpapers", adminListWallpapers);
router.post("/wallpapers", createWallpaper);
router.put("/wallpapers/default", setDefaultWallpaper);
router.patch("/wallpapers/move", moveWallpapers);
router.patch("/wallpapers/:id", renameWallpaper);
router.delete("/wallpapers/:id", deleteWallpaper);

// wallpaper ক্যাটাগরি: যোগ / নাম বদল / মোছা
router.post("/wallpaper-categories", createWallpaperCategory);
router.patch("/wallpaper-categories/:id", renameWallpaperCategory);
router.delete("/wallpaper-categories/:id", deleteWallpaperCategory);

export default router;
