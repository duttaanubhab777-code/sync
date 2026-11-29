// Run with: node --test test/api-key.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { generateApiKey, parseApiKey, keyMatches, encryptApiKey, decryptApiKey } from "../src/utils/apiKey.js";

test("generateApiKey produces a valid sk_live_ key that parses and matches", () => {
    const { key, prefix, hash } = generateApiKey();
    assert.match(prefix, /^sk_live_[0-9a-f]{8}$/);
    assert.match(hash, /^[0-9a-f]{64}$/);
    assert.equal(key.startsWith(`${prefix}_`), true);

    const parsed = parseApiKey(key);
    assert.ok(parsed);
    assert.equal(parsed.prefix, prefix);
    assert.equal(keyMatches(parsed.secret, hash), true);
});

test("keyMatches rejects wrong secrets and malformed hashes safely", () => {
    const { key, hash } = generateApiKey();
    const parsed = parseApiKey(key);
    assert.equal(keyMatches(parsed.secret + "x", hash), false);
    assert.equal(keyMatches("", hash), false);
    assert.equal(keyMatches(parsed.secret, ""), false);
    assert.equal(keyMatches(parsed.secret, "revoked"), false);
    assert.equal(keyMatches(parsed.secret, "0".repeat(32)), false);
    assert.equal(keyMatches(parsed.secret, "0".repeat(64)), false);
});

test("parseApiKey rejects invalid prefixes and short secrets", () => {
    assert.equal(parseApiKey(""), null);
    assert.equal(parseApiKey("pk_live_12345678_abcdefghijklmnopqrstuvwxyz"), null);
    assert.equal(parseApiKey("sk_live_ZZZZZZZZ_abcdefghijklmnopqrstuvwxyz"), null);
    assert.equal(parseApiKey("sk_live_12345678_short"), null);
});

test("encryptApiKey and decryptApiKey round-trip cleanly without changing the key", () => {
    process.env.JWT_SECRET = "test-secret-for-aes-gcm-roundtrip";
    const { key } = generateApiKey();
    const encrypted = encryptApiKey(key);
    assert.notEqual(encrypted, key);
    assert.equal(decryptApiKey(encrypted), key);
    assert.equal(decryptApiKey("bad-blob"), null);
});
