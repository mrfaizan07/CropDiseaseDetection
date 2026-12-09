import axios from 'axios';

function computeSprayWindow(weather) {
  let score = 100;
  const reasons = [];

  if (weather.rain > 0) {
    score -= 65;
    reasons.push('Active rain will wash away sprays');
  }
  if (weather.windSpeed > 18) {
    score -= 45;
    reasons.push(`High wind (${weather.windSpeed} km/h) causes spray drift`);
  } else if (weather.windSpeed > 12) {
    score -= 20;
    reasons.push(`Moderate breeze (${weather.windSpeed} km/h) — spray close to canopy`);
  }
  if (weather.temperature > 36) {
    score -= 30;
    reasons.push('High heat causes rapid evaporation & leaf scorch');
  } else if (weather.temperature < 10) {
    score -= 20;
    reasons.push('Cold temperatures reduce systemic absorption');
  }
  if (weather.humidity > 88) {
    score -= 15;
    reasons.push('Very high humidity slows droplet drying');
  }

  score = Math.max(0, Math.min(100, score));
  let status = 'Ideal';
  if (score < 45) status = 'Avoid';
  else if (score < 75) status = 'Caution';

  if (reasons.length === 0) {
    reasons.push('Calm winds, optimal humidity & safe temperature for spraying');
  }

  return { score, status, reasons };
}

function computeDiseaseRisk(weather) {
  const alerts = [];
  if (weather.humidity >= 80 && weather.temperature >= 14 && weather.temperature <= 26) {
    alerts.push({
      type: 'fungal',
      level: 'high',
      title: 'High Fungal Blight Risk',
      message: `Humidity (${weather.humidity}%) & temp (${weather.temperature}°C) favor Late & Early Blight. Inspect lower leaves.`
    });
  } else if (weather.humidity >= 75 && weather.temperature > 26) {
    alerts.push({
      type: 'bacterial',
      level: 'moderate',
      title: 'Bacterial Spot Watch',
      message: 'Warm & humid conditions increase Bacterial Spot spread. Avoid overhead irrigation.'
    });
  }
  if (weather.humidity < 40 && weather.temperature > 32) {
    alerts.push({
      type: 'pest',
      level: 'moderate',
      title: 'Spider Mite & Whitefly Risk',
      message: 'Hot, dry weather accelerates mite & whitefly populations. Check leaf undersides.'
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      type: 'normal',
      level: 'low',
      title: 'Low Disease Pressure',
      message: 'Current weather poses low immediate pathogen spread risk.'
    });
  }
  return alerts;
}

function formatWeatherPayload(data) {
  const weather = {
    temperature: Math.round(data.main.temp),
    feelsLike: Math.round(data.main.feels_like),
    humidity: data.main.humidity,
    pressure: data.main.pressure,
    description: data.weather[0].description,
    weatherId: data.weather[0].id,
    windSpeed: Math.round((data.wind?.speed || 0) * 3.6),
    rain: data.rain ? data.rain['1h'] || 0 : 0,
    city: data.name,
    country: data.sys?.country || 'IN',
    coord: data.coord,
    icon: data.weather[0].icon
  };

  let advice = '✅ Weather is favorable for routine field operations.';
  if (weather.rain > 0) {
    advice = '🌧️ Rain detected. Hold off on pesticide/fertilizer spraying and ensure field drainage.';
  } else if (weather.temperature > 36) {
    advice = '🔥 High heat stress risk. Irrigate during early morning or evening hours.';
  } else if (weather.temperature < 12) {
    advice = '❄️ Cold stress risk. Apply light evening irrigation or mulch to protect seedlings.';
  } else if (weather.humidity > 85) {
    advice = '🍄 High humidity increases fungal blight risk. Monitor crops closely.';
  }

  return {
    weather,
    advice,
    sprayWindow: computeSprayWindow(weather),
    diseaseRisk: computeDiseaseRisk(weather)
  };
}

export const getWeatherByCoords = async (req, res) => {
  try {
    const { lat, lon } = req.params;
    const response = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${process.env.OPENWEATHER_API_KEY}`
    );

    const payload = formatWeatherPayload(response.data);
    res.json({ success: true, ...payload });
  } catch (error) {
    console.error('Weather API error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch weather data'
    });
  }
};

export const getWeatherByCity = async (req, res) => {
  try {
    const { city } = req.params;
    const query = city.includes(',') ? city : `${city},IN`;
    const [curRes, foreRes] = await Promise.all([
      axios.get(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(query)}&units=metric&appid=${process.env.OPENWEATHER_API_KEY}`),
      axios.get(`https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(query)}&units=metric&appid=${process.env.OPENWEATHER_API_KEY}`)
    ]);

    const payload = formatWeatherPayload(curRes.data);
    const forecast = extractDailyForecast(foreRes.data.list);

    res.json({
      success: true,
      ...payload,
      forecast
    });
  } catch (error) {
    const status = error.response?.status === 404 ? 404 : 500;
    res.status(status).json({
      success: false,
      message: status === 404 ? 'City not found' : 'Unable to fetch weather for city'
    });
  }
};

function extractDailyForecast(list = []) {
  const dailyForecast = [];
  const days = new Set();

  for (const item of list) {
    const date = item.dt_txt.split(' ')[0];
    if (!days.has(date) && dailyForecast.length < 7) {
      days.add(date);

      let alert = null;
      const suggestions = [];
      const desc = item.weather[0].description.toLowerCase();
      const temp = item.main.temp;

      if (dailyForecast.length < 3) {
        if (desc.includes('rain') || desc.includes('thunderstorm')) {
          alert = { type: 'rain', severity: 'warning' };
          suggestions.push('Avoid spraying pesticides/fertilizers during rain');
          suggestions.push('Postpone irrigation if heavy rainfall is expected');
        } else if (temp > 38) {
          alert = { type: 'heat', severity: 'warning' };
          suggestions.push('Increase irrigation during cool evening hours');
          suggestions.push('Apply mulch to conserve soil moisture');
        } else if (temp < 5) {
          alert = { type: 'frost', severity: 'critical' };
          suggestions.push('Prepare frost protection & light evening irrigation');
          suggestions.push('Cover nursery beds and young plants');
        } else if (desc.includes('hail')) {
          alert = { type: 'hail', severity: 'critical' };
          suggestions.push('Protect high-value vegetable beds if possible');
        }
      }

      dailyForecast.push({
        date: new Date(date).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' }),
        temp: Math.round(item.main.temp),
        tempMax: Math.round(item.main.temp_max),
        tempMin: Math.round(item.main.temp_min),
        humidity: item.main.humidity,
        description: item.weather[0].description,
        rain: item.rain ? item.rain['3h'] || 0 : 0,
        windSpeed: Math.round((item.wind?.speed || 0) * 3.6),
        icon: item.weather[0].icon,
        alert,
        suggestions
      });
    }
  }
  return dailyForecast;
}

export const getForecast = async (req, res) => {
  try {
    const { lat, lon } = req.params;
    const response = await axios.get(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${process.env.OPENWEATHER_API_KEY}`
    );

    const dailyForecast = extractDailyForecast(response.data.list);
    res.json({
      success: true,
      forecast: dailyForecast
    });
  } catch (error) {
    console.error('Forecast error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch forecast'
    });
  }
};
