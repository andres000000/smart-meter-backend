// backend/server.js

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./src/config/db');

// Conectar a BD
connectDB(process.env.MONGO_URI);

// Importar rutas
const authRoutes = require('./src/routes/auth');
const measurementRoutes = require('./src/routes/measurements');
const analysisRoutes = require('./src/routes/analysis');
const adminRoutes = require('./src/routes/admin');

// Importar middleware
const { verificarToken, esAdmin } = require('./src/middleware/auth');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Servir archivos estáticos del frontend
app.use(express.static('frontend/public'));

// ========== RUTAS PÚBLICAS ==========
app.get('/ping', (req, res) => res.json({ msg: "pong ✅ El servidor está funcionando" }));

app.use('/api/auth', authRoutes);

// ========== RUTAS PROTEGIDAS ==========

// Dashboard de usuario (requiere autenticación)
app.get('/api/dashboard/usuario', verificarToken, (req, res) => {
  res.json({
    success: true,
    msg: "Bienvenido al dashboard de usuario",
    user: req.user
  });
});

// Dashboard de admin (requiere ser administrador)
app.get('/api/dashboard/admin', verificarToken, esAdmin, (req, res) => {
  res.json({
    success: true,
    msg: "Bienvenido al panel de administrador",
    admin: req.user
  });
});

// Mediciones (protegidas)
app.use('/api/measurements', verificarToken, measurementRoutes);

// Análisis (protegidas)
app.use('/api/analysis', verificarToken, analysisRoutes);

// ========== RUTAS DE ERROR ==========
app.get('/', (req, res) => res.send('API funcionando correctamente 🚀'));

// Ruta 404
app.use((req, res) => {
  res.status(404).json({ msg: "Ruta no encontrada" });
});

// Manejador de errores global
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({ msg: "Error en el servidor", error: err.message });
});

// ========== INICIAR SERVIDOR ==========
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`\n⚡ Servidor corriendo en puerto ${PORT}`);
  console.log(`📡 Ambiente: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌍 URL: http://localhost:${PORT}\n`);
});