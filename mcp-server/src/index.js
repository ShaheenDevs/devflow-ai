import { createApp } from "./app.js";

const app = createApp();
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
const httpServer = app.listen(port, host, () => {
  console.log("DevFlow AI MCP server listening on " + host + ":" + port);
});

httpServer.headersTimeout = 15_000;
httpServer.requestTimeout = 120_000;
httpServer.keepAliveTimeout = 5_000;
httpServer.maxRequestsPerSocket = 1_000;

function shutdown() {
  httpServer.close(() => process.exit(0));
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
