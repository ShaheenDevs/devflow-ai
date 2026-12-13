/**
 * DevFlow AI MCP server entry point.
 *
 * Production work remaining:
 * - Implement MCP Streamable HTTP transport and session lifecycle.
 * - Add OAuth 2.1 authorization server integration (GitHub is the identity /
 *   resource authorization provider; do not confuse GitHub OAuth with the
 *   MCP client's OAuth registration requirements).
 * - Encrypt and isolate each user's GitHub token.
 * - Add authenticated, least-privilege GitHub tools and security tests.
 *
 * This file intentionally fails closed until a production implementation
 * and configuration are supplied. It must not expose unauthenticated access.
 */
import express from "express";

const app = express();
const port = Number(process.env.PORT || 3000);

app.disable("x-powered-by");
app.get("/health", (_req, res) => {
  res.status(503).json({
    status: "not_ready",
    service: "devflow-ai",
    reason: "MCP transport and per-user OAuth are not implemented yet"
  });
});

app.all("/mcp", (_req, res) => {
  res.status(503).json({
    error: "not_ready",
    message: "DevFlow AI MCP endpoint is not configured for production."
  });
});

app.listen(port, () => {
  console.log(`DevFlow AI scaffold listening on port ${port}`);
});
