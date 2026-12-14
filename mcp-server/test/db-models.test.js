import test from "node:test";
import assert from "node:assert/strict";
import { Sequelize } from "sequelize";
import { defineModels } from "../src/db/models.js";

test("OAuth persistence models define unique user and token boundaries", async () => {
  const sequelize = new Sequelize("devflow_test", "test", "test", { dialect: "mysql", logging: false });
  try {
    const models = defineModels(sequelize);
    assert.deepEqual(Object.keys(models).sort(), ["AccessToken", "AuditEvent", "AuthorizationCode", "BrowserSession", "GithubConnection", "OAuthState", "RateLimitBucket", "User"].sort());
    assert.equal(models.User.rawAttributes.githubUserId.unique, true);
    assert.equal(models.GithubConnection.rawAttributes.userId.unique, undefined);
    assert.equal(models.GithubConnection.rawAttributes.isPrimary.defaultValue, true);
    assert.equal(models.GithubConnection.rawAttributes.githubLogin.allowNull, true);
    assert.equal(models.BrowserSession.rawAttributes.sessionIdHash.unique, true);
    assert.equal(models.GithubConnection.rawAttributes.encryptedAccessToken.type.key, "TEXT");
    assert.equal(models.GithubConnection.rawAttributes.encryptedRefreshToken.allowNull, true);
    assert.equal(models.OAuthState.rawAttributes.stateHash.unique, true);
    assert.equal(models.OAuthState.rawAttributes.consumedAt.allowNull, true);
    assert.equal(models.AuthorizationCode.rawAttributes.codeHash.unique, true);
    assert.equal(models.AuthorizationCode.rawAttributes.codeChallenge.allowNull, false);
    assert.equal(models.AccessToken.rawAttributes.tokenHash.unique, true);
    assert.equal(models.AccessToken.rawAttributes.audience.allowNull, false);
    assert.equal(models.AuditEvent.rawAttributes.metadata.type.key, "JSON");
    assert.equal(models.GithubConnection.associations.DevflowUser.associationType, "BelongsTo");
  } finally {
    await sequelize.close();
  }
});

test("database configuration fails closed when required MySQL settings are absent", async () => {
  const { createDatabase } = await import("../src/db/index.js");
  assert.throws(() => createDatabase({}), /DB_HOST is required/);
});
