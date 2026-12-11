'use strict';

// Fotos del Nike Air Jordan Rojo: 5 tomas de galería + giro 360° de 5 filas × 36 cuadros.
// Los archivos están en public/images/products/jordan-rojo (los generó tools/render-360).
// Antes se cargaban a mano en la base local; este seeder los registra en cualquier base
// (por ejemplo la de producción). Si el producto ya tiene fotos, no hace nada.
const PRODUCT_NAME = 'Nike Air Jordan Rojo';
const FOLDER = '/images/products/jordan-rojo';
const GALLERY = ['toma-1-lado', 'toma-2-frente', 'toma-3-talon', 'toma-4-arriba', 'toma-5-suela'];
const SPIN_ROWS = 5;      // alturas de cámara: de la vista lateral hasta la suela
const FRAMES_PER_ROW = 36; // una foto cada 10° de giro

const pad = n => String(n).padStart(2, '0');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const [[product]] = await queryInterface.sequelize.query(
      'SELECT id FROM products WHERE name = ? LIMIT 1', { replacements: [PRODUCT_NAME] }
    );
    if (!product) return; // el producto pudo haberse borrado desde el admin

    const [[{ total }]] = await queryInterface.sequelize.query(
      'SELECT COUNT(*) AS total FROM product_images WHERE product_id = ?', { replacements: [product.id] }
    );
    if (Number(total) > 0) return; // ya tiene fotos: no duplicar

    const now = new Date();
    const gallery = GALLERY.map((name, position) => ({
      product_id: product.id, kind: 'gallery', url: `${FOLDER}/${name}.jpg`, position, created_at: now
    }));
    // Orden de los cuadros: fila 1 (01..36), fila 2 (01..36)... → posición = (fila-1)*36 + (cuadro-1)
    const spin = [];
    for (let row = 1; row <= SPIN_ROWS; row++) {
      for (let frame = 1; frame <= FRAMES_PER_ROW; frame++) {
        spin.push({
          product_id: product.id, kind: 'spin', url: `${FOLDER}/giro-f${row}-${pad(frame)}.jpg`,
          position: (row - 1) * FRAMES_PER_ROW + (frame - 1), created_at: now
        });
      }
    }

    await queryInterface.bulkInsert('product_images', [...gallery, ...spin]);
    await queryInterface.bulkUpdate('products', { spin_rows: SPIN_ROWS }, { id: product.id });
  },

  async down(queryInterface) {
    const [[product]] = await queryInterface.sequelize.query(
      'SELECT id FROM products WHERE name = ? LIMIT 1', { replacements: [PRODUCT_NAME] }
    );
    if (!product) return;
    await queryInterface.sequelize.query(
      'DELETE FROM product_images WHERE product_id = ? AND url LIKE ?', { replacements: [product.id, `${FOLDER}/%`] }
    );
    await queryInterface.bulkUpdate('products', { spin_rows: 1 }, { id: product.id });
  }
};
