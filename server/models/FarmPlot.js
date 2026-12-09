import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  item: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['seed', 'fertilizer', 'pesticide', 'labor', 'irrigation', 'machinery', 'other'],
    default: 'other'
  },
  amount: { type: Number, required: true, min: 0 },
  date: { type: Date, default: Date.now }
});

const farmPlotSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Plot name is required'],
    trim: true
  },
  crop: {
    type: String,
    required: [true, 'Crop name is required'],
    trim: true
  },
  areaAcres: {
    type: Number,
    required: true,
    min: 0.1
  },
  soilType: {
    type: String,
    default: 'loamy'
  },
  irrigationType: {
    type: String,
    enum: ['drip', 'sprinkler', 'flood', 'rainfed'],
    default: 'drip'
  },
  sowingDate: {
    type: Date,
    default: Date.now
  },
  stage: {
    type: String,
    enum: ['preparation', 'germination', 'vegetative', 'flowering', 'fruiting', 'harvested'],
    default: 'vegetative'
  },
  expectedYieldQuintals: {
    type: Number,
    default: 0
  },
  expectedRevenue: {
    type: Number,
    default: 0
  },
  expenses: [expenseSchema],
  notes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

farmPlotSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('FarmPlot', farmPlotSchema);
