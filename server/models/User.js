import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please provide email'],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Please provide password'],
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    enum: ['farmer', 'admin'],
    default: 'farmer'
  },
  phone: {
    type: String,
    default: ''
  },
  location: {
    lat: Number,
    lon: Number,
    city: String,
    state: String,
    address: String
  },
  farmSize: {
    type: Number,
    default: 0
  },
  soilType: {
    type: String,
    enum: ['loamy', 'clay', 'sandy', 'alluvial', 'black', 'red', ''],
    default: ''
  },
  primaryCrops: {
    type: [String],
    default: []
  },
  preferredLanguage: {
    type: String,
    enum: ['en', 'hi'],
    default: 'en'
  },
  resetPasswordToken: {
    type: String,
    select: false
  },
  resetPasswordExpire: {
    type: Date,
    select: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('User', userSchema);
