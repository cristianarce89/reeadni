'use strict';

/** Datos base del catálogo: categorías, marcas y tallas. */
module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('categories', [
      { name: 'Hombre', slug: 'hombre' },
      { name: 'Mujer', slug: 'mujer' },
      { name: 'Niños', slug: 'ninos' }
    ]);

    await queryInterface.bulkInsert('brands', [
      { name: 'Reebok', slug: 'reebok' },
      { name: 'Adidas', slug: 'adidas' },
      { name: 'Nike', slug: 'nike' }
    ]);

    // Tallas de la 25 a la 44
    const sizes = Array.from({ length: 20 }, (_, i) => ({ value: 25 + i }));
    await queryInterface.bulkInsert('sizes', sizes);
  },

  async down(queryInterface) {
    // Orden inverso al de up; {} = borrar todas las filas
    await queryInterface.bulkDelete('sizes', {});
    await queryInterface.bulkDelete('brands', {});
    await queryInterface.bulkDelete('categories', {});
  }
};
