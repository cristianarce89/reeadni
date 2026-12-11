// Panel de administración. Todas las rutas exigen sesión con rol admin.
const express = require('express');
const router = express.Router();
const productAdmin = require('../controllers/admin/productAdminController');
const userAdmin = require('../controllers/admin/userAdminController');
const orderAdmin = require('../controllers/admin/orderAdminController');
const dashboard = require('../controllers/admin/dashboardController');
const orderService = require('../services/orderService');
const { requireAdmin } = require('../middlewares/auth');
const { createUploader, optimizeImages } = require('../middlewares/upload');
const { createProductRules, updateProductRules } = require('../validations/productValidations');
const { adminUpdateRules } = require('../validations/userValidations');
const { orderStatusRules } = require('../validations/orderValidations');

const uploadProduct = createUploader('products');

// El formulario de producto sube 3 grupos de archivos con un mismo <form>:
//  - image:   la foto principal (1)
//  - gallery: otras tomas (hasta MAX_GALLERY)
//  - spin:    cuadros del giro 360° (hasta MAX_SPIN)
// Después dejamos la principal en req.file: así las validaciones de antes siguen funcionando.
const { MAX_GALLERY, MAX_SPIN } = require('../services/productService');
const productFiles = [
  uploadProduct.fields([
    { name: 'image', maxCount: 1 },
    { name: 'gallery', maxCount: MAX_GALLERY },
    { name: 'spin', maxCount: MAX_SPIN }
  ]),
  // Todo a WebP: fotos a 1600px de ancho (nítidas con el zoom) y cuadros del 360° a 1200px
  optimizeImages({ default: { width: 1600 }, spin: { width: 1200 } }),
  (req, res, next) => {
    req.file = req.files?.image?.[0];
    next();
  }
];
const uploadUser = createUploader('users');
// Foto de perfil: se muestra pequeña y redonda → cuadrada de 400px, recortada al centro
const optimizeAvatar = optimizeImages({ default: { width: 400, height: 400, fit: 'cover' } });

// Se aplica a todas las rutas de este archivo
router.use(requireAdmin);

// Contador de pedidos pendientes para el menú lateral (en todas las páginas del admin)
router.use(async (req, res, next) => {
  res.locals.pendingOrders = await orderService.countPending();
  next();
});

router.get('/', dashboard.index);

// ----- Productos -----
router.get('/products', productAdmin.index);
router.get('/products/create', productAdmin.showCreate);
router.post('/products', productFiles, createProductRules, productAdmin.store);
router.get('/products/:id/edit', productAdmin.showEdit);
router.put('/products/:id', productFiles, updateProductRules, productAdmin.update);
router.delete('/products/:id', productAdmin.destroy);

// ----- Usuarios -----
router.get('/users', userAdmin.index);
router.get('/users/:id', userAdmin.show);
router.get('/users/:id/edit', userAdmin.showEdit);
router.put('/users/:id', uploadUser.single('image'), optimizeAvatar, adminUpdateRules, userAdmin.update);
router.delete('/users/:id', userAdmin.destroy);

// ----- Pedidos -----
// El detalle se ve en /orders/:id (el admin puede ver cualquier pedido)
router.get('/orders', orderAdmin.index);
router.get('/orders/:id', orderAdmin.show);
router.put('/orders/:id/status', orderStatusRules, orderAdmin.updateStatus);

module.exports = router;
