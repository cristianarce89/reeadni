// Lógica de favoritos ("Me gusta").
// Dos lugares donde se guardan, según quién sea el visitante:
//  - Con sesión iniciada: en MySQL (tabla favorites), así los ve desde cualquier dispositivo.
//  - Sin cuenta: en la sesión, como una lista de ids [5, 2, 9] (igual que el carrito).
// Al iniciar sesión, la lista de la sesión se "fusiona" con la de MySQL (merge).
//
// Como el carrito, estas funciones no tocan `req`: reciben datos y devuelven datos.
const { Favorite, Product } = require('../database/models');

const MAX_GUEST = 50; // límite para la lista en sesión (evita sesiones gigantes)

// Ids de los productos favoritos de un usuario, el más reciente primero
async function findIds(userId) {
  const rows = await Favorite.findAll({
    where: { userId },
    attributes: ['productId'],
    order: [['createdAt', 'DESC']]
  });
  return rows.map(row => row.productId);
}

// Productos completos (con marca y categoría) a partir de una lista de ids, en el MISMO orden.
// Los que ya no existen (borrados por el admin) simplemente no aparecen.
async function findProducts(ids = []) {
  if (ids.length === 0) return [];
  const products = await Product.findAll({ where: { id: ids }, include: ['category', 'brand'] });
  const byId = new Map(products.map(product => [product.id, product]));
  return ids.map(id => byId.get(id)).filter(Boolean);
}

function productExists(productId) {
  return Product.count({ where: { id: productId } }).then(count => count > 0);
}

// Usuario con sesión: agrega el favorito si no estaba, o lo quita si ya estaba.
// Devuelve true si quedó marcado.
async function toggleForUser(userId, productId) {
  const removed = await Favorite.destroy({ where: { userId, productId } });
  if (removed > 0) return false;
  await Favorite.create({ userId, productId });
  return true;
}

// Visitante sin cuenta: lo mismo pero sobre la lista de la sesión.
// Devuelve { list, liked } con la lista NUEVA (no modifica la recibida).
function toggleInList(list = [], productId) {
  if (list.includes(productId)) {
    return { list: list.filter(id => id !== productId), liked: false };
  }
  return { list: [productId, ...list].slice(0, MAX_GUEST), liked: true };
}

// Al iniciar sesión: pasa a MySQL los favoritos que tenía como invitado.
// ignoreDuplicates evita el error si alguno ya estaba guardado en su cuenta.
async function mergeIntoUser(userId, list = []) {
  if (list.length === 0) return;
  const existing = await Product.findAll({ where: { id: list }, attributes: ['id'] });
  await Favorite.bulkCreate(
    existing.map(product => ({ userId, productId: product.id })),
    { ignoreDuplicates: true }
  );
}

module.exports = { findIds, findProducts, productExists, toggleForUser, toggleInList, mergeIntoUser };
