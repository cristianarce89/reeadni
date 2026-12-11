// Lógica del carrito. El carrito vive en la SESIÓN como una lista mínima:
//   [{ productId: 3, sizeId: 15, quantity: 2 }, ...]
// Solo guardamos ids y cantidades. Nombre, precio y stock se leen SIEMPRE de la base:
// si el admin cambia un precio, el carrito muestra el precio nuevo.
//
// Las funciones no tocan `req`: reciben el carrito y devuelven el carrito nuevo.
// Así el servicio no depende de Express y es fácil de probar.
const { Op } = require('sequelize');
const { ProductSize } = require('../database/models');

const MAX_PER_LINE = 10; // límite razonable por producto y talla

const itemKey = (productId, sizeId) => `${productId}-${sizeId}`;

function parseKey(key) {
  const [productId, sizeId] = String(key).split('-').map(Number);
  return { productId, sizeId };
}

// Busca la fila de stock de un producto en una talla, con sus datos
function findStockRow(productId, sizeId) {
  return ProductSize.findOne({
    where: { productId, sizeId },
    include: ['size', { association: 'product', include: ['brand'] }]
  });
}

function countItems(cart = []) {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

// Carrito "completo" para mostrar: une la sesión con los datos actuales de MySQL.
// También lo corrige: quita productos borrados o agotados y baja cantidades al stock real.
async function getDetails(cart = []) {
  if (cart.length === 0) return { items: [], total: 0, count: 0, cart, notices: [] };

  const rows = await ProductSize.findAll({
    where: { [Op.or]: cart.map(({ productId, sizeId }) => ({ productId, sizeId })) },
    include: ['size', { association: 'product', include: ['brand'] }]
  });
  const rowsByKey = new Map(rows.map(row => [itemKey(row.productId, row.sizeId), row]));

  const items = [];
  const notices = []; // avisos para el usuario si algo cambió desde que lo agregó
  for (const { productId, sizeId, quantity } of cart) {
    const row = rowsByKey.get(itemKey(productId, sizeId));
    if (!row || row.stock === 0) {
      notices.push(`${row?.product.name || 'Un producto'} ya no está disponible y se quitó del carrito`);
      continue;
    }
    const finalQuantity = Math.min(quantity, row.stock, MAX_PER_LINE);
    if (finalQuantity < quantity) {
      notices.push(`Solo quedan ${row.stock} de ${row.product.name} en talla ${row.size.value}`);
    }
    items.push({
      key: itemKey(productId, sizeId),
      productId,
      sizeId,
      product: row.product,
      size: row.size,
      stock: row.stock,
      quantity: finalQuantity,
      maxQuantity: Math.min(row.stock, MAX_PER_LINE),
      subtotal: row.product.price * finalQuantity
    });
  }

  return {
    items,
    total: items.reduce((sum, item) => sum + item.subtotal, 0),
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    // Versión corregida para guardar de nuevo en la sesión
    cart: items.map(({ productId, sizeId, quantity }) => ({ productId, sizeId, quantity })),
    notices
  };
}

// Agrega (o suma) un producto. Devuelve { cart } o { error } con un mensaje para el usuario
async function addItem(cart = [], { productId, sizeId, quantity }) {
  const row = await findStockRow(productId, sizeId);
  if (!row || row.stock === 0) return { error: 'Esa talla no está disponible' };

  const existing = cart.find(item => item.productId === productId && item.sizeId === sizeId);
  const newQuantity = (existing?.quantity || 0) + quantity;
  const limit = Math.min(row.stock, MAX_PER_LINE);

  if (newQuantity > limit) {
    return {
      error: row.stock < MAX_PER_LINE
        ? `Solo quedan ${row.stock} unidades en talla ${row.size.value}` + (existing ? ` (ya tienes ${existing.quantity} en el carrito)` : '')
        : `Puedes llevar máximo ${MAX_PER_LINE} unidades por talla`
    };
  }

  const newCart = existing
    ? cart.map(item => (item === existing ? { ...item, quantity: newQuantity } : item))
    : [...cart, { productId, sizeId, quantity }];
  return { cart: newCart, product: row.product, size: row.size };
}

// Cambia la cantidad de una línea (no suma: reemplaza)
async function updateItem(cart = [], key, quantity) {
  const { productId, sizeId } = parseKey(key);
  const existing = cart.find(item => item.productId === productId && item.sizeId === sizeId);
  if (!existing) return { error: 'Ese producto no está en tu carrito' };

  const row = await findStockRow(productId, sizeId);
  const limit = Math.min(row?.stock || 0, MAX_PER_LINE);
  if (quantity > limit) return { error: `Solo puedes llevar ${limit} unidades de ese producto` };

  return { cart: cart.map(item => (item === existing ? { ...item, quantity } : item)) };
}

function removeItem(cart = [], key) {
  const { productId, sizeId } = parseKey(key);
  return cart.filter(item => !(item.productId === productId && item.sizeId === sizeId));
}

module.exports = { getDetails, addItem, updateItem, removeItem, countItems, MAX_PER_LINE };
