const mongoose = require('mongoose');

const claseMatriculadaSchema = new mongoose.Schema({
    seccion_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Secciones',
        required: true
    },
    estado: {
        type: String,
        required: true,
        enum: ['inscrita', 'retirada', 'cancelada']
    }
}, { _id: false })

const matriculaSchema = new mongoose.Schema({

    alumno_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Alumnos',
        required: true
    },
    periodo_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Periodo_academico',
        required: true
    },
    fecha_matricula: {
        type: Date,
        required: true
    },
    clases: {
        type: [claseMatriculadaSchema],
        required: true
    },
    total_creditos: {
        type: Number,
        required: true
    },
    estado: {
        type: String,
        required: true,
        enum: ['activa', 'finalizada', 'cancelada']
    }

}, { collection: 'Matricula', autoIndex: false })

const Matricula = mongoose.model('Matricula', matriculaSchema)
module.exports = Matricula;