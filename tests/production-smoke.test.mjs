import test from "node:test";
import assert from "node:assert/strict";

const baseUrl = process.env.APP_URL || "http://127.0.0.1:3000";

test("production workspace responds with the PropPilot application shell", async () => {
  const response = await fetch(baseUrl, { redirect: "manual" });
  assert.equal(response.status, 200, "homepage should return HTTP 200");

  const html = await response.text();
  assert.match(html, /<title>PropPilot AI \| Real Estate Workspace<\/title>/);
  assert.match(html, /The intelligent workspace for India's real estate professionals/);
  assert.match(html, /_next\/static\/chunks\/app\/page-/);
});
