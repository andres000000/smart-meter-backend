// backend/src/routes/admin.js

const express = require('express');
const User = require('../models/User');
const { verificarToken, esAdmin } = require('../middleware/auth');

const router = express.Router();

// Todas las rutas requieren ser administrador
router.use(verificarToken);
router.use(esAdmin);

// ==================== ESTADÍSTICAS DEL SISTEMA ====================
router.get('/stats', async (req, res) => {
  try {
    // Total de usuarios
    const totalUsuarios = await User.countDocuments();
    
    // Usuarios por rol
    const usuariosPorRol = await User.aggregate([
      {
        $group: {
          _id: '$rol',
          cantidad: { $sum: 1 }
        }
      }
    ]);

    // Usuarios activos
    const usuariosActivos = await User.countDocuments({ activo: true });

    // Top 3 usuarios más recientes
    const usuariosRecientes = await User.find()
      .select('nombre correo creadoEn')
      .sort({ creadoEn: -1 })
      .limit(3);

    // Estadísticas adicionales (simuladas - después conectar con Firebase)
    const stats = {
      totalUsuarios,
      usuariosActivos,
      usuariosPorRol,
      usuariosRecientes,
      consumoTotal: '1,234 kWh', // Desde Firebase
      ahorroMes: '$45,600',
      dispositivosActivos: 12,
      alertasGeneradas: 8
    };

    return res.json({
      success: true,
      stats
    });
  } catch (err) {
    console.error('Error obteniendo estadísticas:', err);
    return res.status(500).json({ msg: 'Error al obtener estadísticas' });
  }
});

// ==================== OBTENER TODOS LOS USUARIOS ====================
router.get('/usuarios', async (req, res) => {
  try {
    const usuarios = await User.find()
      .select('-password')
      .sort({ creadoEn: -1 });

    return res.json({
      success: true,
      usuarios
    });
  } catch (err) {
    console.error('Error obteniendo usuarios:', err);
    return res.status(500).json({ msg: 'Error al obtener usuarios' });
  }
});

// ==================== OBTENER USUARIO POR ID ====================
router.get('/usuarios/:id', async (req, res) => {
  try {
    const usuario = await User.findById(req.params.id).select('-password');
    
    if (!usuario) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }

    return res.json({
      success: true,
      usuario
    });
  } catch (err) {
    console.error('Error obteniendo usuario:', err);
    return res.status(500).json({ msg: 'Error al obtener usuario' });
  }
});

// ==================== ACTUALIZAR USUARIO ====================
router.put('/usuarios/:id', async (req, res) => {
  try {
    const { nombre, rol, activo } = req.body;

    const updateData = {};
    if (nombre) updateData.nombre = nombre;
    if (rol && ['usuario', 'administrador'].includes(rol)) updateData.rol = rol;
    if (typeof activo !== 'undefined') updateData.activo = activo;
    updateData.actualizadoEn = new Date();

    const usuario = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true }
    ).select('-password');

    if (!usuario) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }

    return res.json({
      success: true,
      msg: 'Usuario actualizado correctamente',
      usuario
    });
  } catch (err) {
    console.error('Error actualizando usuario:', err);
    return res.status(500).json({ msg: 'Error al actualizar usuario' });
  }
});

// ==================== ELIMINAR USUARIO ====================
router.delete('/usuarios/:id', async (req, res) => {
  try {
    // No permitir que el admin se elimine a sí mismo
    if (req.params.id === req.user.id) {
      return res.status(400).json({ msg: 'No puedes eliminar tu propia cuenta' });
    }

    const usuario = await User.findByIdAndDelete(req.params.id);

    if (!usuario) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }

    return res.json({
      success: true,
      msg: 'Usuario eliminado correctamente'
    });
  } catch (err) {
    console.error('Error eliminando usuario:', err);
    return res.status(500).json({ msg: 'Error al eliminar usuario' });
  }
});

// ==================== DESACTIVAR/ACTIVAR USUARIO ====================
router.patch('/usuarios/:id/toggle-status', async (req, res) => {
  try {
    const usuario = await User.findById(req.params.id);

    if (!usuario) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }

    usuario.activo = !usuario.activo;
    usuario.actualizadoEn = new Date();
    await usuario.save();

    return res.json({
      success: true,
      msg: `Usuario ${usuario.activo ? 'activado' : 'desactivado'} correctamente`,
      usuario: usuario.toPublic()
    });
  } catch (err) {
    console.error('Error cambiando estado:', err);
    return res.status(500).json({ msg: 'Error al cambiar estado del usuario' });
  }
});

