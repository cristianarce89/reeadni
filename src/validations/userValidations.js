// Reglas de validación para usuarios (express-validator).
const { body } = require('express-validator');
const userService = require('../services/userService');

const name = body('name').trim()
  .notEmpty().withMessage('Escribe tu nombre').bail()
  .isLength({ min: 2, max: 100 }).withMessage('El nombre debe tener al menos 2 caracteres');

const email = body('email').trim()
  .notEmpty().withMessage('Escribe tu correo').bail()
  .isEmail().withMessage('El correo no es válido');

const cellphone = body('cellphone').trim()
  .matches(/^[0-9+\-\s()]{7,15}$/).withMessage('Escribe un teléfono válido (7 a 15 dígitos)');

const address = body('address').trim()
  .notEmpty().withMessage('Escribe tu dirección').bail()
  .isLength({ max: 100 }).withMessage('La dirección admite máximo 100 caracteres');

const passwordConfirm = body('passwordConfirm')
  .custom((value, { req }) => value === req.body.password)
  .withMessage('Las contraseñas no coinciden');

// Al registrarse el correo no puede existir; al editar, puede ser el propio.
// Quién se edita: el usuario de la URL (admin) o, en "Mis datos", el de la sesión
const uniqueEmail = body('email').custom(async (value, { req }) => {
  const existing = await userService.findByEmail(value);
  const editingId = Number(req.params.id || req.session.userId) || null;
  if (existing && existing.id !== editingId) {
    throw new Error('Este correo ya está registrado');
  }
  return true;
});

const registerRules = [
  name,
  email,
  uniqueEmail,
  body('password')
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres'),
  passwordConfirm,
  cellphone,
  address,
  body('terms').equals('on').withMessage('Debes aceptar los términos y condiciones')
];

const loginRules = [
  email,
  body('password').notEmpty().withMessage('Escribe tu contraseña')
];

// En edición la contraseña es opcional: si se deja vacía, se conserva la actual
const updateRules = [
  name,
  email,
  uniqueEmail,
  body('password').optional({ values: 'falsy' })
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres'),
  passwordConfirm,
  cellphone,
  address
];

// El admin además puede cambiar el rol, pero solo a un valor permitido
const adminUpdateRules = [
  ...updateRules,
  body('role').isIn(userService.ROLES).withMessage('Rol inválido')
];

// "Mis datos": el cliente edita su información (la contraseña va en un formulario aparte)
const accountRules = [name, email, uniqueEmail, cellphone, address];

// Cambiar contraseña: hay que saber la actual (si alguien deja la sesión abierta en un
// computador ajeno, no puede cambiarla y quedarse con la cuenta)
const passwordRules = [
  body('currentPassword').notEmpty().withMessage('Escribe tu contraseña actual').bail()
    .custom(async (value, { req }) => {
      if (!(await userService.verifyPassword(req.session.userId, value))) {
        throw new Error('La contraseña actual no es correcta');
      }
      return true;
    }),
  body('password')
    .isLength({ min: 8 }).withMessage('La nueva contraseña debe tener al menos 8 caracteres'),
  passwordConfirm
];

module.exports = { registerRules, loginRules, updateRules, adminUpdateRules, accountRules, passwordRules };
