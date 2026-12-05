// Run with: node --test test/phase1-brand-and-fallback.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
    buildCardMessage,
    isFirstPartySender,
    resolveMessageBrand,
    sanitizeBrandLogoUrl,
    validateMessageBody
} from "../../vercel-api/lib/message-helpers.js";

const firstPartySender = {
    _id: "507f1f77bcf86cd799439011",
    name: "Email Sender",
    keyPrefix: "sk_live_a1b2c3d4",
    identityUser: { avatar: "https://cdn.example.com/es.png" }
};

const thirdPartySender = {
    _id: "507f1f77bcf86cd799439022",
    name: "Acme Corp",
    keyPrefix: "sk_live_99998888",
    identityUser: { avatar: "https://cdn.example.com/acme.png" }
};

test("isFirstPartySender honours env prefix list or DB isFirstParty flag only", () => {
    const env = { SYNC_FIRST_PARTY_KEY_PREFIXES: "sk_live_a1b2c3d4, sk_live_deadbeef" };
    assert.equal(isFirstPartySender(firstPartySender, env), true);
    assert.equal(isFirstPartySender(thirdPartySender, env), false);
    assert.equal(isFirstPartySender({ ...thirdPartySender, isFirstParty: true }, {}), true);
    assert.equal(isFirstPartySender(firstPartySender, {}), false);
});

test("resolveMessageBrand returns null when flag is off or caller is not first-party", () => {
    const rawBrand = { name: "Qurix", logoUrl: "https://cdn.qurix.app/logo.png" };
    // Flag off
    assert.equal(
        resolveMessageBrand(firstPartySender, rawBrand, {
            SYNC_FIRST_PARTY_KEY_PREFIXES: "sk_live_a1b2c3d4",
            SYNC_ENABLE_PER_MESSAGE_BRAND: "false"
        }),
        null
    );
    // Flag on, but third-party caller -> stripped
    assert.equal(
        resolveMessageBrand(thirdPartySender, rawBrand, {
            SYNC_FIRST_PARTY_KEY_PREFIXES: "sk_live_a1b2c3d4",
            SYNC_ENABLE_PER_MESSAGE_BRAND: "true"
        }),
        null
    );
});

test("resolveMessageBrand honours sanitized brand.name for first-party, strips logo unless explicitly enabled", () => {
    const envNoLogo = {
        SYNC_FIRST_PARTY_KEY_PREFIXES: "sk_live_a1b2c3d4",
        SYNC_ENABLE_PER_MESSAGE_BRAND: "true"
    };
    const res1 = resolveMessageBrand(
        firstPartySender,
        { name: "<b>Qurix</b> App", logoUrl: "https://cdn.qurix.app/logo.png" },
        envNoLogo
    );
    assert.equal(res1.name, "bQurix/b App");
    assert.equal(res1.logoUrl, "");
    assert.equal(res1.deliveredBy, "Email Sender");

    const envWithLogo = { ...envNoLogo, SYNC_ENABLE_BRAND_LOGO: "true" };
    const res2 = resolveMessageBrand(
        firstPartySender,
        { name: "Qurix", logoUrl: "https://cdn.qurix.app/logo.png" },
        envWithLogo
    );
    assert.equal(res2.logoUrl, "https://cdn.qurix.app/logo.png");

    // Unsafe logo URLs rejected even when logo flag is on
    assert.equal(sanitizeBrandLogoUrl("javascript:alert(1)"), "");
    assert.equal(sanitizeBrandLogoUrl("http://insecure.example.com/a.png"), "");
    assert.equal(sanitizeBrandLogoUrl("data:image/png;base64,abc"), "");
});

test("buildCardMessage falls back to default OTP template instead of 400 when SYNC_TEMPLATE_FALLBACK_ENABLED=true", () => {
    const warnings = [];
    const logger = { warn: (...args) => warnings.push(args) };
    const body = {
        to: { email: "user@example.com" },
        kind: "otp",
        code: "482910",
        ttlSeconds: 300,
        template: "unknown_custom_tpl",
        brand: { name: "Qurix" }
    };

    // Flag off -> preserves legacy 400 error
    assert.throws(
        () =>
            buildCardMessage({
                sender: firstPartySender,
                body,
                recipient: { fullName: "Anubhab Dutta" },
                customTpl: null,
                tplKey: "unknown_custom_tpl",
                env: { SYNC_TEMPLATE_FALLBACK_ENABLED: "false" },
                logger
            }),
        err => err.status === 400
    );

    // Flag on -> never throws 400, renders default OTP template with brand name and logs warning
    const content = buildCardMessage({
        sender: firstPartySender,
        body,
        recipient: { fullName: "Anubhab Dutta" },
        customTpl: null,
        tplKey: "unknown_custom_tpl",
        env: {
            SYNC_TEMPLATE_FALLBACK_ENABLED: "true",
            SYNC_ENABLE_PER_MESSAGE_BRAND: "true",
            SYNC_FIRST_PARTY_KEY_PREFIXES: "sk_live_a1b2c3d4"
        },
        logger
    });

    assert.equal(content.kind, "otp");
    assert.equal(content.code, "482910");
    assert.equal(content.templateKey, "default_otp");
    assert.equal(content.templateFallbackFrom, "unknown_custom_tpl");
    assert.equal(content.senderName, "Qurix");
    assert.equal(content.deliveredBy, "Email Sender");
    assert.match(content.text, /482910/);
    assert.match(content.text, /Qurix/);
    assert.equal(warnings.length, 1);
});

test("buildCardMessage falls back to default notice for unknown notification template when flag is on", () => {
    const warnings = [];
    const logger = { warn: (...args) => warnings.push(args) };
    const content = buildCardMessage({
        sender: thirdPartySender,
        body: {
            to: { email: "user@example.com" },
            kind: "notification",
            template: "missing_notice_tpl",
            title: "Order Update",
            text: "Your order shipped."
        },
        recipient: { fullName: "Anubhab" },
        customTpl: null,
        tplKey: "missing_notice_tpl",
        env: { SYNC_TEMPLATE_FALLBACK_ENABLED: "true" },
        logger
    });
    assert.equal(content.kind, "business");
    assert.equal(content.templateKey, "default_notice");
    assert.equal(content.templateFallbackFrom, "missing_notice_tpl");
    assert.equal(content.text, "Your order shipped.");
    assert.equal(warnings.length, 1);
});

test("validateMessageBody preserves optional brand and esAppId while validating required fields", () => {
    const parsed = validateMessageBody({
        to: { email: "user@example.com" },
        kind: "otp",
        code: "123456",
        ttlSeconds: 300,
        brand: { name: "Qurix", domain: "qurix.app" },
        esAppId: "65f1a2b3c4d5e6f7a8b9c0d1"
    });
    assert.equal(parsed.brand.name, "Qurix");
    assert.equal(parsed.esAppId, "65f1a2b3c4d5e6f7a8b9c0d1");
    assert.equal(parsed.code, "123456");
});
