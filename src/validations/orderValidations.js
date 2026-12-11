// Reglas de validación del carrito y del checkout (express-validator).
const { body, param } = require('express-validator');
const { MAX_PER_LINE } = require('../services/cartService');
const { PAYMENT_METHODS, STATUSES } = require('../services/orderService');

// toInt() convierte el texto del formulario en número ANTES de llegar al controlador
const quantity = body('quantity')
  .isInt({ min: 1, max: MAX_PER_LINE }).withMessage(`La cantidad debe estar entre 1 y ${MAX_PER_LINE}`)
  .toInt();

const addToCartRules = [
  body('productId').isInt({ min: 1 }).withMessage('Producto inválido').toInt(),
  body('sizeId').isInt({ min: 1 }).withMessage('Elige una talla').toInt(),
  quantity
];

const updateCartRules = [
  param('key').matches(/^\d+-\d+$/).withMessage('Producto inválido'),
  quantity
];

const checkoutRules = [
  body('shippingName').trim()
    .notEmpty().withMessage('Escribe el nombre de quien recibe').bail()
    .isLength({ max: 100 }).withMessage('Máximo 100 caracteres'),
  body('shippingAddress').trim()
    .notEmpty().withMessage('Escribe la dirección de envío').bail()
    .isLength({ min: 5, max: 150 }).withMessage('Escribe una dirección completa'),
  body('shippingPhone').trim()
    .matches(/^[0-9+\-\s()]{7,15}$/).withMessage('Escribe un teléfono válido (7 a 15 dígitos)'),
  body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Elige un método de pago')
];

const orderStatusRules = [
  body('status').isIn(STATUSES).withMessage('Estado inválido')
];

module.exports = { addToCartRules, updateCartRules, checkoutRules, orderStatusRules };
