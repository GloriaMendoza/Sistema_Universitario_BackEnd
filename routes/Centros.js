const express = require('express');

const router = express.Router();

const centrosController = require('../controllers/Centros');

router.get('/', centrosController.obtenerCentros);
router.post('/', centrosController.crearCentro);

module.exports = router; 