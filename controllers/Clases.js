const clasesService = require('../services/Clases');
const { responderError } = require('../utils/errores');

// Catálogo para estudiantes: solo asignaturas activas
const obtenerAsignaturas = async (req, res) => {

    try {

        const asignaturas = await clasesService.listar({ buscar: req.query.buscar, soloActivas: true });

        res.status(200).json({
            success: true,
            total: asignaturas.length,
            data: asignaturas
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener las asignaturas');
    }

};

// Listado de gestión para el administrador: incluye las inactivas
const obtenerAsignaturasAdmin = async (req, res) => {

    try {

        const asignaturas = await clasesService.listar({ buscar: req.query.buscar, soloActivas: false });

        res.status(200).json({
            success: true,
            total: asignaturas.length,
            data: asignaturas
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener las asignaturas');
    }

};

const crearAsignatura = async (req, res) => {

    try {

        const nueva = await clasesService.crear(req.body);

        res.status(201).json({
            success: true,
            message: 'Asignatura creada correctamente',
            data: nueva
        });

    } catch (error) {
        responderError(res, error, 'Error al crear la asignatura');
    }

};

const actualizarAsignatura = async (req, res) => {

    try {

        const actualizada = await clasesService.actualizar(req.params.id, req.body);

        res.status(200).json({
            success: true,
            message: 'Asignatura actualizada correctamente',
            data: actualizada
        });

    } catch (error) {
        responderError(res, error, 'Error al actualizar la asignatura');
    }

};

const cambiarEstadoAsignatura = async (req, res) => {

    try {

        const asignatura = await clasesService.cambiarEstado(req.params.id, req.body.estado);

        res.status(200).json({
            success: true,
            message: 'Estado de la asignatura actualizado correctamente',
            data: asignatura
        });

    } catch (error) {
        responderError(res, error, 'Error al cambiar el estado de la asignatura');
    }

};

module.exports = {
    obtenerAsignaturas,
    obtenerAsignaturasAdmin,
    crearAsignatura,
    actualizarAsignatura,
    cambiarEstadoAsignatura
};
