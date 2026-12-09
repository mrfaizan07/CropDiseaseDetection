import mongoose from 'mongoose';

const detectionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  sessionId: {
    type: String,
    default: null
  },
  images: [{
    filename: String,
    originalName: String,
    size: Number,
    path: String
  }],
  results: [{
    className: String,
    cropName: String,
    confidence: Number,
    diseaseName: String,
    cause: String,
    symptoms: String,
    treatment: String,
    prevention: String,
    organicRemedy: String,
    chemicalControl: String,
    duration: String,
    yieldLoss: String,
    severity: {
      type: String,
      enum: ['none', 'low', 'moderate', 'high', 'critical'],
      default: 'moderate'
    },
    dosagePerLiter: {
      type: Number,
      default: 2.5
    },
    dosageUnit: {
      type: String,
      default: 'g/L'
    },
    isHealthy: Boolean,
    isValid: {
      type: Boolean,
      default: true
    },
    aiExplanation: String
  }],
  overallResult: {
    type: String,
    enum: ['Healthy', 'Diseased'],
    default: 'Healthy'
  },
  treatmentStatus: {
    type: String,
    enum: ['pending', 'treating', 'resolved', 'not_needed'],
    default: 'pending'
  },
  notes: {
    type: String,
    default: ''
  },
  followUpDate: {
    type: Date,
    default: null
  },
  locationCity: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

detectionSchema.index({ user: 1, createdAt: -1 });
detectionSchema.index({ sessionId: 1, createdAt: -1 });
detectionSchema.index({ overallResult: 1, createdAt: -1 });

export default mongoose.model('Detection', detectionSchema);
