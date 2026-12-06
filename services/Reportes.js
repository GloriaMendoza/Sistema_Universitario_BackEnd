const Secciones = require('../models/Secciones');
const Matricula = require('../models/Matricula');
const ListaEspera = require('../models/ListaEspera');
const Alumnos = require('../models/Alumnos');
const Periodos = require('../models/Periodo_academico');
const { ErrorApp } = require('../utils/errores');
const { exigirId } = require('../utils/validaciones');

// Período del reporte: el indicado o, por defecto, el activo
const obtenerPeriodo = async (idPeriodo) => {
    const periodo = idPeriodo
        ? await Periodos.findById(exigirId(idPeriodo, 'periodo'))
        : await Periodos.findOne({ estado: 'activo' });

    if (!periodo) {
        throw new ErrorApp(404, 'No se encontró el período del reporte');
    }
    return periodo;
};

// Ocupación de cada sección: cupos, matriculados y estudiantes en espera
const ocupacionSecciones = async (idPeriodo) => {

    const periodo = await obtenerPeriodo(idPeriodo);

    const secciones = await Secciones.find({ periodo_id: periodo._id })
        .populate('clase_id', 'codigo nombre creditos')
        .populate('maestro_id', 'nombre apellido');

    const espera = await ListaEspera.aggregate([
        { $match: { periodo_id: periodo._id, estado: 'en_espera' } },
        { $group: { _id: '$seccion_id', total: { $sum: 1 } } }
    ]);
    const mapaEspera = new Map(espera.map((e) => [String(e._id), e.total]));

    const filas = secciones
        .map((s) => ({
            seccion_id: s._id,
            codigo: s.clase_id.codigo,
            nombre: s.clase_id.nombre,
            creditos: s.clase_id.creditos,
            seccion: s.numero_seccion,
            docente: s.maestro_id ? `${s.maestro_id.nombre} ${s.maestro_id.apellido}` : null,
            estado: s.estado,
            cupo_maximo: s.cantidad_alumnos_maxima,
            matriculados: s.matriculados,
            cupos_disponibles: s.cantidad_alumnos_maxima - s.matriculados,
            llena: s.matriculados >= s.cantidad_alumnos_maxima,
            en_espera: mapaEspera.get(String(s._id)) || 0
        }))
        .sort((a, b) => a.codigo.localeCompare(b.codigo) || a.seccion.localeCompare(b.seccion));

    return { periodo, secciones: filas };
};

// Resumen del panel del administrador
const resumen = async (idPeriodo) => {

    const { periodo, secciones } = await ocupacionSecciones(idPeriodo);

    const estudiantesMatriculados = await Matricula.countDocuments({
        periodo_id: periodo._id,
        estado: 'activa',
        total_creditos: { $gt: 0 }
    });
    const estudiantesActivos = await Alumnos.countDocuments({ estado: 'activo' });

    // Demanda por asignatura = matriculados + en espera, sumando todas sus secciones
    const porAsignatura = new Map();
    for (const s of secciones) {
        const actual = porAsignatura.get(s.codigo) || {
            codigo: s.codigo, nombre: s.nombre, secciones: 0, cupos_totales: 0, matriculados: 0, en_espera: 0
        };
        actual.secciones += 1;
        actual.cupos_totales += s.cupo_maximo;
        actual.matriculados += s.matriculados;
        actual.en_espera += s.en_espera;
        porAsignatura.set(s.codigo, actual);
    }

    const asignaturasMayorDemanda = [...porAsignatura.values()]
        .map((a) => ({ ...a, demanda: a.matriculados + a.en_espera }))
        .sort((a, b) => b.demanda - a.demanda)
        .slice(0, 5);

    return {
        periodo,
        estudiantes_matriculados: estudiantesMatriculados,
        estudiantes_activos: estudiantesActivos,
        total_secciones: secciones.length,
        secciones_llenas: secciones.filter((s) => s.llena),
        asignaturas_mayor_demanda: asignaturasMayorDemanda
    };
};

module.exports = {
    ocupacionSecciones,
    resumen
};
