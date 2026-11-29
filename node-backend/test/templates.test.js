// Run with: node --test test/templates.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
    DEFAULT_OTP_TEMPLATE,
    cleanPlainText,
    renderTemplate,
    validateTemplate
} from "../../shared/templates.js";

test("validateTemplate accepts valid OTP and notification templates", () => {
    assert.deepEqual(
        validateTemplate({ body: DEFAULT_OTP_TEMPLATE, kind: "otp" }),
        []
    );
    assert.deepEqual(
        validateTemplate({
            title: "Order update",
            body: "Hi {{name}}, order {{vars.orderId}} shipped!",
            kind: "notification"
        }),
        []
    );
});

test("validateTemplate rejects HTML, unknown vars, long bodies, and OTP without {{code}}", () => {
    assert.ok(
        validateTemplate({ body: "<script>alert(1)</script>", kind: "notification" })
            .length > 0
    );
    assert.ok(
        validateTemplate({ body: "Code is {{secret}}", kind: "notification" })
            .length > 0
    );
    assert.ok(
        validateTemplate({ body: "Your login code arrived", kind: "otp" }).length > 0
    );
    assert.ok(
        validateTemplate({ body: "a".repeat(401), kind: "notification" }).length > 0
    );
});

test("renderTemplate strips control chars and preserves Bengali text", () => {
    const out = renderTemplate("হ্যালো {{name}}, কোড: {{code}} ({{vars.note}})", {
        name: "অনুভব",
        code: "493021",
        vars: { note: "৫\u0000 মিনিট" }
    });
    assert.equal(out, "হ্যালো অনুভব, কোড: 493021 (৫ মিনিট)");
    assert.equal(cleanPlainText("<b>hi</b>"), "bhi/b");
});
