const Periodos = require('../models/Periodo_academico');

const obtenerPeriodos = async () => {

    const periodos = await Periodos.find();

    return periodos;

};

const crearPeriodo = async (datosPeriodo) => {

    const nuevoPeriodo = await Periodos.create(datosPeriodo);

    return nuevoPeriodo;

};

module.exports = {
    obtenerPeriodos,
    crearPeriodo
};