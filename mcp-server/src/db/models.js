import { DataTypes } from "sequelize";

export function defineModels(sequelize) {
  const common = { timestamps: true, underscored: true, freezeTableName: true };

  const User = sequelize.define("DevflowUser", {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    githubUserId: { type: DataTypes.BIGINT, allowNull: false, unique: true, field: "github_user_id" },
    githubLogin: { type: DataTypes.STRING(39), allowNull: false, field: "github_login" },
    avatarUrl: { type: DataTypes.STRING(2048), allowNull: true, field: "avatar_url" },
  }, { ...common, tableName: "users" });

  const GithubConnection = sequelize.define("GithubConnection", {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    userId: { type: DataTypes.UUID, allowNull: false, field: "user_id" },
    githubUserId: { type: DataTypes.BIGINT, allowNull: false, field: "github_user_id" },
    isPrimary: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: "is_primary" },
    githubLogin: { type: DataTypes.STRING(39), allowNull: true, field: "github_login" },
    avatarUrl: { type: DataTypes.STRING(2048), allowNull: true, field: "avatar_url" },
    encryptedAccessToken: { type: DataTypes.TEXT, allowNull: true, field: "encrypted_access_token" },
    encryptedRefreshToken: { type: DataTypes.TEXT, allowNull: true, field: "encrypted_refresh_token" },
    accessTokenExpiresAt: { type: DataTypes.DATE, allowNull: true, field: "access_token_expires_at" },
    refreshTokenExpiresAt: { type: DataTypes.DATE, allowNull: true, field: "refresh_token_expires_at" },
    tokenKeyVersion: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "v1", field: "token_key_version" },
    permissions: { type: DataTypes.JSON, allowNull: true },
    connectedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: "connected_at" },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: "revoked_at" },
  }, { ...common, tableName: "github_connections", indexes: [{ unique: true, fields: ["github_user_id"] }] });

  const OAuthState = sequelize.define("OAuthState", {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    stateHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true, field: "state_hash" },
    userId: { type: DataTypes.UUID, allowNull: true, field: "user_id" },
    flow: { type: DataTypes.ENUM("github_login", "github_link", "mcp_authorize"), allowNull: false },
    codeChallenge: { type: DataTypes.CHAR(43), allowNull: false, field: "code_challenge" },
    codeVerifierEncrypted: { type: DataTypes.TEXT, allowNull: true, field: "code_verifier_encrypted" },
    redirectUri: { type: DataTypes.STRING(2048), allowNull: false, field: "redirect_uri" },
    resource: { type: DataTypes.STRING(2048), allowNull: true },
    returnTo: { type: DataTypes.STRING(8192), allowNull: true, field: "return_to" },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: "expires_at" },
    consumedAt: { type: DataTypes.DATE, allowNull: true, field: "consumed_at" },
  }, { ...common, tableName: "oauth_states", updatedAt: false, indexes: [{ fields: ["user_id", "flow"] }, { fields: ["expires_at"] }] });

  const AuthorizationCode = sequelize.define("OAuthAuthorizationCode", {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    codeHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true, field: "code_hash" },
    userId: { type: DataTypes.UUID, allowNull: false, field: "user_id" },
    clientId: { type: DataTypes.STRING(512), allowNull: false, field: "client_id" },
    redirectUri: { type: DataTypes.STRING(2048), allowNull: false, field: "redirect_uri" },
    resource: { type: DataTypes.STRING(2048), allowNull: false },
    codeChallenge: { type: DataTypes.CHAR(43), allowNull: false, field: "code_challenge" },
    scopes: { type: DataTypes.JSON, allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: "expires_at" },
    consumedAt: { type: DataTypes.DATE, allowNull: true, field: "consumed_at" },
  }, { ...common, tableName: "oauth_authorization_codes", updatedAt: false, indexes: [{ fields: ["user_id", "expires_at"] }] });

  const AccessToken = sequelize.define("OAuthAccessToken", {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true, field: "token_hash" },
    userId: { type: DataTypes.UUID, allowNull: false, field: "user_id" },
    clientId: { type: DataTypes.STRING(512), allowNull: false, field: "client_id" },
    audience: { type: DataTypes.STRING(2048), allowNull: false },
    scopes: { type: DataTypes.JSON, allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: "expires_at" },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: "revoked_at" },
  }, { ...common, tableName: "oauth_access_tokens", updatedAt: false, indexes: [{ fields: ["user_id", "expires_at"] }] });

  const BrowserSession = sequelize.define("BrowserSession", {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    sessionIdHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true, field: "session_id_hash" },
    userId: { type: DataTypes.UUID, allowNull: false, field: "user_id" },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: "expires_at" },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: "revoked_at" },
  }, { ...common, tableName: "browser_sessions", indexes: [{ fields: ["user_id", "expires_at"] }] });

  const RateLimitBucket = sequelize.define("RateLimitBucket", {
    bucketKey: { type: DataTypes.CHAR(64), primaryKey: true, field: "bucket_key" },
    resetAt: { type: DataTypes.DATE, allowNull: false, field: "reset_at" },
    hitCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: "hit_count" },
  }, { ...common, tableName: "rate_limit_buckets" });

  const AuditEvent = sequelize.define("SecurityAuditEvent", {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    userId: { type: DataTypes.UUID, allowNull: true, field: "user_id" },
    eventType: { type: DataTypes.STRING(100), allowNull: false, field: "event_type" },
    outcome: { type: DataTypes.ENUM("success", "denied", "failure"), allowNull: false },
    subjectType: { type: DataTypes.STRING(100), allowNull: true, field: "subject_type" },
    subjectId: { type: DataTypes.STRING(255), allowNull: true, field: "subject_id" },
    metadata: { type: DataTypes.JSON, allowNull: true },
  }, { ...common, tableName: "security_audit_events", updatedAt: false, indexes: [{ fields: ["user_id", "created_at"] }, { fields: ["event_type", "created_at"] }] });

  User.hasMany(GithubConnection, { foreignKey: "userId", onDelete: "CASCADE" });
  GithubConnection.belongsTo(User, { foreignKey: "userId" });
  User.hasMany(BrowserSession, { foreignKey: "userId", onDelete: "CASCADE" });
  BrowserSession.belongsTo(User, { foreignKey: "userId" });
  User.hasMany(OAuthState, { foreignKey: "userId", onDelete: "CASCADE" });
  OAuthState.belongsTo(User, { foreignKey: "userId" });
  User.hasMany(AuthorizationCode, { foreignKey: "userId", onDelete: "CASCADE" });
  AuthorizationCode.belongsTo(User, { foreignKey: "userId" });
  User.hasMany(AccessToken, { foreignKey: "userId", onDelete: "CASCADE" });
  AccessToken.belongsTo(User, { foreignKey: "userId" });
  User.hasMany(AuditEvent, { foreignKey: "userId", onDelete: "SET NULL" });
  AuditEvent.belongsTo(User, { foreignKey: "userId" });

  return { User, GithubConnection, BrowserSession, OAuthState, AuthorizationCode, AccessToken, AuditEvent, RateLimitBucket };
}
