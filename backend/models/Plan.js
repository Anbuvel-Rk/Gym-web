const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  durationDays: { type: Number, required: true },
  features: [{ type: String }]
});

module.exports = mongoose.model('Plan', planSchema);
