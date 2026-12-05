const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuarios = require('../models/Usuarios');
const Alumnos = require('../models/Alumnos');
const Administrador = require('../models/Administrador');
const Maestros = require('../models/Maestros');
const Carreras = require('../models/Carreras');
const Centros = require('../models/Centros');
const PlanesEstudio = require('../models/Plan_estudios');
const { ErrorApp } = require('../utils/errores');
const { texto, exigirId, aFecha } = require('../utils/validaciones');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Datos del usuario que se pueden enviar al frontend (nunca el hash)
const datosUsuario = (usuario) => ({
    id: usuario._id,
    usuario: usuario.usuario,
    correo: usuario.correo,
    rol: usuario.rol,
    estado: usuario.estado
});

const obtenerPerfil = async (usuario) => {
    if (usuario.rol === 'estudiante') {
        return Alumnos.findOne({ usuario_id: usuario._id })
            .populate('carrera_id', 'codigo nombre')
            .populate('centro_id', 'codigo nombre');
    }
    if (usuario.rol === 'administrador') {
        return Administrador.findOne({ usuario_id: usuario._id });
    }
    return Maestros.findOne({ usuario_id: usuario._id });
};

// Lo ejecuta el administrador: los estudiantes no se registran solos.
// La contraseña inicial la define el administrador.
const crearEstudiante = async (datos) => {
    const nombre = texto(datos.nombre);
    const apellido = texto(datos.apellido);
    const correo = texto(datos.correo).toLowerCase();
    const cuenta = texto(datos.cuenta);
    const password = typeof datos.password === 'string' ? datos.password : '';

    if (!nombre || !apellido || !correo || !cuenta || !password || !datos.carrera_id || !datos.centro_id) {
        throw new ErrorApp(400, 'Faltan campos obligatorios: nombre, apellido, correo, cuenta, carrera_id, centro_id y password');
    }
    if (!EMAIL.test(correo)) {
        throw new ErrorApp(400, 'El correo no tiene un formato válido');
    }
    if (password.length < 6) {
        throw new ErrorApp(400, 'La contraseña debe tener al menos 6 caracteres');
    }

    exigirId(datos.carrera_id, 'carrera_id');
    exigirId(datos.centro_id, 'centro_id');

    const carrera = await Carreras.findById(datos.carrera_id);
    if (!carrera) {
        throw new ErrorApp(400, 'La carrera no existe');
    }
    if (!(await Centros.exists({ _id: datos.centro_id }))) {
        throw new ErrorApp(400, 'El centro no existe');
    }

    const fechaNacimiento = datos.fecha_nacimiento ? aFecha(datos.fecha_nacimiento, 'fecha_nacimiento') : undefined;

    // El número de cuenta se guarda como "usuario" en la colección Usuarios
    const duplicado = await Usuarios.findOne({ $or: [{ correo }, { usuario: cuenta }] });
    if (duplicado) {
        throw new ErrorApp(409, duplicado.correo === correo
            ? 'El correo ya está registrado'
            : 'El número de cuenta ya está registrado');
    }

    const plan = await PlanesEstudio.findOne({ carrera_id: carrera._id });

    const usuario = await Usuarios.create({
        usuario: cuenta,
        correo,
        password_hash: await bcrypt.hash(password, 10),
        rol: 'estudiante'
    });

    try {
        const alumno = await Alumnos.create({
            cuenta,
            nombre,
            apellido,
            identidad: texto(datos.identidad) || undefined,
            telefono: texto(datos.telefono) || undefined,
            direccion: texto(datos.direccion) || undefined,
            genero: texto(datos.genero) || undefined,
            fecha_nacimiento: fechaNacimiento,
            centro_id: datos.centro_id,
            carrera_id: datos.carrera_id,
            plan_estudio_id: plan ? plan._id : undefined,
            usuario_id: usuario._id
        });

        return { usuario: datosUsuario(usuario), perfil: alumno };

    } catch (error) {
        // Si falla la creación del alumno no dejamos un usuario huérfano
        await Usuarios.deleteOne({ _id: usuario._id });
        throw error;
    }
};

const iniciarSesion = async (datos) => {
    const identificador = texto(datos.identificador);
    const password = typeof datos.password === 'string' ? datos.password : '';

    if (!identificador || !password) {
        throw new ErrorApp(400, 'Ingresa tu identificador y tu contraseña');
    }

    const usuario = await Usuarios.findOne({
        $or: [{ usuario: identificador }, { correo: identificador.toLowerCase() }]
    }).select('+password_hash');

    const valido = usuario && await bcrypt.compare(password, usuario.password_hash);
    if (!valido) {
        throw new ErrorApp(401, 'Credenciales incorrectas');
    }
    if (usuario.estado !== 'activo') {
        throw new ErrorApp(403, 'El usuario está inactivo');
    }

    // El frontend puede indicar el rol elegido en la pantalla ("admin" o "estudiante")
    if (datos.rol) {
        const rolPedido = datos.rol === 'admin' ? 'administrador' : datos.rol;
        if (rolPedido !== usuario.rol) {
            throw new ErrorApp(401, 'Credenciales incorrectas para el rol seleccionado');
        }
    }

    const token = jwt.sign(
        { id: usuario._id, rol: usuario.rol },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES || '8h' }
    );

    return { token, usuario: datosUsuario(usuario), perfil: await obtenerPerfil(usuario) };
};

const obtenerSesion = async (idUsuario) => {
    const usuario = await Usuarios.findById(idUsuario);
    if (!usuario) {
        throw new ErrorApp(404, 'Usuario no encontrado');
    }
    return { usuario: datosUsuario(usuario), perfil: await obtenerPerfil(usuario) };
};

// El estudiante solo puede cambiar los campos permitidos de su perfil
const actualizarPerfil = async (idUsuario, datos) => {
    const alumno = await Alumnos.findOne({ usuario_id: idUsuario });
    if (!alumno) {
        throw new ErrorApp(404, 'Perfil de estudiante no encontrado');
    }

    if (datos.telefono !== undefined) {
        alumno.telefono = texto(datos.telefono) || undefined;
    }
    if (datos.direccion !== undefined) {
        alumno.direccion = texto(datos.direccion) || undefined;
    }
    await alumno.save();

    return obtenerSesion(idUsuario);
};

module.exports = {
    crearEstudiante,
    iniciarSesion,
    obtenerSesion,
    actualizarPerfil
};
