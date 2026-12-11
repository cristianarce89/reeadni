// Punto de entrada: carga la configuración, verifica la base de datos y arranca el servidor.
require('dotenv').config({ quiet: true });

const app = require('./app');
const { sequelize } = require('./database/models');

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    // Si MySQL no responde, es mejor enterarse al arrancar y no en la primera petición
    await sequelize.authenticate();
    console.log('✔ Conectado a MySQL');

    // En Express 5 el callback recibe el error si no se pudo abrir el puerto
    app.listen(PORT, error => {
      if (error) {
        console.error(`✖ No se pudo usar el puerto ${PORT}: ${error.message}`);
        if (error.code === 'EADDRINUSE') {
          console.error('  Otro proceso ya usa ese puerto (¿otro servidor abierto?).');
        }
        process.exit(1);
      }
      console.log(`✔ ReeadNi corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('✖ No se pudo conectar a MySQL:', error.message);
    console.error('  ¿Está encendido el contenedor? Ejecuta: docker compose up -d');
    process.exit(1);
  }
}

start();
