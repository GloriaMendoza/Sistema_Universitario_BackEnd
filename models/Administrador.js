const mongoose = require('mongoose');

const administradorSchema = new mongoose.Schema({

    numero_empleado: {
        type: String,
        required: true
    },
    nombre: {
        type: String,
        required: true
    },
    apellido: {
        type: String,
        required: true
    },
    cargo: {
        type: String,
        required: true
    },
    usuario_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuarios',
        required: true
    },
    estado: {
        type: String,
        required: true,
        enum: ['activo', 'inactivo']
    }

}, { collection: 'Administrador', autoIndex: false })

const Administrador = mongoose.model('Administrador', administradorSchema)
module.exports = Administrador;