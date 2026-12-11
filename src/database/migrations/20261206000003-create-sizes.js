'use strict';

/** Crea la tabla de tallas (25 a 44). */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('sizes', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
      },
      value: {
        type: Sequelize.TINYINT.UNSIGNED, // 0 a 255: suficiente para tallas
        allowNull: false,
        unique: true
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('sizes');
  }
};
