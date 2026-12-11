'use strict';

/**
 * Crea la tabla de líneas de pedido: qué productos, en qué talla y cuántos.
 * Guarda una "foto" del producto (nombre, imagen, talla y PRECIO de ese momento):
 * si mañana el producto cambia de precio o se borra, el pedido no debe cambiar.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('order_items', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
      },
      order_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'orders', key: 'id' },
        onDelete: 'CASCADE', // las líneas no tienen sentido sin su pedido
        onUpdate: 'CASCADE'
      },
      product_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'products', key: 'id' },
        // SET NULL: si el admin borra el producto, el pedido se conserva con la "foto" guardada
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE'
      },
      product_name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      product_image: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      size_value: {
        type: Sequelize.TINYINT.UNSIGNED,
        allowNull: false
      },
      unit_price: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false
      },
      quantity: {
        type: Sequelize.SMALLINT.UNSIGNED,
        allowNull: false
      }
    });

    await queryInterface.addConstraint('order_items', {
      type: 'check',
      fields: ['quantity'],
      where: { quantity: { [Sequelize.Op.gt]: 0 } },
      name: 'chk_order_items_quantity'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('order_items');
  }
};
