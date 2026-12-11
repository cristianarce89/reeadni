// Se ejecuta en cada petición y deja datos disponibles en TODAS las vistas (res.locals).
const userService = require('../services/userService');
const catalogService = require('../services/catalogService');
const { countItems } = require('../services/cartService');
const favoriteService = require('../services/favoriteService');
const productService = require('../services/productService');

async function loadLocals(req, res, next) {
  // Valores por defecto para que las vistas nunca fallen por variables inexistentes
  res.locals.errors = {};
  res.locals.old = {};
  res.locals.currentPath = req.path;
  res.locals.currentUser = null;

  // Mensajes "flash": se guardan en la sesión antes de un redirect y se muestran UNA vez
  // en la página siguiente. Uso en un controlador: req.flash('success', 'Producto agregado')
  req.flash = (type, message) => { req.session.flash = { type, message }; };
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;

  // Número del ícono del carrito (se calcula con la sesión, sin consultar MySQL)
  res.locals.cartCount = countItems(req.session.cart);

  // Categorías y marcas del menú. Las peticiones a la API no renderizan vistas: no hacen falta
  // Cuántos colores tiene cada modelo ({ 'ADI-PERF': 3 }): las tarjetas muestran "3 colores"
  if (!req.path.startsWith('/api/')) {
    [res.locals.nav, res.locals.colorCounts] = await Promise.all([
      catalogService.getNavigation(),
      productService.countColors()
    ]);
  }

  if (req.session.userId) {
    const user = await userService.findById(req.session.userId);
    if (user) {
      res.locals.currentUser = user;
    } else {
      // El usuario fue borrado mientras tenía la sesión abierta
      delete req.session.userId;
    }
  }

  // Favoritos: con sesión vienen de MySQL; sin cuenta, de la sesión.
  // favoriteIds lo usan las tarjetas para pintar el corazón relleno; favoritesCount, el header.
  if (!req.path.startsWith('/api/')) {
    res.locals.favoriteIds = res.locals.currentUser
      ? await favoriteService.findIds(res.locals.currentUser.id)
      : (req.session.favorites || []);
    res.locals.favoritesCount = res.locals.favoriteIds.length;
  }
  // URL actual con su query (?category=...): para volver al mismo lugar tras marcar un favorito
  res.locals.currentUrl = req.originalUrl;
  next();
}

module.exports = loadLocals;
