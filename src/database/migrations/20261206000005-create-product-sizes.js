'use strict';

/**
 * Tabla intermedia producto <-> talla (relación muchos a muchos) con el stock de cada talla.
 * Ej: (producto 1, talla 39, stock 5) = hay 5 pares del producto 1 en talla 39.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('product_sizes', {
      product_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        primaryKey: true, // clave primaria compuesta: (product_id, size_id)
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE' // si se borra el producto, se borran sus tallas
      },
      size_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: 'sizes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      stock: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('product_sizes');
  }
};
