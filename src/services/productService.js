// Acceso a datos de productos. Los controladores NUNCA usan Sequelize directamente:
// si mañana cambia la base de datos, solo se modifica este archivo.
const { Op } = require('sequelize');
const { sequelize, Product, ProductSize, ProductImage, Sport } = require('../database/models');
const imageStorage = require('./imageStorage');

// Campos que se aceptan desde formularios/API (lista blanca)
const EDITABLE_FIELDS = [
  'name', 'description', 'color', 'styleCode', 'spinRows', 'price', 'compareAtPrice',
  'rating', 'image', 'categoryId', 'brandId'
];

const MAX_GALLERY = 8; // tomas extra por producto (además de la principal)
const MAX_SPIN = 180;  // cuadros del 360°: 36 por fila (una foto cada 10°) × hasta 5 filas

// Relaciones que se cargan casi siempre junto al producto
const BASE_INCLUDE = ['category', 'brand'];
const SIZES_INCLUDE = {
  association: 'sizes',
  through: { attributes: ['stock'] } // trae el stock de la tabla intermedia
};

function pick(data) {
  const result = {};
  for (const field of EDITABLE_FIELDS) {
    if (data[field] !== undefined) result[field] = data[field];
  }
  return result;
}

// "3" o ["1", "3"] -> [3] o [1, 3]: los checkboxes llegan como texto o arreglo de textos
const toIds = value => [].concat(value).map(Number).filter(Number.isInteger);

// Reemplaza los deportes del producto. Solo usa ids que EXISTEN: si alguien manipula el formulario
// con un id inventado, se ignora en vez de romper con un error de llave foránea.
// setSports la crea Sequelize por el belongsToMany: borra los que sobran y agrega los nuevos
async function saveSports(product, sportIds, transaction) {
  const sports = await Sport.findAll({ where: { id: toIds(sportIds) }, transaction });
  await product.setSports(sports, { transaction });
}

// Convierte { sizeId: stock } en filas para product_sizes (solo tallas con stock > 0)
function toSizeRows(productId, stock = {}) {
  return Object.entries(stock)
    .map(([sizeId, units]) => ({ productId, sizeId: Number(sizeId), stock: Number(units) || 0 }))
    .filter(row => row.stock > 0);
}

// Borra una imagen subida por nosotros (en Cloudinary o en public/images/products).
// No toca las fotos del catálogo inicial ni URLs externas (ver services/imageStorage.js)
const removeImageFile = imagePath => imageStorage.remove(imagePath, 'products');

// Ordenamientos permitidos. El usuario elige una CLAVE, nunca escribe SQL:
// si llega ?sort=cualquier-cosa, se usa el orden por defecto.
const SORT_OPTIONS = {
  newest: { label: 'Más recientes', order: [['id', 'DESC']] },
  price_asc: { label: 'Menor precio', order: [['price', 'ASC'], ['id', 'DESC']] },
  price_desc: { label: 'Mayor precio', order: [['price', 'DESC'], ['id', 'DESC']] },
  rating: { label: 'Mejor calificados', order: [['rating', 'DESC'], ['id', 'DESC']] }
};
const DEFAULT_SORT = 'newest';
const PER_PAGE = 9; // 3 filas de 3 en el catálogo

// Arma el WHERE y los include a partir de los filtros (lo comparten findAll y findPage)
function buildFilterQuery({ category, brand, sport, search, sale } = {}) {
  const where = {};
  if (search) where.name = { [Op.like]: `%${search}%` };
  if (sale) where.compareAtPrice = { [Op.ne]: null }; // en oferta = tiene precio anterior
  // Deporte (muchos a muchos) con una SUBCONSULTA: "id IN (productos que tienen alguno de esos deportes)".
  // Si lo filtráramos con un where dentro del include, cada producto traería SOLO los deportes
  // que coinciden (un tenis de running y voleibol filtrado por voleibol diría que es solo de voleibol).
  // sequelize.escape() protege los slugs: así nadie puede meter SQL por la URL (inyección SQL)
  if (sport?.length) {
    where.id = {
      [Op.in]: sequelize.literal(`(SELECT ps.product_id FROM product_sports ps
        JOIN sports s ON s.id = ps.sport_id WHERE s.slug IN (${sport.map(slug => sequelize.escape(slug)).join(', ')}))`)
    };
  }

  return {
    where,
    include: [
      // `where` dentro del include = filtrar productos por un dato de la tabla relacionada
      { association: 'category', ...(category && { where: { slug: category } }) },
      // brand puede ser un arreglo (varias marcas): Sequelize lo convierte en WHERE slug IN (...)
      { association: 'brand', ...(brand?.length && { where: { slug: brand } }) }
    ]
  };
}

// Todos los productos que cumplen los filtros (lo usa el panel admin).
// Incluye las tallas con su stock: la tabla del admin muestra el stock total (totalStock)
async function findAll(filters = {}) {
  const query = buildFilterQuery(filters);
  return Product.findAll({
    ...query,
    include: [...query.include, SIZES_INCLUDE],
    order: SORT_OPTIONS.newest.order
  });
}

