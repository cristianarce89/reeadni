'use strict';

/**
 * Agrega products.style_code: el "código de modelo".
 * Cada color de un tenis es un producto propio (con su foto, precio y stock por talla);
 * los productos con el MISMO style_code son colores del mismo modelo.
 *   Ej: Adidas Performance Runner (gris), Azul y Negro -> style_code 'ADI-PERF'
 * Es opcional (NULL = producto que solo existe en un color).
 * El índice acelera la consulta "dame los otros colores de este modelo".
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.addColumn('products', 'style_code', {
        type: Sequelize.STRING(40),
        allowNull: true,
        after: 'color'
      }, { transaction });
      await queryInterface.addIndex('products', ['style_code'], { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.removeIndex('products', ['style_code'], { transaction });
      await queryInterface.removeColumn('products', 'style_code', { transaction });
    });
  }
};
