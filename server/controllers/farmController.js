import FarmTask from '../models/FarmTask.js';
import FarmPlot from '../models/FarmPlot.js';

// ==================== FARM TASKS (CALENDAR) ====================
export const getTasks = async (req, res) => {
  try {
    const tasks = await FarmTask.find({ user: req.user.id }).sort({ dueDate: 1, createdAt: -1 });
    res.json({ success: true, count: tasks.length, tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch tasks' });
  }
};

export const createTask = async (req, res) => {
  try {
    const { title, category, crop, dueDate, notes } = req.body;
    if (!title || !dueDate) {
      return res.status(400).json({ success: false, message: 'Task title and due date are required' });
    }
    const task = await FarmTask.create({
      user: req.user.id,
      title: title.trim(),
      category: category || 'other',
      crop: crop || '',
      dueDate,
      notes: notes || ''
    });
    res.status(201).json({ success: true, task });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create task' });
  }
};

export const toggleTask = async (req, res) => {
  try {
    const task = await FarmTask.findOne({ _id: req.params.id, user: req.user.id });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    task.completed = !task.completed;
    await task.save();
    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update task' });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const task = await FarmTask.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, message: 'Task deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete task' });
  }
};

// ==================== FARM PLOTS & EXPENSE LEDGER ====================
export const getPlots = async (req, res) => {
  try {
    const plots = await FarmPlot.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, count: plots.length, plots });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load farm plots' });
  }
};

export const createPlot = async (req, res) => {
  try {
    const { name, crop, areaAcres, soilType, irrigationType, sowingDate, stage, expectedYieldQuintals, expectedRevenue, notes } = req.body;
    if (!name || !crop || !areaAcres) {
      return res.status(400).json({ success: false, message: 'Plot name, crop, and area are required' });
    }
    const plot = await FarmPlot.create({
      user: req.user.id,
      name: name.trim(),
      crop: crop.trim(),
      areaAcres: Math.max(0.1, Number(areaAcres)),
      soilType: soilType || 'loamy',
      irrigationType: irrigationType || 'drip',
      sowingDate: sowingDate || new Date(),
      stage: stage || 'vegetative',
      expectedYieldQuintals: Number(expectedYieldQuintals) || 0,
      expectedRevenue: Number(expectedRevenue) || 0,
      notes: notes || ''
    });
    res.status(201).json({ success: true, plot });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create plot' });
  }
};

export const updatePlotStage = async (req, res) => {
  try {
    const { stage, expectedYieldQuintals, expectedRevenue, notes } = req.body;
    const plot = await FarmPlot.findOne({ _id: req.params.id, user: req.user.id });
    if (!plot) return res.status(404).json({ success: false, message: 'Plot not found' });

    if (stage) plot.stage = stage;
    if (expectedYieldQuintals !== undefined) plot.expectedYieldQuintals = Number(expectedYieldQuintals) || 0;
    if (expectedRevenue !== undefined) plot.expectedRevenue = Number(expectedRevenue) || 0;
    if (notes !== undefined) plot.notes = notes;

    await plot.save();
    res.json({ success: true, plot });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update plot' });
  }
};

export const addPlotExpense = async (req, res) => {
  try {
    const { item, category, amount, date } = req.body;
    if (!item || amount === undefined) {
      return res.status(400).json({ success: false, message: 'Expense item and amount are required' });
    }
    const plot = await FarmPlot.findOne({ _id: req.params.id, user: req.user.id });
    if (!plot) return res.status(404).json({ success: false, message: 'Plot not found' });

    plot.expenses.push({
      item: item.trim(),
      category: category || 'other',
      amount: Math.max(0, Number(amount)),
      date: date || new Date()
    });
    await plot.save();
    res.status(201).json({ success: true, plot });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to add expense' });
  }
};

export const deletePlot = async (req, res) => {
  try {
    const plot = await FarmPlot.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!plot) return res.status(404).json({ success: false, message: 'Plot not found' });
    res.json({ success: true, message: 'Plot deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete plot' });
  }
};
