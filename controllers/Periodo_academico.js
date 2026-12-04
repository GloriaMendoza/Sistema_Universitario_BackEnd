const periodo_academico_Service = require('../services/Periodo_academico');
const { responderError } = require('../utils/errores');

const obtenerPeriodos = async (req, res) => {

    try {

        const periodos = await periodo_academico_Service.obtenerPeriodos();

        res.status(200).json({
            success: true,
            total: periodos.length,
            data: periodos
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener los periodos');
    }

};

const obtenerPeriodoActivo = async (req, res) => {

    try {

        const periodo = await periodo_academico_Service.obtenerPeriodoActivo();

        res.status(200).json({
            success: true,
            data: periodo
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener el periodo activo');
    }

};

const crearPeriodo = async (req, res) => {

    try {

        const nuevoPeriodo = await periodo_academico_Service.crearPeriodo(req.body);

        res.status(201).json({
            success: true,
            message: 'Periodo creado correctamente',
            data: nuevoPeriodo
        });

    } catch (error) {
        responderError(res, error, 'Error al crear el periodo');
    }

};

const actualizarPeriodo = async (req, res) => {

    try {

        const periodo = await periodo_academico_Service.actualizarPeriodo(req.params.id, req.body);

        res.status(200).json({
            success: true,
            message: 'Periodo actualizado correctamente',
            data: periodo
        });

    } catch (error) {
        responderError(res, error, 'Error al actualizar el periodo');
    }

};

const cambiarEstadoPeriodo = async (req, res) => {

    try {

        const periodo = await periodo_academico_Service.cambiarEstadoPeriodo(req.params.id, req.body.estado);

        res.status(200).json({
            success: true,
            message: 'Estado del periodo actualizado correctamente',
            data: periodo
        });

    } catch (error) {
        responderError(res, error, 'Error al cambiar el estado del periodo');
    }

};

module.exports = {
    obtenerPeriodos,
    obtenerPeriodoActivo,
    crearPeriodo,
    actualizarPeriodo,
    cambiarEstadoPeriodo
};
