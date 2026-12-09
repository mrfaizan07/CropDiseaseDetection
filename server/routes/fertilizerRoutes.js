import express from 'express';
import {
  getNearbyShops,
  getFertilizerGuide,
  calculateSprayDosage
} from '../controllers/fertilizerController.js';

const router = express.Router();

router.get('/shops', getNearbyShops);
router.get('/guide/:crop', getFertilizerGuide);
router.post('/calculate-dosage', calculateSprayDosage);

export default router;
