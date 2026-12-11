// Carrito de compras y checkout.
const cartService = require('../services/cartService');
const orderService = require('../services/orderService');
const { collectErrors } = require('../validations/helpers');
const { formatPrice } = require('../utils/format');

// Primer mensaje de error de validación (para mostrarlo como aviso)
const firstError = errors => Object.values(errors)[0].msg;

// Carga el carrito con datos frescos de MySQL y guarda en la sesión la versión corregida
async function loadCart(req) {
  const details = await cartService.getDetails(req.session.cart);
  req.session.cart = details.cart;
  return details;
}

const cartController = {
  // GET /cart
  async show(req, res) {
    const cart = await loadCart(req);
    res.render('cart/cart', { title: 'Carrito | ReeadNi', cart });
  },

  // POST /cart/items (desde el detalle del producto)
  // POST /cart/items (desde el detalle del producto)
  // Responde de 2 formas según lo que pida el navegador (encabezado Accept):
  //  - JSON: lo pide product.js con fetch para abrir el mini carrito sin salir de la página.
  //  - HTML: formulario normal (sin JavaScript) → redirige como siempre.
  async add(req, res) {
    const wantsJson = req.accepts(['html', 'json']) === 'json';
    const back = `/products/${Number(req.body.productId) || ''}`;

    const fail = (status, message) => {
      if (wantsJson) return res.status(status).json({ error: message });
      req.flash('error', message);
      return res.redirect(back);
    };

    const errors = collectErrors(req);
    if (errors) return fail(422, firstError(errors));

    const result = await cartService.addItem(req.session.cart, req.body);
    if (result.error) return fail(409, result.error); // 409: choca con el stock disponible

    req.session.cart = result.cart;

    if (wantsJson) {
      return res.json({
        item: {
          name: result.product.name,
          brand: result.product.brand.name,
          image: result.product.image,
          size: result.size.value,
          price: formatPrice(result.product.price)
        },
        cartCount: cartService.countItems(result.cart)
      });
    }

    req.flash('success', `Agregaste ${result.product.name} (talla ${result.size.value}) al carrito`);
    res.redirect('/cart');
  },

  // PUT /cart/items/:key
  async update(req, res) {
    const errors = collectErrors(req);
    const result = errors
      ? { error: firstError(errors) }
      : await cartService.updateItem(req.session.cart, req.params.key, req.body.quantity);

    if (result.error) req.flash('error', result.error);
    else req.session.cart = result.cart;
    res.redirect('/cart');
  },

  // DELETE /cart/items/:key
  remove(req, res) {
    req.session.cart = cartService.removeItem(req.session.cart, req.params.key);
    req.flash('success', 'Producto eliminado del carrito');
    res.redirect('/cart');
  },

  // GET /cart/checkout
  async showCheckout(req, res) {
    const cart = await loadCart(req);
    if (cart.items.length === 0) return res.redirect('/cart');

    const user = res.locals.currentUser;
    res.render('cart/checkout', {
      title: 'Finalizar compra | ReeadNi',
      cart,
      paymentLabels: orderService.PAYMENT_LABELS,
      // Precarga los datos del perfil; el usuario puede cambiarlos para este envío
      old: { shippingName: user.name, shippingAddress: user.address, shippingPhone: user.cellphone }
    });
  },

  // POST /cart/checkout
  async checkout(req, res) {
    const cart = await loadCart(req);
    if (cart.items.length === 0) return res.redirect('/cart');

    // Si el carrito se corrigió (algo se agotó), el cliente debe ver el cambio antes de pagar
    if (cart.notices.length > 0) {
      req.flash('error', cart.notices.join('. '));
      return res.redirect('/cart');
    }

    const errors = collectErrors(req);
    if (errors) {
      return res.status(422).render('cart/checkout', {
        title: 'Finalizar compra | ReeadNi',
        cart,
        paymentLabels: orderService.PAYMENT_LABELS,
        errors,
        old: req.body
      });
    }

    try {
      const order = await orderService.placeOrder(res.locals.currentUser.id, req.session.cart, req.body);
      req.session.cart = [];
      // ?placed=1: la página del pedido muestra el paso 3 "Confirmación"
      res.redirect(`/orders/${order.id}?placed=1`);
    } catch (error) {
      // 409: alguien compró las últimas unidades mientras este cliente llenaba el formulario
      if (error.status !== 409) throw error;
      req.flash('error', error.message);
      res.redirect('/cart');
    }
  }
};

module.exports = cartController;
