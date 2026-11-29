// Run with: node --test test/business-name.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
    assertBusinessNameAllowed,
    isReservedBusinessName,
    needsBusinessNameReview,
    normalizeBusinessName,
    normalizeWebsiteUrl
} from "../src/utils/businessName.js";

test("normalizeBusinessName collapses whitespace and strips invisible Unicode", () => {
    assert.equal(normalizeBusinessName("  Acme\u200b   Stores  "), "Acme Stores");
    assert.equal(normalizeBusinessName("বাংলা   দোকান"), "বাংলা দোকান");
});

test("isReservedBusinessName blocks phishing and reserved brand names", () => {
    assert.equal(isReservedBusinessName("Sync"), true);
    assert.equal(isReservedBusinessName("S.y.n.c"), true);
    assert.equal(isReservedBusinessName("Google"), true);
    assert.equal(isReservedBusinessName("SBI"), true);
    assert.equal(isReservedBusinessName("Acme Stores"), false);
});

test("needsBusinessNameReview flags sensitive keywords for admin attention", () => {
    assert.equal(needsBusinessNameReview("Sync Helper"), true);
    assert.equal(needsBusinessNameReview("Metro Bank Support"), true);
    assert.equal(needsBusinessNameReview("Acme Coffee"), false);
});

test("assertBusinessNameAllowed validates length, charset, and reserved list", () => {
    assert.equal(assertBusinessNameAllowed("  Acme & Co. "), "Acme & Co.");
    assert.throws(() => assertBusinessNameAllowed("A"), /2–60 characters/);
    assert.throws(() => assertBusinessNameAllowed("Sync"), /reserved/i);
    assert.throws(() => assertBusinessNameAllowed("<script>"), /unsupported/i);
});

test("normalizeWebsiteUrl normalizes valid URLs and rejects unsafe schemes", () => {
    assert.equal(normalizeWebsiteUrl(""), "");
    assert.equal(normalizeWebsiteUrl("acme.com"), "https://acme.com");
    assert.equal(normalizeWebsiteUrl("https://shop.acme.com/"), "https://shop.acme.com");
    assert.throws(() => normalizeWebsiteUrl("javascript:alert(1)"), /valid|http/i);
    assert.throws(() => normalizeWebsiteUrl("localhost"), /domain/i);
});
