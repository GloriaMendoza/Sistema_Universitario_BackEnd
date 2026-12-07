const express = require('express');

const router = express.Router();

const historialController = require('../controllers/Historial');
const { verificarToken, permitirRoles, cargarAlumno } = require('../middlewares/auth');

// Historial académico del estudiante en sesión
router.get('/', verificarToken, permitirRoles('estudiante'), cargarAlumno, historialController.obtenerMio);

module.exports = router;
