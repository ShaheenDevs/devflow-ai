require("dotenv").config();

const { createDatabaseConfig } = require("./database");
const config = createDatabaseConfig(process.env);

module.exports = { development: config, test: config, production: config };
