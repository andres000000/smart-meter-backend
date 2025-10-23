// backend/src/middleware/auth.js

const jwt = require('jsonwebtoken');

// Verificar que el usuario esté autenticado
const verificarToken = (req, res, next) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ msg: "No autorizado - Token requerido" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user; // { id, rol }
    next();
  } catch (err) {
    console.error("Error verificarToken:", err);
    return res.status(401).json({ msg: "Token inválido o expirado" });
  }
};

// Verificar que el usuario sea administrador
const esAdmin = (req, res, next) => {
  if (req.user.rol !== 'administrador') {
    return res.status(403).json({ msg: "Acceso denegado - Solo administradores" });
  }
  next();
};

// Verificar que el usuario sea usuario regular
const esUsuario = (req, res, next) => {
  if (req.user.rol !== 'usuario') {
    return res.status(403).json({ msg: "Acceso denegado - Solo usuarios regulares" });
  }
  next();
};

// Verificar múltiples roles
const tieneRol = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!rolesPermitidos.includes(req.user.rol)) {
      return res.status(403).json({ 
        msg: `Acceso denegado - Roles permitidos: ${rolesPermitidos.join(', ')}` 
      });
    }
    next();
  };
};

// Exportar como objeto
module.exports = {
  verificarToken,
  esAdmin,
  esUsuario,
  tieneRol
};