const Periodos = require('../models/Periodo_academico');
const Secciones = require('../models/Secciones');
const Clases = require('../models/Clases');
const HistorialAcademico = require('../models/Historial_academico');
const { ErrorApp } = require('../utils/errores');
const { exigirId, choqueDeHorario } = require('../utils/validaciones');


const nombreSeccion = (seccion) => `${seccion.clase_id.codigo}-${seccion.numero_seccion}`;

// Período activo (necesario para consultar o retirar)
const obtenerPeriodoActivo = async () => {
    const periodo = await Periodos.findOne({ estado: 'activo' });
    if (!periodo) {
        throw new ErrorApp(409, 'No hay un período académico activo');
    }
    return periodo;
};

// Período activo y con la matrícula abierta (necesario para matricular)
const obtenerPeriodoAbierto = async () => {
    const periodo = await obtenerPeriodoActivo();
    const ahora = new Date();
    if (ahora < periodo.inicio_matricula || ahora > periodo.fin_matricula) {
        throw new ErrorApp(409, 'El período de matrícula no está abierto');
    }
    return periodo;
};

// Carga las secciones pedidas y valida que existan, estén activas y sean del período
const cargarSecciones = async (ids, periodo) => {
    if (!Array.isArray(ids) || ids.length === 0) {
        throw new ErrorApp(400, 'Debes indicar al menos una sección');
    }
    ids.forEach((id) => exigirId(id, 'seccion_id'));

    if (new Set(ids).size !== ids.length) {
        throw new ErrorApp(409, 'Hay secciones repetidas en la solicitud');
    }

    const secciones = await Secciones.find({ _id: { $in: ids } }).populate('clase_id');
    if (secciones.length !== ids.length) {
        throw new ErrorApp(404, 'Una o más secciones no existen');
    }

    for (const seccion of secciones) {
        if (seccion.estado !== 'activa' || seccion.clase_id.estado !== 'activo') {
            throw new ErrorApp(409, `La sección ${nombreSeccion(seccion)} no está activa`);
        }
        if (String(seccion.periodo_id) !== String(periodo._id)) {
            throw new ErrorApp(409, `La sección ${nombreSeccion(seccion)} no pertenece al período activo`);
        }
    }

    return secciones;
};

// Secciones en las que el estudiante está inscrito actualmente (con su asignatura)
const seccionesInscritas = async (matricula) => {
    if (!matricula) {
        return [];
    }
    const ids = matricula.clases.filter((c) => c.estado === 'inscrita').map((c) => c.seccion_id);
    if (ids.length === 0) {
        return [];
    }
    return Secciones.find({ _id: { $in: ids } }).populate('clase_id');
};

