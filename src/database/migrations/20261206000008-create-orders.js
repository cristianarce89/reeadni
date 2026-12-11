'use strict';

/** Crea la tabla de pedidos: la "cabecera" de cada compra (quién, a dónde, cuánto, estado). */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('orders', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
      },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        // RESTRICT: no se puede borrar un usuario que tiene pedidos (es historial contable)
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
      },
      status: {
        type: Sequelize.ENUM('pending', 'paid', 'shipped', 'delivered', 'cancelled'),
        allowNull: false,
        defaultValue: 'pending'
      },
      payment_method: {
        type: Sequelize.ENUM('cash_on_delivery', 'bank_transfer'),
        allowNull: false
      },
      total: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false
      },
      // Datos de envío COPIADOS al momento de comprar: si el usuario cambia su dirección
      // después, el pedido debe seguir mostrando a dónde se envió realmente
      shipping_name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      shipping_address: {
        type: Sequelize.STRING(150),
        allowNull: false
      },
      shipping_phone: {
        type: Sequelize.STRING(20),
        allowNull: false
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

    // Índice: "mis pedidos" filtra por usuario y ordena por fecha
    await queryInterface.addIndex('orders', ['user_id', 'created_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('orders');
  }
};
