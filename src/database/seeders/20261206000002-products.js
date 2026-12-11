'use strict';

/**
 * Productos de ejemplo con sus tallas y stock.
 * Incluye los 4 productos de la base original y las imágenes que el equipo
 * había dejado fijas en las vistas del listado y del detalle.
 */
const PRODUCTS = [
  {
    name: 'Reebok Classic Azul', category: 'hombre', brand: 'reebok', color: 'Azul',
    price: 1450000, compareAtPrice: 1500000, rating: 5,
    image: 'https://i.postimg.cc/wxSMpF0t/blue.png',
    description: 'Los clásicos de Reebok fabricados con la última tecnología en amortiguación.',
    sizes: { 39: 4, 40: 6, 41: 3, 42: 2 }
  },
  {
    name: 'Adidas Gazelle Rosa', category: 'mujer', brand: 'adidas', color: 'Rosado',
    price: 150000, compareAtPrice: 180000, rating: 4,
    image: 'https://i.postimg.cc/WpDzCx6L/pink.png',
    description: 'Estilo urbano y comodidad para el día a día, con suela de goma resistente.',
    sizes: { 35: 3, 36: 5, 37: 4, 38: 2 }
  },
  {
    name: 'Nike Kids Amarillo', category: 'ninos', brand: 'nike', color: 'Amarillo',
    price: 100000, compareAtPrice: 120000, rating: 3,
    image: 'https://i.postimg.cc/Fs3RscBT/yellow.png',
    description: 'Livianos y resistentes, pensados para el juego de los más pequeños.',
    sizes: { 28: 5, 30: 4, 32: 3, 34: 2 }
  },
  {
    name: 'Reebok Classic Azul Edición 2', category: 'hombre', brand: 'reebok', color: 'Azul',
    price: 980000, compareAtPrice: null, rating: 4,
    image: 'https://i.postimg.cc/wxSMpF0t/blue.png',
    description: 'Segunda edición del clásico, con plantilla acolchada para mayor comodidad.',
    sizes: { 40: 3, 41: 3, 43: 1 }
  },
  {
    name: 'Adidas Performance Runner', category: 'hombre', brand: 'adidas', color: 'Gris multicolor',
    price: 520900, compareAtPrice: 579000, rating: 4,
    image: 'https://i.postimg.cc/QdPbf7Jq/adidas-performance-0763.jpg',
    description: 'Tenis de running con amortiguación reactiva para entrenamientos largos.',
    sizes: { 39: 2, 40: 5, 41: 5, 42: 3, 43: 2 }
  },
  {
    name: 'Adidas Performance Azul', category: 'hombre', brand: 'adidas', color: 'Azul',
    price: 520900, compareAtPrice: null, rating: 5,
    image: 'https://i.postimg.cc/rwzjGjxm/adidas-performance-3007.jpg',
    description: 'Diseño ligero y transpirable para correr con estilo.',
    sizes: { 38: 2, 39: 4, 40: 4, 41: 2 }
  },
  {
    name: 'Adidas Originals Gris', category: 'mujer', brand: 'adidas', color: 'Gris',
    price: 489900, compareAtPrice: 520900, rating: 4,
    image: 'https://i.postimg.cc/fb9vpbHQ/adidas-performance-3089.jpg',
    description: 'Un ícono de la línea Originals, perfecto para combinar con cualquier outfit.',
    sizes: { 35: 2, 36: 3, 37: 3, 38: 1 }
  },
  {
    name: 'Adidas Performance Negro', category: 'hombre', brand: 'adidas', color: 'Negro',
    price: 520900, compareAtPrice: null, rating: 4,
    image: 'https://i.postimg.cc/XJKkNzS2/adidas-performance-5807.jpg',
    description: 'Versátil y resistente: del gimnasio a la calle sin cambiarte de zapatos.',
    sizes: { 40: 3, 41: 4, 42: 4, 44: 1 }
  },
  {
    name: 'Adidas Training Negro', category: 'mujer', brand: 'adidas', color: 'Negro',
    price: 459900, compareAtPrice: 499900, rating: 5,
    image: 'https://i.postimg.cc/BbqcjBJJ/adidas-performance-5936.jpg',
    description: 'Estabilidad y agarre para entrenamientos funcionales y de alta intensidad.',
    sizes: { 36: 3, 37: 4, 38: 3, 39: 1 }
  },
  {
    name: 'Adidas ZX Negro', category: 'hombre', brand: 'adidas', color: 'Negro',
    price: 549900, compareAtPrice: null, rating: 4,
    image: 'https://i.postimg.cc/WzXmgq4g/adidas-performance-6614.jpg',
    description: 'La línea ZX combina herencia de running con tecnología actual.',
    sizes: { 41: 2, 42: 3, 43: 2 }
  },
  {
    name: 'Adidas Originals Negro', category: 'ninos', brand: 'adidas', color: 'Negro',
    price: 289900, compareAtPrice: 329900, rating: 4,
    image: 'https://i.postimg.cc/G3QxZVjt/adidas-performance-6885.jpg',
    description: 'Los Originals en versión infantil: cómodos, resistentes y con estilo.',
    sizes: { 30: 3, 31: 3, 32: 2, 33: 2 }
  },
  {
    name: 'Nike Air Jordan Rojo', category: 'hombre', brand: 'nike', color: 'Rojo',
    price: 120000, compareAtPrice: 150000, rating: 5,
    image: 'https://i.postimg.cc/RZCtTPTN/jordan1.png',
    description: 'Especiales para jugar baloncesto, con soporte en el tobillo y gran agarre.',
    sizes: { 40: 2, 41: 3, 42: 3, 43: 2, 44: 1 }
  },
  {
    name: 'Nike Air Jordan Blanco', category: 'mujer', brand: 'nike', color: 'Blanco',
    price: 120000, compareAtPrice: null, rating: 4,
    image: 'https://i.postimg.cc/nzXg9YWW/jordan2.png',
    description: 'El clásico del baloncesto en una versión limpia y fácil de combinar.',
    sizes: { 36: 2, 37: 3, 38: 3 }
  }
];

// Convierte las filas [{ id, slug }] en un objeto { slug: id } para buscar rápido
async function idsBySlug(queryInterface, table) {
  const [rows] = await queryInterface.sequelize.query(`SELECT id, slug FROM ${table}`);
  return Object.fromEntries(rows.map(row => [row.slug, row.id]));
}

module.exports = {
  async up(queryInterface) {
    const categoryIds = await idsBySlug(queryInterface, 'categories');
    const brandIds = await idsBySlug(queryInterface, 'brands');
    const [sizeRows] = await queryInterface.sequelize.query('SELECT id, value FROM sizes');
    const sizeIds = Object.fromEntries(sizeRows.map(row => [row.value, row.id]));

    for (const product of PRODUCTS) {
      await queryInterface.bulkInsert('products', [{
        name: product.name,
        description: product.description,
        color: product.color,
        price: product.price,
        compare_at_price: product.compareAtPrice,
        rating: product.rating,
        image: product.image,
        category_id: categoryIds[product.category],
        brand_id: brandIds[product.brand]
      }]);

      // Id del producto recién insertado
      const [[{ id }]] = await queryInterface.sequelize.query('SELECT LAST_INSERT_ID() AS id');

      await queryInterface.bulkInsert('product_sizes',
        Object.entries(product.sizes).map(([size, stock]) => ({
          product_id: id,
          size_id: sizeIds[size],
          stock
        }))
      );
    }
  },

  async down(queryInterface) {
    // product_sizes se borra sola por el ON DELETE CASCADE
    await queryInterface.bulkDelete('products', {});
  }
};
