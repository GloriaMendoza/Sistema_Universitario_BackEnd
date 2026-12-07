const express = require('express');

const router = express.Router();

const centrosController = require('../controllers/Centros');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

router.get('/', verificarToken, centrosController.obtenerCentros);
router.post('/', verificarToken, permitirRoles('administrador'), centrosController.crearCentro);

module.exports = router;
