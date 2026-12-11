'use strict';

/**
 * Cambia las imágenes externas (postimg) por sus copias optimizadas en public/images/site.
 * La tabla de equivalencias la genera tools/optimize-images.js (data/local-images.json).
 * Los seeders anteriores siguen cargando las URLs de postimg: este las reemplaza después,
 * así funciona igual en una base nueva que en una que ya existía.
 */
const MAP = require('./data/local-images.json');

// tabla -> columnas que guardan una imagen
const COLUMNS = {
  products: ['image'],
  product_images: ['url'],
  categories: ['image'],
  brands: ['logo'],
  sports: ['image']
};

async function replaceAll(queryInterface, pairs) {
  for (const [table, columns] of Object.entries(COLUMNS)) {
    for (const column of columns) {
      for (const [from, to] of pairs) {
        await queryInterface.bulkUpdate(table, { [column]: to }, { [column]: from });
      }
    }
  }
}

module.exports = {
  async up(queryInterface) {
    await replaceAll(queryInterface, Object.entries(MAP));
  },

  async down(queryInterface) {
    // Volver a las URLs externas: los mismos pares, al revés
    await replaceAll(queryInterface, Object.entries(MAP).map(([from, to]) => [to, from]));
  }
};
