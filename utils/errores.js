// Error con código HTTP. Los servicios lo lanzan y los controladores lo traducen a la respuesta.
class ErrorApp extends Error {
    constructor(status, message, codigo) {
        super(message);
        this.status = status;
        this.codigo = codigo;
    }
}

// Respuesta de error unificada para todos los controladores
const responderError = (res, error, mensajePorDefecto) => {
    let status = error.status || 500;
    let message = error.status ? error.message : mensajePorDefecto;

    if (error.name === 'ValidationError') {
        status = 400;
        message = Object.values(error.errors).map((e) => e.message).join(', ');
    } else if (error.name === 'CastError') {
        status = 400;
        message = 'Dato con formato inválido';
    } else if (error.code === 11000) {
        status = 409;
        const campo = Object.keys(error.keyPattern || {})[0];
        message = `Ya existe un registro con ese valor${campo ? ` (${campo})` : ''}`;
    } else if (error.name === 'VersionError') {
        status = 409;
        message = 'El registro fue modificado al mismo tiempo, intenta de nuevo';
    }

    // Los errores del servidor se registran en consola, sin mostrar detalles al usuario
    if (status === 500) {
        console.error(mensajePorDefecto, error);
    }

    return res.status(status).json({
        success: false,
        message
    });
};

module.exports = { ErrorApp, responderError };
