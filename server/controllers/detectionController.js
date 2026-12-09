import Detection from '../models/Detection.js';
import User from '../models/User.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { predictMultipleReal } from '../services/mlService.js';
import { generateAIText } from '../services/aiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '../uploads');

// ==================== COMPLETE DISEASE DATABASE ====================
const diseaseDatabase = {
  "Pepper__bell___Bacterial_spot": {
    name: "Pepper Bell Bacterial Spot",
    cropName: "Bell Pepper",
    severity: "moderate",
    dosagePerLiter: 3.0,
    dosageUnit: "g/L",
    cause: "Caused by Xanthomonas campestris pv. vesicatoria bacteria. Spreads rapidly in hot and humid weather.",
    symptoms: "Small, water-soaked spots on leaves that later turn brown. Raised spots on fruits.",
    treatment: "Spray Copper Oxychloride (3g/L) at 7-day intervals. Remove affected leaves.",
    prevention: "Grow resistant varieties. Treat seeds in hot water at 50°C for 20 minutes. Follow crop rotation.",
    organicRemedy: "Spray Neem oil (5ml/L) + diluted Cow urine (100ml/L).",
    chemicalControl: "Copper Hydroxide (2g/L) + Streptomycin (0.5g/L)",
    duration: "Symptoms appear within 7-10 days",
    yieldLoss: "20-30% crop loss possible"
  },
  "Pepper__bell___healthy": {
    name: "Healthy Bell Pepper",
    cropName: "Bell Pepper",
    severity: "none",
    dosagePerLiter: 0,
    dosageUnit: "g/L",
    cause: "No disease - Crop is completely healthy",
    symptoms: "Green and shiny leaves, normal size fruits, no spots or discoloration",
    treatment: "No treatment needed. Crop is healthy.",
    prevention: "Continue regular monitoring. Timely irrigation and organic fertilizer.",
    organicRemedy: "Use organic manure and vermicompost.",
    chemicalControl: "No chemical treatment needed",
    duration: "-",
    yieldLoss: "No loss - Normal yield expected"
  },
  "Potato___Early_blight": {
    name: "Potato Early Blight",
    cropName: "Potato",
    severity: "moderate",
    dosagePerLiter: 2.5,
    dosageUnit: "g/L",
    cause: "Caused by Alternaria solani fungus. More common in warm and humid weather.",
    symptoms: "Round, brown concentric spots with yellow halo on leaves. Lower leaves turn yellow and fall.",
    treatment: "Spray Mancozeb (2.5g/L) or Chlorothalonil (2g/L) at 7-10 day intervals.",
    prevention: "Grow resistant varieties (like Kufri Jyoti). Maintain 45-60cm plant spacing.",
    organicRemedy: "Spray Bordeaux mixture (1%).",
    chemicalControl: "Mancozeb (2.5g/L), Chlorothalonil (2g/L)",
    duration: "Symptoms appear 40-50 days after sowing",
    yieldLoss: "30-40% crop loss possible"
  },
  "Potato___Late_blight": {
    name: "Potato Late Blight",
    cropName: "Potato",
    severity: "critical",
    dosagePerLiter: 2.5,
    dosageUnit: "g/L",
    cause: "Caused by Phytophthora infestans oomycete. Spreads rapidly in cool, foggy, wet weather.",
    symptoms: "Large, dark brown/black water-soaked spots on leaves. Black streaks on stems. Tubers rot.",
    treatment: "Spray Metalaxyl + Mancozeb (2.5g/L) immediately. Repeat every 7 days.",
    prevention: "Use certified healthy seed tubers. Avoid excessive moisture and overhead evening irrigation.",
    organicRemedy: "Spray Garlic extract (20g/L) + Neem oil (5ml/L) preventively.",
    chemicalControl: "Metalaxyl + Mancozeb (2.5g/L), Cymoxanil + Mancozeb (2g/L)",
    duration: "Symptoms appear 60-70 days after sowing, spreads within days in wet weather",
    yieldLoss: "60-80% crop loss possible - highly destructive"
  },
  "Potato___healthy": {
    name: "Healthy Potato",
    cropName: "Potato",
    severity: "none",
    dosagePerLiter: 0,
    dosageUnit: "g/L",
    cause: "No disease - Crop is completely healthy",
    symptoms: "Green soft leaves, strong stems, normal size tubers",
    treatment: "No treatment needed. Crop is healthy.",
    prevention: "Continue regular monitoring. Timely earthing up.",
    organicRemedy: "Use vermicompost and cow dung manure.",
    chemicalControl: "No chemical treatment needed",
    duration: "-",
    yieldLoss: "No loss - Normal yield expected"
  },
  "Tomato_Bacterial_spot": {
    name: "Tomato Bacterial Spot",
    cropName: "Tomato",
    severity: "moderate",
    dosagePerLiter: 2.0,
    dosageUnit: "g/L",
    cause: "Caused by Xanthomonas campestris pv. vesicatoria bacteria in warm, humid weather.",
    symptoms: "Small, dark brown/black spots on leaves. Small, raised scabby spots on fruits.",
    treatment: "Spray Copper Hydroxide (2g/L) + Streptomycin (0.5g/L).",
    prevention: "Grow resistant varieties. Avoid working in wet fields. Follow crop rotation.",
    organicRemedy: "Spray Neem oil (5ml/L) + Trichoderma foliar wash.",
    chemicalControl: "Copper Hydroxide (2g/L), Streptomycin (0.5g/L)",
    duration: "Symptoms appear 15-20 days after transplanting",
    yieldLoss: "20-30% crop loss possible"
  },
  "Tomato_Early_blight": {
    name: "Tomato Early Blight",
    cropName: "Tomato",
    severity: "moderate",
    dosagePerLiter: 2.5,
    dosageUnit: "g/L",
    cause: "Caused by Alternaria solani fungus. Favored by warm temperatures and heavy dew.",
    symptoms: "Round, brown concentric target spots with yellow halo on older lower leaves.",
    treatment: "Spray Chlorothalonil (2g/L) or Mancozeb (2.5g/L).",
    prevention: "Apply organic mulching. Maintain 60cm plant spacing and prune lower leaves.",
    organicRemedy: "Spray Baking soda (1g/L) + Neem oil (3ml/L).",
    chemicalControl: "Chlorothalonil (2g/L), Mancozeb (2.5g/L)",
    duration: "Symptoms appear 30-40 days after transplanting",
    yieldLoss: "30-40% crop loss possible"
  },
  "Tomato_Late_blight": {
    name: "Tomato Late Blight",
    cropName: "Tomato",
    severity: "critical",
    dosagePerLiter: 2.0,
    dosageUnit: "g/L",
    cause: "Caused by Phytophthora infestans. Rapidly destroys foliage and green fruits.",
    symptoms: "Large dark water-soaked patches on leaves with white mold underside. Dark firm rot on fruits.",
    treatment: "Spray Metalaxyl + Mancozeb (2.5g/L) or Famoxadone + Cymoxanil (0.5ml/L) immediately.",
    prevention: "Irrigate in morning so leaves dry quickly. Ensure good field drainage.",
    organicRemedy: "Bordeaux mixture (Copper sulfate 2g/L + Lime 2g/L).",
    chemicalControl: "Metalaxyl (2g/L), Famoxadone (0.5ml/L)",
    duration: "Symptoms appear 50-60 days after transplanting, spreads rapidly in wet weather",
    yieldLoss: "50-70% crop loss possible"
  },
  "Tomato_Leaf_Mold": {
    name: "Tomato Leaf Mold",
    cropName: "Tomato",
    severity: "low",
    dosagePerLiter: 2.0,
    dosageUnit: "g/L",
    cause: "Passalora fulva fungus. Common in polyhouses, greenhouses, and high humidity (>85%).",
    symptoms: "Pale yellow spots on upper leaf surface with olive-green velvet mold underneath.",
    treatment: "Spray Chlorothalonil (2g/L) or Mancozeb (2.5g/L).",
    prevention: "Maintain cross-ventilation in greenhouses. Space plants well.",
    organicRemedy: "Spray diluted raw milk solution (1:9 milk to water) or potassium bicarbonate.",
    chemicalControl: "Chlorothalonil (2g/L), Mancozeb (2.5g/L)",
    duration: "Symptoms appear 25-35 days after transplanting",
    yieldLoss: "25-35% crop loss possible"
  },
  "Tomato_Septoria_leaf_spot": {
    name: "Tomato Septoria Leaf Spot",
    cropName: "Tomato",
    severity: "moderate",
    dosagePerLiter: 2.0,
    dosageUnit: "g/L",
    cause: "Septoria lycopersici fungus. Splashes from soil onto lower leaves during rain.",
    symptoms: "Numerous small circular spots with dark margins and light gray centers.",
    treatment: "Spray Carbendazim (1g/L) or Chlorothalonil (2g/L).",
    prevention: "Remove lower infected leaves. Mulch soil base. Practice 2-year crop rotation.",
    organicRemedy: "Spray Turmeric extract (10g/L) or Neem oil (5ml/L).",
    chemicalControl: "Carbendazim (1g/L), Chlorothalonil (2g/L)",
    duration: "Symptoms appear 20-30 days after transplanting",
    yieldLoss: "20-30% crop loss possible"
  },
  "Tomato_Spider_mites_Two_spotted_spider_mite": {
    name: "Tomato Spider Mites",
    cropName: "Tomato",
    severity: "moderate",
    dosagePerLiter: 2.0,
    dosageUnit: "ml/L",
    cause: "Tetranychus urticae mite pest. Thrives in hot, dry, dusty conditions.",
    symptoms: "Fine yellow/white stippling on leaves, fine webbing underneath, leaf curling and bronzing.",
    treatment: "Spray Dicofol (2.5ml/L) or Spiromesifen / Abamectin (1ml/L) targeting leaf undersides.",
    prevention: "Control field weeds. Avoid water stress and excessive nitrogen.",
    organicRemedy: "Spray Garlic + Chili extract (50g/L) or Neem oil (5ml/L) with mild soap.",
    chemicalControl: "Dicofol (2.5ml/L), Profenofos (2ml/L)",
    duration: "Pest lifecycle 5-7 days - multiplies quickly in heat",
    yieldLoss: "30-40% crop loss possible"
  },
  "Tomato__Target_Spot": {
    name: "Tomato Target Spot",
    cropName: "Tomato",
    severity: "moderate",
    dosagePerLiter: 2.0,
    dosageUnit: "g/L",
    cause: "Corynespora cassiicola fungus in warm, humid canopies.",
    symptoms: "Brown necrotic spots with concentric rings and yellow halo on leaves and fruits.",
    treatment: "Spray Chlorothalonil (2g/L) + Mancozeb (2.5g/L).",
    prevention: "Plant at proper spacing. Prune suckers for airflow.",
    organicRemedy: "Spray Bordeaux mixture (1%).",
    chemicalControl: "Chlorothalonil (2g/L), Azoxystrobin (1ml/L)",
    duration: "Symptoms appear 30-40 days after transplanting",
    yieldLoss: "25-35% crop loss possible"
  },
  "Tomato__Tomato_YellowLeaf__Curl_Virus": {
    name: "Tomato Yellow Leaf Curl Virus",
    cropName: "Tomato",
    severity: "high",
    dosagePerLiter: 0.5,
    dosageUnit: "ml/L",
    cause: "Begomovirus transmitted by whitefly (Bemisia tabaci).",
    symptoms: "Upward curling of leaves, yellowing leaf margins, stunted bushy plant growth.",
    treatment: "No direct viral cure. Control whitefly vectors with Imidacloprid (0.5ml/L) or Thiamethoxam (0.3g/L).",
    prevention: "Grow virus-resistant hybrids. Install yellow sticky traps (15/acre) and insect-proof nursery nets.",
    organicRemedy: "Spray Neem oil (5ml/L) + mild surfactant twice a week; rogue out severely infected plants.",
    chemicalControl: "Imidacloprid 17.8% SL (0.5ml/L) for whitefly vector control",
    duration: "Symptoms appear 10-15 days after infection",
    yieldLoss: "50-80% crop loss possible if early infection"
  },
  "Tomato__Tomato_mosaic_virus": {
    name: "Tomato Mosaic Virus",
    cropName: "Tomato",
    severity: "high",
    dosagePerLiter: 0,
    dosageUnit: "ml/L",
    cause: "Tobamovirus spread mechanically via hands, pruning tools, and infected seeds.",
    symptoms: "Light and dark green mottled mosaic pattern on leaves; fern-like leaf distortion.",
    treatment: "No chemical cure. Uproot and bury/destroy affected plants to stop spread.",
    prevention: "Use certified virus-free seeds. Wash hands and dip tools in 10% skim milk or trisodium phosphate.",
    organicRemedy: "Preventive spray of skim milk solution (1:10) before handling plants.",
    chemicalControl: "No chemical cure - sanitation & vector control only",
    duration: "Symptoms appear 10-14 days after infection",
    yieldLoss: "30-50% crop loss possible"
  },
  "Tomato_healthy": {
    name: "Healthy Tomato",
    cropName: "Tomato",
    severity: "none",
    dosagePerLiter: 0,
    dosageUnit: "g/L",
    cause: "No disease - Crop is completely healthy",
    symptoms: "Dark green leaves, normal flowers and fruits, no spots or discoloration",
    treatment: "No treatment needed. Crop is healthy.",
    prevention: "Continue regular care. Timely irrigation and balanced nutrition.",
    organicRemedy: "Regularly use organic compost and neem cake.",
    chemicalControl: "No chemical treatment needed",
    duration: "-",
    yieldLoss: "No loss - Normal yield expected"
  },
  "PlantVillage": {
    name: "Unknown or Other Crop",
    cropName: "Other",
    severity: "low",
    dosagePerLiter: 5.0,
    dosageUnit: "ml/L",
    cause: "Image could not be confidently matched to supported classes or leaf angle was unclear.",
    symptoms: "Symptoms not clear. Please capture a close-up, well-lit photo of a single leaf.",
    treatment: "Consult your local Krishi Vigyan Kendra (KVK) or try re-scanning a clearer leaf photo.",
    prevention: "Take photos in natural daylight against a plain background.",
    organicRemedy: "Preventive Neem oil spray (5ml/L) is safe.",
    chemicalControl: "Do not apply chemicals without verified diagnosis",
    duration: "-",
    yieldLoss: "Cannot be determined"
  }
};

