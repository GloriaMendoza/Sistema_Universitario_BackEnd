const centroService = require('../services/Centros');
const { responderError } = require('../utils/errores');

const obtenerCentros = async (req, res) => {

    try {

        const centros = await centroService.obtenerCentros();

        res.status(200).json({
            success: true,
            total: centros.length,
            data: centros
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener los centros');
    }

};

const crearCentro = async (req, res) => {

    try {

        const nuevoCentro = await centroService.crearCentro(req.body);

        res.status(201).json({
            success: true,
            message: 'Centro creado correctamente',
            data: nuevoCentro
        });

    } catch (error) {
        responderError(res, error, 'Error al crear el centro');
    }

};

module.exports = {
    obtenerCentros,
    crearCentro
};
