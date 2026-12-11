// Modelo de la tabla `categories`.
module.exports = (sequelize, DataTypes) => {
  const Category = sequelize.define('Category', {
    name: { type: DataTypes.STRING(50), allowNull: false },
    slug: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    image: { type: DataTypes.STRING(255), allowNull: true } // foto del home
  }, {
    tableName: 'categories'
  });

  Category.associate = models => {
    // Una categoría tiene muchos productos
    Category.hasMany(models.Product, { as: 'products', foreignKey: 'categoryId' });
  };

  return Category;
};
