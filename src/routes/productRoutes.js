const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

router.get('/', productController.list);       // /products?category=hombre&brand=nike&q=texto
router.get('/:id', productController.detail);  // /products/3

module.exports = router;
