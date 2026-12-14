import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { Sequelize, QueryTypes } from "sequelize";
import { randomBytes } from "node:crypto";
import { defineModels } from "../src/db/models.js";
import { createOAuthState, consumeOAuthState, issueAuthorizationCode, consumeAuthorizationCode, rotateGithubCredentials, decryptGithubCredential } from "../src/auth/persistence.js";
import { createOpaqueValue, createPkceChallenge, encryptSecret } from "../src/auth/crypto.js";
import { consumeSharedRateLimit } from "../src/security/rate-limit.js";

const packageDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = process.env;
const required = ["DB_HOST", "DB_NAME", "DB_USERNAME", "DB_PASSWORD"];
for (const key of required) {
  if (!env[key]) throw new Error(key + " is required for MySQL integration tests.");
}

function runMigration(command) {
  return execFileSync("npm", ["run", command], {
    cwd: packageDirectory,
    env: { ...env, NODE_ENV: "test" },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

test("MySQL 8 applies the complete schema, enforces constraints and rolls back cleanly", {
  timeout: 120_000,
}, async () => {
  const sequelize = new Sequelize(env.DB_NAME, env.DB_USERNAME, env.DB_PASSWORD, {
    host: env.DB_HOST,
    port: Number(env.DB_PORT || 3306),
    dialect: "mysql",
    logging: false,
    pool: { max: 2, min: 0 },
  });
  let migrated = false;

  try {
    await sequelize.authenticate();
    runMigration("db:migrate");
    migrated = true;

    const tables = await sequelize.query(
      "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?",
      { replacements: [env.DB_NAME], type: QueryTypes.SELECT },
    );
    const tableNames = new Set(tables.map((row) => row.TABLE_NAME));
    for (const name of [
      "users",
      "github_connections",
      "oauth_states",
      "oauth_authorization_codes",
      "oauth_access_tokens",
      "security_audit_events",
      "browser_sessions",
      "rate_limit_buckets",
      "SequelizeMeta",
    ]) {
      assert.ok(tableNames.has(name), "expected migrated table " + name);
    }

    const indexes = await sequelize.query("SHOW INDEX FROM github_connections", {
      type: QueryTypes.SELECT,
    });
    assert.ok(indexes.some((row) => row.Column_name === "github_user_id" && row.Non_unique === 0));
    assert.ok(!indexes.some((row) => row.Column_name === "user_id" && row.Non_unique === 0),
      "a user must be allowed to link multiple GitHub identities");

    const userId = "11111111-1111-4111-8111-111111111111";
    const now = new Date();
    await sequelize.query(
      "INSERT INTO users (id, github_user_id, github_login, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      { replacements: [userId, "700001", "integration-user", now, now] },
    );
    for (const [id, githubId] of [
      ["22222222-2222-4222-8222-222222222222", "700001"],
      ["33333333-3333-4333-8333-333333333333", "700002"],
    ]) {
      await sequelize.query(
        "INSERT INTO github_connections (id, user_id, github_user_id, token_key_version, connected_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        { replacements: [id, userId, githubId, "v1", now, now, now] },
      );
    }

    const linked = await sequelize.query(
      "SELECT COUNT(*) AS count FROM github_connections WHERE user_id = ?",
      { replacements: [userId], type: QueryTypes.SELECT },
    );
    assert.equal(Number(linked[0].count), 2);

    await assert.rejects(
      sequelize.query(
        "INSERT INTO github_connections (id, user_id, github_user_id, token_key_version, connected_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        { replacements: ["44444444-4444-4444-8444-444444444444", userId, "700002", "v1", now, now, now] },
      ),
      (error) =>
        error.name === "SequelizeUniqueConstraintError" ||
        /Duplicate entry/.test(error.message),
    );


    // Exercise real InnoDB compare-and-set behavior under concurrent OAuth use.
    const models = defineModels(sequelize);
    const encryptionKey = randomBytes(32).toString("base64");
    const state = createOpaqueValue();
    const stateVerifier = createOpaqueValue(48);
    await createOAuthState({
      models,
      state,
      flow: "github_login",
      codeChallenge: createPkceChallenge(stateVerifier),
      redirectUri: "https://devflow.example/callback",
      encryptionKey,
    });
    const stateAttempts = await Promise.allSettled(
      Array.from({ length: 8 }, () =>
        consumeOAuthState({ models, sequelize, state, flow: "github_login", encryptionKey }),
      ),
    );
    assert.equal(
      stateAttempts.filter((result) => result.status === "fulfilled").length,
      1,
      "only one concurrent request may consume an OAuth state",
    );

    const codeVerifier = createOpaqueValue(48);
    const authorization = await issueAuthorizationCode({
      models,
      userId,
      clientId: "mysql-concurrency-client",
      redirectUri: "https://client.example/callback",
      resource: "https://devflow.example/mcp",
      codeChallenge: createPkceChallenge(codeVerifier),
      scopes: ["github:read"],
    });
    const codeAttempts = await Promise.allSettled(
      Array.from({ length: 8 }, () =>
        consumeAuthorizationCode({
          models,
          sequelize,
          code: authorization.code,
          clientId: "mysql-concurrency-client",
          redirectUri: "https://client.example/callback",
          resource: "https://devflow.example/mcp",
          codeVerifier,
        }),
      ),
    );
    assert.equal(
      codeAttempts.filter((result) => result.status === "fulfilled").length,
      1,
      "only one concurrent request may exchange an authorization code",
    );

    // Refresh-token rotation is a compare-and-set update. Concurrent refreshes
    // using the same old ciphertext must have exactly one winner.
    const connectionId = "22222222-2222-4222-8222-222222222222";
    const oldRefreshCiphertext = encryptSecret("old-refresh-token", encryptionKey);
    await models.GithubConnection.update(
      { encryptedRefreshToken: oldRefreshCiphertext },
      { where: { id: connectionId } },
    );
    const rotationAttempts = await Promise.allSettled(
      Array.from({ length: 8 }, (_, index) =>
        rotateGithubCredentials({
          models,
          sequelize,
          userId,
          previousEncryptedRefreshToken: oldRefreshCiphertext,
          token: { accessToken: "access-" + index, refreshToken: "refresh-" + index },
          encryptionKey,
        }),
      ),
    );
    assert.equal(
      rotationAttempts.filter((result) => result.status === "fulfilled").length,
      1,
      "only one concurrent refresh may rotate a stored refresh token",
    );
    const rotatedConnection = await models.GithubConnection.findByPk(connectionId);
    assert.notEqual(decryptGithubCredential(rotatedConnection.encryptedRefreshToken, encryptionKey), "old-refresh-token");


    // Shared rate limiting uses one atomic InnoDB upsert across app instances.
    const rateKey = "a".repeat(64);
    const rateAttempts = await Promise.all(
      Array.from({ length: 32 }, () =>
        consumeSharedRateLimit({ models, key: rateKey, windowMs: 60_000, now }),
      ),
    );
    assert.equal(rateAttempts.length, 32);
    const sharedBucket = await models.RateLimitBucket.findByPk(rateKey);
    assert.equal(Number(sharedBucket.hitCount), 32, "all concurrent requests share one persistent counter");

    await sequelize.query(
      "INSERT INTO browser_sessions (id, session_id_hash, user_id, expires_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
      {
        replacements: [
          "55555555-5555-4555-8555-555555555555",
          "a".repeat(64),
          userId,
          new Date(Date.now() + 60_000),
          now,
          now,
        ],
      },
    );

    await sequelize.query("DELETE FROM users WHERE id = ?", { replacements: [userId] });
    const [remainingConnections, remainingSessions] = await Promise.all([
      sequelize.query("SELECT COUNT(*) AS count FROM github_connections WHERE user_id = ?", {
        replacements: [userId], type: QueryTypes.SELECT,
      }),
      sequelize.query("SELECT COUNT(*) AS count FROM browser_sessions WHERE user_id = ?", {
        replacements: [userId], type: QueryTypes.SELECT,
      }),
    ]);
    assert.equal(Number(remainingConnections[0].count), 0, "GitHub connections cascade on user deletion");
    assert.equal(Number(remainingSessions[0].count), 0, "browser sessions cascade on user deletion");
  } finally {
    if (migrated) {
      // The integration fixture intentionally creates multiple linked identities.
      // Remove fixture rows after the cascade assertions so the guarded rollback
      // can safely restore the historical one-connection-per-user constraint.
      await sequelize.query("DELETE FROM rate_limit_buckets");
      await sequelize.query("DELETE FROM oauth_states");
      await sequelize.query("DELETE FROM github_connections");
      await sequelize.query("DELETE FROM users");
    }
    await sequelize.close();
    if (migrated) {
      runMigration("db:migrate:undo:all");
      const verify = new Sequelize(env.DB_NAME, env.DB_USERNAME, env.DB_PASSWORD, {
        host: env.DB_HOST,
        port: Number(env.DB_PORT || 3306),
        dialect: "mysql",
        logging: false,
      });
      try {
        const remaining = await verify.query(
          "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME <> 'SequelizeMeta'",
          { replacements: [env.DB_NAME], type: QueryTypes.SELECT },
        );
        assert.deepEqual(remaining, [], "rollback must remove all application tables");
      } finally {
        await verify.close();
      }
    }
  }
});
