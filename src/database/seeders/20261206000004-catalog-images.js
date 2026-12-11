'use strict';

/**
 * Llena las columnas nuevas de la migración 7 (imagen de categoría y logo de marca).
 * No inserta filas: ACTUALIZA las que ya creó el seeder 20261206000001-catalog.
 * Las imágenes son las que el equipo ya usaba en el home (alojadas en postimg).
 */
const CATEGORY_IMAGES = {
  hombre: 'https://i.postimg.cc/MG0ZdM6C/hombre1.jpg',
  mujer: 'https://i.postimg.cc/26XyHdM7/4.jpg', // vertical 3:4 como las demás (la anterior era horizontal)
  ninos: 'https://i.postimg.cc/4dBfRDhw/ni-o4.jpg'
};

const BRAND_LOGOS = {
  reebok: 'https://i.postimg.cc/Dzz9rxLk/logo-reebok.png',
  adidas: 'https://i.postimg.cc/Dw7kZvzz/logo-adidas.jpg',
  nike: 'https://i.postimg.cc/dt2cwkwX/logo-nike.png'
};

module.exports = {
  async up(queryInterface) {
    // bulkUpdate(tabla, valores nuevos, condición WHERE)
    for (const [slug, image] of Object.entries(CATEGORY_IMAGES)) {
      await queryInterface.bulkUpdate('categories', { image }, { slug });
    }
    for (const [slug, logo] of Object.entries(BRAND_LOGOS)) {
      await queryInterface.bulkUpdate('brands', { logo }, { slug });
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate('categories', { image: null }, {});
    await queryInterface.bulkUpdate('brands', { logo: null }, {});
  }
};