const getDiseaseInfo = (className) => {
  const diseaseInfo = diseaseDatabase[className];
  if (!diseaseInfo) {
    const cropGuess = className.split('_')[0] || 'Crop';
    return {
      name: className.replace(/_/g, ' '),
      cropName: cropGuess,
      severity: 'moderate',
      dosagePerLiter: 2.5,
      dosageUnit: 'g/L',
      cause: 'Information not available. Please consult local agriculture officer.',
      symptoms: 'Visual leaf abnormalities detected.',
      treatment: 'Consult your nearest agriculture expert before spraying.',
      prevention: 'Regular crop inspection and crop rotation.',
      organicRemedy: 'Neem oil spray (5ml/L) is generally safe.',
      chemicalControl: 'Seek expert recommendation',
      duration: 'Varies',
      yieldLoss: 'Monitor closely'
    };
  }
  return diseaseInfo;
};

const getAIExplanation = async (diseaseInfo, confidence) => {
  try {
    const prompt = `You are FarmGuru, a warm farming advisor explaining disease detection results to a farmer.

DISEASE: ${diseaseInfo.name}
CONFIDENCE: ${confidence}%
SYMPTOMS: ${diseaseInfo.symptoms}
TREATMENT: ${diseaseInfo.treatment}
ORGANIC REMEDY: ${diseaseInfo.organicRemedy}

Write a clear, encouraging explanation in EXACTLY this format (under 90 words):
🌾 [1-sentence plain-language explanation]

📋 What to do TODAY:
1. [Immediate action with dosage]
2. [Second practical step]
3. [Third preventive step]

💡 Remember: [1 short encouraging note]`;

    return await generateAIText(prompt, { maxTokens: 250, temperature: 0.6, preferGemini: true });
  } catch (error) {
    if (diseaseInfo.name.includes('Healthy')) {
      return `🌾 Great news! Your crop looks healthy (${confidence}% confidence).\n\n📋 What to do TODAY:\n1. Continue regular morning field scouting\n2. Maintain balanced irrigation schedule\n3. Apply organic compost or vermicompost\n\n💡 Remember: Consistent care keeps yields high!`;
    }
    return `🌾 Your crop shows signs of ${diseaseInfo.name} (${confidence}% confidence).\n\n📋 What to do TODAY:\n1. ${diseaseInfo.treatment.split('.')[0]}\n2. Prune and safely dispose of severely affected leaves\n3. Spray in cool morning or late afternoon hours\n\n💡 Remember: Timely action protects your harvest!`;
  }
};

