const historialService = require('../services/Historial');
const { responderError } = require('../utils/errores');

// Estudiante: su propio historial académico
const obtenerMio = async (req, res) => {

    try {

        const resultado = await historialService.obtenerPropio(req.alumno);

        res.status(200).json({
            success: true,
            total: resultado.registros.length,
            data: resultado
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener el historial académico');
    }

};

// Administrador: historial de un estudiante (?alumno=ID)
const obtenerDeAlumno = async (req, res) => {

    try {

        const resultado = await historialService.obtenerDeAlumno(req.query.alumno);

        res.status(200).json({
            success: true,
            total: resultado.registros.length,
            data: resultado
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener el historial del estudiante');
    }

};

const crear = async (req, res) => {

    try {

        const registro = await historialService.crear(req.body);

        res.status(201).json({
            success: true,
            message: 'Nota registrada correctamente',
            data: registro
        });

    } catch (error) {
        responderError(res, error, 'Error al registrar la nota');
    }

};

const actualizar = async (req, res) => {

    try {

        const registro = await historialService.actualizar(req.params.id, req.body);

        res.status(200).json({
            success: true,
            message: 'Registro actualizado correctamente',
            data: registro
        });

    } catch (error) {
        responderError(res, error, 'Error al actualizar el registro');
    }

};

module.exports = {
    obtenerMio,
    obtenerDeAlumno,
    crear,
    actualizar
};
