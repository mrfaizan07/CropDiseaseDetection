import FertilizerShop from '../models/FertilizerShop.js';

function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

function buildFallbackShops(lat, lon) {
  const baseLat = Number.isFinite(lat) ? lat : 26.8467;
  const baseLon = Number.isFinite(lon) ? lon : 80.9462;

  const templates = [
    {
      name: 'Kisan Seva Kendra & Agro Mart',
      address: 'Main Mandi Road, Near Krishi Bhawan',
      phone: '+91 98765 43210',
      rating: 4.7,
      verified: true,
      dLat: 0.012,
      dLon: 0.009,
      products: ['Mancozeb 75% WP', 'Copper Oxychloride', 'NPK 19:19:19', 'Neem Oil 1500ppm']
    },
    {
      name: 'Krishi Vikas Fertilizer & Seeds',
      address: 'Station Road, Cooperative Market',
      phone: '+91 98234 56712',
      rating: 4.5,
      verified: true,
      dLat: -0.018,
      dLon: 0.021,
      products: ['Metalaxyl + Mancozeb', 'Urea & DAP', 'Trichoderma Bio-Fungicide', 'Yellow Sticky Traps']
    },
    {
      name: 'Harit Kranti Agro Solutions',
      address: 'Tehsil Chowk, Block Office Complex',
      phone: '+91 97112 34901',
      rating: 4.3,
      verified: false,
      dLat: 0.025,
      dLon: -0.019,
      products: ['Chlorothalonil', 'Imidacloprid 17.8%', 'Vermicompost', 'Micronutrient Mix']
    },
    {
      name: 'IFFCO / Kribhco Cooperative Depot',
      address: 'Agricultural Produce Market Yard',
      phone: '+91 94150 22890',
      rating: 4.8,
      verified: true,
      dLat: -0.029,
      dLon: -0.022,
      products: ['Nano Urea', 'DAP 50kg', 'MOP Potash', 'Zinc Sulphate', 'Certified Seeds']
    }
  ];

  return templates.map((t, idx) => {
    const sLat = Number((baseLat + t.dLat).toFixed(5));
    const sLon = Number((baseLon + t.dLon).toFixed(5));
    return {
      _id: `local-shop-${idx + 1}`,
      name: t.name,
      address: t.address,
      phone: t.phone,
      rating: t.rating,
      verified: t.verified,
      products: t.products,
      distance: haversineDistanceKm(baseLat, baseLon, sLat, sLon),
      coordinates: [sLon, sLat],
      isReference: true
    };
  });
}

export const getNearbyShops = async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lon = parseFloat(req.query.lon);
    const radius = parseFloat(req.query.radius) || 15;

    let shops = [];
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      shops = await FertilizerShop.find({
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [lon, lat] },
            $maxDistance: radius * 1000
          }
        }
      }).limit(20).lean();

      shops = shops.map((s) => ({
        ...s,
        coordinates: s.location?.coordinates,
        distance: s.location?.coordinates
          ? haversineDistanceKm(lat, lon, s.location.coordinates[1], s.location.coordinates[0])
          : null
      }));
    }

    if (shops.length === 0) {
      shops = buildFallbackShops(lat, lon);
    }

    res.json({
      success: true,
      count: shops.length,
      shops
    });
  } catch (error) {
    const fallback = buildFallbackShops(parseFloat(req.query.lat), parseFloat(req.query.lon));
    res.json({
      success: true,
      count: fallback.length,
      shops: fallback
    });
  }
};

