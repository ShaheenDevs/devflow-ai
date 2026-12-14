import test from "node:test";
import assert from "node:assert/strict";
import { validateRuntimeConfig } from "../src/config/runtime.js";

function productionEnv(overrides = {}) {
  return {
    NODE_ENV: "production",
    PORT: "3000",
    HOST: "0.0.0.0",
    ALLOWED_HOSTS: "devflow.example.com,localhost",
    DB_HOST: "mysql.internal",
    DB_PORT: "3306",
    DB_NAME: "devflow",
    DB_USERNAME: "devflow",
    DB_PASSWORD: "db-password",
    GITHUB_APP_CLIENT_ID: "Iv1.example",
    GITHUB_APP_CLIENT_SECRET: "github-client-secret",
    GITHUB_APP_CALLBACK_URL: "https://devflow.example.com/auth/github/callback",
    TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
    SESSION_SIGNING_KEY: "s".repeat(64),
    PUBLIC_BASE_URL: "https://devflow.example.com",
    MCP_RESOURCE_URL: "https://devflow.example.com",
    ...overrides,
  };
}

test("development mode permits public-only server configuration", () => {
  assert.deepEqual(validateRuntimeConfig({ NODE_ENV: "development" }), {
    dbReady: false,
    githubReady: false,
    oauthReady: false,
  });
});

test("production accepts a complete and valid HTTPS deployment configuration", () => {
  assert.deepEqual(validateRuntimeConfig(productionEnv()), {
    dbReady: true,
    githubReady: true,
    oauthReady: true,
  });
});

test("production fails closed when database or provider credentials are missing", () => {
  assert.throws(
    () => validateRuntimeConfig(productionEnv({
      DB_PASSWORD: "",
      GITHUB_APP_CLIENT_SECRET: "",
    })),
    /MySQL credentials.*GitHub App client credentials/,
  );
});

test("production rejects an invalid encryption key or short session key", () => {
  assert.throws(
    () => validateRuntimeConfig(productionEnv({
      TOKEN_ENCRYPTION_KEY: "not-a-key",
      SESSION_SIGNING_KEY: "short",
    })),
    /32-byte base64 TOKEN_ENCRYPTION_KEY.*SESSION_SIGNING_KEY/,
  );
});

test("production requires canonical HTTPS origins and the exact same-origin callback", () => {
  assert.throws(
    () => validateRuntimeConfig(productionEnv({
      PUBLIC_BASE_URL: "http://devflow.example.com",
      GITHUB_APP_CALLBACK_URL: "https://other.example.com/callback",
    })),
    /PUBLIC_BASE_URL.*GITHUB_APP_CALLBACK_URL/,
  );
});

test("production requires its public hostname in the Host allowlist", () => {
  assert.throws(
    () => validateRuntimeConfig(productionEnv({ ALLOWED_HOSTS: "localhost" })),
    /ALLOWED_HOSTS/,
  );
});

test("production rejects invalid listener and database ports", () => {
  assert.throws(
    () => validateRuntimeConfig(productionEnv({ PORT: "70000", DB_PORT: "0" })),
    /PORT.*DB_PORT/,
  );
});
