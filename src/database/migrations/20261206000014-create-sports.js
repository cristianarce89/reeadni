'use strict';

/**
 * Tipos de tenis por deporte: Baloncesto, Running, Voleibol.
 *  - sports:         el catálogo de deportes (como categories y brands), con foto para el inicio.
 *  - product_sports: tabla intermedia MUCHOS A MUCHOS. Un tenis puede servir para varios
 *                    deportes y un deporte tiene muchos tenis. Clave primaria compuesta:
 *                    el mismo par (producto, deporte) no se puede repetir.
 * Un producto sin filas aquí simplemente no tiene tipo (ej: un tenis casual).
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.createTable('sports', {
        id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
        name: { type: Sequelize.STRING(50), allowNull: false },
        slug: { type: Sequelize.STRING(50), allowNull: false, unique: true },
        image: { type: Sequelize.STRING(255), allowNull: true },
        // Orden en menús y en el inicio (no alfabético: lo decide la tienda)
        position: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },
        created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      }, { transaction });

      await queryInterface.createTable('product_sports', {
        product_id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          primaryKey: true,
          references: { model: 'products', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE' // si se borra el producto, se borran sus tipos
        },
        sport_id: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          primaryKey: true,
          references: { model: 'sports', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'RESTRICT' // no se puede borrar un deporte que tenga tenis
        }
      }, { transaction });
      // Para filtrar "tenis de baloncesto" se busca por sport_id: índice propio
      // (la clave primaria empieza por product_id y no sirve para esa búsqueda)
      await queryInterface.addIndex('product_sports', ['sport_id'], { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('product_sports');
    await queryInterface.dropTable('sports');
  }
};
