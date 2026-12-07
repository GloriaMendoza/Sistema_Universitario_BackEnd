const express = require('express');

const router = express.Router();

const periodosController = require('../controllers/Periodo_academico');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

router.use(verificarToken);

router.get('/', periodosController.obtenerPeriodos);
router.get('/activo', periodosController.obtenerPeriodoActivo);

// Solo el administrador crea y modifica períodos
router.post('/', permitirRoles('administrador'), periodosController.crearPeriodo);
router.put('/:id', permitirRoles('administrador'), periodosController.actualizarPeriodo);
router.patch('/:id/status', permitirRoles('administrador'), periodosController.cambiarEstadoPeriodo);

module.exports = router;
