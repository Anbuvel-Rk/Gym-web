const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  mobile: { type: String, required: true, unique: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['member', 'admin'], default: 'member' },
  plan: { type: String, enum: ['basic', 'pro', 'elite', 'annual', null], default: null },
  membershipStatus: { type: String, enum: ['active', 'expired', 'suspended', 'inactive'], default: 'inactive' },
  expiryDate: { type: Date, default: null },
  assignedTrainerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainer', default: null },
  createdAt: { type: Date, default: Date.now }
});

// Never return passwordHash in JSON
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
