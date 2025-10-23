// backend/src/models/User.js

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  nombre: { 
    type: String, 
    required: true 
  },
  correo: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true
  },
  password: { 
    type: String, 
    required: true 
  },
  rol: {
    type: String,
    enum: ['usuario', 'administrador'],
    default: 'usuario'
  },
  activo: {
    type: Boolean,
    default: true
  },
  creadoEn: { 
    type: Date, 
    default: Date.now 
  },
  actualizadoEn: {
    type: Date,
    default: Date.now
  }
});

// Método para comparar contraseñas
UserSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};

// Método para obtener datos públicos (sin contraseña)
UserSchema.methods.toPublic = function() {
  const user = this.toObject();
  delete user.password;
  return user;
};

// ⚠️ Forzar que se use la colección "registro"
module.exports = mongoose.model('User', UserSchema, 'registro');