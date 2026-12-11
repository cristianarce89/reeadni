const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { requireAuth, requireGuest } = require('../middlewares/auth');
const { createUploader, optimizeImages } = require('../middlewares/upload');
const { registerRules, loginRules, accountRules, passwordRules } = require('../validations/userValidations');

const upload = createUploader('users');
// Foto de perfil: cuadrada de 400px en WebP (se muestra pequeña y redonda)
const optimizeAvatar = optimizeImages({ default: { width: 400, height: 400, fit: 'cover' } });

// Orden de cada ruta: acceso -> subir archivo -> validar -> controlador
router.get('/register', requireGuest, userController.showRegister);
router.post('/register', requireGuest, upload.single('image'), optimizeAvatar, registerRules, userController.register);

router.get('/login', requireGuest, userController.showLogin);
router.post('/login', requireGuest, loginRules, userController.login);

router.post('/logout', requireAuth, userController.logout);
// Mi cuenta
router.get('/profile', requireAuth, userController.profile);
router.get('/profile/edit', requireAuth, userController.showEdit);
router.put('/profile', requireAuth, upload.single('image'), optimizeAvatar, accountRules, userController.update);
router.put('/profile/password', requireAuth, passwordRules, userController.updatePassword);

module.exports = router;
