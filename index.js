require('dotenv').config();

const express = require('express');

const conectarDB = require('./config/database');

const app = express();

// Middleware para interpretar JSON
app.use(express.json());

// Conectar MongoDB
conectarDB();

const centroRoutes = require('./routes/Centros');
const periodoRoutes = require('./routes/Periodo_academico');
const verificarApiKey = require('./middlewares/middleware');

app.use('/api', verificarApiKey);
app.use('/api/centros', centroRoutes);
app.use('/api/periodos', periodoRoutes);


// Iniciar servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en puerto ${PORT}`);
}); 