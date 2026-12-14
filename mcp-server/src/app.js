import express from "express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { createMcpServer } from "./mcp/server.js";
import { validateMcpAccessToken } from "./auth/persistence.js";
import { createRateLimiter } from "./security/rate-limit.js";

function allowedHostnames() {
  const configured = process.env.ALLOWED_HOSTS || "localhost,127.0.0.1,::1";
  return new Set(configured.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean));
}

function requestHostname(hostHeader) {
  if (!hostHeader || /[^A-Za-z0-9.:\x5b\x5d-]/.test(hostHeader)) return null;
  try {
    return new URL("http://" + hostHeader).hostname.toLowerCase().replace(/^\[|\]$/g, "");
  } catch {
    return null;
  }
}

export function createApp({ githubAuthRouter = null, oauthServerRouter = null, models = null, resource = null, githubApi = null } = {}) {
  const app = express();
  const hosts = allowedHostnames();
  app.disable("x-powered-by");
  app.disable("etag");

  app.use((req, res, next) => {
    const hostname = requestHostname(req.get("host"));
    if (!hostname || !hosts.has(hostname)) {
      return res.status(403).json({ error: "host_not_allowed" });
    }
    return next();
  });

  app.use(express.json({ limit: "1mb", strict: true }));
  app.use(express.urlencoded({ extended: false, limit: "16kb", parameterLimit: 30 }));

  if (oauthServerRouter) { app.use("/oauth", createRateLimiter({ windowMs: 60_000, max: 30, models, scope: "oauth" })); app.use("/oauth", oauthServerRouter); }
  if (githubAuthRouter) { app.use("/auth", createRateLimiter({ windowMs: 15 * 60_000, max: 20, models, scope: "github-auth" })); app.use("/auth", githubAuthRouter); }

  async function healthSnapshot() {
    let database = "not_configured";
    if (models) {
      try {
        await models.User.sequelize.authenticate();
        database = "ready";
      } catch {
        database = "unavailable";
      }
    }
    return {
      status: database === "unavailable" ? "degraded" : "ok",
      service: "devflow-ai",
      mcpTransport: "ready",
      database,
      githubOAuth: githubAuthRouter ? "browser_flow_enabled" : "not_configured",
      mcpOAuth: oauthServerRouter ? "authorization_server_enabled" : "not_configured",
      repositoryTools: githubApi ? "repository_tools_available" : "not_configured",
    };
  }

  app.get("/health/live", (_req, res) => {
    res.status(200).json({ status: "alive", service: "devflow-ai" });
  });

  app.get("/health/ready", async (_req, res) => {
    const health = await healthSnapshot();
    const ready = health.database !== "unavailable";
    res.status(ready ? 200 : 503).json({
      status: ready ? "ready" : "not_ready",
      service: health.service,
      dependencies: { database: health.database },
      capabilities: {
        mcpTransport: health.mcpTransport,
        githubOAuth: health.githubOAuth,
        mcpOAuth: health.mcpOAuth,
        repositoryTools: health.repositoryTools,
      },
    });
  });

  app.get("/health", async (_req, res) => {
    const health = await healthSnapshot();
    res.status(health.status === "ok" ? 200 : 503).json(health);
  });

  app.post("/mcp", createRateLimiter({ windowMs: 60_000, max: 120, models, scope: "mcp" }), async (req, res) => {
    let identity = null;
    const authorization = req.get("authorization") || "";
    if (authorization) {
      const match = /^Bearer ([A-Za-z0-9_-]{40,})$/.exec(authorization);
      if (match && models && resource) {
        try { identity = await validateMcpAccessToken({ models, token: match[1], audience: resource }); } catch { identity = null; }
      }
    }
    const metadataUrl = (process.env.PUBLIC_BASE_URL || "https://devflow.example") + "/.well-known/oauth-protected-resource";
    const mcpServer = createMcpServer({ models, authContext: { identity }, githubApi, oauthMetadataUrl: metadataUrl });
    const transport = new NodeStreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    try {
      await mcpServer.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch {
      if (!res.headersSent) res.status(500).json({ error: "internal_error", message: "The MCP request could not be completed." });
      else if (!res.writableEnded) res.end();
    } finally {
      await transport.close().catch(() => {});
      await mcpServer.close().catch(() => {});
    }
  });

  app.all("/mcp", (_req, res) => {
    res.set("Allow", "POST").status(405).json({ error: "method_not_allowed", message: "Use POST for stateless MCP requests." });
  });
  app.use((error, _req, res, _next) => {
    if (error?.type === "entity.too.large") return res.status(413).json({ error: "payload_too_large" });
    if (error instanceof SyntaxError && error.status === 400) return res.status(400).json({ error: "invalid_json" });
    return res.status(500).json({ error: "internal_error" });
  });
  return app;
}
