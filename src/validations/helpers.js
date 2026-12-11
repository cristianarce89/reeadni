const { validationResult } = require('express-validator');

// Junta los errores de express-validator y el de Multer (tipo de archivo) en un objeto
// { campo: { msg } }. Devuelve null si no hay errores.
function collectErrors(req) {
  const errors = validationResult(req).mapped();

  if (req.fileValidationError) {
    errors.image = { msg: req.fileValidationError };
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

module.exports = { collectErrors };
