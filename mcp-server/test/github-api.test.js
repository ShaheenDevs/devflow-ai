import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createGithubApi } from "../src/github/api.js";
import { encryptSecret } from "../src/auth/crypto.js";

const key = randomBytes(32).toString("base64");
function fixture({ expiresAt = null, refreshToken = null, revokedAt = null } = {}) {
  const row = {
    userId: "user-a",
    encryptedAccessToken: encryptSecret("user-a-token", key),
    encryptedRefreshToken: refreshToken ? encryptSecret(refreshToken, key) : null,
    accessTokenExpiresAt: expiresAt,
    revokedAt,
  };
  const calls = [];
  const models = {
    GithubConnection: {
      async findOne({ where }) {
        assert.equal(where.userId, "user-a");
        assert.equal(where.revokedAt, null);
        return revokedAt ? null : row;
      },
      async update(values, { where }) {
        if (where.userId !== row.userId || where.revokedAt !== null || row.encryptedRefreshToken !== where.encryptedRefreshToken) return [0];
        Object.assign(row, values);
        return [1];
      },
    },
  };
  const fetchImpl = async (url, options) => {
    calls.push({ url: String(url), options });
    const pathname = new URL(url).pathname;
    let body;
    if (pathname === "/user/repos") body = [{ id: 1, name: "repo", full_name: "alice/repo", private: true, default_branch: "main", html_url: "https://github.com/alice/repo", updated_at: "2026-12-13T00:00:00Z" }];
    else if (pathname === "/repos/alice/repo") body = { id: 1, name: "repo", full_name: "alice/repo", private: true, default_branch: "main", html_url: "https://github.com/alice/repo" };
    else if (pathname === "/repos/alice/repo/contents/README.md") body = { type: "file", name: "README.md", path: "README.md", sha: "abc", size: 5, html_url: "https://github.com/alice/repo/blob/main/README.md", encoding: "base64", content: Buffer.from("hello").toString("base64") };
    else if (pathname === "/repos/alice/repo/contents") body = [{ name: "src", path: "src", type: "dir", sha: "def" }];
    else if (pathname === "/repos/alice/repo/branches") body = [{ name: "main", protected: true, commit: { sha: "abc" } }];
    else if (pathname === "/repos/alice/repo/pulls") body = [{ number: 7, title: "Update", state: "open", draft: false, user: { login: "alice" }, head: { ref: "feature" }, base: { ref: "main" }, html_url: "https://github.com/alice/repo/pull/7" }];
    else if (pathname === "/repos/alice/repo/pulls/7") body = { number: 7, title: "Update", state: "open", user: { login: "alice" }, head: { ref: "feature", sha: "h", repo: { full_name: "alice/repo" } }, base: { ref: "main", sha: "b", repo: { full_name: "alice/repo" } }, html_url: "https://github.com/alice/repo/pull/7" };
    else body = {};
    return { ok: true, status: 200, headers: { get: () => null }, json: async () => body };
  };
  return { row, calls, models, fetchImpl };
}

test("repository, file, directory, branch and PR reads use only the authenticated user's token", async () => {
  const f = fixture();
  const api = createGithubApi({ models: f.models, encryptionKey: key, fetchImpl: f.fetchImpl });
  const repos = await api.listRepositories({ userId: "user-a" });
  assert.equal(repos.repositories[0].fullName, "alice/repo");
  assert.equal((await api.getRepository({ userId: "user-a", repository: "alice/repo" })).defaultBranch, "main");
  assert.equal((await api.getFile({ userId: "user-a", repository: "alice/repo", path: "README.md" })).content, "hello");
  assert.equal((await api.listDirectory({ userId: "user-a", repository: "alice/repo" })).entries[0].name, "src");
  assert.equal((await api.listBranches({ userId: "user-a", repository: "alice/repo" })).branches[0].name, "main");
  assert.equal((await api.listPullRequests({ userId: "user-a", repository: "alice/repo" })).pullRequests[0].number, 7);
  assert.equal((await api.getPullRequest({ userId: "user-a", repository: "alice/repo", pullNumber: 7 })).head.ref, "feature");
  assert.ok(f.calls.every((call) => call.options.headers.authorization === "Bearer user-a-token"));
  assert.ok(f.calls.every((call) => new URL(call.url).origin === "https://api.github.com"));
});

test("repository and path traversal, malformed refs and invalid pagination are rejected before network access", async () => {
  const f = fixture();
  const api = createGithubApi({ models: f.models, encryptionKey: key, fetchImpl: f.fetchImpl });
  await assert.rejects(api.getRepository({ userId: "user-a", repository: "alice/../private" }), /valid owner/);
  await assert.rejects(api.getFile({ userId: "user-a", repository: "alice/repo", path: "../secrets" }), /path is invalid/);
  await assert.rejects(api.getFile({ userId: "user-a", repository: "alice/repo", path: "a\\\\b" }), /path is invalid/);
  await assert.rejects(api.listBranches({ userId: "user-a", repository: "alice/repo", page: 11 }), /Page must/);
  await assert.rejects(api.listPullRequests({ userId: "user-a", repository: "alice/repo", state: "merged" }), /state must/);
  assert.equal(f.calls.length, 0);
});

test("revoked or missing GitHub connection is rejected and no user can be selected by request data", async () => {
  const f = fixture({ revokedAt: new Date() });
  const api = createGithubApi({ models: f.models, encryptionKey: key, fetchImpl: f.fetchImpl });
  await assert.rejects(api.listRepositories({ userId: "user-a" }), /active GitHub connection/);
  await assert.rejects(api.listRepositories({}), /Authentication is required/);
  assert.equal(f.calls.length, 0);
});

test("near-expiry credentials refresh with compare-and-swap and use the new token", async () => {
  const f = fixture({ expiresAt: new Date(Date.now() + 10_000), refreshToken: "old-refresh" });
  let refreshCalls = 0;
  const oauthClient = { async refreshAccessToken({ refreshToken }) { refreshCalls++; assert.equal(refreshToken, "old-refresh"); return { accessToken: "new-access", refreshToken: "new-refresh", expiresIn: 3600 }; } };
  const api = createGithubApi({ models: f.models, encryptionKey: key, fetchImpl: f.fetchImpl, oauthClient, now: () => new Date() });
  await api.listRepositories({ userId: "user-a" });
  assert.equal(refreshCalls, 1);
  assert.equal(f.calls[0].options.headers.authorization, "Bearer new-access");
  assert.notEqual(f.row.encryptedAccessToken, "new-access");
});

test("GitHub API failures are mapped without exposing response bodies", async () => {
  const f = fixture();
  const fetchImpl = async () => ({ ok: false, status: 404, headers: { get: () => null }, json: async () => ({ message: "private repo details" }) });
  const api = createGithubApi({ models: f.models, encryptionKey: key, fetchImpl });
  await assert.rejects(api.getRepository({ userId: "user-a", repository: "alice/repo" }), (error) => {
    assert.match(error.message, /not found or is not accessible/);
    assert.doesNotMatch(error.message, /private repo details/);
    return true;
  });
});
