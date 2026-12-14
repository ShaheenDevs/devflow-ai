import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { createOAuthServerRouter } from "../src/auth/oauth-server.js";

async function withServer(callback, options = {}) {
  const server = createApp(options).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  try { await callback("http://127.0.0.1:" + address.port); }
  finally { await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

function getWithHostHeader(baseUrl, hostHeader) {
  const url = new URL(baseUrl);
  return new Promise((resolve, reject) => {
    const request = http.request({ hostname: url.hostname, port: url.port, path: "/health", method: "GET", headers: { host: hostHeader } }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => { body += chunk; });
      response.on("end", () => resolve({ status: response.statusCode, body: JSON.parse(body) }));
    });
    request.on("error", reject);
    request.end();
  });
}

test("health reports MCP readiness without claiming GitHub OAuth readiness", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(baseUrl + "/health");
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.mcpTransport, "ready");
    assert.equal(body.githubOAuth, "not_configured");
    assert.equal(body.mcpOAuth, "not_configured");
    assert.equal(body.repositoryTools, "not_configured");
  });
});

test("requests with an untrusted Host header are rejected", async () => {
  await withServer(async (baseUrl) => {
    const response = await getWithHostHeader(baseUrl, "attacker.invalid");
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: "host_not_allowed" });
  });
});

test("malformed Host headers are rejected", async () => {
  await withServer(async (baseUrl) => {
    const response = await getWithHostHeader(baseUrl, "localhost?attacker.invalid");
    assert.equal(response.status, 403);
    assert.deepEqual(response.body, { error: "host_not_allowed" });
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

test("rate limiter returns 429 and Retry-After after the configured request count",async()=>{
 const {createRateLimiter}=await import("../src/security/rate-limit.js");
 const express=(await import("express")).default,app=express();
 app.use("/limited",createRateLimiter({windowMs:5000,max:2,keyGenerator:()=>"test-client"}));
 app.get("/limited",(_req,res)=>res.status(200).json({ok:true}));
 const server=app.listen(0,"127.0.0.1");await new Promise(r=>server.once("listening",r));
 try{const base="http://127.0.0.1:"+server.address().port;
  assert.equal((await fetch(base+"/limited")).status,200);
  assert.equal((await fetch(base+"/limited")).status,200);
  const blocked=await fetch(base+"/limited"),body=await blocked.json();
  assert.equal(blocked.status,429);assert.ok(blocked.headers.get("retry-after"));assert.equal(body.error,"rate_limit_exceeded");
 }finally{await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
});

test("liveness and readiness endpoints distinguish process and database health", async () => {
  await withServer(async (baseUrl) => {
    const live = await fetch(baseUrl + "/health/live");
    assert.equal(live.status, 200);
    assert.deepEqual(await live.json(), { status: "alive", service: "devflow-ai" });

    const ready = await fetch(baseUrl + "/health/ready");
    assert.equal(ready.status, 200);
    const body = await ready.json();
    assert.equal(body.status, "ready");
    assert.equal(body.dependencies.database, "not_configured");
  });

  await withServer(async (baseUrl) => {
    const response = await fetch(baseUrl + "/health/ready");
    assert.equal(response.status, 200);
  }, { models: { User: { sequelize: { async authenticate() { return true; } } } } });

  await withServer(async (baseUrl) => {
    const response = await fetch(baseUrl + "/health/ready");
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.equal(body.status, "not_ready");
    assert.equal(body.dependencies.database, "unavailable");
    assert.equal("message" in body, false);
  }, { models: { User: { sequelize: { async authenticate() { throw new Error("secret db details"); } } } } });
});

test("application mounts OAuth discovery at standard root paths and authorization under one /oauth prefix", async () => {
  const oauthServerRouter = createOAuthServerRouter({
    models: {},
    env: {
      PUBLIC_BASE_URL: "https://devflow.example",
      MCP_RESOURCE_URL: "https://devflow.example",
      SESSION_SIGNING_KEY: "s".repeat(64),
    },
  });

  await withServer(async (baseUrl) => {
    const authorizationMetadata = await fetch(baseUrl + "/.well-known/oauth-authorization-server");
    assert.equal(authorizationMetadata.status, 200);
    const metadata = await authorizationMetadata.json();
    assert.equal(metadata.issuer, "https://devflow.example");
    assert.equal(metadata.authorization_endpoint, "https://devflow.example/oauth/authorize");
    assert.equal(metadata.token_endpoint, "https://devflow.example/oauth/token");

    const resourceMetadata = await fetch(baseUrl + "/.well-known/oauth-protected-resource");
    assert.equal(resourceMetadata.status, 200);
    assert.equal((await resourceMetadata.json()).resource, "https://devflow.example");

    const authorize = await fetch(baseUrl + "/oauth/authorize");
    assert.equal(authorize.status, 400);

    const doubledAuthorization = await fetch(baseUrl + "/oauth/oauth/authorize");
    assert.equal(doubledAuthorization.status, 404);
    const prefixedMetadata = await fetch(baseUrl + "/oauth/.well-known/oauth-authorization-server");
    assert.equal(prefixedMetadata.status, 404);
  }, { oauthServerRouter });
});
