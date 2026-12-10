import { BusinessSender } from "../models/business-sender.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertObjectId } from "../utils/helpers.js";
import { decryptApiKey, encryptApiKey, generateApiKey } from "../utils/apiKey.js";
import { assertBusinessNameAllowed } from "../utils/businessName.js";
import { isValidCloudinaryUrl } from "../utils/cloudinary.js";
import {
    createSender,
    normalizeSenderDomain,
    serializeSender
} from "../services/sender.service.js";

const assertApprovedBusiness = user => {
    if (user?.accountType !== "business" || user?.businessStatus !== "approved") {
        throw new ApiError(
            403,
            "An approved Business account is required to manage senders"
        );
    }
};

// GET /api/v1/business/senders
export const listMySenders = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);

    const rows = await BusinessSender.find({
        owner: req.user._id,
        status: { $ne: "revoked" }
    })
        .populate("identityUser", "username fullName avatar")
        .sort({ createdAt: -1 })
        .lean();

    res.status(200).json(
        new ApiResponse(200, {
            senders: rows.map(serializeSender),
            limit: req.user.senderLimit ?? 5,
            used: rows.length
        })
    );
});

// POST /api/v1/business/senders
export const createMySender = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);

    const { name, domain, avatar, emailFallback } = req.body;
    if (avatar && !isValidCloudinaryUrl(avatar)) {
        throw new ApiError(400, "Logo must be an uploaded image");
    }

    const result = await createSender({
        owner: req.user,
        name,
        avatar: avatar || req.user.avatar,
        domain,
        emailFallback
    });

    res.status(201).json(
        new ApiResponse(
            201,
            result,
            "Sender created. Copy your API key now — it will not be shown again."
        )
    );
});

// PATCH /api/v1/business/senders/:id
export const updateMySender = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);
    const id = assertObjectId(req.params.id, "sender id");

    const sender = await BusinessSender.findOne({
        _id: id,
        owner: req.user._id,
        status: { $ne: "revoked" }
    });
    if (!sender) throw new ApiError(404, "Sender not found");

    const { name, domain, avatar, emailFallback, status } = req.body;
    const identityPatch = {};

    if (name !== undefined) {
        const cleanName = assertBusinessNameAllowed(name).slice(0, 40);
        sender.name = cleanName;
        identityPatch.fullName = cleanName;
        identityPatch.businessName = cleanName;
        identityPatch.about = `Official messages from ${cleanName}`;
    }
    if (domain !== undefined) {
        sender.domain = normalizeSenderDomain(domain);
    }
    if (avatar !== undefined) {
        if (!isValidCloudinaryUrl(avatar)) {
            throw new ApiError(400, "Logo must be an uploaded image");
        }
        identityPatch.avatar = avatar;
    }
    if (typeof emailFallback === "boolean") {
        sender.emailFallback = emailFallback;
    }
    if (status === "active" || status === "suspended") {
        sender.status = status;
    }

    await sender.save();
    if (Object.keys(identityPatch).length > 0) {
        await User.updateOne({ _id: sender.identityUser }, { $set: identityPatch });
    }
    await sender.populate("identityUser", "username fullName avatar");

    res.status(200).json(
        new ApiResponse(200, { sender: serializeSender(sender) }, "Sender updated")
    );
});

// POST /api/v1/business/senders/:id/rotate-key
export const rotateMySenderKey = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);
    const id = assertObjectId(req.params.id, "sender id");

    const sender = await BusinessSender.findOne({
        _id: id,
        owner: req.user._id,
        status: { $ne: "revoked" }
    });
    if (!sender) throw new ApiError(404, "Sender not found");

    const { key, prefix, hash } = generateApiKey();
    sender.keyPrefix = prefix;
    sender.keyHash = hash;
    sender.keyEncrypted = encryptApiKey(key);
    await sender.save();
    await sender.populate("identityUser", "username fullName avatar");

    res.status(200).json(
        new ApiResponse(
            200,
            { sender: serializeSender(sender), apiKey: key },
            "API key rotated. Copy the new key now — your old key stopped working immediately."
        )
    );
});

// DELETE /api/v1/business/senders/:id
// Keep the identity User and chat history intact; only revoke the sender and its API key
export const revokeMySender = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);
    const id = assertObjectId(req.params.id, "sender id");

    const sender = await BusinessSender.findOne({
        _id: id,
        owner: req.user._id,
        status: { $ne: "revoked" }
    });
    if (!sender) throw new ApiError(404, "Sender not found");

    sender.status = "revoked";
    sender.keyHash = "revoked";
    sender.keyEncrypted = "";
    await sender.save();

    res.status(200).json(
        new ApiResponse(
            200,
            { id: String(sender._id), status: "revoked" },
            "Sender revoked and API key disabled"
        )
    );
});

// GET /api/v1/business/senders/:id/key
// Allow the owner to copy their current API key without rotating it
export const revealMySenderKey = asyncHandler(async (req, res) => {
    assertApprovedBusiness(req.user);
    const id = assertObjectId(req.params.id, "sender id");

    const sender = await BusinessSender.findOne({
        _id: id,
        owner: req.user._id,
        status: { $ne: "revoked" }
    }).select("+keyEncrypted");
    if (!sender) throw new ApiError(404, "Sender not found");

    const apiKey = decryptApiKey(sender.keyEncrypted);
    if (!apiKey) {
        throw new ApiError(
            404,
            "This older key cannot be read back. Click Rotate key once to save a copyable key."
        );
    }

    res.status(200).json(new ApiResponse(200, { apiKey }));
});
