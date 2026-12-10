import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { BusinessSender } from "../models/business-sender.model.js";
import { ApiError } from "../utils/ApiError.js";
import { encryptApiKey, generateApiKey } from "../utils/apiKey.js";
import { assertBusinessNameAllowed } from "../utils/businessName.js";
import { decideSenderProvisioning } from "../../../vercel-api/lib/own-sender-helpers.js";

// Domain normalization ("https://Shop.Acme.com/path" -> "shop.acme.com")
export const normalizeSenderDomain = raw => {
    const text = String(raw ?? "").trim().toLowerCase();
    if (!text) return "";
    const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;
    let parsed;
    try {
        parsed = new URL(withScheme);
    } catch {
        throw new ApiError(400, "Enter a valid domain (e.g. acme.com)");
    }
    if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new ApiError(400, "Enter a valid domain (e.g. acme.com)");
    }
    const host = parsed.hostname.replace(/^www\./, "");
    if (!host || !host.includes(".") || host.length > 120) {
        throw new ApiError(400, "Enter a valid domain (e.g. acme.com)");
    }
    return host;
};

// Generate a safe slug from name to create a unique username ("Acme Stores" -> "acme_stores" / "acme_stores2")
const slugifySenderName = name => {
    let base = String(name || "")
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
    if (!base || !/^[a-z]/.test(base)) base = `biz_${base || "sender"}`;
    return base.slice(0, 15);
};

const generateUniqueSenderUsername = async name => {
    const base = slugifySenderName(name);
    const candidates = [base];
    for (let i = 2; i <= 9; i++) {
        candidates.push(`${base.slice(0, 18)}${i}`);
    }
    for (let i = 0; i < 6; i++) {
        candidates.push(`${base.slice(0, 14)}_${randomBytes(2).toString("hex")}`);
    }
    const taken = new Set(
        (
            await User.find({ username: { $in: candidates } })
                .select("username")
                .lean()
        ).map(u => u.username)
    );
    const free = candidates.find(c => !taken.has(c));
    if (free) return free;
    return `biz_${randomBytes(5).toString("hex")}`;
};

export const serializeSender = doc => {
    if (!doc) return null;
    const identity =
        doc.identityUser && typeof doc.identityUser === "object"
            ? doc.identityUser
            : null;
    return {
        id: String(doc._id),
        name: doc.name,
        domain: doc.domain || "",
        keyPrefix: doc.keyPrefix,
        status: doc.status,
        emailFallback: Boolean(doc.emailFallback),
        isFirstParty: Boolean(doc.isFirstParty),
        safetyDailyCeiling: doc.safetyDailyCeiling ?? 50000,
        dailyQuota: doc.dailyQuota ?? 500,
        lastUsedAt: doc.lastUsedAt || null,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
        identity: identity
            ? {
                  _id: String(identity._id),
                  username: identity.username,
                  fullName: identity.fullName,
                  avatar: identity.avatar || ""
              }
            : null
    };
};

// Create new BusinessSender + its identity User + initial API key
export const createSender = async ({
    owner,
    name,
    avatar,
    domain = "",
    emailFallback = false
}) => {
    // First-party platform owners (with at least 1 active isFirstParty sender) are exempt from the standard 5-sender limit,
    // though not unlimited — a high safety ceiling (default 500) still applies.
    const hasFirstParty = await BusinessSender.exists({
        owner: owner._id,
        isFirstParty: true,
        status: "active"
    });
    const firstPartyCeiling = Math.max(50, Number(process.env.SYNC_FIRST_PARTY_SENDER_CEILING) || 500);
    const limit = hasFirstParty ? firstPartyCeiling : (owner.senderLimit ?? 5);
    const activeCount = await BusinessSender.countDocuments({
        owner: owner._id,
        status: { $ne: "revoked" }
    });
    if (activeCount >= limit) {
        throw new ApiError(
            409,
            `Sender limit reached (${limit}). Revoke an unused sender or ask an admin to raise your limit.`
        );
    }

    const cleanName = assertBusinessNameAllowed(name).slice(0, 40);
    const cleanDomain = normalizeSenderDomain(domain);
    const cleanAvatar = avatar || owner.avatar || "";
    if (!cleanAvatar) {
        throw new ApiError(400, "A logo or profile picture is required for a sender");
    }

    const username = await generateUniqueSenderUsername(cleanName);
    const identity = await User.create({
        username,
        fullName: cleanName,
        avatar: cleanAvatar,
        email: `${new mongoose.Types.ObjectId()}@sender.invalid`,
        password: randomBytes(32).toString("hex"),
        about: `Official messages from ${cleanName}`,
        accountType: "sender",
        businessStatus: "approved",
        businessName: cleanName,
        ownerBusiness: owner._id,
        isOfficial: false
    });

    const { key, prefix, hash } = generateApiKey();
    let sender;
    try {
        sender = await BusinessSender.create({
            owner: owner._id,
            identityUser: identity._id,
            name: cleanName,
            domain: cleanDomain,
            keyPrefix: prefix,
            keyHash: hash,
            keyEncrypted: encryptApiKey(key),
            status: "active",
            emailFallback: Boolean(emailFallback)
        });
    } catch (err) {
        await User.deleteOne({ _id: identity._id }).catch(() => {});
        throw err;
    }

    await sender.populate("identityUser", "username fullName avatar");
    // apiKey is returned only once here and never shown again
    return { sender: serializeSender(sender), apiKey: key };
};


