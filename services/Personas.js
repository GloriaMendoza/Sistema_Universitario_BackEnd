const bcrypt = require('bcryptjs');
const Alumnos = require('../models/Alumnos');
const Maestros = require('../models/Maestros');
const Usuarios = require('../models/Usuarios');
const { ErrorApp } = require('../utils/errores');
const { texto, escaparRegex, exigirId } = require('../utils/validaciones');

// Listado de estudiantes para el administrador (búsqueda por cuenta, nombre o apellido)
const listarAlumnos = async (query) => {

    const filtro = {};
    const busqueda = texto(query.buscar);
    if (busqueda) {
        const regex = new RegExp(escaparRegex(busqueda), 'i');
        filtro.$or = [{ cuenta: regex }, { nombre: regex }, { apellido: regex }];
    }

    return Alumnos.find(filtro)
        .populate('carrera_id', 'codigo nombre')
        .populate('centro_id', 'codigo nombre')
        .sort({ cuenta: 1 });

};

// Docentes disponibles para asignar a una sección
const listarMaestros = async () => {

    return Maestros.find({ estado: 'activo' }).sort({ apellido: 1, nombre: 1 });

};

// Activar o desactivar un estudiante (no se borra): también bloquea su inicio de sesión
const cambiarEstadoAlumno = async (id, estado) => {

    exigirId(id);

    if (!['activo', 'inactivo'].includes(estado)) {
        throw new ErrorApp(400, 'Estado inválido. Valores permitidos: activo, inactivo');
    }

    const alumno = await Alumnos.findById(id);
    if (!alumno) {
        throw new ErrorApp(404, 'Estudiante no encontrado');
    }

    alumno.estado = estado;
    await alumno.save();
    await Usuarios.updateOne({ _id: alumno.usuario_id }, { estado });

    return alumno;

};

// El administrador define una nueva contraseña cuando el estudiante la olvida
const restablecerPassword = async (id, password) => {

    exigirId(id);

    if (typeof password !== 'string' || password.length < 6) {
        throw new ErrorApp(400, 'La contraseña debe tener al menos 6 caracteres');
    }

    const alumno = await Alumnos.findById(id);
    if (!alumno) {
        throw new ErrorApp(404, 'Estudiante no encontrado');
    }

    await Usuarios.updateOne(
        { _id: alumno.usuario_id },
        { password_hash: await bcrypt.hash(password, 10) }
    );

};

module.exports = {
    listarAlumnos,
    listarMaestros,
    cambiarEstadoAlumno,
    restablecerPassword
};
