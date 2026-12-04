const authService = require('../services/Auth');
const { responderError } = require('../utils/errores');

const iniciarSesion = async (req, res) => {

    try {

        const resultado = await authService.iniciarSesion(req.body);

        res.status(200).json({
            success: true,
            message: 'Sesión iniciada correctamente',
            data: resultado
        });

    } catch (error) {
        responderError(res, error, 'Error al iniciar sesión');
    }

};

const obtenerSesion = async (req, res) => {

    try {

        const resultado = await authService.obtenerSesion(req.usuario.id);

        res.status(200).json({
            success: true,
            data: resultado
        });

    } catch (error) {
        responderError(res, error, 'Error al consultar la sesión');
    }

};

const actualizarPerfil = async (req, res) => {

    try {

        const resultado = await authService.actualizarPerfil(req.usuario.id, req.body);

        res.status(200).json({
            success: true,
            message: 'Perfil actualizado correctamente',
            data: resultado
        });

    } catch (error) {
        responderError(res, error, 'Error al actualizar el perfil');
    }

};

module.exports = {
    iniciarSesion,
    obtenerSesion,
    actualizarPerfil
};
