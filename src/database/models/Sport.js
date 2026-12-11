// Modelo de la tabla `sports`: tipos de tenis por deporte (Baloncesto, Running, Voleibol).
module.exports = (sequelize, DataTypes) => {
  const Sport = sequelize.define('Sport', {
    name: { type: DataTypes.STRING(50), allowNull: false },
    slug: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    image: { type: DataTypes.STRING(255), allowNull: true },
    position: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 }
  }, {
    tableName: 'sports'
  });

  Sport.associate = models => {
    // Muchos a muchos con productos a través de product_sports
    Sport.belongsToMany(models.Product, {
      through: 'product_sports',
      as: 'products',
      foreignKey: 'sportId',
      otherKey: 'productId',
      timestamps: false
    });
  };

  return Sport;
};
