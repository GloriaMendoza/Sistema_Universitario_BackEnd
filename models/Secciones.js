const mongoose = require('mongoose');

const horarioSchema = new mongoose.Schema({
    dia: {
        type: String,
        required: true,
        enum: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
    },
    hora_inicio: {
        type: String,
        required: true
    },
    hora_fin: {
        type: String,
        required: true
    }
}, { _id: false })

const seccionSchema = new mongoose.Schema({

    clase_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Clases',
        required: true
    },
    periodo_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Periodos',
        required: true
    },
    numero_seccion: {
        type: String,
        required: true
    },
    maestro_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Maestros',
        required: true
    },
    horarios: {
        type: [horarioSchema],
        required: true
    },
    aula: {
        type: String,
        required: true
    },
    modalidad: {
        type: String,
        required: true,
        enum: ['presencial', 'virtual', 'semipresencial']
    },
    cantidad_alumnos_minima: {
        type: Number,
        required: true,
        min: 0
    },
    cantidad_alumnos_maxima: {
        type: Number,
        required: true,
        min: 1
    },
    matriculados: {
        type: Number,
        required: true,
        min: 0
    }

}, { collection: 'Secciones', autoIndex: false })

const Secciones = mongoose.model('Secciones', seccionSchema)
module.exports = Secciones;