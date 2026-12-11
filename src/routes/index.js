// Router principal: monta cada grupo de rutas bajo su prefijo.
const express = require('express');
const router = express.Router();

router.use('/', require('./mainRoutes'));
router.use('/products', require('./productRoutes'));
router.use('/cart', require('./cartRoutes'));
router.use('/orders', require('./orderRoutes'));
router.use('/favorites', require('./favoriteRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/admin', require('./adminRoutes'));
router.use('/api/products', require('./api/productApiRoutes'));

module.exports = router;
