const express = require('express');

const router = express.Router();

const departamentosController = require('../controllers/Departamentos');
const { verificarToken } = require('../middlewares/auth');

router.get('/', verificarToken, departamentosController.obtenerDepartamentos);

module.exports = router;
