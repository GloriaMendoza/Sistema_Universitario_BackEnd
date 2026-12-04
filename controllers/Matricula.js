const matriculaService = require('../services/Matricula');
const { responderError } = require('../utils/errores');

// req.alumno lo deja el middleware cargarAlumno: el estudiante solo accede a lo suyo
const obtenerMiMatricula = async (req, res) => {

    try {

        const resultado = await matriculaService.obtenerMatriculaPropia(req.alumno);

        res.status(200).json({
            success: true,
            data: resultado
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener la matrícula');
    }

};

const confirmarMatricula = async (req, res) => {

    try {

        const matricula = await matriculaService.confirmarMatricula(req.alumno, req.usuario.id, req.body.secciones);

        res.status(201).json({
            success: true,
            message: 'Matrícula confirmada correctamente',
            data: matricula
        });

    } catch (error) {
        responderError(res, error, 'Error al confirmar la matrícula');
    }

};

const retirarSeccion = async (req, res) => {

    try {

        const matricula = await matriculaService.retirarSeccion(req.alumno, req.usuario.id, req.params.id, req.body);

        res.status(200).json({
            success: true,
            message: 'Asignatura retirada correctamente',
            data: matricula
        });

    } catch (error) {
        responderError(res, error, 'Error al retirar la asignatura');
    }

};

const obtenerComprobante = async (req, res) => {

    try {

        const comprobante = await matriculaService.obtenerComprobante(req.alumno, req.params.id);

        res.status(200).json({
            success: true,
            data: comprobante
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener el comprobante');
    }

};

const obtenerHistorial = async (req, res) => {

    try {

        const movimientos = await matriculaService.obtenerHistorial(req.alumno);

        res.status(200).json({
            success: true,
            total: movimientos.length,
            data: movimientos
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener el historial');
    }

};

const listarMatriculasAdmin = async (req, res) => {

    try {

        const matriculas = await matriculaService.listarMatriculasAdmin(req.query);

        res.status(200).json({
            success: true,
            total: matriculas.length,
            data: matriculas
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener las matrículas');
    }

};

module.exports = {
    obtenerMiMatricula,
    confirmarMatricula,
    retirarSeccion,
    obtenerComprobante,
    obtenerHistorial,
    listarMatriculasAdmin
};
