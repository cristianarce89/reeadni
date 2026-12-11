// Página de inicio.
const productService = require('../services/productService');
const homeContent = require('../config/home');

const mainController = {
  async home(req, res) {
    // Las 3 consultas no dependen entre sí: con Promise.all MySQL las atiende al mismo tiempo.
    // Con 3 `await` seguidos, cada una esperaría a que termine la anterior.
    const [latest, featured, onSale] = await Promise.all([
      productService.findLatest(8),
      productService.findFeatured(8),
      productService.findOnSale(8)
    ]);

    // Pestañas del carrusel de productos. `url` es el "Ver todo" de cada pestaña.
    // Las listas vacías se descartan (ej: si no hay ofertas, no aparece esa pestaña)
    const productTabs = [
      { id: 'novedades', label: 'Novedades', products: latest, url: '/products' },
      { id: 'destacados', label: 'Destacados', products: featured, url: '/products?sort=rating' },
      { id: 'ofertas', label: 'Ofertas', products: onSale, url: '/products?sale=1' }
    ].filter(tab => tab.products.length > 0);

    // Las categorías y marcas ya están en res.locals.nav (las carga el middleware locals)
    res.render('main/home', {
      title: 'ReeadNi | Tenis Reebok, Adidas y Nike',
      home: homeContent,
      productTabs
    });
  }
};

module.exports = mainController;
