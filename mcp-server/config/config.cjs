"use strict";

const required = ["DB_HOST", "DB_NAME", "DB_USERNAME", "DB_PASSWORD"];
const config = {
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  dialect: "mysql",
  logging: false,
  migrationStorage: "sequelize",
};
if (process.env.NODE_ENV === "production") {
  for (const key of required) {
    if (!process.env[key]) throw new Error(key + " is required for production migrations.");
  }
}
module.exports = {
  development: config,
  test: config,
  production: config,
};
