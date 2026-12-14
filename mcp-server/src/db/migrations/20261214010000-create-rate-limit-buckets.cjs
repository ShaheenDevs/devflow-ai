"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const { DataTypes } = Sequelize;
    await queryInterface.createTable("rate_limit_buckets", {
      bucket_key: { type: DataTypes.CHAR(64), primaryKey: true, allowNull: false },
      reset_at: { type: DataTypes.DATE, allowNull: false },
      hit_count: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex("rate_limit_buckets", ["reset_at"], {
      name: "rate_limit_buckets_reset_at_idx",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("rate_limit_buckets");
  },
};
