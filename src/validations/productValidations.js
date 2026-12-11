// Reglas de validación para productos (express-validator).
const { body } = require('express-validator');
const catalogService = require('../services/catalogService');

// Validador async: debe LANZAR un error para marcar el campo como inválido
const mustExist = (exists, message) => async id => {
  if (!(await exists(id))) throw new Error(message);
  return true;
};

const productRules = [
  body('name').trim()
    .notEmpty().withMessage('Escribe el nombre del producto').bail()
    .isLength({ min: 3, max: 100 }).withMessage('El nombre debe tener entre 3 y 100 caracteres'),

  body('description').trim()
    .notEmpty().withMessage('Escribe una descripción').bail()
    .isLength({ max: 1000 }).withMessage('La descripción admite máximo 1000 caracteres'),

  body('color').trim()
    .notEmpty().withMessage('Escribe el color').bail()
    .isLength({ max: 30 }).withMessage('El color admite máximo 30 caracteres'),

  // Opcional. Solo letras, números y guiones: "ADI-PERF". El modelo lo pasa a mayúsculas
  body('styleCode').optional({ values: 'falsy' }).trim()
    .isLength({ max: 40 }).withMessage('El código admite máximo 40 caracteres').bail()
    .matches(/^[a-zA-Z0-9-]+$/).withMessage('Usa solo letras, números y guiones (ej: ADI-PERF)'),

  body('spinRows').optional({ values: 'falsy' })
    .isInt({ min: 1, max: 5 }).withMessage('Las filas del 360° van de 1 a 5').toInt(),

  body('price')
    .isInt({ min: 1 }).withMessage('El precio debe ser un número mayor a 0').toInt(),

  // Opcional: vacío = el producto no está en oferta
  body('compareAtPrice')
    .customSanitizer(value => (value === '' || value === undefined ? null : value))
    .optional({ values: 'null' })
    .isInt({ min: 1 }).withMessage('El precio anterior debe ser un número').bail()
    .toInt()
    .custom((value, { req }) => value > Number(req.body.price))
    .withMessage('El precio anterior debe ser mayor al precio actual (o déjalo vacío)'),

  body('rating')
    .isInt({ min: 1, max: 5 }).withMessage('La calificación debe estar entre 1 y 5').toInt(),

  body('categoryId')
    .isInt().withMessage('Selecciona una categoría').bail()
    .custom(mustExist(catalogService.categoryExists, 'La categoría no existe')).toInt(),

  body('brandId')
    .isInt().withMessage('Selecciona una marca').bail()
    .custom(mustExist(catalogService.brandExists, 'La marca no existe')).toInt(),

  // stock = { sizeId: unidades }. Vacío o 0 = esa talla no está disponible
  body('stock')
    .optional()
    .custom(stock => Object.values(stock).every(units => units === '' || /^\d+$/.test(String(units))))
    .withMessage('El stock de cada talla debe ser un número entero (0 o más)')
];

// La imagen es obligatoria al crear desde el panel (en editar es opcional)
const requireImageFile = body('image').custom((value, { req }) => {
  if (!req.file && !req.fileValidationError) {
    throw new Error('Sube una imagen del producto');
  }
  return true;
});

// La API recibe JSON, así que la imagen llega como URL de texto
const requireImageUrl = body('image')
  .isURL().withMessage('Envía la URL de la imagen en el campo "image"');

module.exports = {
  createProductRules: [...productRules, requireImageFile],
  updateProductRules: productRules,
  apiProductRules: [...productRules, requireImageUrl]
};
