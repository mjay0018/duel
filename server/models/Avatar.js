const mongoose = require('mongoose');

const avatarSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 20
  },
  appearance: {
    skinColor: { type: String, default: '#FDBCB4' },
    hairColor: { type: String, default: '#000000' },
    hairStyle: { type: String, default: 'short' },
    outfitColor: { type: String, default: '#FF0000' }
  },
  stats: {
    strength: { type: Number, default: 10, min: 1, max: 100 },
    speed: { type: Number, default: 10, min: 1, max: 100 },
    defense: { type: Number, default: 10, min: 1, max: 100 },
    stamina: { type: Number, default: 10, min: 1, max: 100 }
  },
  level: {
    type: Number,
    default: 1,
    min: 1,
    max: 50
  },
  experience: {
    type: Number,
    default: 0,
    min: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

avatarSchema.index({ userId: 1, isActive: 1 });

module.exports = mongoose.model('Avatar', avatarSchema);