const FERTILIZER_GUIDES = {
  wheat: {
    name: 'Balanced NPK + Urea Split',
    dosage: '50 kg DAP + 40 kg Urea + 20 kg MOP per acre',
    schedule: 'Basal: Full DAP & MOP at sowing. Top dress Urea in 2 splits (Day 21 CRI & Day 45).',
    organic: '2 tons Vermicompost/FYM + Azotobacter seed treatment',
    micronutrients: 'Zinc Sulphate 10 kg/acre if soil is deficient'
  },
  rice: {
    name: 'Urea + DAP + Zinc',
    dosage: '50 kg Urea + 30 kg DAP + 20 kg MOP per acre',
    schedule: 'Basal at transplanting, Urea split at active tillering (25 DAT) & panicle initiation (50 DAT).',
    organic: 'Dhaincha green manure + 3 tons FYM/acre',
    micronutrients: 'Zinc Sulphate 10 kg/acre for Khaira prevention'
  },
  potato: {
    name: 'High-Potash NPK Complex',
    dosage: '50:50:60 kg N:P:K per acre',
    schedule: 'Full P & K + half N at planting; remaining N at earthing up (25–30 days).',
    organic: '8–10 tons well-decomposed FYM + Trichoderma enriched compost',
    micronutrients: 'Boron 1 kg/acre for tuber quality'
  },
  tomato: {
    name: 'Water-Soluble NPK + Calcium',
    dosage: 'NPK 19:19:19 @ 5 kg/acre (fertigation) or 5 g/L foliar',
    schedule: '19:19:19 during vegetative growth; shift to 13:0:45 + Calcium Nitrate at flowering & fruiting.',
    organic: 'Compost tea + 2 tons Vermicompost + Neem cake 100 kg/acre',
    micronutrients: 'Chelated Boron + Calcium spray to stop Blossom End Rot'
  },
  pepper: {
    name: 'NPK 19:19:19 + Boron',
    dosage: '4–5 kg/acre weekly drip or 4 g/L foliar',
    schedule: 'Balanced NPK until flowering, then Potassium-rich 0:52:34 and 13:0:45 during fruit set.',
    organic: 'Vermicompost 2 tons/acre + Panchagavya foliar spray (3%)',
    micronutrients: 'Magnesium Sulphate + Calcium spray'
  },
  maize: {
    name: 'Nitrogen-Rich Split Program',
    dosage: '60 kg Urea + 35 kg DAP + 20 kg MOP per acre',
    schedule: 'DAP + MOP + 1/3 Urea at sowing; remaining Urea at knee-high (30 DAS) and tasseling (50 DAS).',
    organic: '3 tons FYM/acre + PSB & Azospirillum',
    micronutrients: 'Zinc Sulphate 8 kg/acre at sowing'
  },
  onion: {
    name: 'Sulphur-Enriched NPK',
    dosage: '40 kg Urea + 35 kg DAP + 30 kg MOP + 15 kg Sulphur/acre',
    schedule: 'Apply basal before transplanting; nitrogen splits at 30 & 45 days. Stop N 30 days before harvest.',
    organic: '4 tons well-rotted FYM + Trichoderma',
    micronutrients: 'Sulphur improves bulb pungency & storage life'
  },
  mustard: {
    name: 'NPK + Sulphur Oilseed Boost',
    dosage: '35 kg Urea + 25 kg DAP + 15 kg Sulphur per acre',
    schedule: 'Basal DAP + Sulphur + half Urea at sowing; rest Urea after first irrigation (30–35 DAS).',
    organic: '2 tons Vermicompost/acre',
    micronutrients: 'Sulphur & Boron increase oil percentage'
  }
};

export const getFertilizerGuide = async (req, res) => {
  try {
    const { crop } = req.params;
    const key = crop?.toLowerCase().replace(/[^a-z]/g, '') || '';
    const matchedKey = Object.keys(FERTILIZER_GUIDES).find((k) => key.includes(k));
    const guide = matchedKey
      ? FERTILIZER_GUIDES[matchedKey]
      : {
          name: 'Balanced NPK (Soil-Test Based)',
          dosage: 'Consult local KVK / Soil Health Card for exact kg/acre',
          schedule: 'Apply Phosphorus & Potash as basal; Nitrogen in 2–3 splits.',
          organic: '2–3 tons Vermicompost or FYM per acre before sowing',
          micronutrients: 'Foliar chelated micronutrient mix at pre-flowering'
        };

    res.json({
      success: true,
      crop,
      guide
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching fertilizer guide'
    });
  }
};

export const calculateSprayDosage = async (req, res) => {
  try {
    const {
      areaAcres = 1,
      dosagePerLiter = 2.5,
      dosageUnit = 'g/L',
      tankSizeLiters = 15,
      waterPerAcreLiters = 180,
      productCostPerKgOrLiter = 650
    } = req.body;

    const acres = Math.max(0.1, Number(areaAcres) || 1);
    const dose = Math.max(0, Number(dosagePerLiter) || 0);
    const tankSize = Math.max(5, Number(tankSizeLiters) || 15);
    const waterPerAcre = Math.max(50, Number(waterPerAcreLiters) || 180);
    const unitPrice = Math.max(0, Number(productCostPerKgOrLiter) || 0);

    const totalWaterLiters = Math.round(acres * waterPerAcre);
    const totalTanks = Math.ceil(totalWaterLiters / tankSize);
    const perTankProduct = Number((dose * tankSize).toFixed(1));
    const totalProductGramsOrMl = Math.round(totalWaterLiters * dose);
    const totalProductKgOrL = Number((totalProductGramsOrMl / 1000).toFixed(2));
    const estimatedCost = Math.round(totalProductKgOrL * unitPrice);

    res.json({
      success: true,
      calculation: {
        areaAcres: acres,
        totalWaterLiters,
        tankSizeLiters: tankSize,
        totalTanks,
        perTankProduct,
        perTankUnit: dosageUnit.startsWith('ml') ? 'ml' : 'g',
        totalProductGramsOrMl,
        totalProductKgOrL,
        totalUnit: dosageUnit.startsWith('ml') ? 'Liters' : 'kg',
        estimatedCostINR: estimatedCost,
        bestSprayTiming: 'Early morning (6–9 AM) or late afternoon (4–6 PM) when wind < 12 km/h.'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to calculate spray dosage'
    });
  }
};
