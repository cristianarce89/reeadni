'use strict';

/**
 * Agrupa como colores del mismo modelo los productos de ejemplo que lo son.
 * Se busca por nombre (no por id): los ids cambian si la base se reconstruye.
 * Para agrupar otros productos, usa el campo "Código de modelo" en /admin/products.
 */
const GROUPS = {
  'ADI-PERF': ['Adidas Performance Runner', 'Adidas Performance Azul', 'Adidas Performance Negro']
};

module.exports = {
  async up(queryInterface) {
    for (const [styleCode, names] of Object.entries(GROUPS)) {
      await queryInterface.bulkUpdate('products', { style_code: styleCode }, { name: names });
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate('products', { style_code: null }, { style_code: Object.keys(GROUPS) });
  }
};
