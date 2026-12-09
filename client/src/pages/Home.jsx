import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import API from '../services/api.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { SkeletonCards } from '../components/Skeleton.jsx';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CalculatorIcon,
  CameraIcon,
  CheckCircleIcon,
  CloudRainIcon,
  DropletIcon,
  LeafIcon,
  MapPinIcon,
  SearchIcon,
  SpeakerIcon,
  StopIcon,
  StoreIcon,
  SunIcon,
  WindIcon
} from '../components/Icons.jsx';

function useSpeech(language) {
  const [speakingId, setSpeakingId] = useState(null);
  const synthRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);

  useEffect(() => {
    const synth = synthRef.current;
    return () => synth?.cancel();
  }, []);

  const toggleSpeak = (text, id) => {
    if (!synthRef.current || !text) return;
    synthRef.current.cancel();
    if (speakingId === id) {
      setSpeakingId(null);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    u.rate = 0.9;
    u.onstart = () => setSpeakingId(id);
    u.onend = () => setSpeakingId(null);
    u.onerror = () => setSpeakingId(null);
    synthRef.current.speak(u);
  };

  return { speakingId, toggleSpeak };
}

function WeatherRow({ language, theme, speakingId, toggleSpeak }) {
  const [cityInput, setCityInput] = useState('');
  const [city, setCity] = useState('Lucknow');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chartMode, setChartMode] = useState('climate');

  const chartColors = {
    primary: theme === 'dark' ? '#34d399' : '#15803d',
    primaryFill: theme === 'dark' ? 'rgba(52, 211, 153, 0.18)' : 'rgba(21, 128, 61, 0.14)',
    secondary: theme === 'dark' ? '#38bdf8' : '#0369a1',
    amber: theme === 'dark' ? '#f59e0b' : '#b45309',
    grid: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(13, 25, 18, 0.08)',
    tick: theme === 'dark' ? '#7f9187' : '#596960'
  };

  const tooltipStyle = {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: 'var(--text-xs)'
  };

  const loadCityWeather = async (targetCity) => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get(`/weather/city/${encodeURIComponent(targetCity)}`);
      if (res.data?.success) {
        setData(res.data);
        setCity(res.data.weather.city || targetCity);
      } else {
        setError(language === 'hi' ? 'मौसम उपलब्ध नहीं है' : 'Weather unavailable');
      }
    } catch (err) {
      setError(
        err.response?.status === 404
          ? (language === 'hi' ? `"${targetCity}" नहीं मिला` : `"${targetCity}" not found`)
          : (language === 'hi' ? 'मौसम सेवा अभी व्यस्त है' : 'Weather service busy')
      );
    } finally {
      setLoading(false);
    }
  };

  const loadGpsWeather = () => {
    if (!navigator.geolocation) {
      setError(language === 'hi' ? 'GPS उपलब्ध नहीं है' : 'Geolocation not supported');
      return;
    }
    setLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          localStorage.setItem('farmguru_lat', latitude);
          localStorage.setItem('farmguru_lon', longitude);
          const [curRes, foreRes] = await Promise.all([
            API.get(`/weather/current/${latitude}/${longitude}`),
            API.get(`/weather/forecast/${latitude}/${longitude}`)
          ]);
          if (curRes.data?.success) {
            setData({
              ...curRes.data,
              forecast: foreRes.data?.forecast || []
            });
            setCity(curRes.data.weather.city || 'Your Location');
          }
        } catch {
          setError(language === 'hi' ? 'मौसम लोड नहीं हो सका' : 'Unable to fetch GPS weather');
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setError(language === 'hi' ? 'लोकेशन अनुमति अस्वीकृत' : 'Location permission denied');
      },
      { timeout: 8000 }
    );
  };

  useEffect(() => {
    loadCityWeather('Lucknow');
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    loadCityWeather(cityInput.trim());
    setCityInput('');
  };

  const sprayScore = data?.sprayWindow?.score ?? 85;
  const sprayStatus = data?.sprayWindow?.status || 'Ideal';
  const sprayBadge =
    sprayStatus === 'Ideal'
      ? { cls: 'fg-badge-healthy', meter: 'is-ok', icon: <CheckCircleIcon size={14} />, hi: 'छिड़काव के लिए सही' }
      : sprayStatus === 'Caution'
        ? { cls: 'fg-badge-warn', meter: 'is-warn', icon: <AlertTriangleIcon size={14} />, hi: 'सावधानी से छिड़काव' }
        : { cls: 'fg-badge-danger', meter: 'is-err', icon: <AlertTriangleIcon size={14} />, hi: 'आज छिड़काव न करें' };

  const fiveDayForecast = (data?.forecast || []).slice(0, 5);

  const spokenSummary = data?.weather
    ? language === 'hi'
      ? `${city} में तापमान ${data.weather.temperature} डिग्री, नमी ${data.weather.humidity} प्रतिशत है। ${sprayBadge.hi}। ${data.advice}`
      : `In ${city}, temperature is ${data.weather.temperature} degrees with ${data.weather.humidity} percent humidity. Spray status is ${sprayStatus}. ${data.advice}`
    : '';

  return (
    <section id="weather-section" className="fg-container fg-section">
      <div className="fg-card fg-weather-card">
        <div className="fg-section-head">
          <div>
            <span className="fg-eyebrow">{language === 'hi' ? '5-दिवसीय मौसम विश्लेषण' : '5-Day Weather Analysis'}</span>
            <h2 className="fg-title">{city}</h2>
          </div>

          <div className="fg-weather-controls">
            {data?.weather && (
              <button
                type="button"
                onClick={() => toggleSpeak(spokenSummary, 'home-weather')}
                className={`fg-speak-btn${speakingId === 'home-weather' ? ' speaking' : ''}`}
              >
                {speakingId === 'home-weather' ? <StopIcon size={14} /> : <SpeakerIcon size={14} />}
                <span>{speakingId === 'home-weather' ? (language === 'hi' ? 'रोकें' : 'Stop') : (language === 'hi' ? 'सुनें' : 'Listen')}</span>
              </button>
            )}

            <button type="button" onClick={loadGpsWeather} className="fg-btn fg-btn-secondary fg-btn-sm">
              <MapPinIcon size={14} />
              <span>{language === 'hi' ? 'GPS' : 'Use GPS'}</span>
            </button>

            <search>
              <form onSubmit={handleSearch} className="fg-weather-search">
                <label htmlFor="home-city-search" className="visually-hidden">Search city</label>
                <input
                  id="home-city-search"
                  type="search"
                  className="fg-input fg-weather-search-input"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder={language === 'hi' ? 'शहर खोजें...' : 'Search city...'}
                />
                <button type="submit" className="fg-btn fg-btn-primary fg-btn-sm">
                  <SearchIcon size={14} />
                  <span>{language === 'hi' ? 'देखें' : 'Check'}</span>
                </button>
              </form>
            </search>
          </div>
        </div>

        {error && (
          <div className="fg-badge fg-badge-danger" style={{ marginBlockEnd: 14 }}>
            <AlertTriangleIcon size={14} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <SkeletonCards count={3} label="Loading 5-day weather analysis" />
        ) : data?.weather ? (
          <div className="fg-weather-analysis-grid">
            <div className="fg-weather-chart-panel">
              <div className="fg-weather-chart-head">
                <div>
                  <strong style={{ fontSize: 'var(--text-sm)', display: 'block' }}>
                    {language === 'hi' ? '5 दिन का तापमान, नमी व हवा रुझान' : '5-Day Temperature, Humidity & Wind Outlook'}
                  </strong>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                    {language === 'hi' ? 'छिड़काव और सिंचाई योजना के लिए दैनिक अनुमान' : 'Daily outlook for spray scheduling and irrigation planning'}
                  </span>
                </div>
                <div className="fg-tabs" role="tablist" aria-label="Weather chart metrics">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={chartMode === 'climate'}
                    onClick={() => setChartMode('climate')}
                    className={`fg-tab${chartMode === 'climate' ? ' active' : ''}`}
                    style={{ minBlockSize: 30, padding: '4px 10px', fontSize: 'var(--text-xs)' }}
                  >
                    {language === 'hi' ? 'तापमान व नमी' : 'Temp & Humidity'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={chartMode === 'wind'}
                    onClick={() => setChartMode('wind')}
                    className={`fg-tab${chartMode === 'wind' ? ' active' : ''}`}
                    style={{ minBlockSize: 30, padding: '4px 10px', fontSize: 'var(--text-xs)' }}
                  >
                    {language === 'hi' ? 'हवा व वर्षा' : 'Wind & Rain'}
                  </button>
                </div>
              </div>

              {fiveDayForecast.length > 0 ? (
                <>
                  <div style={{ blockSize: 205 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      {chartMode === 'climate' ? (
                        <AreaChart data={fiveDayForecast} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                          <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="date" tick={{ fontSize: 11, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Area
                            type="monotone"
                            name="Temp (°C)"
                            dataKey="temp"
                            stroke={chartColors.primary}
                            strokeWidth={2.25}
                            fill={chartColors.primaryFill}
                          />
                          <Area
                            type="monotone"
                            name="Humidity (%)"
                            dataKey="humidity"
                            stroke={chartColors.secondary}
                            strokeWidth={1.75}
                            fill="none"
                            strokeDasharray="4 4"
                          />
                        </AreaChart>
                      ) : (
                        <BarChart data={fiveDayForecast} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                          <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="date" tick={{ fontSize: 11, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Bar dataKey="windSpeed" name="Wind (km/h)" fill={chartColors.amber} radius={[4, 4, 0, 0]} barSize={22} />
                          <Bar dataKey="rain" name="Rain (mm)" fill={chartColors.secondary} radius={[4, 4, 0, 0]} barSize={22} />
                        </BarChart>
                      )}
                    </ResponsiveContainer>
                  </div>

                  <div className="fg-forecast-strip">
                    {fiveDayForecast.map((day, idx) => (
                      <div key={idx} className="fg-forecast-day">
                        <span className="fg-forecast-date">{day.date}</span>
                        <strong className="fg-forecast-temp tabular">{day.temp}°C</strong>
                        <span className="fg-forecast-meta" title={day.description}>{day.description}</span>
                        <span className="fg-forecast-meta tabular">
                          {day.humidity}% RH · {day.windSpeed} km/h
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                  {language === 'hi' ? '5-दिवसीय डेटा उपलब्ध नहीं है।' : '5-day forecast series unavailable for this query.'}
                </p>
              )}
            </div>

            <div className="fg-weather-side">
              <div className="fg-weather-cell fg-weather-temp-row">
                <div>
                  <span className="fg-cell-label" style={{ display: 'block', marginBlockEnd: 4 }}>
                    {language === 'hi' ? 'वर्तमान स्थिति' : 'Current Conditions'}
                  </span>
                  <div className="fg-weather-temp tabular">{data.weather.temperature}°C</div>
                  <div className="fg-weather-desc">{data.weather.description}</div>
                </div>
                <div className="fg-weather-metrics">
                  <span className="fg-weather-metric tabular">
                    <DropletIcon size={14} style={{ color: 'var(--brand-accent)' }} /> {data.weather.humidity}%
                  </span>
                  <span className="fg-weather-metric tabular">
                    <WindIcon size={14} style={{ color: 'var(--brand-accent)' }} /> {data.weather.windSpeed} km/h
                  </span>
                  {data.weather.pressure && (
                    <span className="fg-weather-metric tabular" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                      {data.weather.pressure} hPa
                    </span>
                  )}
                </div>
              </div>

              <div className="fg-weather-cell">
                <div className="fg-cell-head">
                  <span className="fg-cell-label">
                    {language === 'hi' ? 'छिड़काव विंडो' : 'Spray Window'}
                  </span>
                  <span className={`fg-badge ${sprayBadge.cls} tabular`}>
                    {sprayBadge.icon}
                    <span>{language === 'hi' ? sprayBadge.hi : `${sprayStatus} · ${sprayScore}/100`}</span>
                  </span>
                </div>
                <div className="fg-meter-track" aria-hidden="true">
                  <div className={`fg-meter-fill ${sprayBadge.meter}`} style={{ inlineSize: `${sprayScore}%` }} />
                </div>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>
                  {data.advice}
                </p>
              </div>

              <div className="fg-weather-cell">
                <div className="fg-cell-head">
                  <span className="fg-cell-label">
                    {language === 'hi' ? 'रोग जोखिम' : 'Disease Pressure'}
                  </span>
                  {data.weather.rain > 0
                    ? <CloudRainIcon size={16} />
                    : <SunIcon size={16} style={{ color: 'var(--brand-accent)' }} />}
                </div>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>{data.diseaseRisk?.[0]?.title}:</strong>{' '}
                  {data.diseaseRisk?.[0]?.message}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export default function Home() {
  const { language, theme } = useTheme();
  const { speakingId, toggleSpeak } = useSpeech(language);

  const heroSpeakText =
    language === 'hi'
      ? 'फार्मगुरु में आपका स्वागत है। अपनी फसल की पत्ती की फोटो लें, तुरंत बीमारी पहचानें और सही दवा की मात्रा जानें।'
      : 'Welcome to FarmGuru. Upload or capture a crop leaf photo to identify disease early and calculate tank spray dosages.';

  const crops = [
    {
      name: language === 'hi' ? 'टमाटर (Tomato)' : 'Tomato',
      diseases: language === 'hi' ? 'झुलसा रोग, पत्ती धब्बा व वायरस' : 'Early & Late Blight, Leaf Mold',
      image: 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=600&q=80'
    },
    {
      name: language === 'hi' ? 'आलू (Potato)' : 'Potato',
      diseases: language === 'hi' ? 'अगेती और पछेती झुलसा' : 'Early & Late Blight',
      image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=600&q=80'
    },
    {
      name: language === 'hi' ? 'शिमला मिर्च (Bell Pepper)' : 'Bell Pepper',
      diseases: language === 'hi' ? 'बैक्टीरियल स्पॉट व स्वास्थ्य जांच' : 'Bacterial Spot & Leaf Health',
      image: 'https://images.unsplash.com/photo-1563565375004-7cb5b9b2b2d6?w=600&q=80'
    }
  ];

  return (
    <div>
      <section className="fg-hero">
        <div className="fg-container fg-enter">
          <div className="fg-hero-grid">
            <div>
              <div className="fg-hero-meta">
                <span className="fg-status-pill">
                  <span className="fg-status-dot" aria-hidden="true" />
                  <span>{language === 'hi' ? 'टमाटर · आलू · शिमला मिर्च' : 'Tomato · Potato · Bell Pepper'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => toggleSpeak(heroSpeakText, 'hero-intro')}
                  className={`fg-speak-btn${speakingId === 'hero-intro' ? ' speaking' : ''}`}
                >
                  {speakingId === 'hero-intro' ? <StopIcon size={14} /> : <SpeakerIcon size={14} />}
                  <span>{speakingId === 'hero-intro' ? (language === 'hi' ? 'रोकें' : 'Stop') : (language === 'hi' ? 'सुनें' : 'Listen')}</span>
                </button>
              </div>

              <h1 className="fg-hero-heading">
                {language === 'hi'
                  ? 'फसल रोग की समय पर पहचान और सटीक छिड़काव सलाह।'
                  : 'Spot crop disease early. Spray with precision.'}
              </h1>

              <p className="fg-hero-lead">
                {language === 'hi'
                  ? 'पत्ती की फोटो से बीमारी पहचानें, 15L पंप के अनुसार सही दवा की मात्रा निकालें और हिंदी या अंग्रेज़ी में उपचार सुनें।'
                  : 'Diagnose foliar diseases from daylight leaf photos, calculate exact 15L pump tank dosages, and track 5-day spray weather in one workspace.'}
              </p>

              <div className="fg-hero-cta">
                <Link to="/predict" className="fg-btn fg-btn-primary fg-btn-lg">
                  <CameraIcon size={18} />
                  <span>{language === 'hi' ? 'पत्ती की जांच करें' : 'Scan Crop Leaf'}</span>
                  <ArrowRightIcon size={16} />
                </Link>
                <Link to="/agro-hub" className="fg-btn fg-btn-secondary fg-btn-lg">
                  <StoreIcon size={18} />
                  <span>{language === 'hi' ? 'दुकान व कैलकुलेटर' : 'Explore Agro Hub'}</span>
                </Link>
              </div>

              <div className="fg-hero-facts">
                <div className="fg-hero-fact">
                  <span className="fg-hero-fact-val">{language === 'hi' ? 'तुरंत जांच' : 'Leaf Inspection'}</span>
                  <span className="fg-hero-fact-lbl">{language === 'hi' ? 'अधिकतम 3 फोटो/स्कैन' : 'Up to 3 photos per scan'}</span>
                </div>
                <div className="fg-hero-fact">
                  <span className="fg-hero-fact-val">{language === 'hi' ? '15L / 20L पंप' : '15L / 20L Tank Mix'}</span>
                  <span className="fg-hero-fact-lbl">{language === 'hi' ? 'प्रति एकड़ खुराक गणना' : 'Per-acre dosage math'}</span>
                </div>
                <div className="fg-hero-fact">
                  <span className="fg-hero-fact-val">{language === 'hi' ? 'हिंदी व English' : 'EN & हिंदी Audio'}</span>
                  <span className="fg-hero-fact-lbl">{language === 'hi' ? 'प्रिंट व आवाज़ सलाह' : 'Voice & printable report'}</span>
                </div>
              </div>
            </div>

            <div className="fg-card fg-hero-showcase">
              <div className="fg-showcase-bar">
                <span className="fg-showcase-title">
                  <LeafIcon size={14} style={{ color: 'var(--brand-accent)' }} />
                  <span>{language === 'hi' ? 'फसल निरीक्षण वर्कफ़्लो' : 'Field Inspection Specimen'}</span>
                </span>
                <span style={{ color: 'var(--text-muted)' }}>
                  {language === 'hi' ? 'दिन की रोशनी' : 'Daylight Mode'}
                </span>
              </div>

              <div className="fg-hero-media">
                <img
                  src="https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=900&q=85"
                  alt="Tomato foliage in daylight field conditions"
                />
                <div className="fg-viewfinder-frame" aria-hidden="true">
                  <span className="fg-vf-corner tl" />
                  <span className="fg-vf-corner tr" />
                  <span className="fg-vf-corner bl" />
                  <span className="fg-vf-corner br" />
                </div>
                <div className="fg-media-overlay-meta">
                  <div>
                    <div className="fg-media-overlay-label">
                      {language === 'hi' ? 'रोग कवरेज' : 'Disease Coverage'}
                    </div>
                    <div className="fg-media-overlay-title">
                      {language === 'hi' ? 'अगेती व पछेती झुलसा · पत्ती धब्बा' : 'Early & Late Blight · Bacterial Spot'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="fg-pipeline-bar">
                <div className="fg-pipeline-step">
                  <span className="fg-pipeline-kicker">01</span>
                  <span className="fg-pipeline-title">{language === 'hi' ? 'पत्ती फोटो' : 'Capture Leaf'}</span>
                </div>
                <div className="fg-pipeline-step">
                  <span className="fg-pipeline-kicker">02</span>
                  <span className="fg-pipeline-title">{language === 'hi' ? 'रोग पहचान' : 'Diagnose Issue'}</span>
                </div>
                <div className="fg-pipeline-step">
                  <span className="fg-pipeline-kicker">03</span>
                  <span className="fg-pipeline-title">{language === 'hi' ? 'टैंक व दवा मात्रा' : 'Dose & Treat'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="fg-action-grid" aria-label="Quick Tools">
            <Link to="/predict" className="fg-action-tile">
              <div className="fg-action-icon"><CameraIcon size={19} /></div>
              <div>
                <strong className="fg-action-title">{language === 'hi' ? 'पत्ती जांचें' : 'Scan Leaf'}</strong>
                <span className="fg-action-desc">{language === 'hi' ? 'फोटो से पहचान' : 'Photo diagnostics'}</span>
              </div>
            </Link>

            <a href="#weather-section" className="fg-action-tile">
              <div className="fg-action-icon"><SunIcon size={19} /></div>
              <div>
                <strong className="fg-action-title">{language === 'hi' ? 'मौसम व छिड़काव' : '5-Day Weather'}</strong>
                <span className="fg-action-desc">{language === 'hi' ? '5 दिन का ग्राफ' : 'Spray & risk graph'}</span>
              </div>
            </a>

            <Link to="/agro-hub?tab=shops" className="fg-action-tile">
              <div className="fg-action-icon"><StoreIcon size={19} /></div>
              <div>
                <strong className="fg-action-title">{language === 'hi' ? 'खाद दुकानें' : 'Agro Shops'}</strong>
                <span className="fg-action-desc">{language === 'hi' ? 'नज़दीकी केंद्र' : 'Nearby licensed stores'}</span>
              </div>
            </Link>

            <Link to="/agro-hub?tab=calculator" className="fg-action-tile">
              <div className="fg-action-icon"><CalculatorIcon size={19} /></div>
              <div>
                <strong className="fg-action-title">{language === 'hi' ? 'टैंक खुराक' : 'Tank Mix & ROI'}</strong>
                <span className="fg-action-desc">{language === 'hi' ? '15L पंप गणना' : 'Dosage & margin math'}</span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <WeatherRow language={language} theme={theme} speakingId={speakingId} toggleSpeak={toggleSpeak} />

      <section className="fg-container fg-section">
        <div className="fg-section-head">
          <div>
            <span className="fg-eyebrow">{language === 'hi' ? 'समर्थित फसलें' : 'Supported Crops'}</span>
            <h2 className="fg-title">{language === 'hi' ? 'फसल चुनें और जांच शुरू करें' : 'Select a crop to inspect'}</h2>
          </div>
          <Link to="/agro-hub?tab=crops" className="fg-btn fg-btn-secondary fg-btn-sm">
            <span>{language === 'hi' ? 'सभी फसल गाइड' : 'All Crop Guides'}</span>
            <ArrowRightIcon size={14} />
          </Link>
        </div>

        <div className="fg-crop-grid">
          {crops.map((crop) => (
            <article key={crop.name} className="fg-card fg-card-interactive fg-crop-card">
              <div className="fg-crop-media">
                <img src={crop.image} alt={crop.name} loading="lazy" />
              </div>
              <div className="fg-crop-row">
                <div>
                  <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700 }}>{crop.name}</h3>
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBlockStart: 2 }}>
                    {crop.diseases}
                  </p>
                </div>
                <Link to="/predict" className="fg-btn fg-btn-soft fg-btn-sm" style={{ flexShrink: 0 }}>
                  <CameraIcon size={14} />
                  <span>{language === 'hi' ? 'जांचें' : 'Scan'}</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
