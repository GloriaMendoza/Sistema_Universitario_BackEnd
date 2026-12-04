const departamentoService = require('../services/Departamentos');
const { responderError } = require('../utils/errores');

const obtenerDepartamentos = async (req, res) => {

    try {

        const departamentos = await departamentoService.obtenerDepartamentos();

        res.status(200).json({
            success: true,
            total: departamentos.length,
            data: departamentos
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener los departamentos');
    }

};

module.exports = {
    obtenerDepartamentos
};
