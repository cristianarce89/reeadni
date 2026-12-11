'use strict';

/**
 * Crea la tabla de favoritos ("Me gusta"): qué productos le gustan a cada usuario.
 * Es una relación muchos a muchos entre users y products, igual que product_sizes:
 *  - un usuario puede tener muchos favoritos
 *  - un producto puede ser favorito de muchos usuarios
 * Los visitantes sin cuenta guardan sus favoritos en la sesión; al iniciar sesión pasan aquí.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('favorites', {
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        primaryKey: true, // clave primaria compuesta: un producto no puede estar 2 veces en la lista
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE' // si se borra el usuario, se borra su lista
      },
      product_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE' // si se borra el producto, desaparece de todas las listas
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('favorites');
  }
};
