const mongoose = require('mongoose');

const solicitudSchema = new mongoose.Schema({

    alumno_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Alumnos',
        required: true
    },
    tipo: {
        type: String,
        required: true,
        enum: ['cancelacion_clase', 'cambio_seccion', 'adicion_clase', 'retiro_clase', 'otro']
    },
    seccion_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Secciones'
    },
    motivo: {
        type: String,
        required: true
    },
    fecha: {
        type: Date,
        required: true
    },
    estado: {
        type: String,
        required: true,
        enum: ['pendiente', 'aprobada', 'rechazada']
    },
    resuelto_por: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuarios'
    },
    respuesta: {
        type: String
    },
    fecha_resolucion: {
        type: Date
    }

}, { collection: 'Solicitudes', autoIndex: false })

const Solicitudes = mongoose.model('Solicitudes', solicitudSchema)
module.exports = Solicitudes;