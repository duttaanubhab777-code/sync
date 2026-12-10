import mongoose from "mongoose";
import { ApiError } from "./ApiError.js";

export const isObjectId = v => mongoose.isValidObjectId(v) && String(v).length === 24;

export const assertObjectId = (v, name = "id") => {
    if (!isObjectId(v)) throw new ApiError(400, `Invalid ${name}`);
    return String(v);
};

// Escape user search text before interpolating into regex (prevents regex injection)
export const escapeRegex = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const idOf = v => String(v?._id ?? v);

// 24 hours (in milliseconds)
export const DAY_MS = 24 * 60 * 60 * 1000;

// Fields selected when populating users (including accountType, businessStatus, businessName for Business badges)
export const PUBLIC_USER_FIELDS =
    "username fullName avatar about lastSeen isOfficial accountType businessStatus businessName";
