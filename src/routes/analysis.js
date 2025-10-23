// backend/src/routes/analysis.js

const express = require('express');
const mongoose = require('mongoose');
const Measurement = require('../models/Measurement');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();

// ================== ANÁLISIS DE MEDICIONES ==================
router.get('/', verificarToken, async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const data = await Measurement.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: "$type",
          promedio: { $avg: "$value" },
          minimo: { $min: "$value" },
          maximo: { $max: "$value" },
          totalRegistros: { $sum: 1 }
        }
      }
    ]);

    res.json({ msg: "📈 Análisis generado correctamente", analysis: data });

  } catch (err) {
    console.error("❌ Error en análisis:", err);
    res.status(500).json({ msg: "Error en el servidor al generar análisis" });
  }
});

module.exports = router;