const centroService = require('../services/Centros');

const obtenerCentros = async (req, res) => {

    try {
 
        const centros = await centroService.obtenerCentros();

        res.status(200).json({
            success: true,
            total: centros.length,
            data: centros
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: 'Error al obtener los centros',
            error: error.message
        });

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

        res.status(500).json({
            success: false,
            message: 'Error al crear el centro',
            error: error.message
        });

    }

};

module.exports = {
    obtenerCentros,
    crearCentro
};