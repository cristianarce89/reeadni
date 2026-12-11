// API REST de productos: responde JSON (la consumía el dashboard en React del sprint 8).
const createError = require('http-errors');
const productService = require('../../services/productService');
const { collectErrors } = require('../../validations/helpers');

// Forma pública de un producto en la API: nombres legibles en lugar de ids internos
function serialize(product) {
  const data = product.toJSON();
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    color: data.color,
    styleCode: data.styleCode,
    price: data.price,
    compareAtPrice: data.compareAtPrice,
    discountPercent: data.discountPercent,
    rating: data.rating,
    image: data.image,
    category: data.category && { id: data.category.id, name: data.category.name, slug: data.category.slug },
    brand: data.brand && { id: data.brand.id, name: data.brand.name, slug: data.brand.slug },
    sports: (data.sports || []).map(sport => ({ id: sport.id, name: sport.name, slug: sport.slug })),
    // Solo viene en el detalle
    ...(data.sizes && {
      sizes: data.sizes.map(size => ({ id: size.id, value: size.value, stock: size.ProductSize.stock })),
      totalStock: data.totalStock
    }),
    url: `/api/products/${data.id}`
  };
}

const productApiController = {
  // GET /api/products?category=mujer&sport=running&brand=nike&q=texto&sort=price_asc&page=2
  async list(req, res) {
    const { products, total, page, totalPages, sort } = await productService.findPage({
      category: req.query.category,
      brand: [].concat(req.query.brand ?? []), // ?brand=nike&brand=adidas = varias marcas
      sport: [].concat(req.query.sport ?? []), // ?sport=baloncesto&sport=voleibol = varios tipos
      search: req.query.q?.trim(),
      sale: req.query.sale === '1',
      sort: req.query.sort,
      page: req.query.page
    });
    res.json({
      meta: { status: 200, total, page, totalPages, sort, url: '/api/products' },
      data: products.map(serialize)
    });
  },

  // GET /api/products/:id
  async detail(req, res) {
    const product = await productService.findById(req.params.id);
    if (!product) throw createError(404, 'Producto no encontrado');

    res.json({ meta: { status: 200 }, data: serialize(product) });
  },

  // POST /api/products
  async create(req, res) {
    const errors = collectErrors(req);
    if (errors) {
      return res.status(422).json({ error: 'Datos inválidos', fields: errors });
    }

    const { id } = await productService.create(req.body);
    const product = await productService.findById(id);
    res.status(201).json({ meta: { status: 201 }, data: serialize(product) });
  },

  // DELETE /api/products/:id
  async destroy(req, res) {
    const deleted = await productService.remove(req.params.id);
    if (!deleted) throw createError(404, 'Producto no encontrado');
    res.status(204).end(); // 204 = "hecho, sin contenido que devolver"
  }
};

module.exports = productApiController;
