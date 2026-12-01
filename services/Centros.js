const Centros = require('../models/Centros');

const obtenerCentros = async () => {

    const centros = await Centros.find();

    return centros;

};
const obtenerCentroPorId = async (id) => {

    const centro = await Centros.findById(id);

    return centro;

};
const crearCentro = async (datosCentro) => {

    const nuevoCentro = await Centros.create(datosCentro);

    return nuevoCentro;

};

module.exports = {
    obtenerCentros,
    crearCentro
};