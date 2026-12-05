// Run with: node --test test/phase5-own-sender.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
    buildMovedToOwnChatNotice,
    decideSenderProvisioning,
    shouldRouteToOwnSender
} from "../../vercel-api/lib/own-sender-helpers.js";
import { buildCardMessage } from "../../vercel-api/lib/message-helpers.js";

const platformSender = {
    _id: "plat_1",
    name: "Email Sender",
    keyPrefix: "sk_live_63f160a5",
    isFirstParty: true,
    status: "active",
    identityUser: { _id: "id_plat", avatar: "https://cdn.es.app/es.png" }
};

const ownSender = {
    _id: "own_1",
    name: "Qurix",
    keyPrefix: "sk_live_qurix001",
    isFirstParty: false,
    status: "active",
    esAppId: "es_app_qurix",
    identityUser: { _id: "id_qurix", avatar: "https://cdn.qurix.app/logo.png" }
};

test("shouldRouteToOwnSender only routes when flag is on, app is approved, opt-in enabled, and linkedSender is active", () => {
    const approvedLink = {
        esAppId: "es_app_qurix",
        verification: "approved",
        syncDeliveryEnabled: true
    };

    // Flag off -> stays in Email Sender chat
    const rOff = shouldRouteToOwnSender({
        sender: platformSender,
        appLink: approvedLink,
        linkedSender: ownSender,
        env: { SYNC_PHASE5_OWN_SENDER_ENABLED: "false" }
    });
    assert.equal(rOff.useOwnSender, false);
    assert.equal(rOff.targetSender, platformSender);

    // Pending / auto_approved / revoked -> stays in Email Sender chat
    for (const st of ["auto_approved", "pending", "rejected", "revoked"]) {
        const r = shouldRouteToOwnSender({
            sender: platformSender,
            appLink: { ...approvedLink, verification: st },
            linkedSender: ownSender,
            env: { SYNC_PHASE5_OWN_SENDER_ENABLED: "true" }
        });
        assert.equal(r.useOwnSender, false, `state ${st} must NOT route to own sender`);
    }

    // Opt-in toggle off -> stays in Email Sender chat
    const rOptOut = shouldRouteToOwnSender({
        sender: platformSender,
        appLink: { ...approvedLink, syncDeliveryEnabled: false },
        linkedSender: ownSender,
        env: { SYNC_PHASE5_OWN_SENDER_ENABLED: "true" }
    });
    assert.equal(rOptOut.useOwnSender, false);

    // Revoked linkedSender -> safe fallback to Email Sender chat (never lose OTP!)
    const rRevokedSender = shouldRouteToOwnSender({
        sender: platformSender,
        appLink: approvedLink,
        linkedSender: { ...ownSender, status: "revoked" },
        env: { SYNC_PHASE5_OWN_SENDER_ENABLED: "true" }
    });
    assert.equal(rRevokedSender.useOwnSender, false);

    // All conditions met -> routes to own verified sender!
    const rOk = shouldRouteToOwnSender({
        sender: platformSender,
        appLink: approvedLink,
        linkedSender: ownSender,
        env: { SYNC_PHASE5_OWN_SENDER_ENABLED: "true" }
    });
    assert.equal(rOk.useOwnSender, true);
    assert.equal(rOk.targetSender, ownSender);
});

test("decideSenderProvisioning is idempotent, adopts same-owner unlinked sender, and blocks cross-owner name conflict", () => {
    const appLink = { esAppId: "app_1", name: "Qurix" };

    // 1) Already exists by esAppId -> reuse
    const reuse = decideSenderProvisioning({
        appLink,
        existingByEsAppId: ownSender,
        platformOwnerId: "owner_plat"
    });
    assert.equal(reuse.action, "reuse");

    // 2) Same name & same platform owner & unlinked -> adopt
    const adopt = decideSenderProvisioning({
        appLink,
        existingByName: { _id: "s2", owner: "owner_plat", esAppId: null },
        platformOwnerId: "owner_plat"
    });
    assert.equal(adopt.action, "adopt");

    // 3) Same name & DIFFERENT owner -> conflict (never auto-merge!)
    const conflict = decideSenderProvisioning({
        appLink,
        existingByName: { _id: "s3", owner: "other_owner", esAppId: null },
        platformOwnerId: "owner_plat"
    });
    assert.equal(conflict.action, "conflict");
    assert.equal(conflict.conflictSenderId, "s3");

    // 4) No existing sender -> create
    const create = decideSenderProvisioning({ appLink, platformOwnerId: "owner_plat" });
    assert.equal(create.action, "create");
});

test("own-sender card gets its own logo, own name, and gold Sync business badge (not email_sender)", () => {
    const card = buildCardMessage({
        sender: ownSender,
        body: { to: { email: "u@example.com" }, kind: "otp", code: "551122" },
        recipient: { fullName: "Anubhab" },
        env: { SYNC_ENABLE_PER_MESSAGE_BRAND: "true" }
    });
    assert.equal(card.senderName, "Qurix");
    assert.equal(card.senderAvatar, "https://cdn.qurix.app/logo.png");
    assert.equal(card.badgeVariant, "business");
    assert.equal(card.deliveredBy, undefined);
});

test("buildMovedToOwnChatNotice generates deterministic one-time clientMsgId per app + recipient", () => {
    const n1 = buildMovedToOwnChatNotice({ appName: "Qurix", esAppId: "app_1", recipientId: "u_42" });
    const n2 = buildMovedToOwnChatNotice({ appName: "Qurix", esAppId: "app_1", recipientId: "u_42" });
    assert.equal(n1.clientMsgId, n2.clientMsgId);
    assert.equal(n1.clientMsgId, "biz:es-moved:app_1:u_42");
    assert.match(n1.content.text, /Qurix is now verified on Sync/);
});

test("own-sender keeps full cardContent and CTA button when routed via platform call", () => {
    const card = buildCardMessage({
        sender: { ...ownSender, isPlatformProvisioned: true },
        trustedPlatformCall: true,
        body: {
            to: { email: "u@example.com" },
            kind: "otp",
            code: "133729",
            themeId: "brutal",
            cardContent: {
                kicker: "NEW ACCOUNT",
                headline: "Welcome to Beyonder Ai",
                intro: "Thanks for joining Beyonder Ai.",
                codeLabel: "EMAIL VERIFICATION CODE",
                footerNote: "Didn't create an account? Ignore this."
            },
            cta: { label: "Visit Beyonder Ai", url: "https://anubhabdutta.pythonanywhere.com" }
        },
        recipient: { fullName: "Anubhab" },
        env: { SYNC_PHASE3_THEMES_ENABLED: "true" }
    });
    assert.equal(card.senderName, "Qurix");
    assert.equal(card.badgeVariant, "business");
    assert.equal(card.cardContent.headline, "Welcome to Beyonder Ai");
    assert.equal(card.cta.label, "Visit Beyonder Ai");
    assert.equal(card.theme.id, "brutal");
});
