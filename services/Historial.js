const HistorialAcademico = require('../models/Historial_academico');
const Alumnos = require('../models/Alumnos');
const Clases = require('../models/Clases');
const Periodos = require('../models/Periodo_academico');
const PlanesEstudio = require('../models/Plan_estudios');
const { ErrorApp } = require('../utils/errores');
const { exigirId } = require('../utils/validaciones');

const NOTA_APROBATORIA = 65;
const RESULTADOS = ['aprobada', 'reprobada', 'retirada'];

const poblar = (consulta) => consulta
    .populate('clase_id', 'codigo nombre creditos')
    .populate('periodo_id', 'codigo nombre fecha_inicio');

// Registros del alumno ordenados por período (del más antiguo al más reciente)
const registrosDelAlumno = async (alumnoId) => {
    const registros = await poblar(HistorialAcademico.find({ alumno_id: alumnoId }));

    return registros
        .filter((r) => r.clase_id && r.periodo_id)
        .sort((a, b) =>
            a.periodo_id.fecha_inicio - b.periodo_id.fecha_inicio ||
            a.clase_id.codigo.localeCompare(b.clase_id.codigo));
};

// Resumen: créditos aprobados, avance del plan e índice académico
// (índice = promedio de las notas ponderado por créditos; no cuenta las asignaturas retiradas)
const calcularResumen = async (alumno, registros) => {
    const aprobadas = new Map();
    registros
        .filter((r) => r.resultado === 'aprobada')
        .forEach((r) => aprobadas.set(String(r.clase_id._id), r.clase_id.creditos));

    const creditosAprobados = [...aprobadas.values()].reduce((total, c) => total + c, 0);

    const calificadas = registros.filter((r) => ['aprobada', 'reprobada'].includes(r.resultado));
    const creditosCalificados = calificadas.reduce((total, r) => total + r.clase_id.creditos, 0);
    const indice = creditosCalificados > 0
        ? calificadas.reduce((total, r) => total + r.nota_final * r.clase_id.creditos, 0) / creditosCalificados
        : null;

    let plan = null;
    const planEstudio = await PlanesEstudio.findOne({ carrera_id: alumno.carrera_id._id || alumno.carrera_id });
    if (planEstudio) {
        const idsPlan = planEstudio.clases.map((c) => String(c.clase_id));
        const aprobadasDelPlan = [...aprobadas.keys()].filter((id) => idsPlan.includes(id));
        const creditosPlan = planEstudio.total_creditos_academicos;

        plan = {
            codigo: planEstudio.codigo,
            nombre: planEstudio.nombre,
            total_clases: planEstudio.cantidad_clases,
            total_creditos: creditosPlan,
            clases_aprobadas: aprobadasDelPlan.length,
            creditos_aprobados: aprobadasDelPlan.reduce((total, id) => total + aprobadas.get(id), 0),
            avance: creditosPlan > 0
                ? Math.round((aprobadasDelPlan.reduce((total, id) => total + aprobadas.get(id), 0) / creditosPlan) * 100)
                : 0
        };
    }

    return {
        clases_aprobadas: aprobadas.size,
        creditos_aprobados: creditosAprobados,
        indice_academico: indice === null ? null : Math.round(indice * 10) / 10,
        plan
    };
};

// Historial del estudiante en sesión
const obtenerPropio = async (alumno) => {
    const registros = await registrosDelAlumno(alumno._id);
    return { resumen: await calcularResumen(alumno, registros), registros };
};

// Historial de un estudiante (administrador)
const obtenerDeAlumno = async (idAlumno) => {
    exigirId(idAlumno, 'alumno');

    const alumno = await Alumnos.findById(idAlumno).populate('carrera_id', 'codigo nombre');
    if (!alumno) {
        throw new ErrorApp(404, 'Estudiante no encontrado');
    }

    const registros = await registrosDelAlumno(alumno._id);
    return {
        alumno: { _id: alumno._id, cuenta: alumno.cuenta, nombre: alumno.nombre, apellido: alumno.apellido, carrera: alumno.carrera_id },
        resumen: await calcularResumen(alumno, registros),
        registros
    };
};

