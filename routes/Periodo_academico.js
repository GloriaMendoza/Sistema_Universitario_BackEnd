const express = require('express');

const router = express.Router();

const periodosController = require('../controllers/Periodo_academico');

router.get('/', periodosController.obtenerPeriodos);
router.post('/', periodosController.crearPeriodo); 

module.exports = router;