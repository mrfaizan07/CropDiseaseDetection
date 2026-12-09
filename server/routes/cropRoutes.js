import express from 'express';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { upload } from '../config/fileStorage.js';
import {
  createCrop,
  getAllCrops,
  getSingleCrop,
  updateCrop,
  deleteCrop
} from '../controllers/cropController.js';

const router = express.Router();

router.get('/', getAllCrops);
router.get('/:id', getSingleCrop);
router.post('/', protect, adminOnly, upload.single('image'), createCrop);
router.put('/:id', protect, adminOnly, upload.single('image'), updateCrop);
router.delete('/:id', protect, adminOnly, deleteCrop);

export default router;