const deleteUploadedFile = (filename) => {
  if (!filename) return;
  const fullPath = path.join(uploadsDir, path.basename(filename));
  fs.unlink(fullPath, () => {});
};

// ==================== PREDICTION ENDPOINT ====================
export const predictDiseasePublic = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one leaf image'
      });
    }

    const savedImages = [];
    const results = [];
    let hasValidImages = false;

    const userId = req.user ? (req.user._id || req.user.id) : null;

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];

      savedImages.push({
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        path: `/uploads/${file.filename}`
      });

      const mlResults = await predictMultipleReal([file.path]);
      const mlResult = mlResults[0];

      if (!mlResult.success) {
        results.push({
          className: 'INVALID_IMAGE',
          cropName: 'Unsupported',
          confidence: 0,
          diseaseName: 'Unsupported or Unclear Image',
          cause: mlResult.message || 'Could not identify supported crop leaf',
          symptoms: 'Image does not clearly show a Tomato, Potato, or Bell Pepper leaf',
          treatment: mlResult.solution || 'Please upload a clear close-up photo of Tomato, Potato, or Bell Pepper leaf',
          prevention: 'Capture in bright daylight with the leaf centered',
          organicRemedy: 'Not applicable',
          chemicalControl: 'Not applicable',
          duration: '-',
          yieldLoss: '-',
          severity: 'low',
          dosagePerLiter: 0,
          dosageUnit: 'g/L',
          isHealthy: false,
          isValid: false,
          errorMessage: mlResult.message,
          aiExplanation: `⚠️ ${mlResult.message || 'Unsupported image'}\n\n${mlResult.solution || 'Please upload a clear photo of a Tomato, Potato, or Bell Pepper leaf.'}`
        });
      } else {
        hasValidImages = true;

        let className = 'Unknown';
        let confidence = 0;

        if (mlResult.className) {
          className = mlResult.className;
          confidence = mlResult.confidence;
        } else if (mlResult.disease?.name) {
          className = mlResult.disease.name;
          confidence = mlResult.disease.confidence;
        } else if (mlResult.prediction?.className) {
          className = mlResult.prediction.className;
          confidence = mlResult.prediction.confidence;
        }

        const diseaseInfo = getDiseaseInfo(className);
        const isHealthy = className.toLowerCase().includes('healthy');
        const aiExplanation = await getAIExplanation(diseaseInfo, confidence);

        results.push({
          className,
          cropName: diseaseInfo.cropName,
          confidence: Number(confidence) || 0,
          diseaseName: diseaseInfo.name,
          cause: diseaseInfo.cause,
          symptoms: diseaseInfo.symptoms,
          treatment: diseaseInfo.treatment,
          prevention: diseaseInfo.prevention,
          organicRemedy: diseaseInfo.organicRemedy,
          chemicalControl: diseaseInfo.chemicalControl,
          duration: diseaseInfo.duration,
          yieldLoss: diseaseInfo.yieldLoss,
          severity: diseaseInfo.severity,
          dosagePerLiter: diseaseInfo.dosagePerLiter,
          dosageUnit: diseaseInfo.dosageUnit,
          isHealthy,
          isValid: true,
          aiExplanation
        });
      }
    }

    // Only delete files if ALL uploaded images were invalid OR user is anonymous
    if (!hasValidImages) {
      req.files.forEach((file) => deleteUploadedFile(file.filename));
      return res.status(400).json({
        success: false,
        message: 'Could not verify a supported crop leaf. Please upload a clear Tomato, Potato, or Bell Pepper leaf.',
        results,
        suggestion: 'Supported crops: Tomato, Potato, Bell Pepper'
      });
    }

    if (!userId) {
      // Anonymous scans are not shown in user history, so remove disk file after 10s
      setTimeout(() => {
        req.files.forEach((file) => deleteUploadedFile(file.filename));
      }, 10000);
    }

    const hasDisease = results.some((r) => r.isValid && !r.isHealthy);
    const overallResult = hasDisease ? 'Diseased' : 'Healthy';

    const detection = await Detection.create({
      sessionId: uuidv4(),
      user: userId,
      images: savedImages,
      results,
      overallResult,
      treatmentStatus: hasDisease ? 'pending' : 'not_needed',
      locationCity: req.user?.location?.city || ''
    });

    res.json({
      success: true,
      detectionId: detection._id,
      images: savedImages,
      results,
      overallResult,
      message: hasDisease
        ? '⚠️ Disease detected! Review the recommended treatment & spray dosage below.'
        : '✅ Your crop appears healthy! Keep up regular monitoring.'
    });
  } catch (error) {
    console.error('Prediction error:', error);
    res.status(500).json({
      success: false,
      message: 'Prediction failed: ' + error.message
    });
  }
};

