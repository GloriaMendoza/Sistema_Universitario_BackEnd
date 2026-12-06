const ListaEspera = require('../models/ListaEspera');
const Matricula = require('../models/Matricula');
const Movimientos = require('../models/Movimientos');
const Reglas = require('./Reglas');
const { ErrorApp } = require('../utils/errores');
const { exigirId } = require('../utils/validaciones');

// Posición del registro en la fila de su sección (1 = el siguiente en entrar)
const calcularPosicion = (registro) => ListaEspera.countDocuments({
    seccion_id: registro.seccion_id._id || registro.seccion_id,
    estado: 'en_espera',
    createdAt: { $lte: registro.createdAt }
});

const unirse = async (alumno, idUsuario, idSeccion) => {

    exigirId(idSeccion, 'seccion_id');

    const periodo = await Reglas.obtenerPeriodoAbierto();
    const [seccion] = await Reglas.cargarSecciones([idSeccion], periodo);

    // Solo tiene sentido esperar si la sección está llena
    if (seccion.matriculados < seccion.cantidad_alumnos_maxima) {
        throw new ErrorApp(409, 'La sección aún tiene cupos disponibles: matrícula directamente');
    }

    // Debe cumplir las mismas reglas que una matrícula normal (excepto el cupo, que es lo que espera)
    const matricula = await Matricula.findOne({ alumno_id: alumno._id, periodo_id: periodo._id });
    const actuales = await Reglas.seccionesInscritas(matricula);

    try {
        await Reglas.validarReglas({ alumno, periodo, nuevas: [seccion], actuales });
    } catch (error) {
        if (error.codigo !== 'SIN_CUPO') {
            throw error;
        }
    }

    const existente = await ListaEspera.findOne({ alumno_id: alumno._id, seccion_id: idSeccion, estado: 'en_espera' });
    if (existente) {
        throw new ErrorApp(409, 'Ya estás en la lista de espera de esta sección');
    }

    const registro = await ListaEspera.create({
        alumno_id: alumno._id,
        seccion_id: idSeccion,
        periodo_id: periodo._id
    });

    await Movimientos.create({
        matricula_id: matricula ? matricula._id : undefined,
        alumno_id: alumno._id,
        seccion_id: idSeccion,
        accion: 'lista_espera',
        realizado_por: idUsuario
    });

    return { registro, posicion: await calcularPosicion(registro) };
};

const listarPropias = async (alumno) => {

    const registros = await ListaEspera.find({ alumno_id: alumno._id, estado: 'en_espera' })
        .sort({ createdAt: 1 })
        .populate({ path: 'seccion_id', populate: { path: 'clase_id', select: 'codigo nombre creditos' } });

    return Promise.all(registros.map(async (registro) => ({
        ...registro.toObject(),
        posicion: await calcularPosicion(registro)
    })));
};

const cancelar = async (alumno, idUsuario, idRegistro) => {

    exigirId(idRegistro);

    const registro = await ListaEspera.findOne({ _id: idRegistro, alumno_id: alumno._id, estado: 'en_espera' });
    if (!registro) {
        throw new ErrorApp(404, 'No se encontró esa solicitud en la lista de espera');
    }

    registro.estado = 'cancelada';
    registro.motivo = 'Cancelada por el estudiante';
    await registro.save();

    await Movimientos.create({
        alumno_id: alumno._id,
        seccion_id: registro.seccion_id,
        accion: 'salida_lista_espera',
        realizado_por: idUsuario
    });

    return registro;
};

module.exports = {
    unirse,
    listarPropias,
    cancelar
};
