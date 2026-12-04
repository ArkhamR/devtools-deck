import test from "node:test";
import assert from "node:assert/strict";
import {
  contrastRatio,
  diffJson,
  inspectJwt,
  parseHexColor,
  parseTimestamp,
  rgbToHsl,
  runRegexLab,
  shaDigestHex,
  sortJsonKeys,
} from "../src/tools.js";

test("sortJsonKeys recursively sorts object keys", () => {
  const sorted = sortJsonKeys({ b: 1, a: { z: 2, m: 3 } });
  assert.deepEqual(Object.keys(sorted), ["a", "b"]);
  assert.deepEqual(Object.keys(sorted.a), ["m", "z"]);
});

test("diffJson detects added, removed, and changed paths", () => {
  const diffs = diffJson({ a: 1, b: [1, 2], old: true }, { a: 2, b: [1, 2, 3], added: "ok" });
  const summary = diffs.map((d) => `${d.type}:${d.path}`);
  assert.ok(summary.includes("changed:$.a"));
  assert.ok(summary.includes("added:$.b[2]"));
  assert.ok(summary.includes("removed:$.old"));
  assert.ok(summary.includes("added:$.added"));
});

test("runRegexLab returns matches and capture groups safely", () => {
  const res = runRegexLab("([a-z]+)@([a-z]+)", "gi", "hi ran@dev and cat@box");
  assert.equal(res.error, null);
  assert.equal(res.matches.length, 2);
  assert.deepEqual(res.matches[0].groups, ["ran", "dev"]);
});

test("inspectJwt decodes header and payload", () => {
  const token =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
    "eyJzdWIiOiJhcmtoYW1yIiwiZXhwIjo0MTAyNDQ0ODAwfQ." +
    "sig";
  const parsed = inspectJwt(token);
  assert.equal(parsed.header.alg, "HS256");
  assert.equal(parsed.payload.sub, "arkhamr");
  assert.equal(parsed.expired, false);
});

test("color parsing, HSL conversion, and WCAG contrast ratio", () => {
  const black = parseHexColor("#000");
  assert.deepEqual(black, { hex: "#000000", r: 0, g: 0, b: 0 });
  assert.deepEqual(rgbToHsl(255, 255, 255), { h: 0, s: 0, l: 100 });
  const contrast = contrastRatio("#ffffff", "#000000");
  assert.equal(contrast.ratio, 21);
  assert.equal(contrast.aaaNormal, true);
});

test("parseTimestamp handles seconds and ISO strings", () => {
  const res = parseTimestamp("1700000000");
  assert.equal(res.seconds, 1700000000);
  assert.equal(res.iso, "2023-11-14T22:13:20.000Z");
});

test("shaDigestHex matches known SHA-256 vector", async () => {
  const digest = await shaDigestHex("abc", "SHA-256");
  assert.equal(digest, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
