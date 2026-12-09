import Crop from '../models/Crop.js';

// Default curated Indian crop library seeded on first read if empty
const DEFAULT_CROPS = [
  {
    name: 'Tomato',
    scientificName: 'Solanum lycopersicum',
    description: 'High-value vegetable crop sensitive to Early/Late Blight, Leaf Mold, and Yellow Leaf Curl Virus. Best grown with staking and drip irrigation.',
    growingSeason: 'Kharif, Rabi & Summer',
    idealTemperature: '20°C – 28°C',
    waterRequirement: 'Moderate (drip every 2–3 days)',
    fertilizerNeeds: 'NPK 19:19:19 + Calcium Nitrate during fruiting',
    imageUrl: 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=600'
  },
  {
    name: 'Potato',
    scientificName: 'Solanum tuberosum',
    description: 'Major Rabi tuber crop vulnerable to Late Blight in cool, humid fog. Requires timely earthing up and certified disease-free seed tubers.',
    growingSeason: 'Rabi (Oct – Feb)',
    idealTemperature: '15°C – 22°C',
    waterRequirement: 'Moderate (avoid waterlogging)',
    fertilizerNeeds: 'NPK 50:50:50 kg/acre + FYM 10 tons/acre',
    imageUrl: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=600'
  },
  {
    name: 'Bell Pepper',
    scientificName: 'Capsicum annuum',
    description: 'Profitable horticultural crop susceptible to Bacterial Spot in warm humid weather. Thrives in well-drained loamy soil or polyhouse.',
    growingSeason: 'Kharif & Rabi',
    idealTemperature: '18°C – 26°C',
    waterRequirement: 'Moderate & consistent moisture',
    fertilizerNeeds: 'NPK 19:19:19 + Micronutrients (Boron, Zinc)',
    imageUrl: 'https://images.unsplash.com/photo-1563565375004-7cb5b9b2b2d6?w=600'
  },
  {
    name: 'Wheat',
    scientificName: 'Triticum aestivum',
    description: 'Primary Indian staple cereal. Critical irrigation at Crown Root Initiation (21 days after sowing) and flowering stages.',
    growingSeason: 'Rabi (Nov – Apr)',
    idealTemperature: '12°C – 25°C',
    waterRequirement: '4–6 irrigations at critical stages',
    fertilizerNeeds: '50kg DAP + 40kg Urea/acre in splits',
    imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=600'
  },
  {
    name: 'Rice (Paddy)',
    scientificName: 'Oryza sativa',
    description: 'Major Kharif cereal requiring standing water during vegetative growth and timely monitoring for Blast and Bacterial Leaf Blight.',
    growingSeason: 'Kharif (Jun – Nov)',
    idealTemperature: '22°C – 32°C',
    waterRequirement: 'High (puddled/flooded or AWD)',
    fertilizerNeeds: '50kg Urea + 30kg DAP + Zinc Sulphate',
    imageUrl: 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?w=600'
  },
  {
    name: 'Maize',
    scientificName: 'Zea mays',
    description: 'Versatile grain and fodder crop sensitive to waterlogging. Watch for Fall Armyworm and Turcicum Leaf Blight.',
    growingSeason: 'Kharif & Spring',
    idealTemperature: '21°C – 30°C',
    waterRequirement: 'Moderate (well-drained ridges)',
    fertilizerNeeds: '60kg Urea + 35kg DAP + 20kg MOP/acre',
    imageUrl: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=600'
  }
];

export const createCrop = async (req, res) => {
  try {
    const {
      name,
      scientificName,
      description,
      growingSeason,
      idealTemperature,
      waterRequirement,
      fertilizerNeeds,
      imageUrl
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Crop name is required' });
    }

    const existing = await Crop.findOne({ name: new RegExp(`^${name.trim()}$`, 'i') });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Crop already exists' });
    }

    const uploadedPath = req.file ? `/uploads/${req.file.filename}` : null;

    const crop = await Crop.create({
      name: name.trim(),
      scientificName: scientificName || '',
      description: description || '',
      growingSeason: growingSeason || '',
      idealTemperature: idealTemperature || '',
      waterRequirement: waterRequirement || '',
      fertilizerNeeds: fertilizerNeeds || '',
      imageUrl: uploadedPath || imageUrl || ''
    });

    res.status(201).json({ success: true, crop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllCrops = async (req, res) => {
  try {
    let crops = await Crop.find().sort({ name: 1 });
    if (crops.length === 0) {
      await Crop.insertMany(DEFAULT_CROPS);
      crops = await Crop.find().sort({ name: 1 });
    }
    res.json({ success: true, count: crops.length, crops });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSingleCrop = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }
    res.json({ success: true, crop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateCrop = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }

    const fields = [
      'name',
      'scientificName',
      'description',
      'growingSeason',
      'idealTemperature',
      'waterRequirement',
      'fertilizerNeeds',
      'imageUrl'
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) crop[f] = req.body[f];
    });
    if (req.file) {
      crop.imageUrl = `/uploads/${req.file.filename}`;
    }

    const updatedCrop = await crop.save();
    res.json({ success: true, crop: updatedCrop });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteCrop = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id);
    if (!crop) {
      return res.status(404).json({ success: false, message: 'Crop not found' });
    }
    await crop.deleteOne();
    res.json({ success: true, message: 'Crop deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
