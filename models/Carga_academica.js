const mongoose = require('mongoose');

const seccionCargaSchema = new mongoose.Schema({
    seccion_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Secciones',
        required: true
    }
}, { _id: false })

const cargaAcademicaSchema = new mongoose.Schema({

    maestro_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Maestros',
        required: true
    },
    periodo_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Periodo_academico',
        required: true
    },
    secciones: {
        type: [seccionCargaSchema],
        required: true
    },
    total_creditos: {
        type: Number,
        required: true
    },
    total_horas: {
        type: Number,
        required: true
    }

}, { collection: 'Carga_Academica', autoIndex: false })

const CargaAcademica = mongoose.model('CargaAcademica', cargaAcademicaSchema)
module.exports = CargaAcademica;