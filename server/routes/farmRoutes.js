import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getTasks,
  createTask,
  toggleTask,
  deleteTask,
  getPlots,
  createPlot,
  updatePlotStage,
  addPlotExpense,
  deletePlot
} from '../controllers/farmController.js';

const router = express.Router();

router.use(protect);

// Calendar tasks
router.get('/tasks', getTasks);
router.post('/tasks', createTask);
router.patch('/tasks/:id/toggle', toggleTask);
router.delete('/tasks/:id', deleteTask);

// Farm plots & expenses
router.get('/plots', getPlots);
router.post('/plots', createPlot);
router.patch('/plots/:id', updatePlotStage);
router.post('/plots/:id/expenses', addPlotExpense);
router.delete('/plots/:id', deletePlot);

export default router;
