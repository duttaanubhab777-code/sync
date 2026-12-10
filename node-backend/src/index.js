import "dotenv/config";
import http from "node:http";
import mongoose from "mongoose";
import connectDB, { migratePhoneIndex, prepareDatabase } from "./db/db.js";
import { app } from "./app.js";
import { initSocket } from "./socket/index.js";
// Register database models so prepareDatabase can build indexes
import "./models/user.model.js";
import "./models/business-request.model.js";
import "./models/business-sender.model.js";
import "./models/sender-template.model.js";
import "./models/business-delivery-log.model.js";
import "./models/conversation.model.js";
import "./models/message.model.js";
import "./models/story.model.js";
import "./models/notification.model.js";
import "./models/push-subscription.model.js";
import "./models/notice.model.js";
import "./models/pending-signup.model.js";
import "./models/app-update-state.model.js";
import "./models/commit-announcement.model.js";
import {
    migrateTtlIndexes,
    startMediaSweeper
} from "./services/cloudinaryCleanup.service.js";
import { startAppUpdateWatcher } from "./services/appUpdateNotify.service.js";
import { ensureOfficialSync } from "./services/official.service.js";
import {
    startBusinessWatch,
    startOtpRedactionSweeper
} from "./services/businessWatch.service.js";
import { sweepOrphanedUserData } from "./services/userDeletion.service.js";
import { User } from "./models/user.model.js";
import { getSuperAdminEmails } from "./utils/superAdmin.js";

const port = process.env.PORT || 8000;

// Create HTTP server from the Express app and attach Socket.IO
const server = http.createServer(app);
const io = initSocket(server);

// Store io on app so controllers can access it as well
app.set("io", io);

// Keep higher than Render's load balancer idle timeout to prevent intermittent 502s
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

// Start server.listen first so Render cold starts bind the port and answer /health immediately
server.listen(port, "0.0.0.0", () => {
    console.log(`[Sync Server] Running on http://0.0.0.0:${port}`);
});

// Establish MongoDB connection and prepare indexes in the background
(async () => {
    await connectDB();
    await migrateTtlIndexes();
    await migratePhoneIndex();
    await prepareDatabase();
    try {
        await sweepOrphanedUserData();
    } catch (err) {
        console.error("[Orphan cleanup] startup sweep failed:", err.message);
    }
    await ensureSuperAdmins();
    await ensureOfficialSync();
    startAppUpdateWatcher();
    startMediaSweeper();
    startBusinessWatch(io);
    startOtpRedactionSweeper();
})();

// Sync database roles with the SUPER_ADMIN_EMAILS list in .env:
//  - Accounts whose email is in the list are promoted to Super Admin even if they already existed
//  - Emails removed from the list lose Super Admin privileges (demoted to regular user)
//  - If the list is completely empty, no one is demoted (prevents accidentally locking out all admins)
async function ensureSuperAdmins() {
    const emails = getSuperAdminEmails();
    if (emails.length === 0) return;
    try {
        const promoted = await User.updateMany(
            {
                email: { $in: emails },
                $or: [
                    { isSuperAdmin: { $ne: true } },
                    { role: { $ne: "superAdmin" } },
                    { isBlocked: true }
                ]
            },
            { $set: { isSuperAdmin: true, role: "superAdmin", isBlocked: false } }
        );
        const demoted = await User.updateMany(
            {
                email: { $nin: emails },
                $or: [{ isSuperAdmin: true }, { role: "superAdmin" }]
            },
            { $set: { isSuperAdmin: false, role: "user" } }
        );
        if (promoted.modifiedCount || demoted.modifiedCount) {
            console.log(
                `[Admin] Super Admins synced from env (promoted: ${promoted.modifiedCount}, demoted: ${demoted.modifiedCount})`
            );
        }
    } catch (err) {
        console.error("[Admin] ensureSuperAdmins failed:", err.message);
    }
}

// Graceful shutdown when Render sends SIGTERM during a new deployment
const shutdown = signal => {
    console.log(`[${signal}] shutting down gracefully...`);

    server.close(() => {
        mongoose.connection.close().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 10_000).unref();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
