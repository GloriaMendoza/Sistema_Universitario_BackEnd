const seccionesService = require('../services/Secciones');
const { responderError } = require('../utils/errores');

const obtenerSecciones = async (req, res) => {

    try {

        const secciones = await seccionesService.listarCatalogo(req.query);

        res.status(200).json({
            success: true,
            total: secciones.length,
            data: secciones
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener las secciones');
    }

};

const obtenerSeccionPorId = async (req, res) => {

    try {

        const seccion = await seccionesService.obtenerPorId(req.params.id);

        res.status(200).json({
            success: true,
            data: seccion
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener la sección');
    }

};

const obtenerSeccionesAdmin = async (req, res) => {

    try {

        const secciones = await seccionesService.listarAdmin(req.query);

        res.status(200).json({
            success: true,
            total: secciones.length,
            data: secciones
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener las secciones');
    }

};

const crearSeccion = async (req, res) => {

    try {

        const nueva = await seccionesService.crear(req.body);

        res.status(201).json({
            success: true,
            message: 'Sección creada correctamente',
            data: nueva
        });

    } catch (error) {
        responderError(res, error, 'Error al crear la sección');
    }

};

const actualizarSeccion = async (req, res) => {

    try {

        const actualizada = await seccionesService.actualizar(req.params.id, req.body);

        res.status(200).json({
            success: true,
            message: 'Sección actualizada correctamente',
            data: actualizada
        });

    } catch (error) {
        responderError(res, error, 'Error al actualizar la sección');
    }

};

const cambiarEstadoSeccion = async (req, res) => {

    try {

        const seccion = await seccionesService.cambiarEstado(req.params.id, req.body.estado);

        res.status(200).json({
            success: true,
            message: 'Estado de la sección actualizado correctamente',
            data: seccion
        });

    } catch (error) {
        responderError(res, error, 'Error al cambiar el estado de la sección');
    }

};

module.exports = {
    obtenerSecciones,
    obtenerSeccionPorId,
    obtenerSeccionesAdmin,
    crearSeccion,
    actualizarSeccion,
    cambiarEstadoSeccion
};
