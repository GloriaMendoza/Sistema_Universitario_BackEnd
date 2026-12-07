const express = require('express');

const router = express.Router();

const matriculaController = require('../controllers/Matricula');
const { verificarToken, permitirRoles, cargarAlumno } = require('../middlewares/auth');

// Todas las rutas son del estudiante y solo trabajan con su propia matrícula
router.use(verificarToken, permitirRoles('estudiante'), cargarAlumno);

router.get('/me', matriculaController.obtenerMiMatricula);
router.get('/history', matriculaController.obtenerHistorial);
router.post('/', matriculaController.confirmarMatricula);
router.post('/:id/withdraw', matriculaController.retirarSeccion);
router.get('/:id/receipt', matriculaController.obtenerComprobante);

module.exports = router;