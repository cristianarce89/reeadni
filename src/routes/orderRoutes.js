// Pedidos del cliente. Todas las rutas requieren sesión.
const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { requireAuth } = require('../middlewares/auth');

router.use(requireAuth);

router.get('/', orderController.index);
router.get('/:id', orderController.show);
router.post('/:id/cancel', orderController.cancel);

module.exports = router;
