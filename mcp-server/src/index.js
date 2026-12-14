import { createApp } from "./app.js";
import { validateRuntimeConfig } from "./config/runtime.js";
import { createDatabase } from "./db/index.js";
import { createGithubAuthRouter } from "./auth/github-router.js";
import { createOAuthServerRouter } from "./auth/oauth-server.js";
import { createGithubOAuthClient } from "./github/oauth.js";
import { createGithubApi } from "./github/api.js";

const env = process.env;
const runtime = validateRuntimeConfig(env);
let githubAuthRouter = null;
let oauthServerRouter = null;
let sequelize = null;
let models = null;
let githubApi = null;

if (runtime.dbReady && (runtime.githubReady || runtime.oauthReady)) {
  const db = createDatabase(env);
  sequelize = db.sequelize;
  models = db.models;

  if (runtime.githubReady) {
    const githubClient = createGithubOAuthClient({
      clientId: env.GITHUB_APP_CLIENT_ID,
      clientSecret: env.GITHUB_APP_CLIENT_SECRET,
      redirectUri: env.GITHUB_APP_CALLBACK_URL,
    });
    githubAuthRouter = createGithubAuthRouter({ models, sequelize, githubClient, env });
    if (runtime.oauthReady) {
      githubApi = createGithubApi({
        models,
        sequelize,
        encryptionKey: env.TOKEN_ENCRYPTION_KEY,
        oauthClient: githubClient,
      });
    }
  }

  if (runtime.oauthReady) {
    oauthServerRouter = createOAuthServerRouter({ models, sequelize, env });
  }
}

const app = createApp({
  githubAuthRouter,
  oauthServerRouter,
  models,
  resource: env.MCP_RESOURCE_URL || env.PUBLIC_BASE_URL,
  githubApi,
});
const port = Number(env.PORT || 3000);
const host = env.HOST || "0.0.0.0";
const httpServer = app.listen(port, host, () => {
  console.log("DevFlow AI MCP server listening on " + host + ":" + port);
});

httpServer.headersTimeout = 15_000;
httpServer.requestTimeout = 120_000;
httpServer.keepAliveTimeout = 5_000;
httpServer.maxRequestsPerSocket = 1_000;

async function shutdown() {
  httpServer.close(async () => {
    if (sequelize) await sequelize.close().catch(() => {});
    process.exit(0);
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
