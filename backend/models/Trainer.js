const mongoose = require('mongoose');

const trainerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  specialization: { type: String, trim: true },
  feePerSession: { type: Number, default: 0 },
  phone: { type: String, trim: true },
  bio: { type: String },
  photoUrl: { type: String }
});

module.exports = mongoose.model('Trainer', trainerSchema);
