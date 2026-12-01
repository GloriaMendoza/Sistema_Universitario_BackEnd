const mongoose = require('mongoose');

const claseHistoricoSchema = new mongoose.Schema({
    clase_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Clases',
        required: true
    },
    periodo_sugerido: {
        type: Number,
        min: 1
    }
}, { _id: false })

const planEstudioSchema = new mongoose.Schema({

    codigo: {
        type: String,
        required: true
    },
    nombre: {
        type: String,
        required: true
    },
    carrera_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Carreras',
        required: true
    },
    cantidad_clases: {
        type: Number,
        required: true,
        min: 0
    },
    total_creditos_academicos: {
        type: Number,
        required: true
    },
    clases: {
        type: [claseHistoricoSchema],
        required: true
    }

}, { collection: 'Plan_estudios', autoIndex: false })

const PlanesEstudio = mongoose.model('PlanesEstudio', planEstudioSchema)
module.exports = PlanesEstudio;