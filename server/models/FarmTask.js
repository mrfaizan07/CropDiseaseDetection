import mongoose from 'mongoose';

const farmTaskSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true
  },
  category: {
    type: String,
    enum: ['spray', 'irrigation', 'fertilizer', 'harvest', 'scouting', 'other'],
    default: 'other'
  },
  crop: {
    type: String,
    default: ''
  },
  dueDate: {
    type: String,
    required: [true, 'Due date is required']
  },
  completed: {
    type: Boolean,
    default: false
  },
  notes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

farmTaskSchema.index({ user: 1, dueDate: 1 });

export default mongoose.model('FarmTask', farmTaskSchema);
