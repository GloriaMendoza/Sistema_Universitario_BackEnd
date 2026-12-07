const express = require('express');

const router = express.Router();

const clasesController = require('../controllers/Clases');
const seccionesController = require('../controllers/Secciones');
const matriculaController = require('../controllers/Matricula');
const adminController = require('../controllers/Admin');
const historialController = require('../controllers/Historial');
const { verificarToken, permitirRoles } = require('../middlewares/auth');

// Todo lo que está bajo /api/admin exige sesión y rol de administrador (403 para estudiantes)
router.use(verificarToken, permitirRoles('administrador'));

// Asignaturas
router.get('/subjects', clasesController.obtenerAsignaturasAdmin);
router.post('/subjects', clasesController.crearAsignatura);
router.put('/subjects/:id', clasesController.actualizarAsignatura);
router.patch('/subjects/:id/status', clasesController.cambiarEstadoAsignatura);

// Secciones
router.get('/sections', seccionesController.obtenerSeccionesAdmin);
router.post('/sections', seccionesController.crearSeccion);
router.put('/sections/:id', seccionesController.actualizarSeccion);
router.patch('/sections/:id/status', seccionesController.cambiarEstadoSeccion);

// Consultas
router.get('/students', adminController.listarAlumnos);
router.post('/students', adminController.crearEstudiante);
router.patch('/students/:id/status', adminController.cambiarEstadoEstudiante);
router.patch('/students/:id/password', adminController.restablecerPassword);
router.get('/teachers', adminController.listarMaestros);
router.get('/enrollments', matriculaController.listarMatriculasAdmin);

// Historial académico (notas de períodos pasados)
router.get('/history', historialController.obtenerDeAlumno);
router.post('/history', historialController.crear);
router.put('/history/:id', historialController.actualizar);

// Reportes
router.get('/reports/summary', adminController.reporteResumen);
router.get('/reports/sections', adminController.reporteSecciones);

module.exports = router;
