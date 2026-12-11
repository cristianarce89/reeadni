const express = require('express');
const router = express.Router();
const productApi = require('../../controllers/api/productApiController');
const { apiProductRules } = require('../../validations/productValidations');
const { requireAdmin } = require('../../middlewares/auth');

router.get('/', productApi.list);
router.get('/:id', productApi.detail);
// Leer es público; crear y borrar exige sesión de administrador (401/403 en JSON)
router.post('/', requireAdmin, apiProductRules, productApi.create);
router.delete('/:id', requireAdmin, productApi.destroy);

module.exports = router;
