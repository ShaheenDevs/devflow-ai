function createDatabaseConfig(env = process.env) {
  const dialect = env.DB_DIALECT || "mysql";
  if (!["mysql", "postgres"].includes(dialect)) {
    throw new Error("DB_DIALECT must be mysql or postgres.");
  }

  return {
    database: env.DB_NAME,
    username: env.DB_USERNAME,
    password: env.DB_PASSWORD || null,
    options: {
      host: env.DB_HOST || "127.0.0.1",
      port: Number(env.DB_PORT || (dialect === "postgres" ? 5432 : 3306)),
      dialect,
      logging: false,
      define: { underscored: true, freezeTableName: true },
      pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
    },
  };
}

module.exports = { createDatabaseConfig };
