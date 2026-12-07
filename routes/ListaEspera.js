const express = require('express');

const router = express.Router();

const listaEsperaController = require('../controllers/ListaEspera');
const { verificarToken, permitirRoles, cargarAlumno } = require('../middlewares/auth');

router.use(verificarToken, permitirRoles('estudiante'), cargarAlumno);

router.get('/', listaEsperaController.obtenerMisEsperas);
router.post('/', listaEsperaController.unirse);
router.delete('/:id', listaEsperaController.cancelar);

module.exports = router;
