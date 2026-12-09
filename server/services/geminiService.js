import { generateAIText } from './aiService.js';

function detectLanguage(text) {
  const hasDevanagari = /[\u0900-\u097F]/g.test(text);
  if (hasDevanagari) return 'hi';
  return 'en';
}

export const getChatbotResponse = async (userMessage, language = 'hi', context = {}) => {
  const detectedLang = detectLanguage(userMessage);
  const effectiveLang = userMessage.toLowerCase().includes('in english')
    ? 'en'
    : userMessage.includes('हिंदी') || detectedLang === 'hi'
      ? 'hi'
      : language === 'hi' && detectedLang === 'en'
        ? 'en'
        : language;

  try {
    const locNote = context?.location?.city
      ? `Farmer location: ${context.location.city}${context.location.state ? ', ' + context.location.state : ''}.`
      : '';

    const prompt = `You are FarmGuru, an expert, empathetic agricultural advisor for Indian farmers.
${locNote}

CRITICAL LANGUAGE RULE:
- Match the user's language accurately. If the user asks in English (or asks "in English"), reply in clear English. If the user writes in Hindi/Devanagari (or asks "in Hindi"/"हिंदी में"), reply in natural Hindi (Devanagari).
- Preferred fallback language if unclear: ${effectiveLang === 'hi' ? 'Hindi (Devanagari)' : 'English'}.

RESPONSE GUIDELINES:
- Give practical, accurate, actionable farming guidance with specific quantities (e.g., g/L, kg/acre, irrigation intervals, MSP/mandi benchmarks when relevant).
- Include organic/preventive measures alongside safe chemical options with safety precautions.
- Keep responses concise (4–6 structured sentences or crisp bullet points) and warm like a trusted krishi expert.

Farmer Question: ${userMessage}

FarmGuru:`;

    let reply = await generateAIText(prompt, { maxTokens: 550, temperature: 0.65 });
    reply = reply.replace(/^FarmGuru:\s*/i, '').trim();

    return {
      success: true,
      reply,
      detectedLanguage: detectedLang
    };
  } catch (error) {
    console.error('Chatbot AI Error:', error.message);
    return {
      success: false,
      reply: detectedLang === 'hi'
        ? '🌾 क्षमा करें, अभी AI सेवा व्यस्त है। कृपया कुछ क्षण बाद पुनः प्रयास करें।'
        : '🌾 Sorry, the AI service is temporarily busy. Please try again in a moment.'
    };
  }
};

export const getQuickExplain = async (diseaseName, treatment, language = 'en') => {
  try {
    const prompt = `Explain this crop disease to a farmer in ${language === 'hi' ? 'simple conversational Hindi (Devanagari)' : 'simple English'}:

Disease: ${diseaseName}
Treatment: ${treatment || 'Apply recommended treatment'}

Give 3-4 practical, encouraging sentences with exact mixing quantities and timing.`;

    const reply = await generateAIText(prompt, { maxTokens: 320, temperature: 0.65, preferGemini: true });
    return { success: true, reply };
  } catch (error) {
    return { success: false, reply: treatment || 'Apply recommended treatment.' };
  }
};

export const getFarmerResponse = async (userMessage, language = 'hi', userId = null, location = null) => {
  return getChatbotResponse(userMessage, language, { userId, location });
};

