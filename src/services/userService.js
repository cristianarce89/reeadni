// Acceso a datos de usuarios (MySQL vía Sequelize).
// Antes leía y escribía users.json; las funciones conservan los mismos nombres,
// por eso los controladores casi no cambiaron al pasar a MySQL.
const bcrypt = require('bcryptjs');
const { User } = require('../database/models');
const imageStorage = require('./imageStorage');

const SALT_ROUNDS = 10;

// Campos que un formulario puede modificar. `role` NO está: solo se cambia con changeRole
const EDITABLE_FIELDS = ['name', 'email', 'cellphone', 'address', 'image'];

function pick(data, fields) {
  return Object.fromEntries(
    fields.filter(field => data[field] !== undefined && data[field] !== null && data[field] !== '')
      .map(field => [field, typeof data[field] === 'string' ? data[field].trim() : data[field]])
  );
}

// Borra una foto de perfil subida por nosotros (Cloudinary o public/images/users)
const removeImageFile = imagePath => imageStorage.remove(imagePath, 'users');

function findAll() {
  return User.findAll({ order: [['id', 'ASC']] });
}

function findById(id) {
  return User.findByPk(id);
}

function findByEmail(email) {
  return User.findOne({ where: { email: String(email).trim().toLowerCase() } });
}

// Devuelve el usuario (sin contraseña) si email y contraseña coinciden; si no, null
async function verifyCredentials(email, password) {
  const user = await User.scope('withPassword').findOne({
    where: { email: String(email).trim().toLowerCase() }
  });
  if (!user) return null;

  const matches = await bcrypt.compare(password, user.password);
  return matches ? findById(user.id) : null;
}

// ¿Es esta la contraseña actual del usuario? (se pide antes de cambiarla)
async function verifyPassword(id, password) {
  const user = await User.scope('withPassword').findByPk(id);
  return Boolean(user) && bcrypt.compare(String(password), user.password);
}

// El registro público SIEMPRE crea clientes: aunque alguien envíe role=admin, se ignora
async function create(data) {
  const user = await User.create({
    ...pick(data, EDITABLE_FIELDS),
    password: await bcrypt.hash(data.password, SALT_ROUNDS),
    role: 'customer'
  });
  return findById(user.id); // se vuelve a leer para no devolver el hash
}

// Actualiza solo los campos enviados; la contraseña solo si viene una nueva
async function update(id, data) {
  const user = await User.findByPk(id);
  if (!user) return null;

  const oldImage = user.image;
  const changes = pick(data, EDITABLE_FIELDS);
  if (data.password) changes.password = await bcrypt.hash(data.password, SALT_ROUNDS);

  await user.update(changes);
  if (changes.image && changes.image !== oldImage) await removeImageFile(oldImage);
  return findById(user.id);
}

async function changeRole(id, role) {
  if (!User.ROLES.includes(role)) throw new Error(`Rol inválido: ${role}`);
  const [updatedRows] = await User.update({ role }, { where: { id } });
  return updatedRows > 0;
}

function countAdmins() {
  return User.count({ where: { role: 'admin' } });
}

async function remove(id) {
  const user = await User.findByPk(id);
  if (!user) return false;

  await user.destroy();
  await removeImageFile(user.image);
  return true;
}

module.exports = {
  findAll, findById, findByEmail, verifyCredentials, verifyPassword, create, update, changeRole, countAdmins,
  remove, removeImageFile, ROLES: User.ROLES
};
