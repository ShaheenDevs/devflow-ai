require("dotenv").config();

const { Sequelize, DataTypes } = require("sequelize");
const { createDatabaseConfig } = require("../config/database");
const { database, username, password, options } = createDatabaseConfig(process.env);

const sequelize = new Sequelize(database, username, password, options);
const User = require("./user")(sequelize, DataTypes);

module.exports = { sequelize, User };
