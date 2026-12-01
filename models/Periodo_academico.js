const mongoose = require('mongoose');

const periodoAcademicoSchema = new mongoose.Schema({

    codigo: {
        type: String,
        required: true
    },
    nombre: {
        type: String,
        required: true
    },
    fecha_inicio: {
        type: Date,
        required: true
    },
    fecha_fin: {
        type: Date,
        required: true
    },
    inicio_matricula: {
        type: Date,
        required: true
    },
    fin_matricula: {
        type: Date,
        required: true
    },
    estado: {
        type: String,
        required: true,
        enum: ['programado', 'activo', 'finalizado', 'cancelado']
    }

}, { collection: 'Periodo_academico', autoIndex: false })

const Periodos = mongoose.model('Periodos', periodoAcademicoSchema)
module.exports = Periodos;