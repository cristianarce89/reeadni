// "Mis pedidos" del cliente.
const createError = require('http-errors');
const orderService = require('../services/orderService');

// Un cliente solo puede ver SUS pedidos.
// Respondemos 404 (y no 403) para no revelar que ese número de pedido existe.
async function findOwnOrder(req, res) {
  const order = await orderService.findById(req.params.id);
  if (!order || order.userId !== res.locals.currentUser.id) {
    throw createError(404, 'Pedido no encontrado');
  }
  return order;
}

const orderController = {
  // GET /orders
  async index(req, res) {
    const orders = await orderService.findByUser(res.locals.currentUser.id);
    res.render('orders/index', { title: 'Mis pedidos | ReeadNi', orders });
  },

  // GET /orders/:id  (?placed=1 = recién creado: muestra la confirmación)
  async show(req, res) {
    // El admin ve los pedidos de otros clientes en su propio panel
    if (res.locals.currentUser.isAdmin) {
      const order = await orderService.findById(req.params.id);
      if (order && order.userId !== res.locals.currentUser.id) return res.redirect(`/admin/orders/${order.id}`);
    }
    const order = await findOwnOrder(req, res);
    res.render('orders/show', {
      title: `Pedido #${order.id} | ReeadNi`,
      order,
      justPlaced: req.query.placed === '1'
    });
  },

  // POST /orders/:id/cancel
  async cancel(req, res) {
    const order = await findOwnOrder(req, res);
    if (!order.isCancellable) {
      req.flash('error', 'Este pedido ya se está procesando y no se puede cancelar');
    } else {
      await orderService.updateStatus(order.id, 'cancelled');
      req.flash('success', `Cancelaste el pedido #${order.id}`);
    }
    res.redirect(`/orders/${order.id}`);
  }
};

module.exports = orderController;
