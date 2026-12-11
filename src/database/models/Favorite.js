// Modelo de la tabla `favorites`: los productos que le gustan a cada usuario.
module.exports = (sequelize, DataTypes) => {
  const Favorite = sequelize.define('Favorite', {
    userId: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true },
    productId: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true }
  }, {
    tableName: 'favorites',
    updatedAt: false // un favorito no se "edita": se agrega o se quita
  });

  Favorite.associate = models => {
    Favorite.belongsTo(models.User, { as: 'user', foreignKey: 'userId' });
    Favorite.belongsTo(models.Product, { as: 'product', foreignKey: 'productId' });
  };

  return Favorite;
};
