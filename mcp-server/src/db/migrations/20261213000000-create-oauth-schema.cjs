"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const { DataTypes } = Sequelize;
    await queryInterface.createTable("users", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      github_user_id: { type: DataTypes.BIGINT, allowNull: false, unique: true },
      github_login: { type: DataTypes.STRING(39), allowNull: false },
      avatar_url: { type: DataTypes.STRING(2048), allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });

    await queryInterface.createTable("github_connections", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      user_id: { type: DataTypes.UUID, allowNull: false, unique: true, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
      github_user_id: { type: DataTypes.BIGINT, allowNull: false, unique: true },
      encrypted_access_token: { type: DataTypes.TEXT, allowNull: true },
      encrypted_refresh_token: { type: DataTypes.TEXT, allowNull: true },
      access_token_expires_at: { type: DataTypes.DATE, allowNull: true },
      refresh_token_expires_at: { type: DataTypes.DATE, allowNull: true },
      token_key_version: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "v1" },
      permissions: { type: DataTypes.JSON, allowNull: true },
      connected_at: { type: DataTypes.DATE, allowNull: false },
      revoked_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });

    await queryInterface.createTable("oauth_states", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      state_hash: { type: DataTypes.CHAR(64), allowNull: false, unique: true },
      user_id: { type: DataTypes.UUID, allowNull: true, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
      flow: { type: DataTypes.ENUM("github_login", "github_link", "mcp_authorize"), allowNull: false },
      code_challenge: { type: DataTypes.CHAR(43), allowNull: false },
      redirect_uri: { type: DataTypes.STRING(2048), allowNull: false },
      resource: { type: DataTypes.STRING(2048), allowNull: true },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      consumed_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex("oauth_states", ["user_id", "flow"]);
    await queryInterface.addIndex("oauth_states", ["expires_at"]);

    await queryInterface.createTable("oauth_authorization_codes", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      code_hash: { type: DataTypes.CHAR(64), allowNull: false, unique: true },
      user_id: { type: DataTypes.UUID, allowNull: false, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
      client_id: { type: DataTypes.STRING(512), allowNull: false },
      redirect_uri: { type: DataTypes.STRING(2048), allowNull: false },
      resource: { type: DataTypes.STRING(2048), allowNull: false },
      code_challenge: { type: DataTypes.CHAR(43), allowNull: false },
      scopes: { type: DataTypes.JSON, allowNull: false },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      consumed_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex("oauth_authorization_codes", ["user_id", "expires_at"]);

    await queryInterface.createTable("oauth_access_tokens", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      token_hash: { type: DataTypes.CHAR(64), allowNull: false, unique: true },
      user_id: { type: DataTypes.UUID, allowNull: false, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
      client_id: { type: DataTypes.STRING(512), allowNull: false },
      audience: { type: DataTypes.STRING(2048), allowNull: false },
      scopes: { type: DataTypes.JSON, allowNull: false },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      revoked_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex("oauth_access_tokens", ["user_id", "expires_at"]);

    await queryInterface.createTable("security_audit_events", {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      user_id: { type: DataTypes.UUID, allowNull: true, references: { model: "users", key: "id" }, onDelete: "SET NULL" },
      event_type: { type: DataTypes.STRING(100), allowNull: false },
      outcome: { type: DataTypes.ENUM("success", "denied", "failure"), allowNull: false },
      subject_type: { type: DataTypes.STRING(100), allowNull: true },
      subject_id: { type: DataTypes.STRING(255), allowNull: true },
      metadata: { type: DataTypes.JSON, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex("security_audit_events", ["user_id", "created_at"]);
    await queryInterface.addIndex("security_audit_events", ["event_type", "created_at"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("security_audit_events");
    await queryInterface.dropTable("oauth_access_tokens");
    await queryInterface.dropTable("oauth_authorization_codes");
    await queryInterface.dropTable("oauth_states");
    await queryInterface.dropTable("github_connections");
    await queryInterface.dropTable("users");
  },
};
