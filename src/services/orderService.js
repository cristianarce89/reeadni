// Pedidos: crear (checkout), consultar y cambiar de estado.
const createError = require('http-errors');
const { Op } = require('sequelize');
const { sequelize, Order, OrderItem, Product, ProductSize, Size } = require('../database/models');

const WITH_ITEMS = { association: 'items' };
const STATUSES = Object.keys(Order.STATUS_LABELS);
const PAYMENT_METHODS = Object.keys(Order.PAYMENT_LABELS);

/**
 * Convierte el carrito en un pedido. TODO ocurre dentro de una transacción:
 *   1. Bloquea las filas de stock (SELECT ... FOR UPDATE).
 *   2. Verifica que alcance el stock de cada línea.
 *   3. Descuenta el stock.
 *   4. Crea el pedido con sus líneas, usando los precios de la BASE (nunca los del navegador).
 * Si cualquier paso falla, MySQL deshace todo: no queda stock descontado sin pedido.
 */
async function placeOrder(userId, cart, shipping) {
  if (!cart || cart.length === 0) throw createError(400, 'Tu carrito está vacío');

  return sequelize.transaction(async transaction => {
    // FOR UPDATE: si otra persona está comprando la misma talla, su transacción ESPERA
    // a que esta termine. Así nunca se venden 2 veces las mismas unidades.
    const stockRows = await ProductSize.findAll({
      where: { [Op.or]: cart.map(({ productId, sizeId }) => ({ productId, sizeId })) },
      lock: transaction.LOCK.UPDATE,
      transaction
    });

    // Productos y tallas se leen aparte: el bloqueo solo hace falta en el stock
    const [products, sizes] = await Promise.all([
      Product.findAll({ where: { id: cart.map(item => item.productId) }, transaction }),
      Size.findAll({ where: { id: cart.map(item => item.sizeId) }, transaction })
    ]);
    const productsById = new Map(products.map(p => [p.id, p]));
    const sizesById = new Map(sizes.map(s => [s.id, s]));

    const lines = [];
    for (const { productId, sizeId, quantity } of cart) {
      const stockRow = stockRows.find(row => row.productId === productId && row.sizeId === sizeId);
      const product = productsById.get(productId);
      const size = sizesById.get(sizeId);

      if (!stockRow || !product || stockRow.stock < quantity) {
        // 409 Conflict: el pedido choca con el estado actual del inventario
        const name = product ? `${product.name} (talla ${size?.value})` : 'Un producto';
        throw createError(409, `${name} ya no tiene stock suficiente. Revisa tu carrito.`);
      }

      await stockRow.decrement('stock', { by: quantity, transaction });
      lines.push({
        productId,
        productName: product.name,
        productImage: product.image,
        sizeValue: size.value,
        unitPrice: product.price, // precio de la base de datos, en este momento
        quantity
      });
    }

    const total = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

    // Crea el pedido Y sus líneas en una sola llamada gracias a `include`
    return Order.create({
      userId,
      paymentMethod: shipping.paymentMethod,
      total,
      shippingName: shipping.shippingName,
      shippingAddress: shipping.shippingAddress,
      shippingPhone: shipping.shippingPhone,
      items: lines
    }, { include: [WITH_ITEMS], transaction });
  });
}

function findById(id) {
  return Order.findByPk(id, {
    include: [WITH_ITEMS, 'user'],
    order: [[{ model: OrderItem, as: 'items' }, 'id', 'ASC']]
  });
}

function findByUser(userId) {
  return Order.findAll({
    where: { userId },
    include: [WITH_ITEMS],
    order: [['createdAt', 'DESC'], ['id', 'DESC']]
  });
}

// Resumen de "Mi cuenta": cuántos pedidos, cuántos en camino y cuánto ha comprado.
// Los cancelados no cuentan como compra. Las 3 consultas van en paralelo.
async function getCustomerSummary(userId) {
  const notCancelled = { userId, status: { [Op.ne]: 'cancelled' } };
  const [count, inProgress, totalSpent] = await Promise.all([
    Order.count({ where: { userId } }),
    Order.count({ where: { userId, status: ['pending', 'paid', 'shipped'] } }),
    Order.sum('total', { where: notCancelled }) // SUM() devuelve null si no hay filas
  ]);
  return { count, inProgress, totalSpent: totalSpent || 0 };
}

// Para el contador del menú del admin
function countPending() {
  return Order.count({ where: { status: 'pending' } });
}

// Para el panel admin, con filtro opcional por estado
function findAll({ status } = {}) {
  return Order.findAll({
    where: STATUSES.includes(status) ? { status } : {},
    include: ['user', WITH_ITEMS],
    order: [['createdAt', 'DESC'], ['id', 'DESC']]
  });
}

// Devuelve las unidades al inventario (al cancelar un pedido)
async function restock(order, transaction) {
  const sizes = await Size.findAll({ transaction });
  const sizeIdByValue = new Map(sizes.map(size => [size.value, size.id]));

  for (const item of order.items) {
    if (!item.productId) continue; // el producto fue borrado: no hay a dónde devolverlo
    const where = { productId: item.productId, sizeId: sizeIdByValue.get(item.sizeValue) };
    const row = await ProductSize.findOne({ where, lock: transaction.LOCK.UPDATE, transaction });
    if (row) {
      await row.increment('stock', { by: item.quantity, transaction });
    } else {
      // El admin pudo haber quitado esa talla del producto: se vuelve a crear con las unidades
      await ProductSize.create({ ...where, stock: item.quantity }, { transaction });
    }
  }
}

// Cambia el estado. Cancelar devuelve el stock; un pedido cancelado ya no se reabre
// (habría que volver a reservar unidades que quizás ya se vendieron).
async function updateStatus(id, status) {
  if (!STATUSES.includes(status)) throw createError(400, 'Estado inválido');

  return sequelize.transaction(async transaction => {
    const order = await Order.findByPk(id, {
      include: [WITH_ITEMS],
      lock: transaction.LOCK.UPDATE,
      transaction
    });
    if (!order) throw createError(404, 'Pedido no encontrado');
    if (order.status === status) return order;
    if (order.status === 'cancelled') throw createError(409, 'Un pedido cancelado no se puede reabrir');

    if (status === 'cancelled') await restock(order, transaction);
    await order.update({ status }, { transaction });
    return order;
  });
}

module.exports = {
  placeOrder, findById, findByUser, getCustomerSummary, countPending, findAll, updateStatus,
  STATUSES, PAYMENT_METHODS, STATUS_LABELS: Order.STATUS_LABELS, PAYMENT_LABELS: Order.PAYMENT_LABELS
};