// Una página de resultados + datos para armar la paginación (catálogo público y API)
async function findPage({ sort, page, perPage = PER_PAGE, ...filters } = {}) {
  const sortKey = SORT_OPTIONS[sort] ? sort : DEFAULT_SORT;
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);

  // findAndCountAll hace 2 consultas: las filas de ESTA página y el total sin LIMIT.
  // `distinct: true` evita que los JOIN inflen el conteo
  const query = buildFilterQuery(filters);
  const { rows, count } = await Product.findAndCountAll({
    ...query,
    include: [...query.include, { association: 'sports', through: { attributes: [] } }],
    order: SORT_OPTIONS[sortKey].order,
    limit: perPage,
    offset: (currentPage - 1) * perPage, // página 3 con 8 por página = saltar 16
    distinct: true
  });

  return {
    products: rows,
    total: count,
    page: currentPage,
    totalPages: Math.max(1, Math.ceil(count / perPage)),
    sort: sortKey
  };
}

// Cuántos productos hay en cada categoría con los DEMÁS filtros activos (marca, ofertas, búsqueda).
// Así el lateral muestra "Hombre 3" si con las marcas elegidas solo hay 3 de hombre.
// Devuelve { categoryId: cantidad }
async function countByCategory(filters = {}) {
  const { category, ...otherFilters } = filters; // se ignora la categoría: queremos todas
  const rows = await Product.count({
    ...buildFilterQuery(otherFilters),
    group: ['Product.category_id'] // con group, count devuelve una fila por categoría
  });
  return Object.fromEntries(rows.map(row => [row.category_id ?? row.categoryId, row.count]));
}

// ----- Secciones del home -----

// Destacados: los mejor calificados
function findFeatured(limit = 8) {
  return Product.findAll({ include: BASE_INCLUDE, order: SORT_OPTIONS.rating.order, limit });
}

// Ofertas: solo los que tienen precio anterior, ordenados por mayor % de descuento.
// El % no es una columna (es VIRTUAL), así que el cálculo se le pide a MySQL con literal()
function findOnSale(limit = 4) {
  return Product.findAll({
    where: { compareAtPrice: { [Op.ne]: null } },
    include: BASE_INCLUDE,
    order: [[sequelize.literal('(compare_at_price - price) / compare_at_price'), 'DESC']],
    limit
  });
}

// Novedades: los últimos que se agregaron
function findLatest(limit = 8) {
  return Product.findAll({ include: BASE_INCLUDE, order: [['createdAt', 'DESC'], ['id', 'DESC']], limit });
}

async function findById(id) {
  return Product.findByPk(id, {
    include: [...BASE_INCLUDE, SIZES_INCLUDE, 'images', { association: 'sports', through: { attributes: [] } }],
    order: [
      [{ model: sequelize.models.Size, as: 'sizes' }, 'value', 'ASC'],
      [{ model: ProductImage, as: 'images' }, 'position', 'ASC'], // el 360° DEBE ir en orden
      [{ model: Sport, as: 'sports' }, 'position', 'ASC']
    ]
  });
}

// ----- Fotos extra (galería y 360°) -----

// Filas para product_images a partir de una lista de URLs, numeradas desde `start`
const toImageRows = (productId, kind, urls = [], start = 0) =>
  urls.map((url, index) => ({ productId, kind, url, position: start + index }));

// Aplica los cambios de fotos DENTRO de la transacción de create/update.
// Devuelve las URLs que dejaron de usarse (sus archivos se borran después del commit).
//  data.gallery        URLs nuevas para agregar a la galería
//  data.removeImageIds ids de tomas de la galería a quitar
//  data.spin           URLs del 360° (si llegan, REEMPLAZAN la secuencia anterior completa)
//  data.removeSpin     true = quitar el 360°
async function applyImageChanges(productId, data, transaction) {
  const current = await ProductImage.findAll({ where: { productId }, transaction });
  const removed = [];

  // Galería: quitar las marcadas (solo si son de este producto y de la galería)
  const removeIds = [].concat(data.removeImageIds || []).map(Number);
  const toRemove = current.filter(image => image.kind === 'gallery' && removeIds.includes(image.id));
  if (toRemove.length > 0) {
    await ProductImage.destroy({ where: { id: toRemove.map(image => image.id) }, transaction });
    removed.push(...toRemove.map(image => image.url));
  }

  // Galería: agregar las nuevas al final
  if (data.gallery?.length) {
    const kept = current.filter(image => image.kind === 'gallery' && !toRemove.includes(image));
    const start = Math.max(-1, ...kept.map(image => image.position)) + 1;
    await ProductImage.bulkCreate(toImageRows(productId, 'gallery', data.gallery, start), { transaction });
  }

  // 360°: una secuencia nueva reemplaza a la anterior (no tiene sentido mezclar dos giros)
  if (data.spin?.length || data.removeSpin) {
    const oldSpin = current.filter(image => image.kind === 'spin');
    await ProductImage.destroy({ where: { productId, kind: 'spin' }, transaction });
    removed.push(...oldSpin.map(image => image.url));
    if (data.spin?.length) {
      await ProductImage.bulkCreate(toImageRows(productId, 'spin', data.spin), { transaction });
    }
  }
  return removed;
}

