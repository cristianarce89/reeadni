// Modelo de la tabla `orders`.
const STATUS_LABELS = {
  pending: 'Pendiente',
  paid: 'Pagado',
  shipped: 'Enviado',
  delivered: 'Entregado',
  cancelled: 'Cancelado'
};

const PAYMENT_LABELS = {
  cash_on_delivery: 'Pago contra entrega',
  bank_transfer: 'Transferencia bancaria'
};

module.exports = (sequelize, DataTypes) => {
  const Order = sequelize.define('Order', {
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    status: {
      type: DataTypes.ENUM(...Object.keys(STATUS_LABELS)),
      allowNull: false,
      defaultValue: 'pending'
    },
    paymentMethod: { type: DataTypes.ENUM(...Object.keys(PAYMENT_LABELS)), allowNull: false },
    total: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    shippingName: { type: DataTypes.STRING(100), allowNull: false },
    shippingAddress: { type: DataTypes.STRING(150), allowNull: false },
    shippingPhone: { type: DataTypes.STRING(20), allowNull: false },

    // Textos en español para las vistas: order.statusLabel -> "Pendiente"
    statusLabel: {
      type: DataTypes.VIRTUAL,
      get() { return STATUS_LABELS[this.status]; }
    },
    paymentLabel: {
      type: DataTypes.VIRTUAL,
      get() { return PAYMENT_LABELS[this.paymentMethod]; }
    },
    // El cliente solo puede cancelar mientras nadie lo haya procesado
    isCancellable: {
      type: DataTypes.VIRTUAL,
      get() { return this.status === 'pending'; }
    }
  }, {
    tableName: 'orders'
  });

  Order.STATUS_LABELS = STATUS_LABELS;
  Order.PAYMENT_LABELS = PAYMENT_LABELS;

  Order.associate = models => {
    Order.belongsTo(models.User, { as: 'user', foreignKey: 'userId' });
    Order.hasMany(models.OrderItem, { as: 'items', foreignKey: 'orderId' });
  };

  return Order;
};
