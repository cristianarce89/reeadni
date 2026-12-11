// Acceso a los datos de catálogo: categorías, marcas y tallas.
const { Category, Brand, Size, Sport } = require('../database/models');

async function getCategories() {
  return Category.findAll({ order: [['id', 'ASC']] });
}

async function getBrands() {
  return Brand.findAll({ order: [['name', 'ASC']] });
}

// Deportes en el orden que decide la tienda (position), no alfabético
async function getSports() {
  return Sport.findAll({ order: [['position', 'ASC']] });
}

async function getSizes() {
  return Size.findAll({ order: [['value', 'ASC']] });
}

// Lo que necesita el menú en todas las páginas
async function getNavigation() {
  const [categories, brands, sports] = await Promise.all([getCategories(), getBrands(), getSports()]);
  return { categories, brands, sports };
}

// Lo que necesitan los formularios de producto (selects y tallas)
async function getFormOptions() {
  const [categories, brands, sizes, sports] = await Promise.all([getCategories(), getBrands(), getSizes(), getSports()]);
  return { categories, brands, sizes, sports };
}

async function categoryExists(id) {
  return (await Category.count({ where: { id } })) > 0;
}

async function brandExists(id) {
  return (await Brand.count({ where: { id } })) > 0;
}

module.exports = {
  getCategories, getBrands, getSizes, getSports, getNavigation, getFormOptions,
  categoryExists, brandExists
};
