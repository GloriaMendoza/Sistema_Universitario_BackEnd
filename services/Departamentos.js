const Departamentos = require('../models/Departamentos');

const obtenerDepartamentos = async () => {

    const departamentos = await Departamentos.find().sort({ nombre: 1 });

    return departamentos;

};

module.exports = {
    obtenerDepartamentos
};
