import User from '../models/User.js';
import Detection from '../models/Detection.js';

export const getAdminAnalytics = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalFarmers,
      totalDetections,
      todayDetections,
      healthyCount,
      diseasedCount,
      diseaseStats,
      dailyTrend,
      recentDetections
    ] = await Promise.all([
      User.countDocuments({ role: 'farmer' }),
      Detection.countDocuments(),
      Detection.countDocuments({ createdAt: { $gte: today } }),
      Detection.countDocuments({ overallResult: 'Healthy' }),
      Detection.countDocuments({ overallResult: 'Diseased' }),
      Detection.aggregate([
        { $unwind: '$results' },
        { $match: { 'results.isValid': { $ne: false } } },
        {
          $group: {
            _id: '$results.diseaseName',
            className: { $first: '$results.className' },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 8 }
      ]),
      Detection.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            scans: { $sum: 1 },
            diseased: {
              $sum: { $cond: [{ $eq: ['$overallResult', 'Diseased'] }, 1, 0] }
            }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Detection.find()
        .populate('user', 'name email location')
        .sort({ createdAt: -1 })
        .limit(10)
    ]);

    res.json({
      success: true,
      analytics: {
        totalFarmers,
        totalDetections,
        todayDetections,
        healthyCount,
        diseasedCount,
        topDiseases: diseaseStats,
        dailyTrend,
        recentDetections
      }
    });
  } catch (error) {
    console.error('Admin analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching admin analytics'
    });
  }
};

export const getAllFarmers = async (req, res) => {
  try {
    const { search } = req.query;
    const query = { role: 'farmer' };
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ name: regex }, { email: regex }, { phone: regex }, { 'location.city': regex }];
    }

    const farmers = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: farmers.length,
      farmers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching farmers'
    });
  }
};
