import { timingSafeEqual } from "node:crypto";
import { connectDb } from "../../lib/db.js";
import { waitUntil } from "@vercel/functions";
import { AppLink, BusinessSender, RateCounter } from "../../lib/models.js";
import { notifySyncAdmins } from "../../lib/deliver.js";
import { parseBoolFlag, sanitizeSafeHttpsUrl } from "../../lib/message-helpers.js";
import {
    checkAppNameAllowed,
    detectIdentityChange,
    generateDomainVerifyToken,
    getDefaultVerificationState,
    normalizeDomain,
    verifyDomainDnsTxt,
    verifyDomainWellKnown
} from "../../../shared/app-verification.js";

// Validate dedicated, scoped, rate-limited Provisioning Key (never from browser or regular business keys)
const verifyProvisioningKey = req => {
    if (req.headers?.origin) {
        return { ok: false, status: 403, message: "Provisioning API must be called from a backend server" };
    }
    const expected = String(process.env.SYNC_PROVISIONING_KEY || "").trim();
    if (!expected || expected.length < 16) {
        return { ok: false, status: 503, message: "SYNC_PROVISIONING_KEY is not configured" };
    }
    const given = String(req.headers?.authorization || "").replace(/^Bearer\s+/i, "").trim();
    const a = Buffer.from(expected);
    const b = Buffer.from(given);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return { ok: false, status: 401, message: "Unauthorized provisioning key" };
    }
    return { ok: true };
};

