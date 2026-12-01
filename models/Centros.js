const mongoose = require('mongoose');

const centroSchema = new mongoose.Schema({

    codigo: {
        type: String,
        required: true
    },
    nombre: {
        type: String,
        required: true
    },
    ubicacion: {
        type: String,
        required: true
    }

}, { collection: 'Centros', autoIndex: false })

const Centros = mongoose.model('Centros', centroSchema)
module.exports = Centros;