// ==================== PUBLIC PLATFORM STATS (HOME PAGE) ====================
export const getPublicStats = async (req, res) => {
  try {
    const [totalFarmers, totalDetections] = await Promise.all([
      User.countDocuments({ role: 'farmer' }),
      Detection.countDocuments()
    ]);

    res.json({
      success: true,
      stats: {
        totalFarmers: Math.max(totalFarmers, 0),
        totalDetections: Math.max(totalDetections, 0),
        supportedClasses: Object.keys(diseaseDatabase).length - 1,
        accuracy: 94.5
      }
    });
  } catch (error) {
    res.json({
      success: true,
      stats: {
        totalFarmers: 0,
        totalDetections: 0,
        supportedClasses: 15,
        accuracy: 94.5
      }
    });
  }
};

// ==================== DISEASE OUTBREAK ADVISORIES ====================
export const getDiseaseAdvisories = async (req, res) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const advisories = await Detection.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo }, overallResult: 'Diseased' } },
      { $unwind: '$results' },
      { $match: { 'results.isValid': true, 'results.isHealthy': false } },
      {
        $group: {
          _id: '$results.diseaseName',
          cropName: { $first: '$results.cropName' },
          severity: { $first: '$results.severity' },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    res.json({
      success: true,
      advisories
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load disease advisories' });
  }
};

// ==================== HISTORY & MANAGEMENT ====================
export const getDetectionHistory = async (req, res) => {
  try {
    const { status, result } = req.query;
    const query = { user: req.user.id };
    if (status && ['pending', 'treating', 'resolved', 'not_needed'].includes(status)) {
      query.treatmentStatus = status;
    }
    if (result && ['Healthy', 'Diseased'].includes(result)) {
      query.overallResult = result;
    }

    const history = await Detection.find(query)
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      success: true,
      count: history.length,
      history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching history'
    });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const [totalScans, healthyScans, diseasedScans, resolvedScans, recentScans] = await Promise.all([
      Detection.countDocuments({ user: req.user.id }),
      Detection.countDocuments({ user: req.user.id, overallResult: 'Healthy' }),
      Detection.countDocuments({ user: req.user.id, overallResult: 'Diseased' }),
      Detection.countDocuments({ user: req.user.id, treatmentStatus: 'resolved' }),
      Detection.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(5)
    ]);

    res.json({
      success: true,
      stats: {
        totalScans,
        healthyScans,
        diseasedScans,
        resolvedScans
      },
      recentScans
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching stats'
    });
  }
};

