// Modelo de la tabla `brands`.
module.exports = (sequelize, DataTypes) => {
  const Brand = sequelize.define('Brand', {
    name: { type: DataTypes.STRING(50), allowNull: false },
    slug: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    logo: { type: DataTypes.STRING(255), allowNull: true } // logo de la franja de marcas
  }, {
    tableName: 'brands'
  });

  Brand.associate = models => {
    // Una marca tiene muchos productos
    Brand.hasMany(models.Product, { as: 'products', foreignKey: 'brandId' });
  };

  return Brand;
};
