import { generateAIText, cleanJsonResponse } from '../services/aiService.js';

const fallbackPrices = [
  { crop: 'Wheat', price: 2425, msp: 2275, minPrice: 2300, maxPrice: 2580, unit: 'per quintal', trend: 'up', changePercent: 2.4, market: 'Local Mandi' },
  { crop: 'Rice (Paddy)', price: 2320, msp: 2300, minPrice: 2180, maxPrice: 2490, unit: 'per quintal', trend: 'stable', changePercent: 0.4, market: 'Local Mandi' },
  { crop: 'Maize', price: 2140, msp: 2225, minPrice: 1980, maxPrice: 2280, unit: 'per quintal', trend: 'down', changePercent: -1.5, market: 'Local Mandi' },
  { crop: 'Potato', price: 1450, msp: null, minPrice: 1200, maxPrice: 1680, unit: 'per quintal', trend: 'up', changePercent: 4.1, market: 'Local Mandi' },
  { crop: 'Tomato', price: 2100, msp: null, minPrice: 1650, maxPrice: 2550, unit: 'per quintal', trend: 'up', changePercent: 6.2, market: 'Local Mandi' },
  { crop: 'Onion', price: 2250, msp: null, minPrice: 1900, maxPrice: 2600, unit: 'per quintal', trend: 'down', changePercent: -2.1, market: 'Local Mandi' },
  { crop: 'Mustard', price: 5680, msp: 5650, minPrice: 5400, maxPrice: 5920, unit: 'per quintal', trend: 'up', changePercent: 1.8, market: 'Local Mandi' },
  { crop: 'Soybean', price: 4650, msp: 4892, minPrice: 4400, maxPrice: 4850, unit: 'per quintal', trend: 'stable', changePercent: 0.2, market: 'Local Mandi' }
];

const buildSevenDayTrend = (basePrice, trend) => {
  const days = ['6d ago', '5d ago', '4d ago', '3d ago', '2d ago', 'Yesterday', 'Today'];
  const step = trend === 'up' ? 0.008 : trend === 'down' ? -0.008 : 0.001;
  return days.map((day, i) => ({
    day,
    price: Math.round(basePrice * (1 - (6 - i) * step + ((i % 2 === 0 ? 1 : -1) * 0.004)))
  }));
};

export const getMandiPrices = async (req, res) => {
  try {
    const { crop, location } = req.query;

    try {
      const date = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      const locLabel = location || 'India (National Average)';

      let prompt = `You are an Indian agricultural market analyst. Current month: ${date}.
Provide realistic wholesale mandi price estimates (INR per quintal) for these 8 crops in ${locLabel}:
Wheat, Rice (Paddy), Maize, Potato, Tomato, Onion, Mustard, Soybean.
Include Indian Government MSP (number or null for vegetables), minPrice, maxPrice, trend ("up", "down", or "stable"), and changePercent (number like 2.4 or -1.5).
Respond ONLY with a raw JSON array of objects, NO markdown:
[{"crop":"Wheat","price":2425,"msp":2275,"minPrice":2300,"maxPrice":2580,"unit":"per quintal","trend":"up","changePercent":2.4,"market":"${locLabel}"}]`;

      if (crop) {
        prompt = `Provide realistic wholesale mandi price estimate in INR per quintal for ${crop} in ${locLabel} (${date}). Respond ONLY with a raw JSON array with ONE object:
[{"crop":"${crop}","price":number,"msp":number|null,"minPrice":number,"maxPrice":number,"unit":"per quintal","trend":"up/down/stable","changePercent":number,"market":"${locLabel}"}]`;
      }

      const rawResponse = await generateAIText(prompt, { maxTokens: 900, temperature: 0.4, preferGemini: true });
      const parsed = JSON.parse(cleanJsonResponse(rawResponse));

      if (Array.isArray(parsed) && parsed.length > 0) {
        const enriched = parsed.map((item) => ({
          ...item,
          priceHistory: buildSevenDayTrend(Number(item.price) || 2000, item.trend)
        }));
        return res.json({
          success: true,
          count: enriched.length,
          prices: enriched,
          lastUpdated: new Date().toISOString(),
          source: 'AI Market Estimates'
        });
      }
    } catch (aiError) {
      console.error('AI Mandi estimate fallback:', aiError.message);
    }

    let prices = fallbackPrices.map((p) => ({
      ...p,
      market: location ? `${location} Mandi` : p.market,
      priceHistory: buildSevenDayTrend(p.price, p.trend)
    }));

    if (crop) {
      const filtered = prices.filter((p) => p.crop.toLowerCase().includes(crop.toLowerCase()));
      prices = filtered.length > 0 ? filtered : prices.slice(0, 1);
    }

    res.json({
      success: true,
      count: prices.length,
      prices,
      lastUpdated: new Date().toISOString(),
      source: 'Reference Mandi Data'
    });
  } catch (error) {
    console.error('Mandi Controller Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching mandi prices'
    });
  }
};

export const getCropAdvice = async (req, res) => {
  try {
    const { crop } = req.params;

    try {
      const currentMonth = new Date().toLocaleString('en-US', { month: 'long' });
      const prompt = `Act as an expert agricultural advisor for India. The farmer is asking about growing "${crop}" and the current month is ${currentMonth}.
Respond ONLY with a raw JSON object (no markdown):
{
  "sowingTime": "detailed advice",
  "harvestingTime": "detailed advice",
  "waterSchedule": "schedule",
  "fertilizer": "fertilizer recommendations"
}`;

      const rawResponse = await generateAIText(prompt, { maxTokens: 500, temperature: 0.5, preferGemini: true });
      const advice = JSON.parse(cleanJsonResponse(rawResponse));
      return res.json({
        success: true,
        crop,
        advice,
        source: 'AI Advisor'
      });
    } catch (aiError) {
      console.error('AI Advice fallback:', aiError.message);
    }

    res.json({
      success: true,
      crop,
      advice: {
        sowingTime: 'Ensure soil temperature and moisture are optimal for your regional season (Kharif/Rabi).',
        harvestingTime: 'Harvest when physiological maturity indicators appear to maximize grade & weight.',
        waterSchedule: 'Irrigate at critical root, flowering, and grain/fruit-filling stages; avoid waterlogging.',
        fertilizer: 'Apply basal NPK based on Soil Health Card + organic FYM/vermicompost.'
      },
      source: 'Standard Agronomic Guide'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching crop advice'
    });
  }
};
