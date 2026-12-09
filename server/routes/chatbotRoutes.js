import express from 'express';
import { generateAIText } from '../services/aiService.js';
import {
  getChatbotResponse,
  getCropPlan,
  getSellingAdvice,
  diagnoseDisease,
  getGovernmentSchemes,
  getGovernmentPesticides,
  getSmartCropPlan,
  chatWithSmartPlan
} from '../services/geminiService.js';

const router = express.Router();

router.post('/chat', async (req, res) => {
  const { message, language = 'hi', userId, location } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Message required' });
  }

  try {
    const response = await getChatbotResponse(message.trim(), language, { userId, location });
    res.json(response);
  } catch (error) {
    console.error('Chat error:', error);
    res.json({
      success: false,
      reply: language === 'hi'
        ? '🌾 क्षमा करें, सेवा उपलब्ध नहीं है। कृपया बाद में प्रयास करें।'
        : '🌾 Sorry, service unavailable. Please try again later.'
    });
  }
});

router.post('/quick-explain', async (req, res) => {
  const {
    diseaseName,
    cropName,
    symptoms,
    treatment,
    prevention,
    organicRemedy,
    location,
    language = 'en'
  } = req.body;

  if (!diseaseName) {
    return res.status(400).json({ success: false, message: 'Disease name required' });
  }

  try {
    const prompt = `You are a warm, experienced farming advisor talking directly to a farmer.

FARMER'S SITUATION:
- Crop: ${cropName || 'Crop'}
- Location: ${location || 'Their farm'}
- Problem: ${diseaseName}
- Symptoms: ${symptoms || 'Visual disease symptoms'}
- Treatment: ${treatment || 'Recommended treatment'}
- Prevention: ${prevention || 'Preventive measures'}
- Organic Option: ${organicRemedy || 'Organic remedy'}

Write ONE clear, encouraging, natural explanation (${language === 'hi' ? 'Simple conversational Hindi in Devanagari' : 'Simple conversational English'}) in 4–5 sentences (120–180 words). Include why it happens, exact immediate spray/remedy dosage, and next-season prevention. No markdown bold/headers.`;

    let reply = await generateAIText(prompt, { maxTokens: 400, temperature: 0.65, preferGemini: true });
    reply = reply
      .replace(/\*\*/g, '')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/```[\s\S]*?```/g, '')
      .trim();

    res.json({
      success: true,
      reply,
      disease: diseaseName,
      crop: cropName
    });
  } catch (error) {
    const fallback = language === 'hi'
      ? `भाई, आपकी ${cropName || 'फसल'} में ${diseaseName} के लक्षण दिखे हैं। यह आमतौर पर मौसम की नमी और तापमान के बदलाव से बढ़ता है। घबराएं नहीं — ${treatment || 'अनुशंसित दवा का सुबह या शाम छिड़काव करें'} और संक्रमित पत्तियों को हटा दें। अगली बार रोग-रोधी किस्में लगाएं और खेत में जल निकासी सही रखें।`
      : `Friend, your ${cropName || 'crop'} shows signs of ${diseaseName}. This commonly spreads in warm, humid conditions. Don't worry — apply ${treatment || 'the recommended fungicide/organic spray in cool morning or evening hours'} and remove heavily affected leaves. With timely care and good field drainage, you will see recovery within 1–2 weeks.`;

    res.json({
      success: true,
      reply: fallback,
      disease: diseaseName,
      crop: cropName
    });
  }
});

router.post('/disease-qa', async (req, res) => {
  const { diseaseName, cropName, question, language = 'en', context = [] } = req.body;

  if (!diseaseName || !question) {
    return res.status(400).json({ success: false, message: 'Disease and question required' });
  }

  try {
    const recentHistory = Array.isArray(context)
      ? context.slice(-4).map((m) => `${m.role === 'user' ? 'Farmer' : 'Advisor'}: ${m.msg}`).join('\n')
      : '';

    const prompt = `A farmer is asking about ${diseaseName} affecting their ${cropName || 'crop'}.
${recentHistory ? `Recent conversation:\n${recentHistory}\n` : ''}
Question: "${question}"

Answer warmly, practically, and accurately in ${language === 'hi' ? 'conversational Hindi (Devanagari)' : 'simple English'} in 3–4 concise sentences with specific actionable steps.`;

    const reply = await generateAIText(prompt, { maxTokens: 350, temperature: 0.65, preferGemini: true });
    res.json({ success: true, reply });
  } catch (error) {
    res.json({
      success: false,
      reply: language === 'hi'
        ? 'सवाल पूछने में समस्या आ रही है। कृपया फिर से कोशिश करें।'
        : 'Sorry, having trouble answering right now. Please try again.'
    });
  }
});

router.post('/crop-plan', async (req, res) => {
  const { location, season, landSize, soilType, language = 'hi' } = req.body;
  const result = await getCropPlan(location, season, landSize, soilType, language);
  res.json(result);
});

router.post('/selling-advice', async (req, res) => {
  const { crop, price, location, quantity, language = 'hi' } = req.body;
  const result = await getSellingAdvice(crop, price, location, quantity, language);
  res.json(result);
});

router.post('/diagnose', async (req, res) => {
  const { symptoms, crop, weatherConditions, language = 'hi' } = req.body;
  const result = await diagnoseDisease(symptoms, crop, weatherConditions, language);
  res.json(result);
});

router.post('/schemes', async (req, res) => {
  const { category, state, language = 'hi' } = req.body;
  const result = await getGovernmentSchemes(category, state, language);
  res.json(result);
});

router.post('/pesticides', async (req, res) => {
  const { state, language = 'hi' } = req.body;
  const result = await getGovernmentPesticides(state, language);
  res.json(result);
});

router.post('/smart-plan', async (req, res) => {
  const { crop, location, language = 'hi' } = req.body;
  const result = await getSmartCropPlan(crop, location, language);
  res.json(result);
});

router.post('/smart-plan-chat', async (req, res) => {
  const { question, crop, location, language = 'hi' } = req.body;
  const result = await chatWithSmartPlan(question, crop, location, language);
  res.json(result);
});

export default router;
