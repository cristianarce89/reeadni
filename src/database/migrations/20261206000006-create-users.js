'use strict';

/**
 * Crea la tabla de usuarios. Reemplaza al antiguo archivo users.json.
 * Es una migración NUEVA (no se edita ninguna anterior): así una base que ya tiene
 * productos solo recibe esta tabla al correr `npm run db:migrate`, sin perder nada.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      email: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true // MySQL impide correos repetidos aunque falle la validación del formulario
      },
      password: {
        // Un hash de bcrypt siempre mide 60 caracteres. NUNCA se guarda la contraseña real
        type: Sequelize.CHAR(60),
        allowNull: false
      },
      cellphone: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      address: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      image: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      role: {
        // ENUM: MySQL solo acepta estos valores. Todo usuario nuevo es cliente
        type: Sequelize.ENUM('customer', 'admin'),
        allowNull: false,
        defaultValue: 'customer'
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  }
};
