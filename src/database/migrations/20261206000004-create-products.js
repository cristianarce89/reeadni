'use strict';

/** Crea la tabla de productos con sus relaciones a categoría y marca. */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('products', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT, // sin el límite de 100 caracteres de antes
        allowNull: false
      },
      color: {
        type: Sequelize.STRING(30),
        allowNull: false
      },
      // Precios en pesos colombianos: enteros, sin decimales
      price: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false
      },
      // Precio "antes" para mostrar la oferta. NULL = no está en oferta.
      // El % de descuento NO se guarda: se calcula a partir de los dos precios.
      compare_at_price: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true
      },
      rating: {
        type: Sequelize.TINYINT.UNSIGNED,
        allowNull: false,
        defaultValue: 5
      },
      image: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      category_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT' // no se puede borrar una categoría que tenga productos
      },
      brand_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'brands', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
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

    // Reglas que MySQL hace cumplir aunque la aplicación tenga un bug
    await queryInterface.addConstraint('products', {
      type: 'check',
      fields: ['rating'],
      where: { rating: { [Sequelize.Op.between]: [1, 5] } },
      name: 'chk_products_rating'
    });
    await queryInterface.addConstraint('products', {
      type: 'check',
      fields: ['compare_at_price'],
      where: {
        [Sequelize.Op.or]: [
          { compare_at_price: null },
          { compare_at_price: { [Sequelize.Op.gt]: Sequelize.col('price') } }
        ]
      },
      name: 'chk_products_compare_price'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('products');
  }
};
