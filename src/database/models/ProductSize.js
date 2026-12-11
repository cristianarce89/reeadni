// Modelo de la tabla intermedia `product_sizes`: qué tallas tiene cada producto y cuánto stock.
module.exports = (sequelize, DataTypes) => {
  const ProductSize = sequelize.define('ProductSize', {
    productId: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true },
    sizeId: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true },
    stock: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 }
  }, {
    tableName: 'product_sizes',
    timestamps: false
  });

  ProductSize.associate = models => {
    // Permiten consultar el stock directamente con su producto y su talla (lo usa el carrito)
    ProductSize.belongsTo(models.Product, { as: 'product', foreignKey: 'productId' });
    ProductSize.belongsTo(models.Size, { as: 'size', foreignKey: 'sizeId' });
  };

  return ProductSize;
};
