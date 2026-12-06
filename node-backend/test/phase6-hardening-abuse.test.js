// Run with: node --test test/phase6-hardening-abuse.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateMessageLimits } from "../../vercel-api/lib/limits-helpers.js";
import { buildCardMessage, validateMessageBody } from "../../vercel-api/lib/message-helpers.js";
import { validateThemeTokens } from "../../shared/card-themes.js";
import { verifyDomainWellKnown } from "../../shared/app-verification.js";

const makeAtomicStore = () => {
    const counts = new Map();
    return async (key, limit) => {
        const next = (counts.get(key) || 0) + 1;
        counts.set(key, next);
        if (next > limit) {
            const err = new Error("Rate limit exceeded");
            err.status = 429;
            err.retryAfter = 60;
            throw err;
        }
        return { count: next };
    };
};

test("Abuse simulation: multi-app OTP bombing hits global hourly cap while preserving per-app isolation", async () => {
    const hitWindow = makeAtomicStore();
    const fpSender = {
        _id: "plat_1",
        name: "Email Sender",
        keyPrefix: "sk_live_63f160a5",
        isFirstParty: true,
        safetyDailyCeiling: 50000
    };
    const env = {
        SYNC_PHASE2_PLATFORM_LIMITS_ENABLED: "true",
        SYNC_APP_OTP_PER_MIN: "4",
        SYNC_APP_OTP_PER_HOUR: "50",
        SYNC_GLOBAL_OTP_PER_HOUR: "20"
    };

    // 5 different apps each send 4 OTPs to the same victim = 20 total (allowed)
    for (let appIdx = 0; appIdx < 5; appIdx++) {
        for (let i = 0; i < 4; i++) {
            await evaluateMessageLimits({
                sender: fpSender,
                recipientKey: "victim_hash",
                isOtp: true,
                esAppId: `app_${appIdx}`,
                hitWindow,
                env
            });
        }
    }

    // 6th app trying to bomb the same victim must be blocked by global hourly cap (429)
    await assert.rejects(
        () =>
            evaluateMessageLimits({
                sender: fpSender,
                recipientKey: "victim_hash",
                isOtp: true,
                esAppId: "app_6",
                hitWindow,
                env
            }),
        err => err.status === 429
    );
});

test("Security hardening: XSS, HTML, unsafe URLs, and third-party spoofing are strictly stripped", () => {
    const thirdParty = {
        _id: "tp_1",
        name: "Normal Biz",
        keyPrefix: "sk_live_00001111",
        isFirstParty: false,
        identityUser: { avatar: "https://cdn.example.com/normal.png" }
    };
    const firstParty = {
        _id: "fp_1",
        name: "Email Sender",
        keyPrefix: "sk_live_63f160a5",
        isFirstParty: true,
        identityUser: { avatar: "https://cdn.example.com/es.png" }
    };

    const evilPayload = validateMessageBody({
        to: { email: "u@example.com" },
        kind: "otp",
        code: "123456",
        brand: { name: "<script>alert(1)</script>Evil", logoUrl: "javascript:alert(1)" },
        cardContent: {
            kicker: "<img src=x onerror=alert(1)>",
            headline: "<b>Click now</b>",
            intro: "<a href='javascript:evil()'>phish</a>"
        },
        cta: { label: "Steal", url: "javascript:alert(1)" }
    });

    // Third-party caller gets NONE of brand, cardContent, or cta
    const tpCard = buildCardMessage({
        sender: thirdParty,
        body: evilPayload,
        recipient: { fullName: "User" },
        env: { SYNC_ENABLE_PER_MESSAGE_BRAND: "true", SYNC_ENABLE_BRAND_LOGO: "true" }
    });
    assert.equal(tpCard.senderName, "Normal Biz");
    assert.equal(tpCard.cardContent, undefined);
    assert.equal(tpCard.cta, undefined);

    // First-party caller has all HTML brackets stripped and javascript: URLs rejected
    const fpCard = buildCardMessage({
        sender: firstParty,
        body: evilPayload,
        recipient: { fullName: "User" },
        env: { SYNC_ENABLE_PER_MESSAGE_BRAND: "true", SYNC_ENABLE_BRAND_LOGO: "true" }
    });
    assert.ok(!fpCard.senderName.includes("<"));
    assert.ok(!fpCard.cardContent.headline.includes("<"));
    assert.equal(fpCard.senderAvatar, "https://cdn.example.com/es.png");
    assert.equal(fpCard.cta, undefined);

    // Theme registry rejects CSS injection in accentColor
    const badTheme = validateThemeTokens({
        id: "evil_theme",
        label: "Evil",
        accentColor: "#fff;background:url(evil)",
        icon: "sparkles",
        layoutVariant: "standard"
    });
    assert.ok(badTheme.errors.length > 0);
});

