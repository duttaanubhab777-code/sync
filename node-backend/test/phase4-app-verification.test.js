// Run with: node --test test/phase4-app-verification.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
    canTransitionVerification,
    checkAppNameAllowed,
    detectIdentityChange,
    generateDomainVerifyToken,
    getDefaultVerificationState,
    verifyDomainDnsTxt,
    verifyDomainWellKnown
} from "../../shared/app-verification.js";

test("checkAppNameAllowed blocks reserved names (Sync, Email Sender, banks, big brands) even in auto mode", () => {
    for (const bad of ["Sync", "Email Sender", "SBI", "HDFC", "Google", "WhatsApp", "RBI", "Admin"]) {
        const res = checkAppNameAllowed(bad);
        assert.equal(res.allowed, false, `${bad} must be blocked`);
    }
    const ok = checkAppNameAllowed("Beyonder Ai");
    assert.equal(ok.allowed, true);
    assert.equal(ok.needsReview, false);

    const flagged = checkAppNameAllowed("FastPay Wallet");
    assert.equal(flagged.allowed, true);
    assert.equal(flagged.needsReview, true);
});

test("getDefaultVerificationState flips between auto_approved and pending with a single env switch", () => {
    assert.equal(getDefaultVerificationState({}), "auto_approved");
    assert.equal(getDefaultVerificationState({ SYNC_REQUIRE_APPROVAL_MODE: "false" }), "auto_approved");
    assert.equal(getDefaultVerificationState({ SYNC_REQUIRE_APPROVAL_MODE: "true" }), "pending");
});

test("verification state machine blocks owner self-approval and enforces domain verification before admin approval", () => {
    // Owner cannot approve, reject, or revoke
    assert.equal(
        canTransitionVerification({ from: "pending", to: "approved", actorRole: "owner", domainVerified: true }).ok,
        false
    );
    assert.equal(
        canTransitionVerification({ from: "approved", to: "revoked", actorRole: "owner" }).ok,
        false
    );
    // Owner can request verification (auto_approved -> pending)
    assert.equal(
        canTransitionVerification({ from: "auto_approved", to: "pending", actorRole: "owner" }).ok,
        true
    );
    // Admin cannot approve without verified domain
    assert.equal(
        canTransitionVerification({ from: "pending", to: "approved", actorRole: "admin", domainVerified: false }).ok,
        false
    );
    // Admin CAN approve once domain is verified
    assert.equal(
        canTransitionVerification({ from: "pending", to: "approved", actorRole: "admin", domainVerified: true }).ok,
        true
    );
    // Admin CAN revoke an approved app
    assert.equal(
        canTransitionVerification({ from: "approved", to: "revoked", actorRole: "admin" }).ok,
        true
    );
});

test("detectIdentityChange catches name, domain, or logoUrl changes to trigger re-review", () => {
    const existing = { name: "Qurix", domain: "qurix.app", logoUrl: "https://cdn.qurix.app/a.png" };
    assert.equal(detectIdentityChange(existing, existing).changed, false);

    const logoDiff = detectIdentityChange(existing, { ...existing, logoUrl: "https://cdn.qurix.app/b.png" });
    assert.equal(logoDiff.changed, true);
    assert.equal(logoDiff.domainChanged, false);
    assert.deepEqual(logoDiff.fields, ["logoUrl"]);

    const domainDiff = detectIdentityChange(existing, { ...existing, domain: "newqurix.app" });
    assert.equal(domainDiff.changed, true);
    assert.equal(domainDiff.domainChanged, true);
});

test("verifyDomainWellKnown verifies token over HTTPS and rejects localhost/private hosts", async () => {
    const token = generateDomainVerifyToken();
    assert.match(token, /^sync-verify=[0-9a-f]{32}$/);

    // Rejects localhost (SSRF protection)
    const localRes = await verifyDomainWellKnown({ domain: "localhost", expectedToken: token });
    assert.equal(localRes.verified, false);

    // Succeeds when .well-known/sync-verify.txt contains exact token
    const okRes = await verifyDomainWellKnown({
        domain: "qurix.app",
        expectedToken: token,
        fetchImpl: async url => {
            assert.equal(url, "https://qurix.app/.well-known/sync-verify.txt");
            return { ok: true, status: 200, text: async () => `# sync verify\n${token}\n` };
        }
    });
    assert.equal(okRes.verified, true);
    assert.equal(okRes.method, "well_known");

    // Fails when token mismatches
    const mismatchRes = await verifyDomainWellKnown({
        domain: "qurix.app",
        expectedToken: token,
        fetchImpl: async () => ({ ok: true, status: 200, text: async () => "sync-verify=wrong" })
    });
    assert.equal(mismatchRes.verified, false);

    // DNS TXT helper works with mocked resolver
    const dnsOk = await verifyDomainDnsTxt({
        domain: "qurix.app",
        expectedToken: token,
        resolveTxtImpl: async host => {
            assert.equal(host, "_sync-verify.qurix.app");
            return [[token]];
        }
    });
    assert.equal(dnsOk.verified, true);
});
