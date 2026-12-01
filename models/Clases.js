const mongoose = require('mongoose');

const claseSchema = new mongoose.Schema({

    codigo: {
        type: String,
        required: true
    },
    nombre: {
        type: String,
        required: true
    },
    departamento_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Departamentos',
        required: true
    },
    creditos: {
        type: Number,
        required: true
    },
    requisitos: {
        type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Clases' }],
        required: true
    }

}, { collection: 'Clases', autoIndex: false })

const Clases = mongoose.model('Clases', claseSchema)
module.exports = Clases;