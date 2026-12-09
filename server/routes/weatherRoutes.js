import express from 'express';
import { getWeatherByCoords, getWeatherByCity, getForecast } from '../controllers/weatherController.js';

const router = express.Router();

router.get('/city/:city', getWeatherByCity);
router.get('/current/:lat/:lon', getWeatherByCoords);
router.get('/forecast/:lat/:lon', getForecast);

export default router;
