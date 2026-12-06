const Matricula = require('../models/Matricula');
const Movimientos = require('../models/Movimientos');
const ListaEspera = require('../models/ListaEspera');
const Secciones = require('../models/Secciones');
const Alumnos = require('../models/Alumnos');
const Periodos = require('../models/Periodo_academico');
const Reglas = require('./Reglas');
const { ErrorApp } = require('../utils/errores');
const { exigirId } = require('../utils/validaciones');

const generarCodigo = () =>
    `MAT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

const poblarDetalle = (consulta) => consulta
    .populate('periodo_id', 'codigo nombre max_creditos fecha_limite_retiro')
    .populate({
        path: 'clases.seccion_id',
        populate: [
            { path: 'clase_id', select: 'codigo nombre creditos' },
            { path: 'maestro_id', select: 'nombre apellido' }
        ]
    });

const obtenerDetalle = async (id) => poblarDetalle(Matricula.findById(id));

// Agrega secciones a la matrícula del estudiante validando todas las reglas.
// Lo usan la confirmación de matrícula y la promoción desde la lista de espera.
const agregarSecciones = async (alumno, idUsuario, ids, accion) => {

    const periodo = await Reglas.obtenerPeriodoAbierto();
    const nuevas = await Reglas.cargarSecciones(ids, periodo);

    let matricula = await Matricula.findOne({ alumno_id: alumno._id, periodo_id: periodo._id });
    const actuales = await Reglas.seccionesInscritas(matricula);

    const { creditosActuales, creditosNuevos } = await Reglas.validarReglas({ alumno, periodo, nuevas, actuales });

    // Cupo reservado de forma atómica; si algo falla después se devuelve
    await Reglas.reservarCupos(nuevas);

    try {
        if (!matricula) {
            matricula = new Matricula({
                codigo: generarCodigo(),
                alumno_id: alumno._id,
                periodo_id: periodo._id,
                fecha_matricula: new Date(),
                clases: []
            });
        }

        for (const seccion of nuevas) {
            // Si la había retirado antes, la sección se vuelve a inscribir
            const previa = matricula.clases.find((c) => String(c.seccion_id) === String(seccion._id));
            if (previa) {
                previa.estado = 'inscrita';
                previa.fecha_retiro = undefined;
            } else {
                matricula.clases.push({ seccion_id: seccion._id, estado: 'inscrita' });
            }
        }

        matricula.total_creditos = creditosActuales + creditosNuevos;
        matricula.estado = 'activa';
        await matricula.save();

    } catch (error) {
        await Reglas.liberarCupos(nuevas);
        throw error;
    }

    await Movimientos.insertMany(nuevas.map((seccion) => ({
        matricula_id: matricula._id,
        alumno_id: alumno._id,
        seccion_id: seccion._id,
        accion,
        realizado_por: idUsuario
    })));

    return matricula;
};

const confirmarMatricula = async (alumno, idUsuario, ids) => {

    const matricula = await agregarSecciones(alumno, idUsuario, ids, 'matricula');

    // Si estaba en espera de alguna de estas secciones, ya no hace falta
    await ListaEspera.updateMany(
        { alumno_id: alumno._id, seccion_id: { $in: ids }, estado: 'en_espera' },
        { estado: 'cancelada', motivo: 'El estudiante se matriculó en la sección' }
    );

    return obtenerDetalle(matricula._id);
};

const obtenerMatriculaPropia = async (alumno) => {

    const periodo = await Periodos.findOne({ estado: 'activo' });
    if (!periodo) {
        return { periodo: null, matricula: null };
    }

    const matricula = await Matricula.findOne({ alumno_id: alumno._id, periodo_id: periodo._id });

    return {
        periodo,
        matricula: matricula ? await obtenerDetalle(matricula._id) : null
    };
};

// Cuando se libera un cupo, entra el primer estudiante de la lista de espera que cumpla las reglas
const promoverListaEspera = async (idSeccion) => {
    try {
        await Reglas.obtenerPeriodoAbierto();
    } catch (error) {
        return; // fuera del período de matrícula no se promueve a nadie
    }

    while (true) {
        const siguiente = await ListaEspera.findOne({ seccion_id: idSeccion, estado: 'en_espera' })
            .sort({ createdAt: 1 });

        if (!siguiente) {
            return;
        }

        try {
            const alumno = await Alumnos.findById(siguiente.alumno_id);

            if (!alumno || alumno.estado !== 'activo') {
                siguiente.estado = 'cancelada';
                siguiente.motivo = 'El estudiante ya no está activo';
                await siguiente.save();
                continue;
            }

            await agregarSecciones(alumno, alumno.usuario_id, [String(idSeccion)], 'ingreso_desde_espera');

            siguiente.estado = 'promovida';
            await siguiente.save();
            return;

        } catch (error) {
            if (!(error instanceof ErrorApp)) {
                // El retiro ya se hizo: solo se registra el problema
                console.error('Error al promover desde la lista de espera', error);
                return;
            }
            if (error.codigo === 'SIN_CUPO') {
                return;
            }
            // No cumple las reglas (créditos, choque, etc.): sale de la lista y se prueba con el siguiente
            siguiente.estado = 'cancelada';
            siguiente.motivo = error.message;
            await siguiente.save();
        }
    }
};

const retirarSeccion = async (alumno, idUsuario, idMatricula, datos) => {

    exigirId(idMatricula, 'id de matrícula');
    exigirId(datos.seccion_id, 'seccion_id');

    const matricula = await Matricula.findById(idMatricula);
    // Un estudiante solo puede modificar su propia matrícula
    if (!matricula || String(matricula.alumno_id) !== String(alumno._id)) {
        throw new ErrorApp(404, 'Matrícula no encontrada');
    }

    const periodo = await Periodos.findById(matricula.periodo_id);
    if (!periodo || periodo.estado !== 'activo') {
        throw new ErrorApp(409, 'El período de esta matrícula ya no está activo');
    }
    if (new Date() > periodo.fecha_limite_retiro) {
        throw new ErrorApp(409, 'El plazo para retirar asignaturas ya venció');
    }

    const inscrita = matricula.clases.find(
        (c) => String(c.seccion_id) === String(datos.seccion_id) && c.estado === 'inscrita'
    );
    if (!inscrita) {
        throw new ErrorApp(404, 'No estás matriculado en esa sección');
    }

    inscrita.estado = 'retirada';
    inscrita.fecha_retiro = new Date();

    // Los créditos se recalculan con lo que sigue inscrito
    const vigentes = await Reglas.seccionesInscritas(matricula);
    matricula.total_creditos = vigentes.reduce((total, s) => total + s.clase_id.creditos, 0);
    await matricula.save();

    await Reglas.liberarCupos([{ _id: datos.seccion_id }]);

    await Movimientos.create({
        matricula_id: matricula._id,
        alumno_id: alumno._id,
        seccion_id: datos.seccion_id,
        accion: 'retiro',
        motivo: typeof datos.motivo === 'string' ? datos.motivo.trim() : undefined,
        realizado_por: idUsuario
    });

    await promoverListaEspera(datos.seccion_id);

    return obtenerDetalle(matricula._id);
};

// Datos del comprobante: reflejan siempre el estado actual de la matrícula
const obtenerComprobante = async (alumno, idMatricula) => {

    exigirId(idMatricula, 'id de matrícula');

    const matricula = await Matricula.findById(idMatricula)
        .populate({ path: 'alumno_id', populate: { path: 'carrera_id', select: 'codigo nombre' } })
        .populate('periodo_id', 'codigo nombre')
        .populate({
            path: 'clases.seccion_id',
            populate: [
                { path: 'clase_id', select: 'codigo nombre creditos' },
                { path: 'maestro_id', select: 'nombre apellido' }
            ]
        });

    if (!matricula || String(matricula.alumno_id._id) !== String(alumno._id)) {
        throw new ErrorApp(404, 'Matrícula no encontrada');
    }

    const fila = (clase) => {
        const s = clase.seccion_id;
        return {
            seccion_id: s._id,
            codigo: s.clase_id.codigo,
            nombre: s.clase_id.nombre,
            creditos: s.clase_id.creditos,
            seccion: s.numero_seccion,
            docente: s.maestro_id ? `${s.maestro_id.nombre} ${s.maestro_id.apellido}` : null,
            aula: s.aula,
            modalidad: s.modalidad,
            horarios: s.horarios,
            estado: clase.estado,
            fecha_retiro: clase.fecha_retiro || null
        };
    };

    const asignaturas = matricula.clases.filter((c) => c.estado === 'inscrita').map(fila);
    const retiradas = matricula.clases.filter((c) => c.estado === 'retirada').map(fila);

    return {
        codigo: matricula.codigo,
        estado: matricula.estado,
        fecha_matricula: matricula.fecha_matricula,
        generado_en: new Date(),
        estudiante: {
            cuenta: matricula.alumno_id.cuenta,
            nombre: `${matricula.alumno_id.nombre} ${matricula.alumno_id.apellido}`,
            carrera: matricula.alumno_id.carrera_id ? matricula.alumno_id.carrera_id.nombre : null
        },
        periodo: { codigo: matricula.periodo_id.codigo, nombre: matricula.periodo_id.nombre },
        asignaturas,
        retiradas,
        total_creditos: asignaturas.reduce((total, a) => total + a.creditos, 0)
    };
};

// Historial de movimientos del estudiante (matrículas, retiros, lista de espera)
const obtenerHistorial = async (alumno) => {

    return Movimientos.find({ alumno_id: alumno._id })
        .sort({ createdAt: -1 })
        .populate({
            path: 'seccion_id',
            select: 'numero_seccion clase_id',
            populate: { path: 'clase_id', select: 'codigo nombre' }
        });

};

// Listado para el administrador (por defecto, del período activo)
const listarMatriculasAdmin = async (query) => {

    let periodoId;
    if (query.periodo) {
        periodoId = exigirId(query.periodo, 'periodo');
    } else {
        const activo = await Periodos.findOne({ estado: 'activo' });
        if (!activo) {
            return [];
        }
        periodoId = activo._id;
    }

    return poblarDetalle(Matricula.find({ periodo_id: periodoId }))
        .populate('alumno_id', 'cuenta nombre apellido')
        .sort({ fecha_matricula: -1 });

};

module.exports = {
    confirmarMatricula,
    obtenerMatriculaPropia,
    retirarSeccion,
    obtenerComprobante,
    obtenerHistorial,
    listarMatriculasAdmin
};