const hitProvisioningRateLimit = async () => {
    const bucket = Math.floor(Date.now() / 60_000);
    const key = `prov:min:${bucket}`;
    const expiresAt = new Date((bucket + 2) * 60_000);
    let doc;
    try {
        doc = await RateCounter.findOneAndUpdate(
            { key },
            { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
            { upsert: true, new: true }
        );
    } catch (e) {
        if (e?.code !== 11000) throw e;
        doc = await RateCounter.findOneAndUpdate({ key }, { $inc: { count: 1 } }, { new: true });
    }
    return (doc?.count || 1) <= 60;
};

const serializeLink = doc => ({
    id: String(doc._id),
    esAppId: doc.esAppId,
    name: doc.name,
    domain: doc.domain,
    logoUrl: doc.logoUrl || "",
    websiteUrl: doc.websiteUrl || "",
    syncDeliveryEnabled: Boolean(doc.syncDeliveryEnabled),
    verification: doc.verification,
    domainVerified: Boolean(doc.domainVerified),
    domainVerifiedAt: doc.domainVerifiedAt || null,
    domainVerifyMethod: doc.domainVerifyMethod || "none",
    domainVerifyToken: doc.domainVerifyToken || "",
    wellKnownUrl: doc.domain ? `https://${doc.domain}/.well-known/sync-verify.txt` : "",
    nameConflict: Boolean(doc.nameConflictWithSender),
    reviewNote: doc.reviewNote || "",
    reviewedAt: doc.reviewedAt || null
});

// GET /api/v1/app-links?esAppId=...  |  POST /api/v1/app-links { action: "upsert" | "request_verification" | "verify_domain", ... }
export default async function handler(req, res) {
    try {
        if (!parseBoolFlag(process.env.SYNC_PHASE4_APP_LINKS_ENABLED, false)) {
            return res.status(503).json({
                success: false,
                message: "App link & verification API is disabled (SYNC_PHASE4_APP_LINKS_ENABLED=false)"
            });
        }

        const auth = verifyProvisioningKey(req);
        if (!auth.ok) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }

        await connectDb();
        if (!(await hitProvisioningRateLimit())) {
            res.setHeader("Retry-After", "60");
            return res.status(429).json({ success: false, message: "Provisioning rate limit exceeded" });
        }

        if (req.method === "GET") {
            const esAppId = String(req.query?.esAppId || "").trim().slice(0, 64);
            if (!esAppId) {
                return res.status(400).json({ success: false, message: "esAppId query parameter is required" });
            }
            const doc = await AppLink.findOne({ esAppId }).lean();
            if (!doc) {
                return res.status(200).json({
                    success: true,
                    data: {
                        linked: false,
                        esAppId,
                        verification: getDefaultVerificationState(),
                        domainVerified: false
                    }
                });
            }
            return res.status(200).json({
                success: true,
                data: { linked: true, ...serializeLink(doc) }
            });
        }

        if (req.method !== "POST") return res.status(405).end();

        let body = req.body;
        if (typeof body === "string") {
            try { body = JSON.parse(body); } catch { body = {}; }
        }
        body = body && typeof body === "object" ? body : {};

        const action = String(body.action || "upsert").trim().toLowerCase();
        const esAppId = String(body.esAppId || "").trim().slice(0, 64);
        if (!esAppId) {
            return res.status(400).json({ success: false, message: "esAppId is required" });
        }

        // ---- ACTION: REVOKE ON APP DELETE (chat history remains read-only) ----
        if (action === "revoke_on_delete") {
            const link = await AppLink.findOne({ esAppId });
            if (!link) {
                return res.status(200).json({ success: true, data: { revoked: false, found: false } });
            }
            link.verification = "revoked";
            link.reviewNote = "Revoked because source app was deleted in Email Sender";
            await link.save();
            if (link.linkedSender) {
                await BusinessSender.updateOne(
                    { _id: link.linkedSender },
                    { $set: { status: "revoked" } }
                ).catch(() => {});
            }
            return res.status(200).json({
                success: true,
                data: { revoked: true, esAppId, linkedSenderRevoked: Boolean(link.linkedSender) }
            });
        }

        // ---- ACTION: VERIFY DOMAIN (.well-known or dns_txt) ----
        if (action === "verify_domain") {
            const link = await AppLink.findOne({ esAppId });
            if (!link) {
                return res.status(404).json({ success: false, message: "App link not found. Request verification first." });
            }
            if (!link.domainVerifyToken) {
                link.domainVerifyToken = generateDomainVerifyToken();
                await link.save();
            }
            const method = String(body.method || "well_known").toLowerCase();
            const result =
                method === "dns_txt"
                    ? await verifyDomainDnsTxt({ domain: link.domain, expectedToken: link.domainVerifyToken })
                    : await verifyDomainWellKnown({ domain: link.domain, expectedToken: link.domainVerifyToken });

            if (result.verified) {
                link.domainVerified = true;
                link.domainVerifiedAt = new Date();
                link.domainVerifyMethod = result.method;
                await link.save();
                const bg = notifySyncAdmins({
                    title: "Domain Verified — Ready to Approve",
                    body: `${link.name} verified ${link.domain}. Review in Admin → Business → OTP Apps.`
                });
                try { waitUntil(bg); } catch {}
            }

            return res.status(200).json({
                success: true,
                data: {
                    ...serializeLink(link),
                    checkResult: result
                }
            });
        }

        // ---- ACTION: UPSERT / REQUEST_VERIFICATION ----
        const nameCheck = checkAppNameAllowed(body.name);
        if (!nameCheck.allowed) {
            return res.status(400).json({ success: false, message: nameCheck.reason });
        }
        const domain = normalizeDomain(body.domain);
        if (!domain) {
            return res.status(400).json({ success: false, message: "A valid domain is required" });
        }
        const esOwnerId = String(body.esOwnerId || "").trim().slice(0, 64);
        if (!esOwnerId) {
            return res.status(400).json({ success: false, message: "esOwnerId is required" });
        }

        const logoUrl = sanitizeSafeHttpsUrl(body.logoUrl || "");
        const websiteUrl = sanitizeSafeHttpsUrl(body.websiteUrl || "");
        const esOwnerEmail = String(body.esOwnerEmail || "").trim().toLowerCase().slice(0, 160);

        // Flag conflict if another BusinessSender already exists with the same name (never auto-merge)
        const sameNameSender = await BusinessSender.findOne({
            name: new RegExp(`^${nameCheck.clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
            status: { $ne: "revoked" }
        })
            .select("_id")
            .lean();

        let existing = await AppLink.findOne({ esAppId });

        if (!existing) {
            const initialVerification =
                action === "request_verification" ? "pending" : getDefaultVerificationState();
            existing = await AppLink.create({
                esAppId,
                esOwnerId,
                esOwnerEmail,
                name: nameCheck.clean,
                domain,
                logoUrl,
                websiteUrl,
                syncDeliveryEnabled: Boolean(body.syncDeliveryEnabled),
                verification: initialVerification,
                domainVerifyToken: generateDomainVerifyToken(),
                domainVerified: false,
                nameConflictWithSender: sameNameSender?._id || null,
                requestedAt: action === "request_verification" ? new Date() : null
            });
            if (action === "request_verification") {
                const bg = notifySyncAdmins({
                    title: "New OTP App Verification Request",
                    body: `${nameCheck.clean} (${domain}) requested Sync verification.`
                });
                try { waitUntil(bg); } catch {}
            }
            return res.status(201).json({
                success: true,
                data: { linked: true, created: true, ...serializeLink(existing) }
            });
        }

        // Identity change check: changing name/logo/domain after approval reverts to pending (re-review)!
        const diff = detectIdentityChange(existing, { name: nameCheck.clean, domain, logoUrl });
        existing.name = nameCheck.clean;
        existing.domain = domain;
        existing.logoUrl = logoUrl;
        existing.websiteUrl = websiteUrl;
        if (esOwnerEmail) existing.esOwnerEmail = esOwnerEmail;
        if (body.syncDeliveryEnabled !== undefined) {
            existing.syncDeliveryEnabled = Boolean(body.syncDeliveryEnabled);
        }
        if (!existing.domainVerifyToken) {
            existing.domainVerifyToken = generateDomainVerifyToken();
        }
        if (sameNameSender && String(existing.linkedSender || "") !== String(sameNameSender._id)) {
            existing.nameConflictWithSender = sameNameSender._id;
        }
        if (diff.domainChanged) {
            existing.domainVerified = false;
            existing.domainVerifiedAt = null;
            existing.domainVerifyMethod = "none";
            existing.domainVerifyToken = generateDomainVerifyToken();
        }
        const wasPending = existing.verification === "pending";
        let newlyRequested = false;
        let reReviewTriggered = false;

        if (diff.changed && existing.verification === "approved") {
            existing.verification = "pending";
            existing.reviewNote = `Re-review triggered due to change in: ${diff.fields.join(", ")}`;
            existing.requestedAt = new Date();
            reReviewTriggered = true;
        } else if (
            action === "request_verification" &&
            ["auto_approved", "rejected"].includes(existing.verification)
        ) {
            // Do not re-send request/notification if already pending or approved
            existing.verification = "pending";
            existing.requestedAt = new Date();
            newlyRequested = true;
        }

        await existing.save();

        if (reReviewTriggered || (newlyRequested && !wasPending)) {
            const bg = notifySyncAdmins({
                title: reReviewTriggered ? "OTP App Re-Review Required" : "New OTP App Verification Request",
                body: `${existing.name} (${existing.domain}) is waiting in Admin → Business → OTP Apps.`
            });
            try { waitUntil(bg); } catch {}
        }

        return res.status(200).json({
            success: true,
            data: {
                linked: true,
                reReviewTriggered: Boolean(diff.changed && existing.verification === "pending"),
                ...serializeLink(existing)
            }
        });
    } catch (err) {
        console.error("[Sync AppLinks API]", err?.message || err);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}
