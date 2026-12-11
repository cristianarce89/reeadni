// Carrito (cualquier visitante) y checkout (requiere sesión).
const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { requireAuth } = require('../middlewares/auth');
const { addToCartRules, updateCartRules, checkoutRules } = require('../validations/orderValidations');

router.get('/', cartController.show);
router.post('/items', addToCartRules, cartController.add);
router.put('/items/:key', updateCartRules, cartController.update);
router.delete('/items/:key', cartController.remove);

// Para pagar sí hay que iniciar sesión (el pedido queda a nombre del usuario)
router.get('/checkout', requireAuth, cartController.showCheckout);
router.post('/checkout', requireAuth, checkoutRules, cartController.checkout);

module.exports = router;
