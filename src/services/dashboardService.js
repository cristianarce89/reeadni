// Cifras del "Resumen" del panel de administración.
const { Op } = require('sequelize');
const { Order, Product, ProductSize } = require('../database/models');

const LOW_STOCK = 3; // una talla con 3 unidades o menos se considera "por agotarse"

// Primer instante del mes actual (ej: 1 de diciembre a las 00:00)
function startOfMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

async function getDashboard() {
  // Todas las consultas son independientes: Promise.all las lanza a la vez
  const [salesThisMonth, ordersThisMonth, pendingOrders, productCount, lowStock, recentOrders] = await Promise.all([
    Order.sum('total', {
      where: { status: { [Op.ne]: 'cancelled' }, createdAt: { [Op.gte]: startOfMonth() } }
    }),
    Order.count({ where: { status: { [Op.ne]: 'cancelled' }, createdAt: { [Op.gte]: startOfMonth() } } }),
    Order.count({ where: { status: 'pending' } }),
    Product.count(),
    ProductSize.findAll({
      where: { stock: { [Op.between]: [1, LOW_STOCK] } }, // 0 ya está agotada: no "por agotarse"
      include: ['size', 'product'],
      order: [['stock', 'ASC']]
    }),
    Order.findAll({ include: ['user', 'items'], order: [['createdAt', 'DESC'], ['id', 'DESC']], limit: 5 })
  ]);

  return {
    salesThisMonth: salesThisMonth || 0, // SUM() devuelve null si no hay filas
    ordersThisMonth,
    pendingOrders,
    productCount,
    lowStock,
    recentOrders
  };
}

module.exports = { getDashboard, LOW_STOCK };
