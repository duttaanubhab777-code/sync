import { authenticateSender, httpError, sendApiError } from "../../lib/auth.js";
import { enforceCheckLimits } from "../../lib/limits.js";
import { findSyncRecipient } from "../../lib/deliver.js";

// POST /api/v1/check-recipient
// Allows Business backends to check if a user is on Sync (to display "Send via Sync" option on their website)
// For security, returns only { available: true | false } — never name, photo, or ID.
export default async function handler(req, res) {
    try {
        if (req.method !== "POST") return res.status(405).end();

        const sender = await authenticateSender(req);
        await enforceCheckLimits(sender);

        let rawBody = req.body;
        if (typeof rawBody === "string") {
            try { rawBody = JSON.parse(rawBody); } catch { rawBody = {}; }
        }
        const body = rawBody && typeof rawBody === "object" ? rawBody : {};
        const target = body.to && typeof body.to === "object" ? body.to : body;
        const email = target.email ? String(target.email).trim() : "";
        const phone = target.phone ? String(target.phone).trim() : "";
        const username = target.username ? String(target.username).trim() : "";

        if (!email && !phone && !username) {
            throw httpError(400, "Provide email, phone, or username to check");
        }

        const recipient = await findSyncRecipient({ email, phone, username });
        const blocked = recipient?.blockedUser?.some(
            id => String(id) === String(sender.identityUser?._id)
        );
        const available = Boolean(recipient && !recipient.isBlocked && !blocked);

        return res.status(200).json({
            success: true,
            data: { available }
        });
    } catch (err) {
        return sendApiError(res, err);
    }
}
