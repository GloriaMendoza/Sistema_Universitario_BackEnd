const mongoose = require('mongoose');

const historialAcademicoSchema = new mongoose.Schema({

    alumno_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Alumnos',
        required: true
    },
    clase_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Clases',
        required: true
    },
    seccion_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Secciones',
        required: true
    },
    periodo_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Periodo_academico',
        required: true
    },
    nota_final: {
        type: Number,
        required: true
    },
    resultado: {
        type: String,
        required: true,
        enum: ['aprobada', 'reprobada', 'en_curso', 'retirada']
    },
    intentos: {
        type: Number,
        required: true,
        min: 1
    }

}, { collection: 'Historial_academico', autoIndex: false })

const HistorialAcademico = mongoose.model('HistorialAcademico', historialAcademicoSchema)
module.exports = HistorialAcademico;