// Cuántas tomas de galería quedarían tras quitar unas y agregar otras (para validar el máximo)
async function countGalleryAfter(productId, { add = 0, removeIds = [] } = {}) {
  const current = productId
    ? await ProductImage.count({ where: { productId, kind: 'gallery' } })
    : 0;
  return current - [].concat(removeIds).length + add;
}

// ----- Colores (productos con el mismo código de modelo) -----

// Los colores del modelo de un producto, incluido él mismo. Si no tiene código, solo él.
// Trae lo mínimo para las miniaturas: id, color e imagen.
async function findSiblings(product) {
  if (!product.styleCode) return [product];
  return Product.findAll({
    where: { styleCode: product.styleCode },
    attributes: ['id', 'name', 'color', 'image'],
    order: [['id', 'ASC']]
  });
}

// Cuántos colores tiene cada modelo: { 'ADI-PERF': 3 }. Lo usan las tarjetas ("3 colores").
// Solo cuenta modelos con 2 o más colores (HAVING filtra DESPUÉS de agrupar)
async function countColors() {
  const rows = await Product.findAll({
    attributes: ['styleCode', [sequelize.fn('COUNT', sequelize.col('id')), 'total']],
    where: { styleCode: { [Op.ne]: null } },
    group: ['styleCode'],
    having: sequelize.where(sequelize.fn('COUNT', sequelize.col('id')), { [Op.gt]: 1 }),
    raw: true
  });
  return Object.fromEntries(rows.map(row => [row.styleCode, Number(row.total)]));
}

// Códigos de modelo que ya existen (sugerencias en el formulario del admin)
async function findStyleCodes() {
  const rows = await Product.findAll({
    attributes: [[sequelize.fn('DISTINCT', sequelize.col('style_code')), 'styleCode']],
    where: { styleCode: { [Op.ne]: null } },
    order: [['styleCode', 'ASC']],
    raw: true
  });
  return rows.map(row => row.styleCode);
}

// "También te puede interesar": primero de la misma categoría
async function findRelated(product, limit = 4) {
  return Product.findAll({
    where: { id: { [Op.ne]: product.id }, categoryId: product.categoryId },
    include: BASE_INCLUDE,
    order: sequelize.random(),
    limit
  });
}

// data.stock = { sizeId: unidades }
async function create(data) {
  // Si algo falla dentro de la transacción, MySQL deshace TODO lo que se hizo en ella
  return sequelize.transaction(async transaction => {
    const product = await Product.create(pick(data), { transaction });
    await ProductSize.bulkCreate(toSizeRows(product.id, data.stock), { transaction });
    await applyImageChanges(product.id, data, transaction);
    if (data.sportIds) await saveSports(product, data.sportIds, transaction);
    return product;
  });
}

// Devuelve el producto actualizado, o null si no existe
async function update(id, data) {
  const product = await Product.findByPk(id);
  if (!product) return null;
  const oldImage = product.image;

  const unusedImages = await sequelize.transaction(async transaction => {
    await product.update(pick(data), { transaction });

    if (data.stock) {
      // Reemplazar las tallas: borrar las actuales y crear las nuevas
      await ProductSize.destroy({ where: { productId: product.id }, transaction });
      await ProductSize.bulkCreate(toSizeRows(product.id, data.stock), { transaction });
    }
    if (data.sportIds) await saveSports(product, data.sportIds, transaction);
    return applyImageChanges(product.id, data, transaction);
  });

  // Los archivos se borran DESPUÉS de confirmar la transacción (si fallara, seguirían en uso)
  if (data.image && data.image !== oldImage) await removeImageFile(oldImage);
  await Promise.all(unusedImages.map(removeImageFile));
  return product;
}

// Devuelve true si se borró, false si no existía
async function remove(id) {
  const product = await Product.findByPk(id, { include: ['images'] });
  if (!product) return false;

  await product.destroy(); // product_sizes y product_images se borran solas (ON DELETE CASCADE)
  await removeImageFile(product.image);
  await Promise.all(product.images.map(image => removeImageFile(image.url)));
  return true;
}

module.exports = {
  findAll, findPage, countByCategory, findById, findRelated, findSiblings, countColors, findStyleCodes, findFeatured, findOnSale, findLatest,
  create, update, remove, removeImageFile, countGalleryAfter, MAX_GALLERY, MAX_SPIN, SORT_OPTIONS, PER_PAGE
};
