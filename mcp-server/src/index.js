import { createApp } from "./app.js";

const app = createApp();
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
const httpServer = app.listen(port, host, () => {
  console.log("DevFlow AI MCP server listening on " + host + ":" + port);
});

function shutdown() { httpServer.close(() => process.exit(0)); }
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