test("Security hardening: SSRF protection blocks localhost, IP literals, and internal domains in .well-known check", async () => {
    for (const host of ["localhost", "127.0.0.1", "169.254.169.254", "db.internal", "printer.local"]) {
        const res = await verifyDomainWellKnown({
            domain: host,
            expectedToken: "sync-verify=0123456789abcdef0123456789abcdef",
            fetchImpl: async () => {
                throw new Error("fetch must NEVER be called for internal host");
            }
        });
        assert.equal(res.verified, false, `${host} must be rejected without calling fetch`);
    }
});

test("Contact Form cardContent.fields preserves Sender, Email, Subject, Source, IP and strips HTML/XSS up to 1200-char body", () => {
    const sender = {
        _id: "507f1f77bcf86cd799439011",
        name: "Email Sender",
        isFirstParty: true,
        identityUser: { avatar: "https://cdn.example.com/es.png" }
    };
    const longMsg = "Hello team, this is a full contact form message. ".repeat(15).trim();
    const out = buildCardMessage({
        sender,
        body: {
            to: { email: "owner@example.com" },
            kind: "notification",
            title: "New email from Test",
            text: longMsg,
            tag: "New Email",
            themeId: "tech",
            cardContent: {
                kicker: "NEW CONTACT LEAD",
                headline: "[Portfolio] Testing theme",
                intro: "New contact form message from Test.",
                fields: [
                    { label: "Sender", value: "Test <b>User</b>" },
                    { label: "Email", value: "aanews512@gmail.com" },
                    { label: "Subject", value: "[Portfolio] Testing theme" },
                    { label: "Source", value: "https://duttaanubhab777-code.github.io/My-Portfolio/contact.html" },
                    { label: "IP", value: "203.0.113.42" }
                ],
                footerNote: "Open Email Sender to view history or reply."
            }
        },
        recipient: { fullName: "Anubhab" },
        env: { SYNC_PHASE3_THEMES_ENABLED: "true" }
    });

    assert.equal(out.kind, "business");
    assert.equal(out.theme.id, "tech");
    assert.equal(out.text, longMsg);
    assert.equal(out.cardContent.fields.length, 5);
    assert.equal(out.cardContent.fields[0].value, "Test bUser/b");
    assert.equal(out.cardContent.fields[3].value, "https://duttaanubhab777-code.github.io/My-Portfolio/contact.html");
    assert.equal(out.cardContent.fields[4].value, "203.0.113.42");
});

test("validateMessageBody accepts dedicatedChannel='contact_form' and ignores arbitrary channel strings", () => {
    const ok = validateMessageBody({
        to: { email: "owner@example.com" },
        kind: "notification",
        title: "New lead",
        text: "Hello from contact form",
        dedicatedChannel: "contact_form"
    });
    assert.equal(ok.dedicatedChannel, "contact_form");

    const bad = validateMessageBody({
        to: { email: "owner@example.com" },
        kind: "notification",
        title: "New lead",
        text: "Hello",
        dedicatedChannel: "arbitrary_spoof"
    });
    assert.equal(bad.dedicatedChannel, undefined);
});
