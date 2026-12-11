// Manejo centralizado de errores. Van al FINAL de app.js.
const createError = require('http-errors');
const multer = require('multer');
const { MAX_SIZE_MB } = require('./upload');

// Si ninguna ruta respondió, es un 404
function notFound(req, res, next) {
  next(createError(404, 'La página que buscas no existe'));
}

// Express reconoce un manejador de errores porque recibe 4 parámetros
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Errores de Multer (ej: imagen demasiado grande) son errores del usuario, no del servidor
  if (err instanceof multer.MulterError) {
    err.status = 400;
    const messages = {
      LIMIT_FILE_SIZE: `Cada imagen puede pesar máximo ${MAX_SIZE_MB} MB`,
      LIMIT_UNEXPECTED_FILE: 'Subiste más fotos de las permitidas (máximo 8 tomas y 180 cuadros 360°)'
    };
    err.message = messages[err.code] || 'Error al subir el archivo';
  }

  const status = err.status || 500;
  const isDev = req.app.get('env') === 'development';

  if (status >= 500) console.error(err); // solo los errores reales del servidor van al log

  // Mensaje genérico en producción: no revelar detalles internos
  const message = status >= 500 && !isDev ? 'Ocurrió un error inesperado' : err.message;

  // La API responde JSON; las páginas responden HTML
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({ error: message });
  }

  res.status(status).render('error', {
    title: `Error ${status}`,
    status,
    message,
    stack: isDev && status >= 500 ? err.stack : null
  });
}

module.exports = { notFound, errorHandler };
