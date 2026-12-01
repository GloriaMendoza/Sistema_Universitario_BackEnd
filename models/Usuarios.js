const mongoose = require('mongoose');

const usuarioSchema = new mongoose.Schema({

    usuario: {
        type: String,
        required: true
    },
    correo: {
        type: String,
        required: true
        //unique true
    },
    password_hash: {
        type: String,
        required: true,
        select: false
    },
    rol: {
        type: String,
        required: true,
        enum: ['administrador', 'maestro', 'estudiante']
    },
    estado: {
        type: String,
        required: true,
        enum: ['activo', 'inactivo']
    }

},  { collection: 'Usuarios', autoIndex: false, timestamps: true })

const Usuarios = mongoose.model('Usuarios', usuarioSchema)
module.exports = Usuarios;