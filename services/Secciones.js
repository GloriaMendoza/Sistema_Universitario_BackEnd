const Secciones = require('../models/Secciones');
const Clases = require('../models/Clases');
const Periodos = require('../models/Periodo_academico');
const Maestros = require('../models/Maestros');
const { ErrorApp } = require('../utils/errores');
const { texto, exigirId, escaparRegex, validarHorarios } = require('../utils/validaciones');

const poblar = (consulta) => consulta
    .populate('clase_id', 'codigo nombre creditos requisitos estado')
    .populate('maestro_id', 'nombre apellido')
    .populate('periodo_id', 'codigo nombre');

const ordenar = (lista) => lista.sort((a, b) =>
    a.clase_id.codigo.localeCompare(b.clase_id.codigo) ||
    a.numero_seccion.localeCompare(b.numero_seccion)
);

// Catálogo para estudiantes: solo secciones activas de asignaturas activas
// Filtros: periodo, buscar (código o nombre), clase, disponibles=true
const listarCatalogo = async (query) => {

    let periodoId;
    if (query.periodo) {
        periodoId = exigirId(query.periodo, 'periodo');
    } else {
        const activo = await Periodos.findOne({ estado: 'activo' });
        if (!activo) {
            return [];
        }
        periodoId = activo._id;
    }

    const filtroClase = { estado: 'activo' };
    const busqueda = texto(query.buscar);
    if (busqueda) {
        const regex = new RegExp(escaparRegex(busqueda), 'i');
        filtroClase.$or = [{ codigo: regex }, { nombre: regex }];
    }
    if (query.clase) {
        filtroClase._id = exigirId(query.clase, 'clase');
    }

    const clases = await Clases.distinct('_id', filtroClase);

    const filtro = { periodo_id: periodoId, estado: 'activa', clase_id: { $in: clases } };
    if (query.disponibles === 'true') {
        filtro.$expr = { $lt: ['$matriculados', '$cantidad_alumnos_maxima'] };
    }

    return ordenar(await poblar(Secciones.find(filtro)));

};

// Listado de gestión para el administrador: incluye secciones inactivas
const listarAdmin = async (query) => {

    const filtro = {};
    if (query.periodo) {
        filtro.periodo_id = exigirId(query.periodo, 'periodo');
    }
    if (query.clase) {
        filtro.clase_id = exigirId(query.clase, 'clase');
    }

    return ordenar(await poblar(Secciones.find(filtro)));

};

const obtenerPorId = async (id) => {

    exigirId(id);

    const seccion = await poblar(Secciones.findById(id));
    if (!seccion) {
        throw new ErrorApp(404, 'Sección no encontrada');
    }

    return seccion;

};

// Valida solo los campos que llegan; los obligatorios los exige el modelo
const limpiarDatos = async (datos) => {
    const limpio = {};

    if (datos.clase_id !== undefined) {
        exigirId(datos.clase_id, 'clase_id');
        const clase = await Clases.findById(datos.clase_id);
        if (!clase || clase.estado !== 'activo') {
            throw new ErrorApp(400, 'La asignatura no existe o está inactiva');
        }
        limpio.clase_id = datos.clase_id;
    }
    if (datos.periodo_id !== undefined) {
        exigirId(datos.periodo_id, 'periodo_id');
        if (!(await Periodos.exists({ _id: datos.periodo_id }))) {
            throw new ErrorApp(400, 'El período no existe');
        }
        limpio.periodo_id = datos.periodo_id;
    }
    if (datos.maestro_id !== undefined) {
        exigirId(datos.maestro_id, 'maestro_id');
        if (!(await Maestros.exists({ _id: datos.maestro_id }))) {
            throw new ErrorApp(400, 'El docente no existe');
        }
        limpio.maestro_id = datos.maestro_id;
    }
    if (datos.numero_seccion !== undefined) {
        limpio.numero_seccion = texto(datos.numero_seccion);
    }
    if (datos.aula !== undefined) {
        limpio.aula = texto(datos.aula);
    }
    if (datos.modalidad !== undefined) {
        limpio.modalidad = texto(datos.modalidad).toLowerCase();
    }
    if (datos.horarios !== undefined) {
        limpio.horarios = validarHorarios(datos.horarios);
    }
    if (datos.cantidad_alumnos_maxima !== undefined) {
        const maximo = Number(datos.cantidad_alumnos_maxima);
        if (!Number.isInteger(maximo) || maximo < 1) {
            throw new ErrorApp(400, 'El cupo máximo debe ser un entero mayor a 0');
        }
        limpio.cantidad_alumnos_maxima = maximo;
    }
    if (datos.cantidad_alumnos_minima !== undefined) {
        const minimo = Number(datos.cantidad_alumnos_minima);
        if (!Number.isInteger(minimo) || minimo < 0) {
            throw new ErrorApp(400, 'El cupo mínimo debe ser un entero mayor o igual a 0');
        }
        limpio.cantidad_alumnos_minima = minimo;
    }

    return limpio;
};

const crear = async (datos) => {

    const limpio = await limpiarDatos(datos);

    if (limpio.cantidad_alumnos_minima > limpio.cantidad_alumnos_maxima) {
        throw new ErrorApp(400, 'El cupo mínimo no puede superar al cupo máximo');
    }

    // matriculados nunca se recibe del cliente: siempre empieza en 0
    const nueva = await Secciones.create({ ...limpio, matriculados: 0 });

    return obtenerPorId(String(nueva._id));

};

const actualizar = async (id, datos) => {

    exigirId(id);

    const actual = await Secciones.findById(id);
    if (!actual) {
        throw new ErrorApp(404, 'Sección no encontrada');
    }

    // La asignatura y el período de una sección no se cambian una vez creada
    const limpio = await limpiarDatos({ ...datos, clase_id: undefined, periodo_id: undefined });
    if (Object.keys(limpio).length === 0) {
        throw new ErrorApp(400, 'No se enviaron datos para actualizar');
    }

    if (limpio.cantidad_alumnos_maxima !== undefined && limpio.cantidad_alumnos_maxima < actual.matriculados) {
        throw new ErrorApp(409, `El cupo máximo no puede ser menor a los ${actual.matriculados} estudiantes ya matriculados`);
    }
    if (limpio.horarios && actual.matriculados > 0) {
        throw new ErrorApp(409, 'No se puede cambiar el horario de una sección con estudiantes matriculados');
    }

    const minimo = limpio.cantidad_alumnos_minima ?? actual.cantidad_alumnos_minima;
    const maximo = limpio.cantidad_alumnos_maxima ?? actual.cantidad_alumnos_maxima;
    if (minimo > maximo) {
        throw new ErrorApp(400, 'El cupo mínimo no puede superar al cupo máximo');
    }

    await Secciones.findByIdAndUpdate(id, limpio, { runValidators: true });

    return obtenerPorId(id);

};

// Las secciones no se eliminan: se activan o desactivan
const cambiarEstado = async (id, estado) => {

    exigirId(id);

    if (!['activa', 'inactiva'].includes(estado)) {
        throw new ErrorApp(400, 'Estado inválido. Valores permitidos: activa, inactiva');
    }

    const seccion = await Secciones.findByIdAndUpdate(id, { estado }, { new: true });
    if (!seccion) {
        throw new ErrorApp(404, 'Sección no encontrada');
    }

    return obtenerPorId(id);

};

module.exports = {
    listarCatalogo,
    listarAdmin,
    obtenerPorId,
    crear,
    actualizar,
    cambiarEstado
};