// ==================== CONFIGURACIÓN DEL SISTEMA ====================
router.get('/config', async (req, res) => {
  try {
    // Aquí deberías tener un modelo Config en MongoDB
    // Por ahora devolvemos valores por defecto
    const config = {
      tarifaKwh: process.env.TARIFA_KWH || 500,
      umbralAlto: 3000,
      umbralCritico: 4000,
      intervaloActualizacion: 5,
      notificacionesEmail: true
    };

    return res.json({
      success: true,
      config
    });
  } catch (err) {
    console.error('Error obteniendo configuración:', err);
    return res.status(500).json({ msg: 'Error al obtener configuración' });
  }
});

router.post('/config', async (req, res) => {
  try {
    const { tarifaKwh, umbralAlto, umbralCritico, intervaloActualizacion, notificacionesEmail } = req.body;

    // Aquí guardarías en un modelo Config
    // Por ahora solo validamos y devolvemos
    const config = {
      tarifaKwh: tarifaKwh || 500,
      umbralAlto: umbralAlto || 3000,
      umbralCritico: umbralCritico || 4000,
      intervaloActualizacion: intervaloActualizacion || 5,
      notificacionesEmail: notificacionesEmail !== false
    };

    return res.json({
      success: true,
      msg: 'Configuración guardada correctamente',
      config
    });
  } catch (err) {
    console.error('Error guardando configuración:', err);
    return res.status(500).json({ msg: 'Error al guardar configuración' });
  }
});

// ==================== ALERTAS ====================
router.get('/alertas', async (req, res) => {
  try {
    // Aquí deberías tener un modelo Alert
    // Por ahora devolvemos ejemplos
    const alertas = [
      {
        id: 1,
        tipo: 'Consumo Alto',
        mensaje: 'Consumo superior a 3000W detectado',
        fecha: new Date().toISOString(),
        estado: 'activa',
        usuario: 'usuario@example.com'
      },
      {
        id: 2,
        tipo: 'Voltaje',
        mensaje: 'Voltaje fuera de rango normal',
        fecha: new Date(Date.now() - 3600000).toISOString(),
        estado: 'resuelta',
        usuario: 'usuario2@example.com'
      }
    ];

    return res.json({
      success: true,
      alertas
    });
  } catch (err) {
    console.error('Error obteniendo alertas:', err);
    return res.status(500).json({ msg: 'Error al obtener alertas' });
  }
});

// ==================== REPORTES ====================
router.post('/reportes', async (req, res) => {
  try {
    const { tipo, periodo, formato } = req.body;

    if (!tipo || !periodo || !formato) {
      return res.status(400).json({ msg: 'Faltan parámetros requeridos' });
    }

    // Aquí generarías el reporte real
    // Por ahora simulamos la respuesta
    const reporte = {
      tipo,
      periodo,
      formato,
      generadoEn: new Date().toISOString(),
      url: `/reportes/reporte_${tipo}_${periodo}_${Date.now()}.${formato}`
    };

    return res.json({
      success: true,
      msg: 'Reporte generado correctamente',
      reporte
    });
  } catch (err) {
    console.error('Error generando reporte:', err);
    return res.status(500).json({ msg: 'Error al generar reporte' });
  }
});

// ==================== AUDITORÍA / LOGS ====================
router.get('/logs', async (req, res) => {
  try {
    // Aquí deberías tener un modelo AuditLog
    // Por ahora devolvemos ejemplos
    const logs = [
      {
        id: 1,
        fecha: new Date().toISOString(),
        usuario: req.user.id,
        accion: 'Login',
        detalles: 'Acceso al panel admin',
        ip: req.ip || '192.168.1.100'
      },
      {
        id: 2,
        fecha: new Date(Date.now() - 180000).toISOString(),
        usuario: req.user.id,
        accion: 'Configuración',
        detalles: 'Modificó tarifa kWh',
        ip: req.ip || '192.168.1.100'
      },
      {
        id: 3,
        fecha: new Date(Date.now() - 900000).toISOString(),
        usuario: 'otro_usuario_id',
        accion: 'Registro',
        detalles: 'Nuevo usuario creado',
        ip: '192.168.1.105'
      }
    ];

    return res.json({
      success: true,
      logs
    });
  } catch (err) {
    console.error('Error obteniendo logs:', err);
    return res.status(500).json({ msg: 'Error al obtener logs' });
  }
});

// ==================== CREAR LOG DE AUDITORÍA ====================
async function crearLog(userId, accion, detalles, ip) {
  try {
    // Aquí guardarías en modelo AuditLog
    console.log('Log creado:', { userId, accion, detalles, ip });
  } catch (err) {
    console.error('Error creando log:', err);
  }
}

module.exports = router;