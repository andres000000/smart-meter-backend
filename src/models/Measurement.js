const mongoose = require('mongoose');

const MeasurementSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: ["acelerometro", "rpm", "temperatura", "energia"], required: true },
  value: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Measurement", MeasurementSchema);
