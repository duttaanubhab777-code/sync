// Run with: node --test test/phase3-theme-registry.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
    BUILTIN_CARD_THEMES,
    DEFAULT_CARD_THEME_ID,
    computeCatalogueEtag,
    mergeThemeCatalogue,
    resolveCardTheme,
    validateThemeTokens
} from "../../shared/card-themes.js";
import { buildCardMessage, validateMessageBody } from "../../vercel-api/lib/message-helpers.js";

test("validateThemeTokens accepts safe whitelisted tokens and rejects HTML/CSS injection", () => {
    const ok = validateThemeTokens({
        id: "aurora_v2",
        label: "Aurora Custom",
        accentColor: "#8b5cf6",
        icon: "globe",
        layoutVariant: "neon",
        otpTemplate: "{{code}} is your {{business}} code."
    });
    assert.deepEqual(ok.errors, []);
    assert.equal(ok.clean.accentColor, "#8b5cf6");

    const bad = validateThemeTokens({
        id: "bad<script>",
        label: "Test",
        accentColor: "url(javascript:alert(1))",
        icon: "evil_svg",
        layoutVariant: "custom_css",
        otpTemplate: "<b>{{code}}</b>"
    });
    assert.ok(bad.errors.length >= 4);
});

test("mergeThemeCatalogue handles DB overrides, deprecated exclusion, deleted removal, and protects default theme", () => {
    const overrides = [
        { id: "aurora", version: 3, status: "active", accentColor: "#7c3aed" },
        { id: "brutal", version: 2, status: "deprecated" },
        { id: "ticket", version: 2, status: "deleted" },
        { id: DEFAULT_CARD_THEME_ID, version: 2, status: "deleted" } // must NOT delete default
    ];
    const activeOnly = mergeThemeCatalogue(overrides, { includeDeprecated: false });
    assert.equal(activeOnly.find(t => t.id === "aurora").version, 3);
    assert.equal(activeOnly.find(t => t.id === "aurora").accentColor, "#7c3aed");
    assert.equal(activeOnly.find(t => t.id === "brutal"), undefined);
    assert.equal(activeOnly.find(t => t.id === "ticket"), undefined);
    assert.ok(activeOnly.find(t => t.id === DEFAULT_CARD_THEME_ID), "Default theme must survive");

    const withDep = mergeThemeCatalogue(overrides, { includeDeprecated: true });
    assert.equal(withDep.find(t => t.id === "brutal").status, "deprecated");
    assert.equal(withDep.find(t => t.id === "ticket"), undefined);
});

test("resolveCardTheme falls back to modern on unknown or deleted theme without throwing", () => {
    const warnings = [];
    const logger = { warn: (...args) => warnings.push(args) };

    const unknown = resolveCardTheme({
        themeId: "deleted_or_missing_theme",
        catalogue: BUILTIN_CARD_THEMES,
        logger
    });
    assert.equal(unknown.id, DEFAULT_CARD_THEME_ID);
    assert.equal(unknown.fallbackFrom, "deleted_or_missing_theme");
    assert.equal(warnings.length, 1);

    const valid = resolveCardTheme({ themeId: "aurora", catalogue: BUILTIN_CARD_THEMES, logger });
    assert.equal(valid.id, "aurora");
    assert.equal(valid.version, 2);
    assert.equal(valid.palette.headerBg, '#7c3aed');
    assert.equal(valid.accentColor, "#8b5cf6");
    assert.equal(valid.fallbackFrom, undefined);
});

test("computeCatalogueEtag changes when a theme version or token changes", () => {
    const e1 = computeCatalogueEtag(BUILTIN_CARD_THEMES);
    const updated = mergeThemeCatalogue([{ id: "aurora", version: 2, status: "active", accentColor: "#7c3aed" }]);
    const e2 = computeCatalogueEtag(updated);
    assert.notEqual(e1, e2);
    assert.match(e1, /^W\/"themes-[0-9a-f]{16}"$/);
});

test("buildCardMessage pins theme snapshot on card only when SYNC_PHASE3_THEMES_ENABLED=true", () => {
    const sender = {
        _id: "s1",
        name: "Email Sender",
        keyPrefix: "sk_live_63f160a5",
        isFirstParty: true,
        identityUser: { avatar: "https://cdn.example.com/es.png" }
    };
    const body = validateMessageBody({
        to: { email: "u@example.com" },
        kind: "otp",
        code: "918273",
        brand: { name: "Beyonder Ai" },
        themeId: "aurora"
    });

    // Flag off -> no theme attached
    const off = buildCardMessage({
        sender,
        body,
        recipient: { fullName: "Anubhab" },
        env: { SYNC_ENABLE_PER_MESSAGE_BRAND: "true", SYNC_PHASE3_THEMES_ENABLED: "false" }
    });
    assert.equal(off.theme, undefined);

    // Flag on -> theme version pinned on message card
    const on = buildCardMessage({
        sender,
        body,
        recipient: { fullName: "Anubhab" },
        env: { SYNC_ENABLE_PER_MESSAGE_BRAND: "true", SYNC_PHASE3_THEMES_ENABLED: "true" }
    });
    assert.equal(on.theme.id, "aurora");
    assert.equal(on.theme.version, 2);
    assert.equal(on.theme.palette.headerBg, '#7c3aed');
    assert.equal(on.theme.accentColor, "#8b5cf6");
    assert.equal(on.theme.layoutVariant, "neon");
});
