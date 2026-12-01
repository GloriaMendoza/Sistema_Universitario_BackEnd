const mongoose = require('mongoose');

const departamentoSchema = new mongoose.Schema({

    codigo: {
        type: String,
        required: true
    },
    nombre: {
        type: String,
        required: true
    },
    jefe_departamento_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Maestros'
    },
    centro_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Centros',
        required: true
    }

}, { collection: 'Departamentos', autoIndex: false })

const Departamentos = mongoose.model('Departamentos', departamentoSchema)
module.exports = Departamentos;