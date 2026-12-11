'use strict';

/**
 * Cambia la foto provisional de Voleibol (era la misma de "Mujer") por una de voleibol de verdad.
 * Es un seeder aparte porque las bases que ya existen (producción) no vuelven a correr el
 * seeder 6 de deportes: Sequelize recuerda en la tabla SequelizeData cuáles ya se ejecutaron.
 */
const NEW_IMAGE = '/images/site/voleibol.webp';
const OLD_IMAGE = '/images/site/26xyhdm7-4.webp';

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkUpdate('sports', { image: NEW_IMAGE }, { slug: 'voleibol' });
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate('sports', { image: OLD_IMAGE }, { slug: 'voleibol' });
  }
};
