// Find Sync users from phone contacts (WhatsApp-style).
//  • Android app (Capacitor) : auto-load via native Contacts plugin with READ_CONTACTS permission
//  • Android Chrome (web)    : Contact Picker API (user picks contacts manually)
//  • Other browsers          : unsupported
import { api } from "./api.js";

const SESSION_TTL_MS = 5 * 60 * 1000;
const CHUNK = 1000;
const MAX_PHONES = 5000;
let cache = null; // { at, matches }
let pluginRef;

const capacitor = () =>
    typeof window !== "undefined" ? window.Capacitor : undefined;

const isNativeApp = () => Boolean(capacitor()?.isNativePlatform?.());

// This app runs from the live site (server.url), so like the rest of the code it must use window.Capacitor.Plugins.X
// (undefined on older APKs that do not bundle the plugin)
const getNativePlugin = () => {
    const cap = capacitor();
    if (!cap || !isNativeApp()) return null;
    if (cap.Plugins?.Contacts) return cap.Plugins.Contacts;
    try {
        if (
            typeof cap.registerPlugin === "function" &&
            cap.isPluginAvailable?.("Contacts")
        ) {
            return cap.registerPlugin("Contacts");
        }
    } catch {
        /* ignore */
    }
    return null;
};

const webPickerSupported = () =>
    typeof navigator !== "undefined" &&
    "contacts" in navigator &&
    typeof navigator.contacts?.select === "function";

// "native" : APK + Contacts plugin present → request permission and auto-load
// "update" : APK present but plugin missing → newer APK required
// "picker" : regular browser (Android Chrome) → user picks manually
// "none"   : unsupported
export const getContactsMode = () => {
    if (getNativePlugin()) return "native";
    if (isNativeApp()) return "update";
    if (webPickerSupported()) return "picker";
    return "none";
};

// Phone number → 10 digits (Indian mobile), or "" if invalid
// Handles: +91 98765 43210, 91-9876543210, 09876543210, 0091 9876543210,
//          +91 0 98765 43210, (98765) 43210, and plain numbers without any prefix
export const toPhone10 = raw => {
    let d = String(raw || "").replace(/\D/g, ""); // Strip spaces, -, (), +
    if (d.startsWith("00")) d = d.slice(2); // International 00 prefix
    if (d.startsWith("91") && d.length >= 12) d = d.slice(2); // Country code
    d = d.replace(/^0+/, ""); // trunk prefix 0
    return /^[6-9]\d{9}$/.test(d) ? d : "";
};

// Plugin result keys vary by version (contacts / readContacts), so treat any "granted" value as sufficient
const isGranted = res =>
    Boolean(res) &&
    Object.values(res).some(v => v === "granted");

export const hasContactsPermission = async () => {
    const plugin = getNativePlugin();
    if (!plugin) return false;
    try {
        return isGranted(await plugin.checkPermissions());
    } catch {
        return false;
    }
};

// Returns { granted, error }; errors were previously swallowed, hiding the real cause (e.g., missing manifest permission)
export const requestContactsPermission = async () => {
    const plugin = getNativePlugin();
    if (!plugin) return { granted: false, error: "Contacts plugin not found" };
    try {
        // No dialog needed when returning from Settings or if permission is already granted
        if (await hasContactsPermission()) return { granted: true, error: "" };
        const res = await plugin.requestPermissions();
        if (isGranted(res)) return { granted: true, error: "" };
        // Re-check after the dialog (some devices update the request result with a delay)
        if (await hasContactsPermission()) return { granted: true, error: "" };
        return { granted: false, error: "" };
    } catch (err) {
        return {
            granted: false,
            error: String(err?.message || err || "Permission request failed")
        };
    }
};

// [{ name, phones: ["98..."] }]
const readDeviceContacts = async mode => {
    if (mode === "native") {
        const res = await getNativePlugin().getContacts({
            projection: { name: true, phones: true }
        });
        return (res?.contacts || []).map(c => ({
            name: c?.name?.display || c?.name?.given || "",
            phones: (c?.phones || []).map(p => p?.number).filter(Boolean)
        }));
    }
    const picked = await navigator.contacts.select(["name", "tel"], {
        multiple: true
    });
    return (picked || []).map(c => ({
        name: (c.name || [])[0] || "",
        phones: c.tel || []
    }));
};

// Read the contact list, match against the server, and return matched users
export const syncContacts = async ({ force = false } = {}) => {
    const mode = getContactsMode();
    if (mode === "none" || mode === "update") return [];
    if (!force && cache && Date.now() - cache.at < SESSION_TTL_MS) {
        return cache.matches;
    }

    const contacts = await readDeviceContacts(mode);
    const nameByPhone = new Map();
    for (const c of contacts) {
        for (const raw of c.phones) {
            const p = toPhone10(raw);
            if (p && !nameByPhone.has(p)) nameByPhone.set(p, c.name);
        }
    }
    const phones = [...nameByPhone.keys()].slice(0, MAX_PHONES);

    const chunks = [];
    for (let i = 0; i < phones.length; i += CHUNK) {
        chunks.push(phones.slice(i, i + CHUNK));
    }
    const responses = await Promise.all(
        chunks.map(part =>
            api.post("/api/v1/users/match-contacts", { phones: part })
        )
    );

    const seen = new Set();
    const matches = [];
    for (const r of responses) {
        for (const u of r.data?.data || []) {
            if (seen.has(u._id)) continue;
            seen.add(u._id);
            matches.push({
                ...u,
                contactName: nameByPhone.get(u.phoneNumber) || ""
            });
        }
    }
    matches.sort((a, b) =>
        (a.contactName || a.fullName || "").localeCompare(
            b.contactName || b.fullName || ""
        )
    );
    cache = { at: Date.now(), matches };
    return matches;
};

export const clearContactsCache = () => {
    cache = null;
};
