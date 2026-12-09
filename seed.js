require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Usuarios = require('./models/Usuarios');
const Administrador = require('./models/Administrador');
const Maestros = require('./models/Maestros');
const Alumnos = require('./models/Alumnos');
const Centros = require('./models/Centros');
const Departamentos = require('./models/Departamentos');
const Carreras = require('./models/Carreras');
const Clases = require('./models/Clases');
const PlanesEstudio = require('./models/Plan_estudios');
const Periodos = require('./models/Periodo_academico');
const Secciones = require('./models/Secciones');
const Matricula = require('./models/Matricula');
const HistorialAcademico = require('./models/Historial_academico');
const Movimientos = require('./models/Movimientos');
const ListaEspera = require('./models/ListaEspera');
const CargaAcademica = require('./models/Carga_academica');
const Solicitudes = require('./models/Solicitudes');
const planIngenieriaSistemas = require('./data/planIngenieriaSistemas');

const modelos = [
    Usuarios, Administrador, Maestros, Alumnos, Centros, Departamentos, Carreras, Clases,
    PlanesEstudio, Periodos, Secciones, Matricula, HistorialAcademico, Movimientos,
    ListaEspera, CargaAcademica, Solicitudes
];

const dias = (cantidad) => new Date(Date.now() + cantidad * 24 * 60 * 60 * 1000);

// Horario: mismos días y misma hora
const horario = (listaDias, inicio, fin) =>
    listaDias.map((dia) => ({ dia, hora_inicio: inicio, hora_fin: fin }));

