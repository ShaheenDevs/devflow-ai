"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const indexes = await queryInterface.showIndex("github_connections");
    const userUnique = indexes.find((index) => index.unique && index.fields.some((field) => (field.attribute || field.name) === "user_id"));
    if (userUnique) await queryInterface.removeIndex("github_connections", userUnique.name);

    await queryInterface.createTable("browser_sessions", {
      id: { type: Sequelize.DataTypes.UUID, primaryKey: true, allowNull: false },
      session_id_hash: { type: Sequelize.DataTypes.CHAR(64), allowNull: false, unique: true },
      user_id: { type: Sequelize.DataTypes.UUID, allowNull: false, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
      expires_at: { type: Sequelize.DataTypes.DATE, allowNull: false },
      revoked_at: { type: Sequelize.DataTypes.DATE, allowNull: true },
      created_at: { type: Sequelize.DataTypes.DATE, allowNull: false },
      updated_at: { type: Sequelize.DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex("browser_sessions", ["user_id", "expires_at"]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("browser_sessions");
    await queryInterface.addIndex("github_connections", ["user_id"], { unique: true });
  },
};
