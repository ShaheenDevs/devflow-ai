import { Sequelize } from "sequelize";
import { defineModels } from "./models.js";

export function createDatabase(env = process.env) {
  const required = ["DB_HOST", "DB_NAME", "DB_USERNAME", "DB_PASSWORD"];
  for (const key of required) {
    if (typeof env[key] !== "string" || env[key].length === 0) throw new Error(key + " is required for database access.");
  }
  const sequelize = new Sequelize(env.DB_NAME, env.DB_USERNAME, env.DB_PASSWORD, {
    host: env.DB_HOST,
    port: Number(env.DB_PORT || 3306),
    dialect: "mysql",
    logging: false,
    pool: { max: 10, min: 0, acquire: 30_000, idle: 10_000 },
    define: { underscored: true, freezeTableName: true },
    dialectOptions: { connectTimeout: 10_000 },
  });
  return { sequelize, models: defineModels(sequelize) };
}
