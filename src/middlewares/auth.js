// Middlewares de acceso según la sesión y el rol del usuario.
const createError = require('http-errors');

const isApi = req => req.originalUrl.startsWith('/api/');

// Solo usuarios logueados (ej: perfil)
function requireAuth(req, res, next) {
  if (!res.locals.currentUser) {
    // La API no puede "redirigir" a un formulario: responde 401 (no autenticado) en JSON
    if (isApi(req)) return next(createError(401, 'Debes iniciar sesión'));
    // Recordamos a dónde quería ir (ej: /cart/checkout) para volver después del login
    if (req.method === 'GET') req.session.returnTo = req.originalUrl;
    req.flash('info', 'Inicia sesión para continuar');
    return res.redirect('/users/login');
  }
  next();
}

// Solo administradores (panel /admin y escritura en la API).
// 401 = "no sé quién eres" · 403 = "sé quién eres, pero no tienes permiso"
function requireAdmin(req, res, next) {
  // Reutilizamos requireAuth; si él detecta un error (sin sesión), lo pasamos tal cual
  requireAuth(req, res, error => {
    if (error) return next(error);
    if (!res.locals.currentUser.isAdmin) {
      return next(createError(403, 'No tienes permiso para entrar a esta sección'));
    }
    next();
  });
}

// Solo visitantes sin sesión (ej: login y registro no tienen sentido si ya entraste)
function requireGuest(req, res, next) {
  if (res.locals.currentUser) {
    return res.redirect('/users/profile');
  }
  next();
}

module.exports = { requireAuth, requireAdmin, requireGuest };
