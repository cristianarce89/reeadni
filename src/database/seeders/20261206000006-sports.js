'use strict';

/**
 * Los 3 tipos de tenis y una primera asignación de los productos de ejemplo.
 * Se busca por nombre (no por id): los ids cambian si la base se reconstruye.
 * Las asignaciones se pueden cambiar después en Admin → Editar producto.
 */
const SPORTS = [
  { name: 'Baloncesto', slug: 'baloncesto', image: 'https://i.postimg.cc/HL6kx4Y1/2.jpg', position: 1 },
  { name: 'Running', slug: 'running', image: 'https://i.postimg.cc/5yY0DYMd/7.jpg', position: 2 },
  // Foto provisional: el seeder 9 (voleibol-image) la cambia por la definitiva
  { name: 'Voleibol', slug: 'voleibol', image: 'https://i.postimg.cc/26XyHdM7/4.jpg', position: 3 }
];

// deporte -> nombres de productos
const ASSIGNMENTS = {
  baloncesto: ['Nike Air Jordan Rojo', 'Nike Kids Amarillo'],
  running: [
    'Adidas Performance Runner', 'Adidas Performance Azul', 'Adidas Performance Negro',
    'Adidas Training Negro', 'Adidas ZX Negro'
  ],
  voleibol: ['Adidas Gazelle Rosa', 'Adidas Training Negro']
};

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('sports', SPORTS);

    const [sports] = await queryInterface.sequelize.query('SELECT id, slug FROM sports');
    const [products] = await queryInterface.sequelize.query('SELECT id, name FROM products');
    const rows = [];
    for (const [slug, names] of Object.entries(ASSIGNMENTS)) {
      const sport = sports.find(s => s.slug === slug);
      products.filter(p => names.includes(p.name))
        .forEach(p => rows.push({ product_id: p.id, sport_id: sport.id }));
    }
    if (rows.length > 0) await queryInterface.bulkInsert('product_sports', rows);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('product_sports', null, {});
    await queryInterface.bulkDelete('sports', { slug: SPORTS.map(s => s.slug) });
  }
};
