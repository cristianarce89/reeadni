// Registro, login, logout y perfil del usuario.
const userService = require('../services/userService');
const orderService = require('../services/orderService');
const favoriteService = require('../services/favoriteService');
const { collectErrors } = require('../validations/helpers');

// Inicia sesión regenerando el id de sesión (evita el ataque de "session fixation").
// Se envuelve en una promesa para poder usar await y que Express capture los errores.
// regenerate() BORRA los datos de la sesión: por eso guardamos antes el carrito del invitado
// y la página a la que quería ir, y los pasamos a la sesión nueva.
// Los favoritos del invitado no pasan a la sesión nueva: se guardan en MySQL, en su cuenta.
// Devuelve la URL a la que conviene redirigir.
async function startSession(req, userId) {
  const { cart, returnTo, favorites } = req.session;
  await favoriteService.mergeIntoUser(userId, favorites);
  return new Promise((resolve, reject) => {
    req.session.regenerate(error => {
      if (error) return reject(error);
      req.session.userId = userId;
      if (cart) req.session.cart = cart;
      // Solo rutas internas ("/algo"): evita redirigir a otro sitio ("open redirect")
      const safeReturn = typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//');
      resolve(safeReturn ? returnTo : '/users/profile');
    });
  });
}

// Nunca devolvemos las contraseñas al formulario
function safeOld(body) {
  const { password, passwordConfirm, ...rest } = body;
  return rest;
}

const userController = {
  showRegister(req, res) {
    res.render('users/register', { title: 'Crear cuenta | ReeadNi' });
  },

  async register(req, res) {
    const image = req.file?.url ?? null; // URL ya optimizada y guardada (ver middlewares/upload.js)
    const errors = collectErrors(req);

    if (errors) {
      await userService.removeImageFile(image); // no dejar archivos huérfanos
      return res.status(422).render('users/register', {
        title: 'Crear cuenta | ReeadNi',
        errors,
        old: safeOld(req.body)
      });
    }

    const user = await userService.create({ ...req.body, image });
    const nextUrl = await startSession(req, user.id); // queda logueado al registrarse
    req.flash('success', `¡Bienvenido a ReeadNi, ${user.name.split(' ')[0]}!`);
    res.redirect(nextUrl);
  },

  showLogin(req, res) {
    res.render('users/login', { title: 'Iniciar sesión | ReeadNi' });
  },

  async login(req, res) {
    const errors = collectErrors(req);
    const user = errors ? null : await userService.verifyCredentials(req.body.email, req.body.password);

    if (!user) {
      return res.status(401).render('users/login', {
        title: 'Iniciar sesión | ReeadNi',
        // Mensaje genérico: no revelamos si el correo existe o no
        errors: errors || { credentials: { msg: 'Correo o contraseña incorrectos' } },
        old: safeOld(req.body)
      });
    }

    const nextUrl = await startSession(req, user.id);
    // "Recordarme": la cookie dura 30 días. Sin marcarla, usa la duración por defecto (1 día)
    if (req.body.remember === '1') req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
    res.redirect(nextUrl);
  },

  logout(req, res) {
    req.session.destroy(() => res.redirect('/'));
  },

  // GET /users/profile — "Mi cuenta": resumen
  async profile(req, res) {
    const user = res.locals.currentUser;
    const [summary, orders] = await Promise.all([
      orderService.getCustomerSummary(user.id),
      orderService.findByUser(user.id)
    ]);
    res.render('users/profile', {
      title: 'Mi cuenta | ReeadNi',
      user,
      summary,
      recentOrders: orders.slice(0, 3)
    });
  },

  // GET /users/profile/edit — "Mis datos"
  showEdit(req, res) {
    res.render('users/edit', { title: 'Mis datos | ReeadNi', old: res.locals.currentUser });
  },

  // PUT /users/profile
  async update(req, res) {
    const image = req.file?.url ?? null; // URL ya optimizada y guardada (ver middlewares/upload.js)
    const errors = collectErrors(req);
    if (errors) {
      await userService.removeImageFile(image); // no dejar archivos huérfanos
      return res.status(422).render('users/edit', { title: 'Mis datos | ReeadNi', errors, old: req.body });
    }

    // Solo los campos de "Mis datos": la contraseña y el rol NO se cambian aquí
    const { name, email, cellphone, address } = req.body;
    await userService.update(res.locals.currentUser.id, { name, email, cellphone, address, image });
    req.flash('success', 'Guardamos tus datos');
    res.redirect('/users/profile/edit');
  },

  // PUT /users/profile/password
  async updatePassword(req, res) {
    const errors = collectErrors(req);
    if (errors) {
      return res.status(422).render('users/edit', {
        title: 'Mis datos | ReeadNi',
        passwordErrors: errors, // errores del 2.º formulario, separados de los de "Mis datos"
        old: res.locals.currentUser
      });
    }

    await userService.update(res.locals.currentUser.id, { password: req.body.password });
    req.flash('success', 'Cambiaste tu contraseña');
    res.redirect('/users/profile/edit');
  }
};

module.exports = userController;
