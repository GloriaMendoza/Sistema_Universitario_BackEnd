const express = require('express');

const router = express.Router();

const carrerasController = require('../controllers/Carreras');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

router.get('/', verificarToken, carrerasController.obtenerCarreras);
router.post('/', verificarToken, permitirRoles('administrador'), carrerasController.crearCarrera);

module.exports = router;