// Valida todas las reglas para agregar "nuevas" a lo que el estudiante ya tiene ("actuales")
const validarReglas = async ({ alumno, periodo, nuevas, actuales }) => {

    // 1. No repetir sección ni asignatura
    const idsActuales = actuales.map((s) => String(s._id));
    const clasesActuales = actuales.map((s) => String(s.clase_id._id));

    for (const seccion of nuevas) {
        if (idsActuales.includes(String(seccion._id))) {
            throw new ErrorApp(409, `Ya estás matriculado en la sección ${nombreSeccion(seccion)}`);
        }
        if (clasesActuales.includes(String(seccion.clase_id._id))) {
            throw new ErrorApp(409, `Ya estás matriculado en la asignatura ${seccion.clase_id.codigo} con otra sección`);
        }
    }

    const clasesNuevas = nuevas.map((s) => String(s.clase_id._id));
    if (new Set(clasesNuevas).size !== clasesNuevas.length) {
        throw new ErrorApp(409, 'No puedes seleccionar dos secciones de la misma asignatura');
    }

    // 1b. No matricular de nuevo una asignatura que ya aprobó
    const yaAprobadas = (await HistorialAcademico.find({
        alumno_id: alumno._id,
        clase_id: { $in: clasesNuevas },
        resultado: 'aprobada'
    }).distinct('clase_id')).map(String);

    const repetida = nuevas.find((s) => yaAprobadas.includes(String(s.clase_id._id)));
    if (repetida) {
        throw new ErrorApp(409, `Ya aprobaste la asignatura ${repetida.clase_id.codigo}`);
    }

    // 2. Cupos disponibles (la reserva atómica final está en reservarCupos)
    for (const seccion of nuevas) {
        if (seccion.matriculados >= seccion.cantidad_alumnos_maxima) {
            throw new ErrorApp(409, `La sección ${nombreSeccion(seccion)} no tiene cupos disponibles`, 'SIN_CUPO');
        }
    }

    // 3. Créditos máximos
    const creditosActuales = actuales.reduce((total, s) => total + s.clase_id.creditos, 0);
    const creditosNuevos = nuevas.reduce((total, s) => total + s.clase_id.creditos, 0);
    if (creditosActuales + creditosNuevos > periodo.max_creditos) {
        throw new ErrorApp(409, `Superarías el máximo de ${periodo.max_creditos} créditos (tienes ${creditosActuales} y estás agregando ${creditosNuevos})`);
    }

    // 4. Choques de horario (entre las nuevas y las ya matriculadas)
    const todas = [...actuales, ...nuevas];
    for (let i = 0; i < todas.length; i++) {
        for (let j = i + 1; j < todas.length; j++) {
            if (choqueDeHorario(todas[i].horarios, todas[j].horarios)) {
                throw new ErrorApp(409, `Choque de horario entre ${nombreSeccion(todas[i])} y ${nombreSeccion(todas[j])}`);
            }
        }
    }

    // 5. Prerrequisitos: deben estar aprobados en el historial académico
    const requisitos = [...new Set(nuevas.flatMap((s) => s.clase_id.requisitos.map(String)))];
    if (requisitos.length > 0) {
        const aprobadas = await HistorialAcademico.find({
            alumno_id: alumno._id,
            clase_id: { $in: requisitos },
            resultado: 'aprobada'
        }).distinct('clase_id');

        const aprobadasTexto = aprobadas.map(String);

        for (const seccion of nuevas) {
            const faltan = seccion.clase_id.requisitos.map(String).filter((id) => !aprobadasTexto.includes(id));
            if (faltan.length > 0) {
                const clasesFaltantes = await Clases.find({ _id: { $in: faltan } }).select('codigo');
                throw new ErrorApp(409, `No cumples los prerrequisitos de ${seccion.clase_id.codigo}: falta aprobar ${clasesFaltantes.map((c) => c.codigo).join(', ')}`);
            }
        }
    }

    return { creditosActuales, creditosNuevos };
};

// Reserva un cupo en cada sección de forma atómica: el filtro "matriculados < máximo"
// y el $inc ocurren en una sola operación, así dos estudiantes no pueden tomar el último cupo.
// Si alguna falla, se devuelven los cupos ya reservados.
const reservarCupos = async (secciones) => {
    const reservadas = [];

    for (const seccion of secciones) {
        const resultado = await Secciones.findOneAndUpdate(
            {
                _id: seccion._id,
                estado: 'activa',
                $expr: { $lt: ['$matriculados', '$cantidad_alumnos_maxima'] }
            },
            { $inc: { matriculados: 1 } }
        );

        if (!resultado) {
            await liberarCupos(reservadas);
            throw new ErrorApp(409, `La sección ${nombreSeccion(seccion)} no tiene cupos disponibles`, 'SIN_CUPO');
        }
        reservadas.push(seccion);
    }
};

const liberarCupos = async (secciones) => {
    for (const seccion of secciones) {
        await Secciones.updateOne(
            { _id: seccion._id, matriculados: { $gt: 0 } },
            { $inc: { matriculados: -1 } }
        );
    }
};

module.exports = {
    nombreSeccion,
    obtenerPeriodoActivo,
    obtenerPeriodoAbierto,
    cargarSecciones,
    seccionesInscritas,
    validarReglas,
    reservarCupos,
    liberarCupos
};
