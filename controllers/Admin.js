const authService = require('../services/Auth');
const personasService = require('../services/Personas');
const reportesService = require('../services/Reportes');
const { responderError } = require('../utils/errores');

const listarAlumnos = async (req, res) => {

    try {

        const alumnos = await personasService.listarAlumnos(req.query);

        res.status(200).json({
            success: true,
            total: alumnos.length,
            data: alumnos
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener los estudiantes');
    }

};

const crearEstudiante = async (req, res) => {

    try {

        const resultado = await authService.crearEstudiante(req.body);

        res.status(201).json({
            success: true,
            message: 'Estudiante creado correctamente',
            data: resultado
        });

    } catch (error) {
        responderError(res, error, 'Error al crear el estudiante');
    }

};

const cambiarEstadoEstudiante = async (req, res) => {

    try {

        const alumno = await personasService.cambiarEstadoAlumno(req.params.id, req.body.estado);

        res.status(200).json({
            success: true,
            message: 'Estado del estudiante actualizado correctamente',
            data: alumno
        });

    } catch (error) {
        responderError(res, error, 'Error al cambiar el estado del estudiante');
    }

};

const restablecerPassword = async (req, res) => {

    try {

        await personasService.restablecerPassword(req.params.id, req.body.password);

        res.status(200).json({
            success: true,
            message: 'Contraseña restablecida correctamente'
        });

    } catch (error) {
        responderError(res, error, 'Error al restablecer la contraseña');
    }

};

const listarMaestros = async (req, res) => {

    try {

        const maestros = await personasService.listarMaestros();

        res.status(200).json({
            success: true,
            total: maestros.length,
            data: maestros
        });

    } catch (error) {
        responderError(res, error, 'Error al obtener los docentes');
    }

};

const reporteSecciones = async (req, res) => {

    try {

        const reporte = await reportesService.ocupacionSecciones(req.query.periodo);

        res.status(200).json({
            success: true,
            total: reporte.secciones.length,
            data: reporte
        });

    } catch (error) {
        responderError(res, error, 'Error al generar el reporte de secciones');
    }

};

const reporteResumen = async (req, res) => {

    try {

        const resumen = await reportesService.resumen(req.query.periodo);

        res.status(200).json({
            success: true,
            data: resumen
        });

    } catch (error) {
        responderError(res, error, 'Error al generar el resumen');
    }

};

module.exports = {
    listarAlumnos,
    crearEstudiante,
    cambiarEstadoEstudiante,
    restablecerPassword,
    listarMaestros,
    reporteSecciones,
    reporteResumen
};