export const getDetectionById = async (req, res) => {
  try {
    const detection = await Detection.findById(req.params.id);
    if (!detection) {
      return res.status(404).json({ success: false, message: 'Detection not found' });
    }

    if (detection.user && detection.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({ success: true, detection });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching detection' });
  }
};

export const updateDetectionStatus = async (req, res) => {
  try {
    const { treatmentStatus, notes, followUpDate } = req.body;
    const detection = await Detection.findById(req.params.id);

    if (!detection) {
      return res.status(404).json({ success: false, message: 'Detection not found' });
    }
    if (!detection.user || detection.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (treatmentStatus && ['pending', 'treating', 'resolved', 'not_needed'].includes(treatmentStatus)) {
      detection.treatmentStatus = treatmentStatus;
    }
    if (notes !== undefined) detection.notes = notes;
    if (followUpDate !== undefined) detection.followUpDate = followUpDate ? new Date(followUpDate) : null;

    await detection.save();
    res.json({ success: true, detection });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating detection status' });
  }
};

export const deleteDetection = async (req, res) => {
  try {
    const detection = await Detection.findById(req.params.id);
    if (!detection) {
      return res.status(404).json({ success: false, message: 'Detection not found' });
    }
    if (!detection.user || (detection.user.toString() !== req.user.id && req.user.role !== 'admin')) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    detection.images?.forEach((img) => deleteUploadedFile(img.filename));
    await detection.deleteOne();

    res.json({ success: true, message: 'Scan record deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting detection' });
  }
};