export const getCropPlan = async (location, season, landSize, soilType = 'loamy', language = 'hi') => {
  try {
    const prompt = `Create a crop plan for ${landSize || 1} acres in ${location || 'India'} during ${season || 'current'} season. Soil: ${soilType}. Provide 3 suitable crop options with sowing window, expected yield per acre, and estimated profit. Response in ${language === 'hi' ? 'simple Hindi (Devanagari)' : 'clear English'}.`;
    const plan = await generateAIText(prompt, { maxTokens: 550, temperature: 0.65 });
    return { success: true, plan };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getSellingAdvice = async (crop, price, location, quantity, language = 'hi') => {
  try {
    const prompt = `Advise an Indian farmer in ${location || 'India'} on selling ${quantity || ''} quintals of ${crop} at ₹${price}/quintal. Should they sell now or store/wait? Consider storage cost and seasonal supply trends. Response in ${language === 'hi' ? 'simple Hindi (Devanagari)' : 'clear English'}.`;
    const advice = await generateAIText(prompt, { maxTokens: 350, temperature: 0.6 });
    return { success: true, advice };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const diagnoseDisease = async (symptoms, crop, weatherConditions, language = 'hi') => {
  try {
    const prompt = `Diagnose likely disease/pest in ${crop} with symptoms: ${symptoms}. Weather: ${weatherConditions || 'normal'}. Provide top probable causes, organic remedy, and chemical dosage per liter. Response in ${language === 'hi' ? 'simple Hindi (Devanagari)' : 'clear English'}.`;
    const diagnosis = await generateAIText(prompt, { maxTokens: 450, temperature: 0.6 });
    return { success: true, diagnosis };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getGovernmentSchemes = async (category, state, language = 'hi') => {
  try {
    const prompt = `List 4 active central & state government schemes for farmers in ${state || 'India'} (e.g., PM-KISAN, PMFBY, KCC, Soil Health Card, PMKSY). For each include: Scheme Name, Key Benefit (exact amount/subsidy %), Eligibility, and How to Apply (portal/CSC). Response in ${language === 'hi' ? 'simple Hindi (Devanagari)' : 'clear English'} with clean bullet formatting.`;
    const schemes = await generateAIText(prompt, { maxTokens: 700, temperature: 0.5 });
    return { success: true, schemes };
  } catch (error) {
    const fallback = language === 'hi'
      ? `1. **पीएम-किसान सम्मान निधि (PM-KISAN)**: पात्र किसान परिवारों को ₹6,000 प्रति वर्ष (3 किस्तों में)। आवेदन: pmkisan.gov.in या नजदीकी CSC केंद्र।\n2. **प्रधानमंत्री फसल बीमा योजना (PMFBY)**: प्राकृतिक आपदा, कीट व रोग से फसल नुकसान पर बीमा कवर (खरीफ 2%, रबी 1.5% प्रीमियम)। आवेदन: pmfby.gov.in या बैंक।\n3. **किसान क्रेडिट कार्ड (KCC)**: 4% ब्याज दर पर सस्ता कृषि ऋण (समय पर भुगतान पर ब्याज छूट)। आवेदन: नजदीकी सहकारी या राष्ट्रीयकृत बैंक।\n4. **मृदा स्वास्थ्य कार्ड योजना**: खेत की मिट्टी की मुफ्त जांच और संतुलित खाद की सिफारिश।`
      : `1. **PM-KISAN Samman Nidhi**: ₹6,000/year direct income support in 3 installments. Apply via pmkisan.gov.in or nearest CSC.\n2. **PM Fasal Bima Yojana (PMFBY)**: Comprehensive crop insurance against weather, pests & disease (2% Kharif, 1.5% Rabi premium). Apply via pmfby.gov.in or bank.\n3. **Kisan Credit Card (KCC)**: Low-interest crop loans (effective 4% with timely repayment). Apply at your local bank.\n4. **Soil Health Card Scheme**: Free soil nutrient testing & crop-wise fertilizer dosage card via local Krishi Vigyan Kendra.`;
    return { success: true, schemes: fallback, source: 'fallback' };
  }
};

export const getGovernmentPesticides = async (state, language = 'hi') => {
  try {
    const prompt = `List 5 widely approved, CIB&RC-registered fungicides, bio-pesticides, and crop protection solutions recommended for farmers in ${state || 'India'}.
For each include:
1. Active Ingredient & Common Brand
2. Target Crops & Diseases/Pests
3. Approximate Price Range (₹)
4. Recommended Dosage (ml or g per liter / 15L tank)
5. Safety & Waiting Period

Response in ${language === 'hi' ? 'simple Hindi (Devanagari)' : 'clear English'} with clean formatting.`;
    const pesticides = await generateAIText(prompt, { maxTokens: 800, temperature: 0.5 });
    return { success: true, pesticides };
  } catch (error) {
    const fallback = language === 'hi'
      ? `1. **कॉपर ऑक्सीक्लोराइड 50% WP (Blitox)**: बैक्टीरियल स्पॉट व झुलसा रोग के लिए। मात्रा: 2.5–3 ग्राम/लीटर पानी (45 ग्राम प्रति 15L टैंक)।\n2. **मैंकोज़ेब 75% WP (Dithane M-45)**: अगेती झुलसा व पत्ती धब्बा के लिए। मात्रा: 2.5 ग्राम/लीटर पानी।\n3. **मेटालैक्सिल + मैंकोज़ेब (Ridomil Gold)**: पछेती झुलसा (Late Blight) के लिए। मात्रा: 2.5 ग्राम/लीटर पानी।\n4. **एज़ाडिरेक्टिन / नीम तेल (1500 ppm)**: रस चूसक कीट व सफेद मक्खी के जैविक नियंत्रण के लिए। मात्रा: 3–5 मिली/लीटर पानी।\n5. **ट्राइकोडर्मा विरिडी (Bio-fungicide)**: जड़ गलन व मृदा जनित रोगों से बचाव हेतु। मात्रा: 5 ग्राम/किलो बीज उपचार या 2.5 किग्रा/एकड़ गोबर खाद के साथ।`
      : `1. **Copper Oxychloride 50% WP (Blitox)**: Controls Bacterial Spot & Blights. Dosage: 2.5–3 g/L (45g per 15L tank).\n2. **Mancozeb 75% WP (Dithane M-45)**: Broad-spectrum contact fungicide for Early Blight & Leaf Spot. Dosage: 2.5 g/L.\n3. **Metalaxyl + Mancozeb (Ridomil Gold)**: Systemic + contact control for Late Blight. Dosage: 2.5 g/L.\n4. **Neem Oil / Azadirachtin 1500 ppm**: Organic control for whiteflies, aphids & mites. Dosage: 3–5 ml/L.\n5. **Trichoderma viride (Bio-fungicide)**: Soil & seed treatment against wilt and root rot. Dosage: 5g/kg seed or 2.5 kg/acre with FYM.`;
    return { success: true, pesticides: fallback, source: 'fallback' };
  }
};

export const getSmartCropPlan = async (crop, location, language = 'hi') => {
  try {
    const summaryPrompt = `You are an agricultural expert. A farmer in ${location || 'India'} wants to grow ${crop}.

GENERATE A BRIEF SUMMARY (3-4 sentences) about:
1. Suitability of ${crop} for ${location || 'India'} (climate, soil compatibility)
2. Market demand & profitability outlook
3. Expected harvest time and yield estimate per acre

Language: ${language === 'hi' ? 'Simple Hindi (Devanagari)' : 'Simple English'}. Flowing paragraph, no bullet points.`;

    const summary = await generateAIText(summaryPrompt, { maxTokens: 320, temperature: 0.65 });

    const detailPrompt = `Act as an expert agricultural scientist. A farmer in ${location || 'India'} wants to grow ${crop}.
Provide a HIGHLY DETAILED, practical crop management plan including:

1. CROP LIFECYCLE & DURATION:
- Stages from Germination to Maturity with approximate days for each stage.

2. STAGE-BY-STAGE & MONTH-BY-MONTH GUIDE:
- Soil preparation & basal dose (exact kg/acre)
- Recommended high-yielding/disease-resistant Indian seed varieties
- Sowing spacing & seed rate per acre
- Irrigation schedule
- Top-dressing fertilizers & micronutrients (exact timing & dosage)
- Preventive pest/disease spray schedule (organic first, chemical when needed)
- Harvest indicators & post-harvest handling

3. KEY PARAMETERS:
- Ideal Soil pH, Optimal Temperature (°C), Expected Yield/acre, Maturity Days.

Language: ${language === 'hi' ? 'Simple, actionable Hindi (Devanagari)' : 'Simple, actionable English'}. Use clear headings and bullet points.`;

    const plan = await generateAIText(detailPrompt, { maxTokens: 1400, temperature: 0.65 });

    return {
      success: true,
      summary,
      plan,
      fullPlan: `${summary}\n\n${plan}`
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const chatWithSmartPlan = async (question, crop, location, language = 'hi') => {
  try {
    const prompt = `Act as an expert agriculture AI. A farmer in ${location || 'India'} is growing ${crop}. Follow-up question: "${question}".
Answer directly and accurately in ${language === 'hi' ? 'Hindi (Devanagari)' : 'English'} with practical, specific advice in 3–5 sentences.`;

    const reply = await generateAIText(prompt, { maxTokens: 350, temperature: 0.65 });
    return { success: true, reply };
  } catch (error) {
    return { success: false, error: error.message };
  }
};
