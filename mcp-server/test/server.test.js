import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/index.js";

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
