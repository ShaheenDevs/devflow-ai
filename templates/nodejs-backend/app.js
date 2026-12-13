const express = require("express");
const { createMainRouter } = require("./routes/main");
const errorHandler = require("./middleware/error_handler");

function createApp({ models = {} } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));
  app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));
  app.use("/api", createMainRouter({ models }));
  app.use((req, res) => res.status(404).json({ error: "Route not found." }));
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
