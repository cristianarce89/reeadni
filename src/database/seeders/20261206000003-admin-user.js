'use strict';

/**
 * Crea el primer administrador. El registro público solo crea clientes,
 * así que sin este seeder nadie podría entrar al panel.
 * El correo y la contraseña vienen del .env: nunca se escriben en el código.
 */
const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('Faltan ADMIN_EMAIL y ADMIN_PASSWORD en el archivo .env');
    }

    await queryInterface.bulkInsert('users', [{
      name: 'Administrador ReeadNi',
      email: ADMIN_EMAIL.trim().toLowerCase(),
      password: await bcrypt.hash(ADMIN_PASSWORD, 10),
      cellphone: '0000000',
      address: 'Sin dirección',
      role: 'admin'
    }]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: process.env.ADMIN_EMAIL.trim().toLowerCase() });
  }
};
