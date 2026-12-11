// Página "Me gusta" y el botón de corazón. Funciona con o sin cuenta (ver favoriteService).
const createError = require('http-errors');
const favoriteService = require('../services/favoriteService');

// Solo rutas internas ("/algo"): evita redirigir a otro sitio ("open redirect")
const safeBack = url => (typeof url === 'string' && url.startsWith('/') && !url.startsWith('//') ? url : '/favorites');

const favoriteController = {
  // GET /favorites
  async index(req, res) {
    // locals.js ya cargó los ids (de MySQL o de la sesión)
    const products = await favoriteService.findProducts(res.locals.favoriteIds);
    res.render('favorites/index', { title: 'Me gusta | ReeadNi', products });
  },

  // POST /favorites/:productId → marca o desmarca
  // Igual que el carrito, responde JSON a favorites.js (fetch) o redirige si no hay JavaScript
  async toggle(req, res) {
    const productId = Number(req.params.productId);
    if (!Number.isInteger(productId) || !(await favoriteService.productExists(productId))) {
      throw createError(404, 'Producto no encontrado');
    }

    let liked;
    let count;
    const userId = req.session.userId;
    if (userId) {
      liked = await favoriteService.toggleForUser(userId, productId);
      count = (await favoriteService.findIds(userId)).length;
    } else {
      const result = favoriteService.toggleInList(req.session.favorites, productId);
      req.session.favorites = result.list;
      liked = result.liked;
      count = result.list.length;
    }

    if (req.accepts(['html', 'json']) === 'json') {
      return res.json({ liked, count });
    }
    req.flash('success', liked ? 'Agregado a Me gusta' : 'Quitado de Me gusta');
    // req.body?.: en Express 5, si la petición no trae formulario, req.body es undefined
    res.redirect(safeBack(req.body?.returnTo));
  }
};

module.exports = favoriteController;
