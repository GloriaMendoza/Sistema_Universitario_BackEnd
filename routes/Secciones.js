const express = require('express');

const router = express.Router();

const seccionesController = require('../controllers/Secciones');
const { verificarToken } = require('../middlewares/auth');

router.get('/', verificarToken, seccionesController.obtenerSecciones);
router.get('/:id', verificarToken, seccionesController.obtenerSeccionPorId);

module.exports = router;
