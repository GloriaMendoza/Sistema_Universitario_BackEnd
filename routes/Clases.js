const express = require('express');

const router = express.Router();

const clasesController = require('../controllers/Clases');
const { verificarToken } = require('../middlewares/auth');

router.get('/', verificarToken, clasesController.obtenerAsignaturas);

module.exports = router;
