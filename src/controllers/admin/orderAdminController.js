// Gestión de pedidos en el panel de administración.
const createError = require('http-errors');
const orderService = require('../../services/orderService');
const { collectErrors } = require('../../validations/helpers');

const orderAdminController = {
  // GET /admin/orders?status=pending
  async index(req, res) {
    const status = req.query.status;
    const orders = await orderService.findAll({ status });
    res.render('admin/orders/index', {
      title: 'Administrar pedidos | ReeadNi',
      orders,
      status,
      statusLabels: orderService.STATUS_LABELS
    });
  },

  // GET /admin/orders/:id
  async show(req, res) {
    const order = await orderService.findById(req.params.id);
    if (!order) throw createError(404, 'Pedido no encontrado');
    res.render('admin/orders/show', {
      title: `Pedido #${order.id} | Admin ReeadNi`,
      order,
      statusLabels: orderService.STATUS_LABELS
    });
  },

  // PUT /admin/orders/:id/status
  async updateStatus(req, res) {
    const errors = collectErrors(req);
    if (errors) {
      req.flash('error', errors.status.msg);
    } else {
      try {
        await orderService.updateStatus(req.params.id, req.body.status);
        req.flash('success', `Pedido #${req.params.id}: ${orderService.STATUS_LABELS[req.body.status]}`);
      } catch (error) {
        if (error.status !== 409) throw error;
        req.flash('error', error.message);
      }
    }
    // Vuelve a donde estaba (listado con filtro o detalle del pedido); solo rutas del admin
    res.redirect(req.body.returnTo?.startsWith('/admin/orders') ? req.body.returnTo : '/admin/orders');
  }
};

module.exports = orderAdminController;
