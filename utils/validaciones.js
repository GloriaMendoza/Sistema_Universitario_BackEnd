const { ErrorApp } = require('./errores');

const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

// Devuelve el texto sin espacios sobrantes, o '' si no es un string
const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

const idValido = (valor) => typeof valor === 'string' && /^[a-f\d]{24}$/i.test(valor);

const exigirId = (valor, nombre = 'id') => {
    if (!idValido(valor)) {
        throw new ErrorApp(400, `${nombre} inválido`);
    }
    return valor;
};

// Evita que el texto de una búsqueda se interprete como expresión regular
const escaparRegex = (valor) => valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const aFecha = (valor, nombre = 'fecha') => {
    const fecha = new Date(valor);
    if (!valor || Number.isNaN(fecha.getTime())) {
        throw new ErrorApp(400, `${nombre} no es una fecha válida`);
    }
    return fecha;
};

const aMinutos = (hora) => {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
};

// Valida y normaliza el arreglo de horarios de una sección
const validarHorarios = (horarios) => {
    if (!Array.isArray(horarios) || horarios.length === 0) {
        throw new ErrorApp(400, 'La sección necesita al menos un horario');
    }

    return horarios.map((h) => {
        const dia = texto(h && h.dia)
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '');
        const hora_inicio = texto(h && h.hora_inicio);
        const hora_fin = texto(h && h.hora_fin);

        if (!DIAS.includes(dia)) {
            throw new ErrorApp(400, `Día inválido: ${dia || '(vacío)'}`);
        }
        if (!HORA.test(hora_inicio) || !HORA.test(hora_fin)) {
            throw new ErrorApp(400, 'Las horas deben tener formato HH:MM (24 horas)');
        }
        if (aMinutos(hora_inicio) >= aMinutos(hora_fin)) {
            throw new ErrorApp(400, 'La hora de inicio debe ser menor que la hora de fin');
        }

        return { dia, hora_inicio, hora_fin };
    });
};

// Dos secciones chocan si comparten día y sus rangos de hora se traslapan
// (terminar a las 10:00 y empezar a las 10:00 NO es choque)
const choqueDeHorario = (horariosA, horariosB) =>
    horariosA.some((a) =>
        horariosB.some((b) =>
            a.dia === b.dia &&
            aMinutos(a.hora_inicio) < aMinutos(b.hora_fin) &&
            aMinutos(b.hora_inicio) < aMinutos(a.hora_fin)
        )
    );

module.exports = {
    texto,
    idValido,
    exigirId,
    escaparRegex,
    aFecha,
    validarHorarios,
    choqueDeHorario
};
