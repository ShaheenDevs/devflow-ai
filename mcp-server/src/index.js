import express from "express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { createMcpServer } from "./mcp/server.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.disable("etag");
  app.use(express.json({ limit: "1mb", strict: true }));

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "degraded", service: "devflow-ai", mcpTransport: "ready", githubOAuth: "not_implemented", repositoryTools: "disabled" });
  });

  app.post("/mcp", async (req, res) => {
    const mcpServer = createMcpServer();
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
    res.set("Allow", "POST").status(405).json({ error: "method_not_allowed", message: "This stateless MCP endpoint accepts POST requests only." });
  });

  app.use((error, _req, res, _next) => {
    if (res.headersSent) return;
    if (error && error.type === "entity.too.large") return res.status(413).json({ error: "payload_too_large" });
    if (error instanceof SyntaxError && "body" in error) return res.status(400).json({ error: "invalid_json" });
    return res.status(400).json({ error: "bad_request" });
  });
  return app;
}

const app = createApp();
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
const httpServer = app.listen(port, host, () => {
  console.log("DevFlow AI MCP server listening on " + host + ":" + port);
});
function shutdown() { httpServer.close(() => process.exit(0)); }
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
