"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const indexes = await queryInterface.showIndex("github_connections");
    const userUnique = indexes.find((index) => index.unique && index.fields.some((field) => (field.attribute || field.name) === "user_id"));
    if (userUnique) await queryInterface.removeIndex("github_connections", userUnique.name);
    await queryInterface.addColumn("github_connections", "is_primary", { type: Sequelize.DataTypes.BOOLEAN, allowNull: false, defaultValue: true });
    await queryInterface.addColumn("github_connections", "github_login", { type: Sequelize.DataTypes.STRING(39), allowNull: true });
    await queryInterface.addColumn("github_connections", "avatar_url", { type: Sequelize.DataTypes.STRING(2048), allowNull: true });
    await queryInterface.sequelize.query("UPDATE github_connections gc INNER JOIN users u ON gc.github_user_id = u.github_user_id SET gc.github_login = u.github_login, gc.avatar_url = u.avatar_url WHERE gc.github_login IS NULL");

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

  async down(queryInterface) {
    const [duplicates] = await queryInterface.sequelize.query("SELECT user_id FROM github_connections GROUP BY user_id HAVING COUNT(*) > 1 LIMIT 1");
    if (duplicates.length) throw new Error("Cannot roll back multiple GitHub connections while any DevFlow user has more than one linked identity.");
    await queryInterface.dropTable("browser_sessions");
    await queryInterface.removeColumn("github_connections", "avatar_url");
    await queryInterface.removeColumn("github_connections", "github_login");
    await queryInterface.removeColumn("github_connections", "is_primary");
    await queryInterface.addIndex("github_connections", ["user_id"], { unique: true });
  },
};
