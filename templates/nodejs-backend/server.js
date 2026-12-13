require("dotenv").config();

const { createApp } = require("./app");

async function start() {
  if (!process.env.DB_NAME || !process.env.DB_USERNAME || !process.env.DB_HOST) {
    throw new Error("DB_NAME, DB_USERNAME and DB_HOST must be configured.");
  }
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes.");
  }

  // Load Sequelize only after environment validation.
  const { sequelize, User } = require("./models");
  await sequelize.authenticate();

  const app = createApp({ models: { User } });
  const port = Number(process.env.PORT || 7000);
  const server = app.listen(port, () => process.stdout.write(`API listening on port ${port}\n`));

  const shutdown = (signal) => server.close(async (error) => {
    try {
      await sequelize.close();
    } finally {
      if (error) process.exitCode = 1;
      process.stdout.write(`${signal}: server stopped\n`);
    }
  });

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error) => {
  process.stderr.write(`Startup failed: ${error.name}\n`);
  process.exitCode = 1;
});
