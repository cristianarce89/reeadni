// Páginas públicas de la tienda: listado, detalle y carrito.
const createError = require('http-errors');
const productService = require('../services/productService');

// Arma el título del listado según los filtros activos: "Tenis para mujer · Nike y Adidas"
// Con deporte: "Tenis de baloncesto para hombre · Nike"
function buildListTitle({ category, brand, sport, search, sale }, nav) {
  if (search) return `Resultados para "${search}"`;
  const parts = sale ? ['Ofertas'] : [];
  const categoryName = nav.categories.find(c => c.slug === category)?.name;
  const brandNames = nav.brands.filter(b => brand.includes(b.slug)).map(b => b.name);
  const sportNames = nav.sports.filter(s => sport.includes(s.slug)).map(s => s.name.toLowerCase());
  const sportText = sportNames.length ? ` de ${sportNames.join(' y ')}` : '';
  if (categoryName) parts.push(`Tenis${sportText} para ${categoryName.toLowerCase()}`);
  else if (sportText) parts.push(`Tenis${sportText}`);
  if (brandNames.length) parts.push(brandNames.join(' y '));
  return parts.length ? parts.join(' · ') : 'Todos los productos';
}

// ?brand=nike → 'nike' · ?brand=nike&brand=adidas → ['nike', 'adidas'] · sin brand → undefined.
// Lo normalizamos SIEMPRE a arreglo para no preguntar "¿es texto o arreglo?" en cada lugar
const toArray = value => [].concat(value ?? []).filter(Boolean).map(String);

const productController = {
  async list(req, res) {
    const filters = {
      category: req.query.category,
      sport: toArray(req.query.sport), // ?sport=running&sport=voleibol = varios tipos
      brand: toArray(req.query.brand),
      search: req.query.q?.trim(),
      sale: req.query.sale === '1'
    };
    const [result, categoryCounts] = await Promise.all([
      productService.findPage({ ...filters, sort: req.query.sort, page: req.query.page }),
      productService.countByCategory(filters)
    ]);

    res.render('products/list', {
      title: 'Productos | ReeadNi',
      heading: buildListTitle(filters, res.locals.nav),
      ...result, // products, total, page, totalPages, sort
      sortOptions: productService.SORT_OPTIONS,
      categoryCounts,
      perPage: productService.PER_PAGE,
      filters
    });
  },

  async detail(req, res) {
    const product = await productService.findById(req.params.id);
    if (!product) throw createError(404, 'Producto no encontrado');

    // Otros colores del mismo modelo (incluye al producto actual) y relacionados, en paralelo
    const [siblings, related] = await Promise.all([
      productService.findSiblings(product),
      productService.findRelated(product)
    ]);
    res.render('products/detail', { title: `${product.name} | ReeadNi`, product, siblings, related });
  }
};

module.exports = productController;