const validarNotaYResultado = (nota, resultado) => {
    if (!RESULTADOS.includes(resultado)) {
        throw new ErrorApp(400, `Resultado inválido. Valores permitidos: ${RESULTADOS.join(', ')}`);
    }
    if (typeof nota !== 'number' || Number.isNaN(nota) || nota < 0 || nota > 100) {
        throw new ErrorApp(400, 'La nota debe ser un número entre 0 y 100');
    }
    if (resultado === 'aprobada' && nota < NOTA_APROBATORIA) {
        throw new ErrorApp(400, `Para aprobar la nota debe ser de ${NOTA_APROBATORIA} o más`);
    }
    if (resultado === 'reprobada' && nota >= NOTA_APROBATORIA) {
        throw new ErrorApp(400, `Una nota de ${NOTA_APROBATORIA} o más es aprobatoria`);
    }
};

// Evita dos aprobaciones de la misma asignatura
const exigirNoAprobada = async (alumnoId, claseId, ignorarId) => {
    const filtro = { alumno_id: alumnoId, clase_id: claseId, resultado: 'aprobada' };
    if (ignorarId) {
        filtro._id = { $ne: ignorarId };
    }
    if (await HistorialAcademico.exists(filtro)) {
        throw new ErrorApp(409, 'El estudiante ya tiene esta asignatura aprobada');
    }
};

// Registra una nota (administrador). El número de intento se calcula solo.
const crear = async (datos) => {
    exigirId(datos.alumno_id, 'alumno_id');
    exigirId(datos.clase_id, 'clase_id');
    exigirId(datos.periodo_id, 'periodo_id');

    const nota = Number(datos.nota_final);
    validarNotaYResultado(nota, datos.resultado);

    if (!(await Alumnos.exists({ _id: datos.alumno_id }))) {
        throw new ErrorApp(404, 'Estudiante no encontrado');
    }
    if (!(await Clases.exists({ _id: datos.clase_id }))) {
        throw new ErrorApp(404, 'Asignatura no encontrada');
    }
    if (!(await Periodos.exists({ _id: datos.periodo_id }))) {
        throw new ErrorApp(404, 'Período no encontrado');
    }

    if (await HistorialAcademico.exists({ alumno_id: datos.alumno_id, clase_id: datos.clase_id, periodo_id: datos.periodo_id })) {
        throw new ErrorApp(409, 'Ya existe un registro de esta asignatura en ese período (puedes editarlo)');
    }
    if (datos.resultado === 'aprobada') {
        await exigirNoAprobada(datos.alumno_id, datos.clase_id);
    }

    const intentos = (await HistorialAcademico.countDocuments({ alumno_id: datos.alumno_id, clase_id: datos.clase_id })) + 1;

    const registro = await HistorialAcademico.create({
        alumno_id: datos.alumno_id,
        clase_id: datos.clase_id,
        periodo_id: datos.periodo_id,
        nota_final: nota,
        resultado: datos.resultado,
        intentos
    });

    return poblar(HistorialAcademico.findById(registro._id));
};

// Corrige la nota o el resultado de un registro (no se cambia el alumno, la asignatura ni el período)
const actualizar = async (id, datos) => {
    exigirId(id);

    const registro = await HistorialAcademico.findById(id);
    if (!registro) {
        throw new ErrorApp(404, 'Registro no encontrado');
    }

    const nota = datos.nota_final !== undefined ? Number(datos.nota_final) : registro.nota_final;
    const resultado = datos.resultado !== undefined ? datos.resultado : registro.resultado;
    validarNotaYResultado(nota, resultado);

    if (resultado === 'aprobada') {
        await exigirNoAprobada(registro.alumno_id, registro.clase_id, registro._id);
    }

    registro.nota_final = nota;
    registro.resultado = resultado;
    await registro.save();

    return poblar(HistorialAcademico.findById(registro._id));
};

module.exports = {
    obtenerPropio,
    obtenerDeAlumno,
    crear,
    actualizar
};
