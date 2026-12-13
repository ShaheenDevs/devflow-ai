module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("users", {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      email: { type: Sequelize.STRING(254), allowNull: false },
      password_hash: { type: Sequelize.STRING(255), allowNull: false },
      role: { type: Sequelize.STRING(32), allowNull: false, defaultValue: "user" },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex("users", ["email"], {
      name: "users_email_unique",
      unique: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("users");
  },
};