async function seed() {

    if (!process.env.MONGO_URI) {
        console.error('Falta MONGO_URI en el archivo .env');
        process.exit(1);
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB conectado');

    // Se vacían las colecciones del proyecto y se crean los índices únicos
    for (const modelo of modelos) {
        await modelo.deleteMany({});
        await modelo.init();
    }
    console.log('Colecciones reiniciadas');

    // ---------------------------------------------------------------- Centro y departamentos
    const centro = await Centros.create({ codigo: 'CU', nombre: 'Ciudad Universitaria', ubicacion: 'Tegucigalpa' });

    const listaDepartamentos = await Departamentos.create([
        { codigo: 'DINF', nombre: 'Departamento de Informática', centro_id: centro._id },
        { codigo: 'DMAT', nombre: 'Departamento de Matemática y Física', centro_id: centro._id },
        { codigo: 'DFG', nombre: 'Departamento de Formación General', centro_id: centro._id },
        { codigo: 'DIA', nombre: 'Departamento de Ingeniería y Administración', centro_id: centro._id }
    ]);
    const departamentos = Object.fromEntries(listaDepartamentos.map((d) => [d.codigo, d]));

    const [carreraSistemas] = await Carreras.create([
        { codigo: 'ISC', nombre: 'Ingeniería en Sistemas Computacionales', departamento_id: departamentos.DINF._id }
    ]);

    // ---------------------------------------------------------------- Usuarios de prueba
    const hashAdmin = await bcrypt.hash('Admin123*', 10);
    const hashDocente = await bcrypt.hash('Docente123*', 10);
    const hashEstudiante = await bcrypt.hash('Estudiante123*', 10);

    const usuarioAdmin = await Usuarios.create({
        usuario: 'ADM001',
        correo: 'admin@universidad.test',
        password_hash: hashAdmin,
        rol: 'administrador'
    });
    await Administrador.create({
        numero_empleado: 'ADM001',
        nombre: 'Laura',
        apellido: 'Mendoza',
        cargo: 'Administradora académica',
        usuario_id: usuarioAdmin._id
    });

    const datosDocentes = [
        ['DOC001', 'Carlos Alberto', 'López', 'carlos.lopez@docentes.test'],
        ['DOC002', 'Mariana', 'Castro', 'mariana.castro@docentes.test'],
        ['DOC003', 'Roberto', 'Méndez', 'roberto.mendez@docentes.test']
    ];
    const usuariosDocentes = await Usuarios.create(datosDocentes.map(([usuario, , , correo]) => ({
        usuario, correo, password_hash: hashDocente, rol: 'maestro'
    })));
    const docentes = await Maestros.create(datosDocentes.map(([numero, nombre, apellido], i) => ({
        numero_empleado: numero,
        nombre,
        apellido,
        cargo: 'Docente',
        usuario_id: usuariosDocentes[i]._id
    })));

    // ---------------------------------------------------------------- Asignaturas del plan (con prerrequisitos)
    const clases = {};
    for (const [codigo, nombre, creditos, requisitos, , depto] of planIngenieriaSistemas) {
        clases[codigo] = await Clases.create({
            codigo,
            nombre,
            creditos,
            departamento_id: departamentos[depto]._id,
            requisitos: requisitos.map((c) => clases[c]._id)
        });
    }

    await PlanesEstudio.create({
        codigo: 'ISC-2026',
        nombre: 'Plan de Ingeniería en Sistemas Computacionales (revisión marzo 2026)',
        carrera_id: carreraSistemas._id,
        cantidad_clases: planIngenieriaSistemas.length,
        total_creditos_academicos: planIngenieriaSistemas.reduce((total, c) => total + c[2], 0),
        clases: planIngenieriaSistemas.map(([codigo, , , , periodo]) => ({
            clase_id: clases[codigo]._id,
            periodo_sugerido: periodo
        }))
    });

    // ---------------------------------------------------------------- Períodos
    // Períodos pasados (finalizados): sirven para el historial académico
    const calendarioPasado = [
        ['2024-I', '2024-01-22', '2024-05-10'], ['2024-II', '2024-05-20', '2024-08-30'], ['2024-III', '2024-09-09', '2024-12-20'],
        ['2025-I', '2025-01-20', '2025-05-09'], ['2025-II', '2025-05-19', '2025-08-29'], ['2025-III', '2025-09-08', '2025-12-19'],
        ['2026-I', '2026-01-19', '2026-05-08'], ['2026-II', '2026-05-18', '2026-08-28']
    ];

    const periodosPasados = {};
    for (const [codigo, inicio, fin] of calendarioPasado) {
        const fechaInicio = new Date(`${inicio}T00:00:00Z`);
        const dia = 24 * 60 * 60 * 1000;
        periodosPasados[codigo] = await Periodos.create({
            codigo,
            nombre: `Período ${codigo}`,
            fecha_inicio: fechaInicio,
            fecha_fin: new Date(`${fin}T00:00:00Z`),
            inicio_matricula: new Date(fechaInicio.getTime() - 14 * dia),
            fin_matricula: new Date(fechaInicio.getTime() + 7 * dia),
            fecha_limite_retiro: new Date(fechaInicio.getTime() + 45 * dia),
            max_creditos: 18,
            estado: 'finalizado'
        });
    }

    // Período activo: matrícula abierta y retiro permitido durante todo el período
    const periodoActivo = await Periodos.create({
        codigo: '2027-I',
        nombre: 'Primer período 2027',
        fecha_inicio: dias(10),
        fecha_fin: dias(120),
        inicio_matricula: dias(-5),
        fin_matricula: dias(30),
        fecha_limite_retiro: dias(60),
        max_creditos: 18,
        estado: 'activo'
    });

    // ---------------------------------------------------------------- Estudiantes e historial académico
    // Cada estudiante tiene un avance distinto. Formato del historial:
    //   [período, [asignaturas], { código: { nota, resultado } }]  (lo que no se indica: aprobada con nota calculada)
    const definicionAlumnos = [
        // Ana: hasta el segundo período del tercer año. Reprobó Cálculo II y la repitió.
        ['20241001', 'Ana', 'Martínez', 'ana.martinez@estudiante.test', [
            ['2024-I', ['ISC-101', 'EG-011', 'MM-110', 'SC-101', 'IN-101']],
            ['2024-II', ['ISC-102', 'FF-101', 'MM-111', 'IN-102']],
            ['2024-III', ['ISC-103', 'MM-201', 'MM-211', 'IN-103']],
            ['2025-I', ['MM-420', 'MM-202', 'FS-100', 'HH-101'], { 'MM-202': { nota: 52, resultado: 'reprobada' } }],
            ['2025-II', ['MM-202', 'ISC-204', 'ISC-211'], { 'MM-202': { nota: 71 } }],
            ['2025-III', ['MM-401', 'FS-200', 'ISC-312']],
            ['2026-I', ['AGE-102', 'IE-326', 'ISC-321', 'ISC-333']],
            ['2026-II', ['ISC-351', 'ISC-331', 'ISC-334', 'ISC-305']]
        ]],
        // Carlos: avance medio con una reprobada (Geometría) y un retiro (Historia de Honduras)
        ['20241002', 'Carlos', 'López', 'carlos.lopez@estudiante.test', [
            ['2024-I', ['ISC-101', 'EG-011', 'MM-110', 'SC-101', 'IN-101']],
            ['2024-II', ['ISC-102', 'FF-101', 'MM-111', 'IN-102'], { 'MM-111': { nota: 48, resultado: 'reprobada' } }],
            ['2024-III', ['MM-201', 'IN-103']],
            ['2025-I', ['MM-111', 'HH-101', 'MM-420'], { 'MM-111': { nota: 66 }, 'HH-101': { nota: 0, resultado: 'retirada' } }],
            ['2025-II', ['MM-211', 'HH-101'], { 'HH-101': { nota: 80 } }]
        ]],
        // Sofía: casi nueva, solo el primer año en curso de avance
        ['20241003', 'Sofía', 'Hernández', 'sofia.hernandez@estudiante.test', [
            ['2024-I', ['ISC-101', 'EG-011', 'MM-110', 'SC-101', 'IN-101']],
            ['2024-II', ['ISC-102', 'FF-101', 'MM-111', 'IN-102']]
        ]]
    ];

    // Nota aprobatoria estable (entre 66 y 93) calculada con el código de la asignatura
    const notaDe = (codigo) => 66 + ([...codigo].reduce((total, c) => total + c.charCodeAt(0), 0) % 28);

    const alumnos = [];
    for (const [cuenta, nombre, apellido, correo, periodos] of definicionAlumnos) {
        const usuario = await Usuarios.create({
            usuario: cuenta, correo, password_hash: hashEstudiante, rol: 'estudiante'
        });
        const alumno = await Alumnos.create({
            cuenta,
            nombre,
            apellido,
            centro_id: centro._id,
            carrera_id: carreraSistemas._id,
            usuario_id: usuario._id
        });
        alumnos.push(alumno);

        const intentos = {};
        for (const [codigoPeriodo, codigos, cambios = {}] of periodos) {
            for (const codigo of codigos) {
                intentos[codigo] = (intentos[codigo] || 0) + 1;
                const cambio = cambios[codigo] || {};

                await HistorialAcademico.create({
                    alumno_id: alumno._id,
                    clase_id: clases[codigo]._id,
                    periodo_id: periodosPasados[codigoPeriodo]._id,
                    nota_final: cambio.nota !== undefined ? cambio.nota : notaDe(codigo),
                    resultado: cambio.resultado || 'aprobada',
                    intentos: intentos[codigo]
                });
            }
        }
    }
    const [ana, carlos, sofia] = alumnos;

    // ---------------------------------------------------------------- Secciones del período activo
    // Solo una parte del plan: lo que siguen cursando los estudiantes de prueba.
    // [asignatura, sección, docente, horario, aula, cupo máximo, modalidad]
    const definicionSecciones = [
        // Cupo de 1, ya ocupado por Sofía: sirve para probar sección llena y lista de espera (Carlos puede intentarlo)
        ['ISC-103', '1800', 2, horario(['martes', 'jueves'], '18:00', '20:00'), 'Aula 308', 1, 'presencial'],
        ['ISC-103', '0700', 0, horario(['lunes', 'miercoles'], '07:00', '09:00'), 'Laboratorio 1', 30, 'presencial'],
        ['MM-201', '0900', 1, horario(['lunes', 'miercoles', 'viernes'], '09:00', '10:00'), 'Aula 105', 40, 'presencial'],
        ['MM-211', '1100', 1, horario(['martes', 'jueves'], '11:00', '13:00'), 'Aula 106', 35, 'presencial'],
        ['MM-202', '0800', 2, horario(['martes', 'jueves'], '08:00', '10:00'), 'Aula 107', 35, 'presencial'],
        ['FS-100', '1400', 0, horario(['martes', 'jueves'], '14:00', '16:00'), 'Laboratorio de Física', 35, 'presencial'],
        ['IN-103', '1000', 1, horario(['lunes', 'miercoles'], '10:00', '12:00'), 'Aula 201', 30, 'virtual'],
        ['HH-101', '1600', 2, horario(['lunes', 'miercoles'], '16:00', '18:00'), 'Aula 110', 40, 'semipresencial'],
        ['MM-420', '1300', 0, horario(['lunes', 'miercoles'], '13:00', '15:00'), 'Aula 108', 35, 'presencial'],
        ['ISC-341', '0800', 1, horario(['lunes', 'miercoles'], '08:00', '10:00'), 'Aula 303', 30, 'presencial'],
        // Choca con ISC-341-0800 (lunes y miércoles 09:00-10:00): sirve para probar el choque de horario
        ['ISC-313', '0900', 2, horario(['lunes', 'miercoles'], '09:00', '11:00'), 'Aula 305', 30, 'presencial'],
        // Empieza justo cuando termina ISC-341-0800: NO es choque con esa sección
        ['ISC-332', '1000', 0, horario(['lunes', 'miercoles'], '10:00', '12:00'), 'Aula 304', 30, 'presencial'],
        ['ISC-336', '1400', 1, horario(['martes', 'jueves'], '14:00', '16:00'), 'Laboratorio Digital', 30, 'presencial'],
        ['ISC-407', '1100', 2, horario(['martes', 'jueves'], '11:00', '13:00'), 'Aula 309', 30, 'presencial'],
        ['ISC-422', '1500', 0, horario(['lunes', 'miercoles'], '15:00', '17:00'), 'Aula 310', 30, 'presencial']
    ];

    const secciones = {};
    for (const [codigo, numero, indiceDocente, horarios, aula, cupo, modalidad] of definicionSecciones) {
        secciones[`${codigo}-${numero}`] = await Secciones.create({
            clase_id: clases[codigo]._id,
            periodo_id: periodoActivo._id,
            numero_seccion: numero,
            maestro_id: docentes[indiceDocente]._id,
            horarios,
            aula,
            modalidad,
            cantidad_alumnos_minima: 0,
            cantidad_alumnos_maxima: cupo,
            matriculados: cupo === 1 ? 1 : 0
        });
    }

    // ---------------------------------------------------------------- Matrícula de ejemplo (Sofía, sección llena)
    const seccionLlena = secciones['ISC-103-1800'];
    const matriculaSofia = await Matricula.create({
        codigo: 'MAT-2027-000001',
        alumno_id: sofia._id,
        periodo_id: periodoActivo._id,
        clases: [{ seccion_id: seccionLlena._id, estado: 'inscrita' }],
        total_creditos: clases['ISC-103'].creditos
    });
    await Movimientos.create({
        matricula_id: matriculaSofia._id,
        alumno_id: sofia._id,
        seccion_id: seccionLlena._id,
        accion: 'matricula',
        realizado_por: sofia.usuario_id
    });

    console.log('\nDatos de prueba creados.\n');
    console.log(`Plan cargado: ${planIngenieriaSistemas.length} asignaturas.`);
    console.log('CREDENCIALES (identificador / contraseña):');
    console.log('  Administrador : ADM001   / Admin123*');
    console.log('  Estudiante    : 20241001 / Estudiante123*   (Ana: avanzada, hasta ISC-305; varias asignaturas disponibles; prueba el máximo de créditos y el choque ISC-341 / ISC-313)');
    console.log('  Estudiante    : 20241002 / Estudiante123*   (Carlos: avance medio; puede intentar ISC-103-1800, que está llena -> lista de espera)');
    console.log('  Estudiante    : 20241003 / Estudiante123*   (Sofía: solo primer año; ya ocupa el único cupo de ISC-103-1800)');
    console.log('  Docentes      : DOC001, DOC002, DOC003 / Docente123*');

    await mongoose.disconnect();
}

seed().catch(async (error) => {
    console.error('Error al ejecutar el seed:', error);
    await mongoose.disconnect();
    process.exit(1);
});
