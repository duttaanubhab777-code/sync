// Run with: node --test test/phase2-platform-identity.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateMessageLimits, sanitizeEsAppId } from "../../vercel-api/lib/limits-helpers.js";
import { buildCardMessage } from "../../vercel-api/lib/message-helpers.js";

const makeMockHitWindow = () => {
    const counts = new Map();
    return async (key, limit) => {
        const next = (counts.get(key) || 0) + 1;
        counts.set(key, next);
        if (next > limit) {
            const err = new Error("Rate limit exceeded. Please try again later.");
            err.status = 429;
            err.retryAfter = 30;
            throw err;
        }
        return { count: next };
    };
};

const fpSender = {
    _id: "507f1f77bcf86cd799439011",
    name: "Email Sender",
    keyPrefix: "sk_live_63f160a5",
    isFirstParty: true,
    dailyQuota: 500,
    safetyDailyCeiling: 1000,
    identityUser: { avatar: "https://cdn.example.com/es.png" }
};

const normalSender = {
    _id: "507f1f77bcf86cd799439022",
    name: "Acme Corp",
    keyPrefix: "sk_live_99998888",
    isFirstParty: false,
    dailyQuota: 10,
    identityUser: { avatar: "https://cdn.example.com/acme.png" }
};

test("Phase 2 platform limits stay strictly legacy when SYNC_PHASE2_PLATFORM_LIMITS_ENABLED is false", async () => {
    const hitWindow = makeMockHitWindow();
    const res = await evaluateMessageLimits({
        sender: fpSender,
        recipientKey: "r1",
        isOtp: true,
        esAppId: "appA",
        hitWindow,
        env: { SYNC_PHASE2_PLATFORM_LIMITS_ENABLED: "false" }
    });
    assert.equal(res.mode, "standard");
    assert.equal(res.firstParty, false);
});

test("First-party sender is exempt from normal dailyQuota (500) and triggers safety alert at 80% ceiling", async () => {
    const hitWindow = makeMockHitWindow();
    const warnings = [];
    const logger = { warn: (...args) => warnings.push(args) };
    const env = {
        SYNC_PHASE2_PLATFORM_LIMITS_ENABLED: "true",
        SYNC_FIRST_PARTY_PER_MIN_CEILING: "2000"
    };

    // Send 800 notifications (well above normal 500 dailyQuota, reaches 80% of 1000 safetyDailyCeiling)
    for (let i = 0; i < 800; i++) {
        const res = await evaluateMessageLimits({
            sender: fpSender,
            recipientKey: `user_${i}`,
            isOtp: false,
            hitWindow,
            env,
            logger
        });
        assert.equal(res.mode, "first_party");
    }
    assert.equal(warnings.length, 1, "Safety alert must fire once at 80% ceiling");

    // Continue to 1000 (allowed), then 1001st must be blocked by safety ceiling (never infinite)
    for (let i = 800; i < 1000; i++) {
        await evaluateMessageLimits({
            sender: fpSender,
            recipientKey: `user_${i}`,
            isOtp: false,
            hitWindow,
            env,
            logger
        });
    }
    assert.equal(warnings.length, 1, "Safety alert must remain deduped to once per day");

    await assert.rejects(
        () =>
            evaluateMessageLimits({
                sender: fpSender,
                recipientKey: "user_over",
                isOtp: false,
                hitWindow,
                env,
                logger
            }),
        err => err.status === 429
    );
});

test("First-party OTP limits are isolated per esAppId so one app cannot exhaust another app's budget", async () => {
    const hitWindow = makeMockHitWindow();
    const env = {
        SYNC_PHASE2_PLATFORM_LIMITS_ENABLED: "true",
        SYNC_APP_OTP_PER_MIN: "3",
        SYNC_APP_OTP_PER_HOUR: "50",
        SYNC_GLOBAL_OTP_PER_HOUR: "100"
    };

    // appA sends 3 OTPs to same recipient -> allowed
    for (let i = 0; i < 3; i++) {
        const r = await evaluateMessageLimits({
            sender: fpSender,
            recipientKey: "recip_hash_1",
            isOtp: true,
            esAppId: "appA",
            hitWindow,
            env
        });
        assert.equal(r.appScope, "app:appA");
    }

    // 4th OTP from appA -> blocked (429)
    await assert.rejects(
        () =>
            evaluateMessageLimits({
                sender: fpSender,
                recipientKey: "recip_hash_1",
                isOtp: true,
                esAppId: "appA",
                hitWindow,
                env
            }),
        err => err.status === 429
    );

    // appB sending to the SAME recipient still succeeds (own esAppId budget)
    const rB = await evaluateMessageLimits({
        sender: fpSender,
        recipientKey: "recip_hash_1",
        isOtp: true,
        esAppId: "appB",
        hitWindow,
        env
    });
    assert.equal(rB.appScope, "app:appB");
});

test("Third-party sender cannot bypass limits or spoof esAppId", async () => {
    const hitWindow = makeMockHitWindow();
    const env = { SYNC_PHASE2_PLATFORM_LIMITS_ENABLED: "true" };

    // Normal sender OTP limit is 1/min regardless of esAppId
    const r1 = await evaluateMessageLimits({
        sender: normalSender,
        recipientKey: "recip_hash_2",
        isOtp: true,
        esAppId: "spoofed_app",
        hitWindow,
        env
    });
    assert.equal(r1.mode, "standard");

    await assert.rejects(
        () =>
            evaluateMessageLimits({
                sender: normalSender,
                recipientKey: "recip_hash_2",
                isOtp: true,
                esAppId: "spoofed_app_2",
                hitWindow,
                env
            }),
        err => err.status === 429
    );
});

test("buildCardMessage assigns email_sender badgeVariant for first-party branded cards and business for standard senders", () => {
    const branded = buildCardMessage({
        sender: fpSender,
        body: { to: { email: "u@example.com" }, kind: "otp", code: "123456", brand: { name: "Qurix" } },
        recipient: { fullName: "Anubhab" },
        env: { SYNC_ENABLE_PER_MESSAGE_BRAND: "true" }
    });
    assert.equal(branded.badgeVariant, "email_sender");
    assert.equal(branded.senderName, "Qurix");

    const standard = buildCardMessage({
        sender: normalSender,
        body: { to: { email: "u@example.com" }, kind: "otp", code: "123456", brand: { name: "Spoof" } },
        recipient: { fullName: "Anubhab" },
        env: { SYNC_ENABLE_PER_MESSAGE_BRAND: "true" }
    });
    assert.equal(standard.badgeVariant, "business");
    assert.equal(standard.senderName, "Acme Corp");
    assert.equal(sanitizeEsAppId("valid_app-123"), "valid_app-123");
    assert.equal(sanitizeEsAppId("../bad!"), "");
});