// Phase 5: Create or idempotently adopt a platform-owned dedicated BusinessSender for an approved AppLink
export const provisionOrAdoptSenderForAppLink = async ({ appLink, fallbackOwner }) => {
    // 1. Find platform owner (SYNC_PLATFORM_OWNER_ID -> owner of first active isFirstParty sender -> fallbackOwner)
    let platformOwner = null;
    const envOwnerId = String(process.env.SYNC_PLATFORM_OWNER_ID || "").trim();
    if (envOwnerId && mongoose.isValidObjectId(envOwnerId)) {
        platformOwner = await User.findById(envOwnerId);
    }
    if (!platformOwner) {
        const fp = await BusinessSender.findOne({ isFirstParty: true, status: "active" })
            .select("owner")
            .lean();
        if (fp?.owner) platformOwner = await User.findById(fp.owner);
    }
    if (!platformOwner) platformOwner = fallbackOwner;
    if (!platformOwner) {
        throw new ApiError(500, "Platform owner account not found for sender provisioning");
    }

    const existingByEsAppId = await BusinessSender.findOne({ esAppId: appLink.esAppId });
    const escapedName = String(appLink.name || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const existingByName = existingByEsAppId
        ? null
        : await BusinessSender.findOne({
              name: new RegExp(`^${escapedName}$`, "i"),
              status: { $ne: "revoked" }
          });

    const decision = decideSenderProvisioning({
        appLink,
        existingByEsAppId,
        existingByName,
        platformOwnerId: platformOwner._id
    });

    if (decision.action === "conflict") {
        return { conflict: true, conflictSenderId: decision.conflictSenderId, reason: decision.reason };
    }

    if (decision.action === "reuse" || decision.action === "adopt") {
        const doc = decision.sender;
        doc.esAppId = appLink.esAppId;
        doc.isPlatformProvisioned = true;
        if (appLink.domain) doc.domain = appLink.domain;
        if (doc.status === "suspended") doc.status = "active";
        await doc.save();
        if (appLink.logoUrl && doc.identityUser) {
            await User.updateOne(
                { _id: doc.identityUser },
                { $set: { fullName: appLink.name, businessName: appLink.name, avatar: appLink.logoUrl } }
            ).catch(() => {});
        }
        return { conflict: false, action: decision.action, sender: doc };
    }

    // Create new platform-owned sender (dedicated identityUser + logo + name)
    const cleanName = assertBusinessNameAllowed(appLink.name).slice(0, 40);
    const cleanDomain = normalizeSenderDomain(appLink.domain);
    const cleanAvatar = appLink.logoUrl || platformOwner.avatar || "";
    const username = await generateUniqueSenderUsername(cleanName);

    const identity = await User.create({
        username,
        fullName: cleanName,
        avatar: cleanAvatar,
        email: `${new mongoose.Types.ObjectId()}@sender.invalid`,
        password: randomBytes(32).toString("hex"),
        about: `Verified messages from ${cleanName}`,
        accountType: "sender",
        businessStatus: "approved",
        businessName: cleanName,
        ownerBusiness: platformOwner._id,
        isOfficial: false
    });

    const { key, prefix, hash } = generateApiKey();
    let created;
    try {
        created = await BusinessSender.create({
            owner: platformOwner._id,
            identityUser: identity._id,
            name: cleanName,
            domain: cleanDomain,
            keyPrefix: prefix,
            keyHash: hash,
            keyEncrypted: encryptApiKey(key),
            status: "active",
            emailFallback: false,
            esAppId: appLink.esAppId,
            isPlatformProvisioned: true
        });
    } catch (err) {
        await User.deleteOne({ _id: identity._id }).catch(() => {});
        if (err?.code === 11000) {
            const race = await BusinessSender.findOne({ esAppId: appLink.esAppId });
            if (race) return { conflict: false, action: "reuse", sender: race };
        }
        throw err;
    }

    return { conflict: false, action: "create", sender: created };
};
