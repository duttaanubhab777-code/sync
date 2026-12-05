import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { BusinessSender } from "../models/business-sender.model.js";
import { ApiError } from "../utils/ApiError.js";
import { encryptApiKey, generateApiKey } from "../utils/apiKey.js";
import { assertBusinessNameAllowed } from "../utils/businessName.js";

// ডোমেইন নরমালাইজেশন ("https://Shop.Acme.com/path" -> "shop.acme.com")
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

// নাম থেকে নিরাপদ স্লাগ বানিয়ে ইউনিক username তৈরি ("Acme Stores" -> "acme_stores" / "acme_stores2")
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

// নতুন BusinessSender + তার identity User + প্রথম API key তৈরি
export const createSender = async ({
    owner,
    name,
    avatar,
    domain = "",
    emailFallback = false
}) => {
    const limit = owner.senderLimit ?? 5;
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
    // apiKey শুধু এই একবার ফেরত যায়, আর কখনো দেখানো হয় না
    return { sender: serializeSender(sender), apiKey: key };
};
