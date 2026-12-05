const Carreras = require('../models/Carreras');
const Departamentos = require('../models/Departamentos');
const { ErrorApp } = require('../utils/errores');
const { exigirId } = require('../utils/validaciones');

const obtenerCarreras = async () => {

    const carreras = await Carreras.find().sort({ nombre: 1 });

    return carreras;

};

const crearCarrera = async (datosCarrera) => {

    exigirId(datosCarrera.departamento_id, 'departamento_id');
    if (!(await Departamentos.exists({ _id: datosCarrera.departamento_id }))) {
        throw new ErrorApp(400, 'El departamento no existe');
    }

    const nuevaCarrera = await Carreras.create({
        codigo: datosCarrera.codigo,
        nombre: datosCarrera.nombre,
        departamento_id: datosCarrera.departamento_id
    });

    return nuevaCarrera;

};

module.exports = {
    obtenerCarreras,
    crearCarrera
};
