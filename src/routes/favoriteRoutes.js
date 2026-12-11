// Favoritos ("Me gusta"): disponibles para cualquier visitante, con o sin cuenta.
const express = require('express');
const router = express.Router();
const favoriteController = require('../controllers/favoriteController');

router.get('/', favoriteController.index);
router.post('/:productId', favoriteController.toggle);

module.exports = router;
