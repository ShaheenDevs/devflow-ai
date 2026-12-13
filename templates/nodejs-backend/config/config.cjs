require("dotenv").config();

const { createDatabaseConfig } = require("./database");
const { database, username, password, options } = createDatabaseConfig(process.env);
const environmentConfig = { database, username, password, ...options };

module.exports = {
  development: environmentConfig,
  test: environmentConfig,
  production: environmentConfig,
};
