import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/authMiddleware.js';
import { handleImageUpload } from '../middleware/uploadMiddleware.js';
import {
  predictDiseasePublic,
  getPublicStats,
  getDiseaseAdvisories,
  getDetectionHistory,
  getDashboardStats,
  getDetectionById,
  updateDetectionStatus,
  deleteDetection
} from '../controllers/detectionController.js';

const router = express.Router();

// Optional auth middleware for public predict endpoint
const attachOptionalUser = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    } catch {
      // Continue anonymously if token invalid/expired
    }
  }
  next();
};

// Public endpoints
router.get('/public-stats', getPublicStats);
router.get('/advisories', getDiseaseAdvisories);
router.post('/predict', handleImageUpload, attachOptionalUser, predictDiseasePublic);

// Protected farmer endpoints
router.get('/history', protect, getDetectionHistory);
router.get('/dashboard', protect, getDashboardStats);
router.get('/:id', protect, getDetectionById);
router.patch('/:id/status', protect, updateDetectionStatus);
router.delete('/:id', protect, deleteDetection);

export default router;
