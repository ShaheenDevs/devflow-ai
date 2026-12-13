import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

async function withServer(callback) {
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  try { await callback("http://127.0.0.1:" + address.port); }
  finally { await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

test("health reports MCP readiness without claiming GitHub OAuth readiness", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(baseUrl + "/health");
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.mcpTransport, "ready");
    assert.equal(body.githubOAuth, "not_implemented");
    assert.equal(body.repositoryTools, "disabled");
  });
});

test("requests with an untrusted Host header are rejected", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(baseUrl + "/health", { headers: { host: "attacker.invalid" } });
    const body = await response.json();
    assert.equal(response.status, 403);
    assert.deepEqual(body, { error: "host_not_allowed" });
  });
});


test("malformed Host headers are rejected", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(baseUrl + "/health", { headers: { host: "localhost?attacker.invalid" } });
    const body = await response.json();
    assert.equal(response.status, 403);
    assert.deepEqual(body, { error: "host_not_allowed" });
  });
});

test("MCP endpoint rejects non-POST methods", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(baseUrl + "/mcp");
    const body = await response.json();
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("allow"), "POST");
    assert.equal(body.error, "method_not_allowed");
  });
});

test("oversized JSON request is rejected", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(baseUrl + "/mcp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ payload: "x".repeat(1024 * 1024 + 10) }) });
    assert.equal(response.status, 413);
  });
});

test("malformed JSON is rejected without leaking parser details", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(baseUrl + "/mcp", { method: "POST", headers: { "content-type": "application/json" }, body: "{invalid" });
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.deepEqual(body, { error: "invalid_json" });
  });
});
