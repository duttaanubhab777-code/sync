// Run with: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { parseAppBuild, buildsBehind } from "../src/utils/appVersion.js";

const WEBVIEW =
    "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36";

test("build number is read from the Android app User-Agent", () => {
    assert.equal(parseAppBuild(`${WEBVIEW} SyncApp/1.0.32`), 32);
    assert.equal(parseAppBuild(`${WEBVIEW} SyncApp/1.0.7`), 7);
    assert.equal(parseAppBuild(`SyncApp/1.0.120 extra`), 120);
});

test("old APK without a build number counts as build 0", () => {
    assert.equal(parseAppBuild(`${WEBVIEW} SyncApp/1.0`), 0);
});

test("web, PWA and missing User-Agent are not the app", () => {
    assert.equal(parseAppBuild(WEBVIEW), null);
    assert.equal(parseAppBuild(""), null);
    assert.equal(parseAppBuild(undefined), null);
});

test("buildsBehind", () => {
    assert.equal(buildsBehind(28, 32), 4);
    assert.equal(buildsBehind(32, 32), 0);
    assert.equal(buildsBehind(40, 32), 0);
    assert.equal(buildsBehind(0, 32), 32);
    assert.equal(buildsBehind(null, 32), null);
    assert.equal(buildsBehind(5, 0), null);
});
