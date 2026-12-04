const carreraService = require('../services/Carreras');
const { responderError } = require('../utils/errores');

const obtenerCarreras = async (req, res) => {

    try {

        const carreras = await carreraService.obtenerCarreras();

        res.status(200).json({
            success: true,
            total: carreras.length,
            data: carreras
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener las carreras');
    }

};

const crearCarrera = async (req, res) => {

    try {

        const nuevaCarrera = await carreraService.crearCarrera(req.body);

        res.status(201).json({
            success: true,
            message: 'Carrera creada correctamente',
            data: nuevaCarrera
        });

    } catch (error) {
        responderError(res, error, 'Error al crear la carrera');
    }

};

module.exports = {
    obtenerCarreras,
    crearCarrera
};
