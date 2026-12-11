'use strict';

/**
 * Fotos adicionales de cada producto (relación uno a muchos: un producto, muchas fotos).
 * products.image sigue siendo la foto PRINCIPAL (tarjetas, carrito, pedidos); aquí van las demás.
 * `kind` separa los dos usos:
 *   - gallery: otras tomas (suela, talón, arriba...). Miniaturas debajo de la foto grande.
 *   - spin:    cuadros del giro 360° (24 a 36 fotos alrededor del tenis), en orden.
 * `position` guarda el orden: en el 360° es fundamental (cuadro 1, 2, 3...).
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('product_images', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
      },
      product_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE' // si se borra el producto, se borran sus fotos
      },
      kind: {
        type: Sequelize.ENUM('gallery', 'spin'),
        allowNull: false,
        defaultValue: 'gallery'
      },
      url: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      position: {
        type: Sequelize.SMALLINT.UNSIGNED,
        allowNull: false,
        defaultValue: 0
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });
    // La consulta típica es "las fotos de ESTE producto, de ESTE tipo, en orden"
    await queryInterface.addIndex('product_images', ['product_id', 'kind', 'position']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('product_images');
  }
};
