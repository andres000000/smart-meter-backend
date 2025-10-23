// backend/src/routes/measurements.js

const express = require('express');
const Measurement = require('../models/Measurement');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();

// ================== CREAR MEDICIÓN ==================
router.post('/', verificarToken, async (req, res) => {
  try {
    const { type, value } = req.body;

    if (!type || value === undefined) {
      return res.status(400).json({ msg: "Faltan campos requeridos (type o value)" });
    }

    const measurement = new Measurement({
      user: req.user.id,
      type,
      value,
      timestamp: new Date()
    });

    await measurement.save();
    res.status(201).json({ msg: "✅ Medición registrada", data: measurement });

  } catch (err) {
    console.error("❌ Error al guardar medición:", err);
    res.status(500).json({ msg: "Error en el servidor al guardar medición" });
  }
});

// ================== LISTAR MEDICIONES ==================
router.get('/', verificarToken, async (req, res) => {
  try {
    const measurements = await Measurement.find({ user: req.user.id })
      .sort({ timestamp: -1 });

    res.json({ msg: "📊 Lista de mediciones", data: measurements });

  } catch (err) {
    console.error("❌ Error al obtener mediciones:", err);
    res.status(500).json({ msg: "Error en el servidor al obtener mediciones" });
  }
});

module.exports = router;