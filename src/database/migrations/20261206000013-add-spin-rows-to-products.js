'use strict';

/**
 * Agrega products.spin_rows: cuántas FILAS tiene el giro 360°.
 *  - 1 fila  = el tenis solo gira en horizontal (como hasta ahora).
 *  - 5 filas = también se inclina en vertical: desde arriba hasta la suela.
 * Los cuadros (product_images kind=spin) se guardan fila por fila:
 *   fila 1 (vista más alta) cuadros 1..N, fila 2 cuadros 1..N, ...
 * Columnas por fila = total de cuadros / spin_rows.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('products', 'spin_rows', {
      type: Sequelize.TINYINT.UNSIGNED,
      allowNull: false,
      defaultValue: 1,
      after: 'image'
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('products', 'spin_rows');
  }
};
