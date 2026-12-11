// Gestión de usuarios en el panel de administración.
const createError = require('http-errors');
const userService = require('../../services/userService');
const orderService = require('../../services/orderService');
const { collectErrors } = require('../../validations/helpers');

async function findOr404(id) {
  const user = await userService.findById(id);
  if (!user) throw createError(404, 'Usuario no encontrado');
  return user;
}

// Reglas de negocio sobre roles: evitan que el panel se quede sin administradores
async function roleChangeError(user, newRole, currentUser) {
  if (user.role === newRole) return null;
  if (user.id === currentUser.id) return 'No puedes quitarte tu propio rol de administrador';
  if (user.isAdmin && (await userService.countAdmins()) <= 1) return 'Debe quedar al menos un administrador';
  return null;
}

const userAdminController = {
  async index(req, res) {
    const users = await userService.findAll();
    res.render('admin/users/index', { title: 'Administrar usuarios | ReeadNi', users });
  },

  async show(req, res) {
    const user = await findOr404(req.params.id);
    const orders = await orderService.findByUser(user.id); // historial de compras del cliente
    res.render('admin/users/show', { title: `${user.name} | Admin ReeadNi`, user, orders });
  },

  async showEdit(req, res) {
    const user = await findOr404(req.params.id);
    res.render('admin/users/edit', {
      title: `Editar ${user.name} | ReeadNi`,
      user,
      roles: userService.ROLES,
      old: user
    });
  },

  async update(req, res) {
    const user = await findOr404(req.params.id);
    const image = req.file?.url ?? null; // URL ya optimizada y guardada (ver middlewares/upload.js)
    const errors = collectErrors(req) || {};

    const roleError = await roleChangeError(user, req.body.role, res.locals.currentUser);
    if (roleError) errors.role = { msg: roleError };

    if (Object.keys(errors).length > 0) {
      await userService.removeImageFile(image);
      const { password, passwordConfirm, ...old } = req.body;
      return res.status(422).render('admin/users/edit', {
        title: `Editar ${user.name} | ReeadNi`,
        user,
        roles: userService.ROLES,
        errors,
        old
      });
    }

    await userService.update(user.id, { ...req.body, image });
    await userService.changeRole(user.id, req.body.role);
    res.redirect(`/admin/users/${user.id}`);
  },

  async destroy(req, res) {
    const user = await findOr404(req.params.id);

    // Son reglas del negocio, no fallos del servidor: en vez de una página de error,
    // volvemos a la lista de usuarios con un aviso (flash) para seguir en el panel.
    const backWithError = message => {
      req.flash('error', message);
      res.redirect('/admin/users');
    };

    if (user.id === res.locals.currentUser.id) {
      return backWithError('No puedes borrar tu propia cuenta desde el panel');
    }
    if (user.isAdmin && (await userService.countAdmins()) <= 1) {
      return backWithError('No puedes borrar al último administrador');
    }

    try {
      await userService.remove(user.id);
    } catch (error) {
      // La FK orders.user_id es RESTRICT: MySQL no deja borrar a quien tiene pedidos
      if (error.name !== 'SequelizeForeignKeyConstraintError') throw error;
      return backWithError(`${user.name} tiene pedidos: no se puede borrar porque son historial de ventas`);
    }
    req.flash('success', `Borraste a ${user.name}`);
    res.redirect('/admin/users');
  }
};

module.exports = userAdminController;
