const mongoose = require('mongoose');

const carreraSchema = new mongoose.Schema({

    codigo: {
        type: String,
        required: true
    },
    nombre: {
        type: String,
        required: true
    },
    requisitos_minimos: {
        type: [String],
        required: true
    },
    jefe_carrera_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Maestros'
    },
    departamento_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Departamentos',
        required: true
    }

}, { collection: 'Carreras', autoIndex: false })

const Carreras = mongoose.model('Carreras', carreraSchema)
module.exports = Carreras;