const mongoose = require('mongoose');

const alumnoSchema = new mongoose.Schema({

    cuenta: {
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
    genero: {
        type: String
    },
    fecha_nacimiento: {
        type: Date
    },
    fecha_ingreso: {
        type: Date,
        required: true
    },
    centro_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Centros',
        required: true
    },
    carrera_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Carreras',
        required: true
    },
    plan_estudio_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Plan_estudios',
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

}, { collection: 'Alumnos', autoIndex: false })

const Alumnos = mongoose.model('Alumnos', alumnoSchema)
module.exports = Alumnos;