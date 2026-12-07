const express = require('express');

const router = express.Router();

const authController = require('../controllers/Auth');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

// No hay registro público: las cuentas de estudiante las crea el administrador (POST /api/admin/students)
router.post('/login', authController.iniciarSesion);
router.get('/me', verificarToken, authController.obtenerSesion);
router.put('/me', verificarToken, permitirRoles('estudiante'), authController.actualizarPerfil);

module.exports = router;
