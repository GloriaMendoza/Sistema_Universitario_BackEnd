const periodo_academico_Service = require('../services/Periodo_academico');

const obtenerPeriodos = async (req, res) => {

    try {

        const periodos = await periodo_academico_Service.obtenerPeriodos();

        res.status(200).json({
            success: true, 
            total: periodos.length,
            data: periodos
        });

    } catch (error) {

        res.status(500).json({
            success: false, 
            message: 'Error al obtener los periodos',
            error: error.message
        });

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

        res.status(500).json({
            success: false,
            message: 'Error al crear el periodo',
            error: error.message
        });

    }

};

module.exports = {
    obtenerPeriodos,
    crearPeriodo
};