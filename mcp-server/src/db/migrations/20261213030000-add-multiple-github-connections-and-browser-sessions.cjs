"use strict";

const TABLE = "github_connections";
const FOREIGN_KEY = "github_connections_user_id_fk";
const SUPPORTING_INDEX = "github_connections_user_id_fk_idx";

async function findUserForeignKey(queryInterface) {
  const [rows] = await queryInterface.sequelize.query(
    "SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE " +
    "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? " +
    "AND REFERENCED_TABLE_NAME = ? AND REFERENCED_COLUMN_NAME = ?",
    { replacements: [TABLE, "user_id", "users", "id"] },
  );
  return rows[0]?.CONSTRAINT_NAME ?? null;
}

module.exports = {
  async up(queryInterface, Sequelize) {
    const indexes = await queryInterface.showIndex(TABLE);
    const userUnique = indexes.find((index) =>
      index.unique && index.fields.some((field) => (field.attribute || field.name) === "user_id"),
    );

    if (userUnique) {
      // MySQL cannot drop the unique index while its foreign key depends on it.
      const foreignKey = await findUserForeignKey(queryInterface);
      if (foreignKey) await queryInterface.removeConstraint(TABLE, foreignKey);
      await queryInterface.removeIndex(TABLE, userUnique.name);
      await queryInterface.addIndex(TABLE, ["user_id"], { name: SUPPORTING_INDEX });
      await queryInterface.addConstraint(TABLE, {
        fields: ["user_id"],
        type: "foreign key",
        name: FOREIGN_KEY,
        references: { table: "users", field: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      });
    }

    await queryInterface.addColumn(TABLE, "is_primary", {
      type: Sequelize.DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
    await queryInterface.addColumn(TABLE, "github_login", {
      type: Sequelize.DataTypes.STRING(39),
      allowNull: true,
    });
    await queryInterface.addColumn(TABLE, "avatar_url", {
      type: Sequelize.DataTypes.STRING(2048),
      allowNull: true,
    });
    await queryInterface.sequelize.query(
      "UPDATE github_connections gc INNER JOIN users u ON gc.github_user_id = u.github_user_id " +
      "SET gc.github_login = u.github_login, gc.avatar_url = u.avatar_url WHERE gc.github_login IS NULL",
    );

    await queryInterface.createTable("browser_sessions", {
      id: { type: Sequelize.DataTypes.UUID, primaryKey: true, allowNull: false },
      session_id_hash: { type: Sequelize.DataTypes.CHAR(64), allowNull: false, unique: true },
      user_id: {
        type: Sequelize.DataTypes.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
      },
      expires_at: { type: Sequelize.DataTypes.DATE, allowNull: false },
      revoked_at: { type: Sequelize.DataTypes.DATE, allowNull: true },
      created_at: { type: Sequelize.DataTypes.DATE, allowNull: false },
      updated_at: { type: Sequelize.DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex("browser_sessions", ["user_id", "expires_at"]);
  },

  async down(queryInterface) {
    const [duplicates] = await queryInterface.sequelize.query(
      "SELECT user_id FROM github_connections GROUP BY user_id HAVING COUNT(*) > 1 LIMIT 1",
    );
    if (duplicates.length) {
      throw new Error("Cannot roll back multiple GitHub connections while any DevFlow user has more than one linked identity.");
    }

    await queryInterface.dropTable("browser_sessions");
    await queryInterface.removeColumn(TABLE, "avatar_url");
    await queryInterface.removeColumn(TABLE, "github_login");
    await queryInterface.removeColumn(TABLE, "is_primary");

    const foreignKey = await findUserForeignKey(queryInterface);
    if (foreignKey) await queryInterface.removeConstraint(TABLE, foreignKey);
    await queryInterface.removeIndex(TABLE, SUPPORTING_INDEX);
    await queryInterface.addIndex(TABLE, ["user_id"], { unique: true });
    await queryInterface.addConstraint(TABLE, {
      fields: ["user_id"],
      type: "foreign key",
      name: FOREIGN_KEY,
      references: { table: "users", field: "id" },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    });
  },
};
