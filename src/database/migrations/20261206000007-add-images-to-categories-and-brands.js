'use strict';

/**
 * Agrega columnas a tablas que YA existen (antes solo creábamos tablas):
 *  - categories.image: foto de la sección "¿Para quién compras?" del home
 *  - brands.logo: logo de la franja de marcas del home
 * Son opcionales (allowNull: true) para que las filas existentes sigan siendo válidas.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Si la segunda falla, la transacción deshace también la primera
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.addColumn('categories', 'image', {
        type: Sequelize.STRING(255),
        allowNull: true,
        after: 'slug' // solo estético: ubica la columna después de slug en MySQL
      }, { transaction });

      await queryInterface.addColumn('brands', 'logo', {
        type: Sequelize.STRING(255),
        allowNull: true,
        after: 'slug'
      }, { transaction });
    });
  },

  // El down hace exactamente lo contrario del up
  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.removeColumn('brands', 'logo', { transaction });
      await queryInterface.removeColumn('categories', 'image', { transaction });
    });
  }
};
