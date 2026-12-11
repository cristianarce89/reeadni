// Modelo de la tabla `sizes`.
module.exports = (sequelize, DataTypes) => {
  const Size = sequelize.define('Size', {
    value: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, unique: true }
  }, {
    tableName: 'sizes',
    timestamps: false // esta tabla no tiene created_at / updated_at
  });

  Size.associate = models => {
    // Una talla está en muchos productos (a través de product_sizes)
    Size.belongsToMany(models.Product, {
      through: models.ProductSize,
      as: 'products',
      foreignKey: 'sizeId',
      otherKey: 'productId'
    });
  };

  return Size;
};
