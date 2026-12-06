const Clases = require('../models/Clases');
const Departamentos = require('../models/Departamentos');
const Secciones = require('../models/Secciones');
const { ErrorApp } = require('../utils/errores');
const { texto, exigirId, escaparRegex } = require('../utils/validaciones');

const poblar = (consulta) => consulta
    .populate('departamento_id', 'codigo nombre')
    .populate('requisitos', 'codigo nombre');

// soloActivas = true para estudiantes; el administrador ve todas
const listar = async ({ buscar, soloActivas }) => {

    const filtro = {};
    if (soloActivas) {
        filtro.estado = 'activo';
    }

    const busqueda = texto(buscar);
    if (busqueda) {
        const regex = new RegExp(escaparRegex(busqueda), 'i');
        filtro.$or = [{ codigo: regex }, { nombre: regex }];
    }

    return poblar(Clases.find(filtro)).sort({ codigo: 1 });

};

// Valida solo los campos que llegan; los obligatorios los exige el modelo
const limpiarDatos = async (datos, idActual) => {
    const limpio = {};

    if (datos.codigo !== undefined) {
        limpio.codigo = texto(datos.codigo).toUpperCase();
    }
    if (datos.nombre !== undefined) {
        limpio.nombre = texto(datos.nombre);
    }
    if (datos.creditos !== undefined) {
        const creditos = Number(datos.creditos);
        if (!Number.isInteger(creditos) || creditos < 1 || creditos > 10) {
            throw new ErrorApp(400, 'Los créditos deben ser un entero entre 1 y 10');
        }
        limpio.creditos = creditos;
    }
    if (datos.departamento_id !== undefined) {
        exigirId(datos.departamento_id, 'departamento_id');
        if (!(await Departamentos.exists({ _id: datos.departamento_id }))) {
            throw new ErrorApp(400, 'El departamento no existe');
        }
        limpio.departamento_id = datos.departamento_id;
    }
    if (datos.requisitos !== undefined) {
        if (!Array.isArray(datos.requisitos)) {
            throw new ErrorApp(400, 'requisitos debe ser un arreglo de ids de asignaturas');
        }
        datos.requisitos.forEach((id) => exigirId(id, 'requisito'));
        const unicos = [...new Set(datos.requisitos)];

        if (idActual && unicos.includes(String(idActual))) {
            throw new ErrorApp(400, 'Una asignatura no puede ser requisito de sí misma');
        }
        if (await Clases.countDocuments({ _id: { $in: unicos } }) !== unicos.length) {
            throw new ErrorApp(400, 'Alguno de los requisitos no existe');
        }
        limpio.requisitos = unicos;
    }

    return limpio;
};

const crear = async (datos) => {

    const limpio = await limpiarDatos(datos);
    const nueva = await Clases.create(limpio);

    return poblar(Clases.findById(nueva._id));

};

const actualizar = async (id, datos) => {

    exigirId(id);

    const actual = await Clases.findById(id);
    if (!actual) {
        throw new ErrorApp(404, 'Asignatura no encontrada');
    }

    const limpio = await limpiarDatos(datos, id);
    if (Object.keys(limpio).length === 0) {
        throw new ErrorApp(400, 'No se enviaron datos para actualizar');
    }

    // Cambiar los créditos con estudiantes matriculados dejaría inconsistentes sus matrículas
    if (limpio.creditos !== undefined && limpio.creditos !== actual.creditos) {
        const ocupada = await Secciones.exists({ clase_id: id, matriculados: { $gt: 0 } });
        if (ocupada) {
            throw new ErrorApp(409, 'No se pueden cambiar los créditos: hay estudiantes matriculados en secciones de esta asignatura');
        }
    }

    await Clases.findByIdAndUpdate(id, limpio, { runValidators: true });

    return poblar(Clases.findById(id));

};

// Las asignaturas no se eliminan: se activan o desactivan
const cambiarEstado = async (id, estado) => {

    exigirId(id);

    if (!['activo', 'inactivo'].includes(estado)) {
        throw new ErrorApp(400, 'Estado inválido. Valores permitidos: activo, inactivo');
    }

    const clase = await Clases.findByIdAndUpdate(id, { estado }, { new: true });
    if (!clase) {
        throw new ErrorApp(404, 'Asignatura no encontrada');
    }

    return clase;

};

module.exports = {
    listar,
    crear,
    actualizar,
    cambiarEstado
};
