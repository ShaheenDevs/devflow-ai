import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createOpaqueValue, createPkceChallenge, decryptSecret, encryptSecret, verifyPkceChallenge } from "../src/auth/crypto.js";
import { createGithubOAuthClient } from "../src/github/oauth.js";
const encryptionKey = randomBytes(32).toString("base64");
test("opaque values are URL-safe, cryptographically random, and correctly sized", () => {
  const a = createOpaqueValue(); const b = createOpaqueValue();
  assert.match(a, /^[A-Za-z0-9_-]+$/); assert.equal(Buffer.from(a, "base64url").length, 32); assert.notEqual(a, b);
});
test("PKCE challenge uses S256 and rejects mismatches", () => {
  const verifier = createOpaqueValue(48); const challenge = createPkceChallenge(verifier);
  assert.match(challenge, /^[A-Za-z0-9_-]{43}$/); assert.equal(verifyPkceChallenge(verifier, challenge), true);
  assert.equal(verifyPkceChallenge("wrong-verifier-value-that-is-long-enough-123", challenge), false);
  assert.equal(verifyPkceChallenge("short", challenge), false);
});
test("AES-256-GCM encrypts secrets and detects tampering or wrong keys", () => {
  const encrypted = encryptSecret("ghu_sensitive-token", encryptionKey);
  assert.notEqual(encrypted, "ghu_sensitive-token"); assert.equal(decryptSecret(encrypted, encryptionKey), "ghu_sensitive-token");
  assert.throws(() => decryptSecret(encrypted, randomBytes(32).toString("base64")));
  const parts = encrypted.split("."); parts[3] = (parts[3][0] === "A" ? "B" : "A") + parts[3].slice(1);
  assert.throws(() => decryptSecret(parts.join("."), encryptionKey));
});
test("encryption rejects malformed keys and empty secrets", () => {
  assert.throws(() => encryptSecret("secret", "not-a-key")); assert.throws(() => encryptSecret("", encryptionKey));
});
test("GitHub authorization URL requires state and PKCE S256", () => {
  const client = createGithubOAuthClient({ clientId: "client", clientSecret: "secret", redirectUri: "https://devflow.example.com/github/callback", fetchImpl: async () => { throw new Error("unexpected network"); } });
  const url = new URL(client.createAuthorizationUrl({ state: "one-time-state", codeChallenge: "A".repeat(43) }));
  assert.equal(url.origin, "https://github.com"); assert.equal(url.searchParams.get("state"), "one-time-state");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("scope"), "offline_access"); assert.equal(url.searchParams.get("code_challenge"), "A".repeat(43));
  assert.throws(() => client.createAuthorizationUrl({ state: "state", codeChallenge: "bad" }));
});
test("GitHub authorization code exchange sends PKCE verifier and returns token expiry data", async () => {
  let request;
  const client = createGithubOAuthClient({ clientId: "client", clientSecret: "secret", redirectUri: "https://devflow.example.com/github/callback",
    fetchImpl: async (url, options) => { request = { url, options }; return { ok: true, json: async () => ({ access_token: "ghu_access", token_type: "bearer", expires_in: 28800, refresh_token: "ghr_refresh", refresh_token_expires_in: 15897600, scope: "" }) }; } });
  const token = await client.exchangeCode({ code: "one-time-code", codeVerifier: "v".repeat(48) });
  const body = new URLSearchParams(request.options.body);
  assert.equal(request.url, "https://github.com/login/oauth/access_token"); assert.equal(body.get("code_verifier"), "v".repeat(48));
  assert.equal(body.get("client_secret"), "secret"); assert.equal(token.accessToken, "ghu_access");
  assert.equal(token.refreshToken, "ghr_refresh"); assert.equal(token.expiresIn, 28800);
});
test("GitHub refresh rotates using the refresh_token grant", async () => {
  let body;
  const client = createGithubOAuthClient({ clientId: "client", clientSecret: "secret", redirectUri: "https://devflow.example.com/github/callback",
    fetchImpl: async (_url, options) => { body = new URLSearchParams(options.body); return { ok: true, json: async () => ({ access_token: "ghu_new", token_type: "bearer", expires_in: 28800, refresh_token: "ghr_rotated", refresh_token_expires_in: 15897600 }) }; } });
  const token = await client.refreshAccessToken({ refreshToken: "ghr_old" });
  assert.equal(body.get("grant_type"), "refresh_token"); assert.equal(body.get("refresh_token"), "ghr_old"); assert.equal(token.refreshToken, "ghr_rotated");
});
test("GitHub profile lookup uses bearer auth and returns minimal identity", async () => {
  let headers;
  const client = createGithubOAuthClient({ clientId: "client", clientSecret: "secret", redirectUri: "https://devflow.example.com/github/callback",
    fetchImpl: async (_url, options) => { headers = options.headers; return { ok: true, json: async () => ({ id: 123, login: "developer", avatar_url: "https://avatars.githubusercontent.com/u/123" }) }; } });
  assert.deepEqual(await client.fetchAuthenticatedUser({ accessToken: "ghu_access" }), { id: 123, login: "developer", avatarUrl: "https://avatars.githubusercontent.com/u/123" });
  assert.equal(headers.authorization, "Bearer ghu_access");
});
test("GitHub provider errors are normalized without returning provider details", async () => {
  const client = createGithubOAuthClient({ clientId: "client", clientSecret: "secret", redirectUri: "https://devflow.example.com/github/callback",
    fetchImpl: async () => ({ ok: false, json: async () => ({ error: "bad_verification_code", error_description: "sensitive detail" }) }) });
  await assert.rejects(client.exchangeCode({ code: "bad", codeVerifier: "v".repeat(48) }), (error) => error.message === "GitHub token exchange failed.");
});
