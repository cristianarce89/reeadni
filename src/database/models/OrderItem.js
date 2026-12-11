// Modelo de la tabla `order_items`: cada línea de un pedido.
module.exports = (sequelize, DataTypes) => {
  const OrderItem = sequelize.define('OrderItem', {
    orderId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    productId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true }, // null si el producto se borró
    productName: { type: DataTypes.STRING(100), allowNull: false },
    productImage: { type: DataTypes.STRING(255), allowNull: true },
    sizeValue: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
    unitPrice: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    quantity: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false },

    subtotal: {
      type: DataTypes.VIRTUAL,
      get() { return this.unitPrice * this.quantity; }
    }
  }, {
    tableName: 'order_items',
    timestamps: false // la fecha ya está en el pedido
  });

  OrderItem.associate = models => {
    OrderItem.belongsTo(models.Order, { as: 'order', foreignKey: 'orderId' });
    OrderItem.belongsTo(models.Product, { as: 'product', foreignKey: 'productId' });
  };

  return OrderItem;
};
