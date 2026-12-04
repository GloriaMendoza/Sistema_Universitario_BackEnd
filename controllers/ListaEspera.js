const listaEsperaService = require('../services/ListaEspera');
const { responderError } = require('../utils/errores');

const unirse = async (req, res) => {

    try {

        const resultado = await listaEsperaService.unirse(req.alumno, req.usuario.id, req.body.seccion_id);

        res.status(201).json({
            success: true,
            message: `Quedaste en la lista de espera en la posición ${resultado.posicion}`,
            data: resultado
        });

    } catch (error) {
        responderError(res, error, 'Error al unirse a la lista de espera');
    }

};

const obtenerMisEsperas = async (req, res) => {

    try {

        const registros = await listaEsperaService.listarPropias(req.alumno);

        res.status(200).json({
            success: true,
            total: registros.length,
            data: registros
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener la lista de espera');
    }

};

const cancelar = async (req, res) => {

    try {

        const registro = await listaEsperaService.cancelar(req.alumno, req.usuario.id, req.params.id);

        res.status(200).json({
            success: true,
            message: 'Saliste de la lista de espera',
            data: registro
        });

    } catch (error) {
        responderError(res, error, 'Error al salir de la lista de espera');
    }

};

module.exports = {
    unirse,
    obtenerMisEsperas,
    cancelar
};
