import express from 'express';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/protected', protect, (req, res) => {
  res.json({
    success: true,
    message: 'Protected Route Working',
    user: req.user
  });
});

export default router;
