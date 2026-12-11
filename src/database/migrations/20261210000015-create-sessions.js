'use strict';

// Sesiones de express-session guardadas en MySQL (antes vivían en la memoria del servidor).
// Así un reinicio del servidor (deploy, nodemon, Render que se duerme) no cierra la sesión
// de nadie ni vacía su carrito. La usa connect-session-sequelize (ver src/app.js).
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('sessions', {
      // Identificador de la sesión: es el valor (firmado) que guarda la cookie del navegador
      sid: { type: Sequelize.STRING(64), primaryKey: true },
      // Fecha en que vence. Una tarea de la librería borra cada 15 min las vencidas
      expires: { type: Sequelize.DATE, allowNull: true },
      // Contenido de la sesión en JSON: userId, carrito, favoritos de invitado, mensajes flash
      data: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false }
    });

    // Índice: la limpieza busca "expires < ahora"; sin índice revisaría la tabla entera
    await queryInterface.addIndex('sessions', ['expires']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('sessions');
  }
};
