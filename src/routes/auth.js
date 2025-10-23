// backend/src/routes/auth.js

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { enviarCorreo } = require('../utils/email');
const { verificarToken, esAdmin } = require('../middleware/auth');

const router = express.Router();

// VALIDADORES
const validarCorreo = (correo) => /^[^@]+@[^@]+\.[a-zA-Z]{2,}$/.test(correo);
const validarPassword = (password) =>
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/.test(password);

// REGISTRO CON ROLES
router.post('/register', async (req, res) => {
  const { nombre, correo, password, rol } = req.body;
  try {
    if (!validarCorreo(correo)) return res.status(400).json({ msg: "Correo inválido" });
    if (!validarPassword(password)) return res.status(400).json({ msg: "Contraseña insegura" });

    let user = await User.findOne({ correo });
    if (user) return res.status(400).json({ msg: "El correo ya está registrado" });

    // Validar rol: solo permitir 'usuario' o 'administrador'
    const rolValido = ['usuario', 'administrador'].includes(rol) ? rol : 'usuario';

    // SEGURIDAD: Solo permitir admin si el correo está en la lista de admins autorizados
    if (rolValido === 'administrador') {
      const correosAdmin = process.env.ADMIN_EMAILS?.split(',') || ['admin@example.com'];
      if (!correosAdmin.includes(correo)) {
        return res.status(403).json({ 
          msg: "No tienes permisos para crear una cuenta de administrador" 
        });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPass = await bcrypt.hash(password, salt);

    user = new User({ 
      nombre, 
      correo, 
      password: hashedPass,
      rol: rolValido 
    });
    await user.save();

    const payload = { user: { id: user.id, rol: user.rol } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "12h" });

    return res.json({ 
      token, 
      user: { 
        id: user.id, 
        nombre: user.nombre, 
        correo: user.correo,
        rol: user.rol
      } 
    });
  } catch (err) {
    console.error("Error register:", err);
    return res.status(500).json({ msg: "Error en el servidor" });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  const { correo, password } = req.body;
  try {
    if (!validarCorreo(correo)) return res.status(400).json({ msg: "Correo inválido" });

    const user = await User.findOne({ correo });
    if (!user) return res.status(400).json({ msg: "Credenciales incorrectas" });

    // Verificar si el usuario está activo
    if (!user.activo) {
      return res.status(403).json({ msg: "Tu cuenta ha sido desactivada" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: "Credenciales incorrectas" });

    const payload = { user: { id: user.id, rol: user.rol } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "12h" });

    return res.json({ 
      token, 
      user: { 
        id: user.id, 
        nombre: user.nombre, 
        correo: user.correo,
        rol: user.rol
      } 
    });
  } catch (err) {
    console.error("Error login:", err);
    return res.status(500).json({ msg: "Error en el servidor" });
  }
});

// OBTENER DATOS DEL USUARIO ACTUAL
router.get('/me', verificarToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: "Usuario no encontrado" });

    return res.json({
      user: user.toPublic()
    });
  } catch (err) {
    console.error("Error en /me:", err);
    return res.status(500).json({ msg: "Error en el servidor" });
  }
});

// FORGOT PASSWORD
router.post('/forgot', async (req, res) => {
  const { correo } = req.body;
  try {
    const user = await User.findOne({ correo });
    if (!user) return res.status(400).json({ msg: "No existe un usuario con ese correo" });

    const mensaje = `
      <h3>Hola ${user.nombre || 'usuario'}</h3>
      <p>Solicitaste recuperar tu contraseña.</p>
      <p><strong>Contraseña (encriptada en DB):</strong> ${user.password}</p>
      <p>Por seguridad debes cambiarla al iniciar sesión.</p>
    `;

    if (typeof enviarCorreo === 'function') {
      await enviarCorreo(correo, "Recuperación de contraseña", mensaje);
    } else {
      console.log('Simulado - enviarCorreo no está definido. Mensaje:', mensaje);
    }

    return res.json({ msg: "📩 Proceso finalizado: correo enviado (o simulado)" });
  } catch (err) {
    console.error("Error forgot:", err);
    return res.status(500).json({ msg: "Error en el servidor" });
  }
});

// CHANGE PASSWORD
router.post('/change-password', verificarToken, async (req, res) => {
  try {
    const { password } = req.body;
    if (!validarPassword(password)) return res.status(400).json({ msg: "Contraseña insegura" });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    await User.findByIdAndUpdate(req.user.id, { password: hashed });
    return res.json({ msg: "✅ Contraseña actualizada" });
  } catch (err) {
    console.error("Error change-password:", err);
    return res.status(500).json({ msg: "Error en el servidor" });
  }
});

// ========== RUTAS SOLO PARA ADMIN ==========

// Listar todos los usuarios (solo admin)
router.get('/usuarios', verificarToken, esAdmin, async (req, res) => {
  try {
    const usuarios = await User.find({}).select('-password');
    return res.json({
      msg: "Usuarios obtenidos",
      usuarios
    });
  } catch (err) {
    console.error("Error en /usuarios:", err);
    return res.status(500).json({ msg: "Error en el servidor" });
  }
});

// Cambiar rol de un usuario (solo admin)
router.patch('/usuarios/:userId/rol', verificarToken, esAdmin, async (req, res) => {
  try {
    const { rol } = req.body;

    if (!['usuario', 'administrador'].includes(rol)) {
      return res.status(400).json({ msg: "Rol inválido. Use 'usuario' o 'administrador'" });
    }

    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { rol, actualizadoEn: new Date() },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ msg: "Usuario no encontrado" });

    return res.json({
      msg: `✅ Rol actualizado a: ${rol}`,
      user
    });
  } catch (err) {
    console.error("Error en cambiar rol:", err);
    return res.status(500).json({ msg: "Error en el servidor" });
  }
});

// Desactivar usuario (solo admin)
router.patch('/usuarios/:userId/desactivar', verificarToken, esAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { activo: false, actualizadoEn: new Date() },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ msg: "Usuario no encontrado" });

    return res.json({
      msg: "✅ Usuario desactivado",
      user
    });
  } catch (err) {
    console.error("Error al desactivar:", err);
    return res.status(500).json({ msg: "Error en el servidor" });
  }
});

// EXPORTAR
module.exports = router;