// Modelo de la tabla `product_images`: tomas de la galería y cuadros del giro 360°.
const KINDS = ['gallery', 'spin'];

module.exports = (sequelize, DataTypes) => {
  const ProductImage = sequelize.define('ProductImage', {
    productId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    kind: { type: DataTypes.ENUM(...KINDS), allowNull: false, defaultValue: 'gallery' },
    url: { type: DataTypes.STRING(255), allowNull: false },
    position: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 0 }
  }, {
    tableName: 'product_images',
    updatedAt: false // una foto no se edita: se sube o se borra
  });

  ProductImage.KINDS = KINDS;

  ProductImage.associate = models => {
    ProductImage.belongsTo(models.Product, { as: 'product', foreignKey: 'productId' });
  };

  return ProductImage;
};
