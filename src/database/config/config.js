// Configuración de conexión. La usan la app (models/index.js) y sequelize-cli (migraciones).
// Se carga dotenv aquí porque sequelize-cli lee este archivo sin pasar por server.js.
require('dotenv').config({ quiet: true });

// MySQL 8 autentica con caching_sha2_password. Cuando el servidor se reinicia, pide enviar la
// contraseña cifrada con su llave pública, y mysql2 solo lo permite de forma segura:
//  - BD_SSL=true (producción / base en otro servidor): conexión cifrada con TLS.
//  - Base en ESTA computadora (127.0.0.1 / localhost): aceptamos la llave pública, porque
//    no hay red de por medio donde alguien pueda cambiarla. Nunca se activa para un host remoto.
const isLocalHost = ['127.0.0.1', 'localhost', '::1'].includes(process.env.BD_HOST);
const securityOptions = process.env.BD_SSL === 'true'
  ? { ssl: { rejectUnauthorized: process.env.BD_SSL_REJECT_UNAUTHORIZED !== 'false' } }
  : (isLocalHost ? { allowPublicKeyRetrieval: true } : {});

const base = {
  username: process.env.BD_USER,
  password: process.env.BD_PASSWORD,
  database: process.env.BD_NOMBRE,
  host: process.env.BD_HOST,
  port: process.env.BD_PORT,
  dialect: 'mysql',

  // utf8mb4 soporta todos los caracteres (ñ, tildes, emojis). Lo usa db:create
  charset: 'utf8mb4',
  collate: 'utf8mb4_0900_ai_ci', // la recomendada en MySQL 8 (ignora tildes y mayúsculas al comparar)
  dialectOptions: { charset: 'utf8mb4', ...securityOptions },

  // Opciones por defecto para TODOS los modelos
  define: {
    underscored: true,   // categoryId (JS) <-> category_id (MySQL)
    timestamps: true     // created_at y updated_at automáticos
  },

  // Registra qué seeders ya corrieron (por defecto no lo hace y se duplicarían datos)
  seederStorage: 'sequelize',
  seederStorageTableName: 'SequelizeData',

  // Muestra el SQL solo si se pide con DB_LOGGING=true en el .env
  logging: process.env.DB_LOGGING === 'true' ? console.log : false
};

module.exports = {
  development: base,
  test: base,
  production: base
};
