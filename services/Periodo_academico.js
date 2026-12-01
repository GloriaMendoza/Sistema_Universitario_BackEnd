const Centros = require('../models/Periodo_academico');

const obtenerPeriodos = async () => {

    const periodos = await Periodo_academico.find();

    return periodos;

};

const crearPeriodo = async (datosPeriodo_academico) => {

    const nuevoPeriodo = await Periodo_academico.create(datosPeriodo_academico);

    return nuevoPeriodo;

};

module.exports = {
    obtenerPeriodos,
    crearPeriodo
};