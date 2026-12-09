import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useNavigate, Link } from 'react-router-dom';
import API from '../services/api.js';
import Loader from '../components/Loader.jsx';
import { SkeletonCards } from '../components/Skeleton.jsx';
import FormattedText from '../components/FormattedText.jsx';
import { formatDate } from '../services/helpers.js';
import toast from 'react-hot-toast';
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
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CalendarIcon,
  CameraIcon,
  CheckCircleIcon,
  CloseIcon,
  DropletIcon,
  LeafIcon,
  MapPinIcon,
  RefreshIcon,
  ShieldCheckIcon,
  SpeakerIcon,
  StoreIcon,
  SunIcon,
  TrendUpIcon,
  WindIcon
} from '../components/Icons.jsx';
import '../styles/Dashboard.css';

function Dashboard() {
  const { user, isAuthenticated } = useAuth();
  const { language, theme } = useTheme();
  const navigate = useNavigate();

  const [section, setSection] = useState('overview');
  const [stats, setStats] = useState(null);
  const [recentScans, setRecentScans] = useState([]);
  const [weather, setWeather] = useState(null);
  const [sprayWindow, setSprayWindow] = useState(null);
  const [diseaseRisk, setDiseaseRisk] = useState([]);
  const [forecast, setForecast] = useState([]);
  const [weatherWarning, setWeatherWarning] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherChartMode, setWeatherChartMode] = useState('climate');
  const [mandiPrices, setMandiPrices] = useState([]);
  const [loading, setLoading] = useState(true);

  const [tasks, setTasks] = useState([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDate, setNewTaskDate] = useState(() => new Date().toLocaleDateString('en-CA'));
  const [newTaskCategory, setNewTaskCategory] = useState('spray');
  const [taskFilter, setTaskFilter] = useState('all');

  const [govLang, setGovLang] = useState(language);
  const [govSchemes, setGovSchemes] = useState('');
  const [govPesticides, setGovPesticides] = useState('');
  const [loadingSchemes, setLoadingSchemes] = useState(false);
  const [schemeTab, setSchemeTab] = useState('schemes');

  const [planLang, setPlanLang] = useState(language);
  const [cropInput, setCropInput] = useState('');
  const [smartPlan, setSmartPlan] = useState('');
  const [smartPlanSummary, setSmartPlanSummary] = useState('');
  const [planLoading, setPlanLoading] = useState(false);
  const [planChatHistory, setPlanChatHistory] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const chartColors = {
    primary: theme === 'dark' ? '#34d399' : '#15803d',
    primaryFill: theme === 'dark' ? 'rgba(52, 211, 153, 0.18)' : 'rgba(21, 128, 61, 0.14)',
    secondary: theme === 'dark' ? '#38bdf8' : '#0369a1',
    amber: theme === 'dark' ? '#f59e0b' : '#b45309',
    msp: theme === 'dark' ? '#475569' : '#94a3b8',
    grid: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(13, 25, 18, 0.08)',
    tick: theme === 'dark' ? '#7f9187' : '#596960'
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    fetchDashboardData();
    fetchTasks();
    initWeatherAndMandi();
    fetchGovtContent(govLang);
  }, [isAuthenticated]);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, historyRes] = await Promise.all([
        API.get('/detection/dashboard'),
        API.get('/detection/history')
      ]);
      setStats(statsRes.data.stats);
      setRecentScans((historyRes.data.history || []).slice(0, 4));
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await API.get('/farm/tasks');
      if (res.data?.success) setTasks(res.data.tasks || []);
    } catch {
      // ignore
    }
  };

  const addTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskDate) return toast.error('Enter task and date');
    try {
      const res = await API.post('/farm/tasks', {
        title: newTaskTitle.trim(),
        dueDate: newTaskDate,
        category: newTaskCategory
      });
      if (res.data?.success) {
        setTasks((prev) => [...prev, res.data.task].sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
        setNewTaskTitle('');
        toast.success('Reminder saved');
      }
    } catch {
      toast.error('Could not save task');
    }
  };

  const handleToggleTask = async (id) => {
    try {
      const res = await API.patch(`/farm/tasks/${id}/toggle`);
      if (res.data?.success) setTasks((prev) => prev.map((t) => (t._id === id ? res.data.task : t)));
    } catch {
      toast.error('Update failed');
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      await API.delete(`/farm/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch {
      toast.error('Delete failed');
    }
  };

  const initWeatherAndMandi = () => {
    const cachedLat = localStorage.getItem('farmguru_lat');
    const cachedLon = localStorage.getItem('farmguru_lon');
    if (cachedLat && cachedLon) {
      fetchWeatherByCoords(cachedLat, cachedLon);
      return;
    }
    if (user?.location?.city) {
      fetchWeatherByCity(user.location.city);
      return;
    }
    if (navigator.geolocation) {
      setWeatherLoading(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          localStorage.setItem('farmguru_lat', latitude);
          localStorage.setItem('farmguru_lon', longitude);
          fetchWeatherByCoords(latitude, longitude);
        },
        () => fetchWeatherByCity('Lucknow'),
        { timeout: 8000 }
      );
    } else {
      fetchWeatherByCity('Lucknow');
    }
  };

  const fetchWeatherByCity = async (city) => {
    setWeatherLoading(true);
    try {
      const res = await API.get(`/weather/city/${encodeURIComponent(city)}`);
      if (res.data?.success) {
        setWeather(res.data.weather);
        setSprayWindow(res.data.sprayWindow);
        setDiseaseRisk(res.data.diseaseRisk || []);
        setForecast(res.data.forecast || []);
        fetchMandiPrices(res.data.weather.city);
      }
    } catch {
      fetchMandiPrices();
    } finally {
      setWeatherLoading(false);
    }
  };

  const fetchWeatherByCoords = async (lat, lon) => {
    setWeatherLoading(true);
    try {
      const [curRes, foreRes] = await Promise.all([
        API.get(`/weather/current/${lat}/${lon}`),
        API.get(`/weather/forecast/${lat}/${lon}`)
      ]);
      if (curRes.data?.success) {
        setWeather(curRes.data.weather);
        setSprayWindow(curRes.data.sprayWindow);
        setDiseaseRisk(curRes.data.diseaseRisk || []);
        fetchMandiPrices(curRes.data.weather.city);
      }
      if (foreRes.data?.success) {
        const list = foreRes.data.forecast || [];
        setForecast(list);
        const bad = list.find(
          (d, idx) => idx < 2 && (d.alert?.severity === 'critical' || d.description?.toLowerCase().includes('storm') || d.temp > 40)
        );
        if (bad) setWeatherWarning(bad);
      }
    } catch {
      fetchMandiPrices();
    } finally {
      setWeatherLoading(false);
    }
  };

  const fetchMandiPrices = async (cityName) => {
    try {
      const url = cityName ? `/mandi/prices?location=${encodeURIComponent(cityName)}` : '/mandi/prices';
      const res = await API.get(url);
      if (res.data?.success) setMandiPrices(res.data.prices || []);
    } catch {
      // ignore
    }
  };

  const fetchGovtContent = async (lang) => {
    setLoadingSchemes(true);
    try {
      const [sRes, pRes] = await Promise.all([
        API.post('/chatbot/schemes', { category: 'general', state: user?.location?.state || 'India', language: lang }),
        API.post('/chatbot/pesticides', { state: user?.location?.state || 'India', language: lang })
      ]);
      if (sRes.data?.success) setGovSchemes(sRes.data.schemes);
      if (pRes.data?.success) setGovPesticides(pRes.data.pesticides);
    } catch {
      // ignore
    } finally {
      setLoadingSchemes(false);
    }
  };

  const generateSmartPlan = async (e, overrideCrop = null) => {
    if (e) e.preventDefault();
    const targetCrop = (overrideCrop ?? cropInput).trim();
    if (!targetCrop) return toast.error('Enter a crop name');
    if (overrideCrop) setCropInput(overrideCrop);
    setPlanLoading(true);
    try {
      const res = await API.post('/chatbot/smart-plan', {
        crop: targetCrop,
        location: weather?.city || user?.location?.city || 'India',
        language: planLang
      });
      if (res.data?.success) {
        setSmartPlanSummary(res.data.summary || '');
        setSmartPlan(res.data.plan || res.data.fullPlan);
        setPlanChatHistory([
          {
            role: 'system',
            msg: `Ask any question about growing ${targetCrop}.`
          }
        ]);
        toast.success('Crop plan ready');
      }
    } catch {
      toast.error('Failed to generate crop plan');
    } finally {
      setPlanLoading(false);
    }
  };

  const handlePlanChat = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const question = chatInput.trim();
    setChatInput('');
    setChatLoading(true);
    setPlanChatHistory((prev) => [...prev, { role: 'user', msg: question }]);
    try {
      const res = await API.post('/chatbot/smart-plan-chat', {
        question,
        crop: cropInput,
        location: weather?.city || 'India',
        language: planLang
      });
      if (res.data?.success) {
        setPlanChatHistory((prev) => [...prev, { role: 'agent', msg: res.data.reply }]);
      }
    } catch {
      toast.error('Chat failed');
    } finally {
      setChatLoading(false);
    }
  };

  const speakAlert = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  };

  if (loading) return <Loader text="Loading workspace..." />;

  const tooltipStyle = {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: 'var(--text-xs)'
  };

  const totalScans = stats?.totalScans || 0;
  const healthyScans = stats?.healthyScans || 0;
  const diseasedScans = stats?.diseasedScans || 0;
  const resolvedScans = stats?.resolvedScans || 0;
  const healthyRate = totalScans > 0 ? Math.round((healthyScans / totalScans) * 100) : 0;
  const sprayScore = sprayWindow?.score ?? 85;
  const sprayStatus = sprayWindow?.status || 'Ideal';
  const sprayMeterClass = sprayStatus === 'Ideal' ? 'is-ok' : sprayStatus === 'Caution' ? 'is-warn' : 'is-err';
  const fiveDayForecast = forecast.slice(0, 5);
  const filteredTasks = tasks.filter((t) => (taskFilter === 'all' ? true : t.category === taskFilter));
  const topGainer = [...mandiPrices].sort((a, b) => (b.changePercent || 0) - (a.changePercent || 0))[0];

  return (
    <div className="dashboard-container">
      <div className="dashboard-wrapper fg-enter">
        {weatherWarning && (
          <div role="alert" className="dashboard-alert">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 'var(--text-sm)' }}>
              <AlertTriangleIcon size={17} />
              <span><strong>Weather Alert:</strong> {weatherWarning.description} expected around {weatherWarning.date}.</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => speakAlert(`Weather alert: ${weatherWarning.description} around ${weatherWarning.date}`)}
                className="fg-speak-btn"
              >
                <SpeakerIcon size={14} /> Listen
              </button>
              <button type="button" onClick={() => setWeatherWarning(null)} className="fg-btn fg-btn-secondary fg-btn-sm">
                Dismiss
              </button>
            </div>
          </div>
        )}

        <div className="dashboard-header">
          <div className="dashboard-title-group">
            <span className="fg-eyebrow">{language === 'hi' ? 'फार्म संचालन केंद्र' : 'Field Operations'}</span>
            <h1>{language === 'hi' ? 'किसान डैशबोर्ड' : 'Farmer Dashboard'}</h1>
            <div className="dashboard-meta-row">
              <span className="fg-badge fg-badge-neutral">{user?.name}</span>
              <span className="fg-badge fg-badge-neutral">
                <MapPinIcon size={12} /> {weather?.city || user?.location?.city || 'India'}
              </span>
              {user?.farmSize ? <span className="fg-badge fg-badge-neutral tabular">{user.farmSize} Acres</span> : null}
              {user?.soilType ? <span className="fg-badge fg-badge-neutral">{user.soilType} soil</span> : null}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/predict" className="fg-btn fg-btn-primary">
              <CameraIcon size={16} />
              <span>{language === 'hi' ? 'पत्ती जांचें' : 'Scan Leaf'}</span>
            </Link>
            <Link to="/agro-hub" className="fg-btn fg-btn-secondary">
              <StoreIcon size={16} />
              <span>{language === 'hi' ? 'दुकान व टूल्स' : 'Agro Hub'}</span>
            </Link>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div>
              <div className="stat-label">{language === 'hi' ? 'कुल जांच' : 'Total Scans'}</div>
              <p className="stat-value total">{totalScans}</p>
              <p className="stat-meta">{language === 'hi' ? 'सभी खेत नमूने' : 'Recorded leaf inspections'}</p>
            </div>
            <div className="stat-icon"><CameraIcon size={18} /></div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">{language === 'hi' ? 'स्वस्थ फसल' : 'Healthy'}</div>
              <p className="stat-value healthy">{healthyScans}</p>
              <p className="stat-meta tabular">
                {totalScans > 0 ? `${healthyRate}% healthy rate` : (language === 'hi' ? 'अभी कोई डेटा नहीं' : 'No scans recorded')}
              </p>
            </div>
            <div className="stat-icon is-ok"><CheckCircleIcon size={18} /></div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">{language === 'hi' ? 'रोग मिले' : 'Diseased'}</div>
              <p className="stat-value diseased">{diseasedScans}</p>
              <p className="stat-meta">
                {diseasedScans > 0
                  ? (language === 'hi' ? 'उपचार व निगरानी' : 'Flagged for treatment')
                  : (language === 'hi' ? 'कोई रोग नहीं' : 'No active detections')}
              </p>
            </div>
            <div className="stat-icon is-err"><AlertTriangleIcon size={18} /></div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">{language === 'hi' ? 'ठीक हुए' : 'Resolved'}</div>
              <p className="stat-value resolved">{resolvedScans}</p>
              <p className="stat-meta">
                {language === 'hi' ? 'उपचार पूर्ण' : 'Marked recovered'}
              </p>
            </div>
            <div className="stat-icon is-warn"><ShieldCheckIcon size={18} /></div>
          </div>
        </div>

        <div className="fg-tabs" role="tablist" aria-label="Dashboard sections" style={{ marginBlockEnd: 20 }}>
          {[
            { id: 'overview', icon: <SunIcon size={15} />, label: language === 'hi' ? 'मुख्य सारांश' : 'Overview' },
            { id: 'mandi', icon: <TrendUpIcon size={15} />, label: language === 'hi' ? 'मंडी भाव' : 'Market Prices' },
            { id: 'planner', icon: <LeafIcon size={15} />, label: language === 'hi' ? 'फसल योजना' : 'Crop Planner' },
            { id: 'schemes', icon: <ShieldCheckIcon size={15} />, label: language === 'hi' ? 'योजना व दवाएं' : 'Schemes & Pesticides' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={section === t.id}
              onClick={() => setSection(t.id)}
              className={`fg-tab${section === t.id ? ' active' : ''}`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {section === 'overview' && (
          <div className="dashboard-two-col">
            <section className="info-card">
              <div className="info-card-header">
                <h2><SunIcon size={16} style={{ color: 'var(--brand-accent)' }} /> {language === 'hi' ? 'मौसम, छिड़काव व 5-दिन विश्लेषण' : 'Weather & 5-Day Analysis'}</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {sprayWindow && (
                    <span className={`fg-badge ${sprayStatus === 'Ideal' ? 'fg-badge-healthy' : sprayStatus === 'Caution' ? 'fg-badge-warn' : 'fg-badge-danger'} tabular`}>
                      {sprayStatus} · {sprayScore}/100
                    </span>
                  )}
                  <button type="button" onClick={initWeatherAndMandi} className="fg-icon-btn" aria-label="Refresh weather" style={{ minBlockSize: 30, minInlineSize: 30, padding: '0 7px' }}>
                    <RefreshIcon size={13} />
                  </button>
                </div>
              </div>
              <div className="info-card-body">
                {weatherLoading ? (
                  <SkeletonCards count={1} label="Loading weather" />
                ) : weather ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBlockEnd: 12, gap: 10 }}>
                      <div>
                        <div className="tabular" style={{ fontSize: 'var(--text-3xl)', fontWeight: 700, lineHeight: 1.05 }}>
                          {weather.temperature}°C
                        </div>
                        <div style={{ color: 'var(--text-secondary)', textTransform: 'capitalize', fontSize: 'var(--text-sm)', marginBlockStart: 4 }}>
                          {weather.description} · {weather.city}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakAlert(`${weather.city} weather is ${weather.temperature} degrees, ${weather.description}. Spray window is ${sprayStatus}.`)}
                        className="fg-speak-btn"
                      >
                        <SpeakerIcon size={14} />
                        <span>{language === 'hi' ? 'सुनें' : 'Listen'}</span>
                      </button>
                    </div>

                    {sprayWindow && (
                      <div style={{ marginBlockEnd: 14 }}>
                        <div className="fg-meter-track" aria-hidden="true">
                          <div className={`fg-meter-fill ${sprayMeterClass}`} style={{ inlineSize: `${sprayScore}%` }} />
                        </div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                          {sprayWindow.reasons?.[0]}
                        </div>
                      </div>
                    )}

                    <div className="fg-weather-stat-strip">
                      <div>
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', display: 'block' }}>Humidity</span>
                        <strong className="tabular" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <DropletIcon size={13} style={{ color: 'var(--brand-accent)' }} /> {weather.humidity}%
                        </strong>
                      </div>
                      <div>
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', display: 'block' }}>Wind</span>
                        <strong className="tabular" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <WindIcon size={13} style={{ color: 'var(--brand-accent)' }} /> {weather.windSpeed} km/h
                        </strong>
                      </div>
                      <div>
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', display: 'block' }}>Feels Like</span>
                        <strong className="tabular">{weather.feelsLike}°C</strong>
                      </div>
                      <div>
                        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', display: 'block' }}>Pressure</span>
                        <strong className="tabular">{weather.pressure || 1012} hPa</strong>
                      </div>
                    </div>

                    {diseaseRisk[0] && (
                      <div className="fg-summary-callout" style={{ marginBlockEnd: 16 }}>
                        <strong>{diseaseRisk[0].title}:</strong> {diseaseRisk[0].message}
                      </div>
                    )}

                    {fiveDayForecast.length > 0 && (
                      <div style={{ display: 'grid', gap: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <strong style={{ fontSize: 'var(--text-xs)', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }}>
                            {language === 'hi' ? '5 दिन का मौसम चार्ट' : '5-Day Forecast'}
                          </strong>
                          <div className="fg-tabs">
                            <button
                              type="button"
                              onClick={() => setWeatherChartMode('climate')}
                              className={`fg-tab${weatherChartMode === 'climate' ? ' active' : ''}`}
                              style={{ minBlockSize: 28, padding: '3px 10px', fontSize: 'var(--text-xs)' }}
                            >
                              Temp &amp; Humidity
                            </button>
                            <button
                              type="button"
                              onClick={() => setWeatherChartMode('wind')}
                              className={`fg-tab${weatherChartMode === 'wind' ? ' active' : ''}`}
                              style={{ minBlockSize: 28, padding: '3px 10px', fontSize: 'var(--text-xs)' }}
                            >
                              Wind &amp; Rain
                            </button>
                          </div>
                        </div>

                        <div style={{ blockSize: 175 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            {weatherChartMode === 'climate' ? (
                              <AreaChart data={fiveDayForecast} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="date" tick={{ fontSize: 11, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 11, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Area type="monotone" name="Temp (°C)" dataKey="temp" stroke={chartColors.primary} strokeWidth={2} fill={chartColors.primaryFill} />
                                <Area type="monotone" name="Humidity (%)" dataKey="humidity" stroke={chartColors.secondary} strokeWidth={1.75} fill="none" strokeDasharray="4 4" />
                              </AreaChart>
                            ) : (
                              <BarChart data={fiveDayForecast} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                                <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="date" tick={{ fontSize: 11, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 11, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={tooltipStyle} />
                                <Bar dataKey="windSpeed" name="Wind (km/h)" fill={chartColors.amber} radius={[4, 4, 0, 0]} barSize={20} />
                                <Bar dataKey="rain" name="Rain (mm)" fill={chartColors.secondary} radius={[4, 4, 0, 0]} barSize={20} />
                              </BarChart>
                            )}
                          </ResponsiveContainer>
                        </div>

                        <div className="fg-forecast-strip">
                          {fiveDayForecast.map((d, i) => (
                            <div key={i} className="fg-forecast-day">
                              <span className="fg-forecast-date">{d.date}</span>
                              <strong className="fg-forecast-temp tabular">{d.temp}°C</strong>
                              <span className="fg-forecast-meta">{d.description}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <button type="button" onClick={initWeatherAndMandi} className="fg-btn fg-btn-primary">Load Weather</button>
                )}
              </div>
            </section>

            <div style={{ display: 'grid', gap: 18 }}>
              <section className="info-card">
                <div className="info-card-header">
                  <h2><CalendarIcon size={16} style={{ color: 'var(--brand-accent)' }} /> {language === 'hi' ? 'खेती कैलेंडर' : 'Farm Calendar'}</h2>
                  <span className="fg-badge fg-badge-info tabular">{tasks.filter((t) => !t.completed).length} Pending</span>
                </div>
                <div className="info-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <form onSubmit={addTask} style={{ display: 'grid', gap: 8 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <input type="date" className="fg-input" aria-label="Task due date" value={newTaskDate} onChange={(e) => setNewTaskDate(e.target.value)} required />
                      <select className="fg-select" aria-label="Task category" value={newTaskCategory} onChange={(e) => setNewTaskCategory(e.target.value)}>
                        <option value="spray">Spray</option>
                        <option value="irrigation">Irrigation</option>
                        <option value="fertilizer">Fertilizer</option>
                        <option value="scouting">Scouting</option>
                        <option value="harvest">Harvest</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input type="text" className="fg-input" placeholder={language === 'hi' ? 'नया कार्य लिखें...' : 'Add reminder (e.g. Water Plot A)'} value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} />
                      <button type="submit" className="fg-btn fg-btn-primary fg-btn-sm">Add</button>
                    </div>
                  </form>

                  {tasks.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {['all', 'spray', 'irrigation', 'fertilizer', 'harvest'].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setTaskFilter(cat)}
                          className={`fg-btn fg-btn-sm ${taskFilter === cat ? 'fg-btn-soft' : 'fg-btn-secondary'}`}
                          style={{ minBlockSize: 28, padding: '2px 10px', textTransform: 'capitalize' }}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="fg-task-list">
                    {filteredTasks.length > 0 ? filteredTasks.map((t) => (
                      <div key={t._id} className={`fg-task-row${t.completed ? ' is-done' : ''}`}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', flex: 1 }}>
                          <input type="checkbox" checked={t.completed} onChange={() => handleToggleTask(t._id)} style={{ inlineSize: 16, blockSize: 16 }} />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', textDecoration: t.completed ? 'line-through' : 'none' }}>{t.title}</div>
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                              {t.category} · {new Date(t.dueDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                            </div>
                          </div>
                        </label>
                        <button type="button" onClick={() => handleDeleteTask(t._id)} aria-label="Delete task" style={{ background: 'transparent', border: 'none', color: 'var(--status-err-fg)', padding: 4 }}>
                          <CloseIcon size={14} />
                        </button>
                      </div>
                    )) : (
                      <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', textAlign: 'center', padding: '12px 0' }}>
                        No tasks scheduled.
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <section className="info-card">
                <div className="info-card-header">
                  <h2><CameraIcon size={16} style={{ color: 'var(--brand-accent)' }} /> {language === 'hi' ? 'हाल की फसल जांच' : 'Recent Leaf Scans'}</h2>
                  <Link to="/history" style={{ fontSize: 'var(--text-xs)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    All <ArrowRightIcon size={13} />
                  </Link>
                </div>
                <div className="info-card-body">
                  {recentScans.length > 0 ? (
                    <div style={{ display: 'grid', gap: 8 }}>
                      {recentScans.map((scan) => (
                        <div key={scan._id} className="fg-task-row">
                          <div>
                            <strong style={{ fontSize: 'var(--text-sm)', display: 'block' }}>
                              {scan.results?.[0]?.diseaseName || 'Leaf Scan'}
                            </strong>
                            <span className="tabular" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                              {formatDate(scan.createdAt)} · {scan.results?.[0]?.confidence || 0}%
                            </span>
                          </div>
                          <span className={`fg-badge ${scan.overallResult === 'Healthy' ? 'fg-badge-healthy' : 'fg-badge-danger'}`}>
                            {scan.overallResult}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                      No scans yet. <Link to="/predict">Scan your first leaf</Link>
                    </p>
                  )}
                </div>
              </section>

              <section className="info-card">
                <div className="info-card-header">
                  <h2><TrendUpIcon size={16} style={{ color: 'var(--brand-accent)' }} /> {language === 'hi' ? 'मंडी भाव झलक' : 'Market Snapshot'}</h2>
                  <button
                    type="button"
                    onClick={() => setSection('mandi')}
                    style={{ background: 'transparent', border: 'none', color: 'var(--brand-accent)', fontSize: 'var(--text-xs)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    Full Board <ArrowRightIcon size={13} />
                  </button>
                </div>
                <div className="info-card-body">
                  {mandiPrices.length > 0 ? (
                    <div className="mandi-snapshot-grid">
                      {mandiPrices.slice(0, 4).map((item, idx) => (
                        <div key={idx} className="mandi-item">
                          <div className="mandi-crop-name">{item.crop}</div>
                          <div className="mandi-price">
                            <span>₹{item.price}</span>
                            <span
                              className={`fg-badge ${item.trend === 'up' ? 'fg-badge-healthy' : item.trend === 'down' ? 'fg-badge-danger' : 'fg-badge-neutral'}`}
                              style={{ padding: '2px 6px', fontSize: '0.68rem' }}
                            >
                              {item.changePercent !== undefined ? `${item.changePercent > 0 ? '+' : ''}${item.changePercent}%` : item.trend}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <SkeletonCards count={2} label="Loading market snapshot" />
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {section === 'mandi' && (
          <section className="info-card">
            <div className="info-card-header">
              <h2><TrendUpIcon size={17} style={{ color: 'var(--brand-accent)' }} /> {language === 'hi' ? 'मंडी भाव व सरकारी MSP' : 'Mandi Rates & MSP Comparison'}</h2>
              <span className="fg-badge fg-badge-healthy"><MapPinIcon size={13} /> {weather?.city || 'India'}</span>
            </div>
            <div className="info-card-body">
              {mandiPrices.length > 0 ? (
                <div style={{ display: 'grid', gap: 20 }}>
                  <div className="mandi-summary-row">
                    <div className="fg-panel-muted" style={{ padding: 14 }}>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Tracked Commodities</div>
                      <strong className="tabular" style={{ fontSize: 'var(--text-xl)' }}>{mandiPrices.length} Crops</strong>
                    </div>
                    {topGainer && (
                      <div className="fg-panel-muted" style={{ padding: 14 }}>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Strongest Daily Move</div>
                        <strong className="tabular" style={{ fontSize: 'var(--text-xl)', color: 'var(--brand-accent)' }}>
                          {topGainer.crop} ({topGainer.changePercent > 0 ? `+${topGainer.changePercent}%` : topGainer.trend})
                        </strong>
                      </div>
                    )}
                    <div className="fg-panel-muted" style={{ padding: 14 }}>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Above MSP</div>
                      <strong className="tabular" style={{ fontSize: 'var(--text-xl)' }}>
                        {mandiPrices.filter((m) => m.msp && m.price >= m.msp).length} / {mandiPrices.filter((m) => m.msp).length} MSP Crops
                      </strong>
                    </div>
                  </div>

                  <div style={{ blockSize: 235 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={mandiPrices} margin={{ top: 6, right: 10, left: -10, bottom: 0 }}>
                        <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="crop" tick={{ fontSize: 12, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="price" name="Mandi Price (₹/qtl)" fill={chartColors.primary} radius={[4, 4, 0, 0]} barSize={22} />
                        <Bar dataKey="msp" name="Govt MSP (₹/qtl)" fill={chartColors.msp} radius={[4, 4, 0, 0]} barSize={22} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="fg-table-wrap" tabIndex={0} role="region" aria-label="Mandi rates table">
                    <table className="fg-table fg-table-responsive">
                      <caption>Spot rates per quintal compared with MSP reference</caption>
                      <thead>
                        <tr>
                          <th scope="col">Crop</th>
                          <th scope="col">Mandi Rate</th>
                          <th scope="col">Day Range</th>
                          <th scope="col">MSP Reference</th>
                          <th scope="col">Trend</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mandiPrices.map((item, idx) => {
                          const deltaMsp = item.msp ? item.price - item.msp : null;
                          return (
                            <tr key={idx}>
                              <td data-label="Crop" style={{ fontWeight: 600 }}>{item.crop}</td>
                              <td data-label="Mandi Rate" className="tabular" style={{ fontWeight: 700, color: 'var(--brand-accent)' }}>₹{item.price} / qtl</td>
                              <td data-label="Day Range" className="tabular" style={{ color: 'var(--text-secondary)' }}>
                                {item.minPrice && item.maxPrice ? `₹${item.minPrice}–₹${item.maxPrice}` : '—'}
                              </td>
                              <td data-label="MSP Reference" className="tabular" style={{ color: 'var(--text-secondary)' }}>
                                {item.msp ? (
                                  <>
                                    ₹{item.msp}
                                    {deltaMsp !== null && (
                                      <span style={{ marginInlineStart: 6, fontSize: 'var(--text-xs)', color: deltaMsp >= 0 ? 'var(--brand-accent)' : 'var(--status-err-fg)' }}>
                                        ({deltaMsp >= 0 ? `+₹${deltaMsp}` : `-₹${Math.abs(deltaMsp)}`})
                                      </span>
                                    )}
                                  </>
                                ) : '—'}
                              </td>
                              <td data-label="Trend">
                                <span className={`fg-badge ${item.trend === 'up' ? 'fg-badge-healthy' : item.trend === 'down' ? 'fg-badge-danger' : 'fg-badge-warn'}`}>
                                  {item.trend === 'up' ? '▲ Rising' : item.trend === 'down' ? '▼ Softening' : '• Steady'}
                                  {item.changePercent !== undefined ? ` (${item.changePercent > 0 ? `+${item.changePercent}` : item.changePercent}%)` : ''}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <SkeletonCards count={3} label="Loading mandi prices" />
              )}
            </div>
          </section>
        )}

        {section === 'planner' && (
          <section className="fg-card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBlockEnd: 14 }}>
              <div>
                <h2 style={{ marginBlockEnd: 2 }}>{language === 'hi' ? 'फसल योजना' : 'Crop Planner'}</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
                  Generate a sowing-to-harvest schedule for {weather?.city || 'India'}.
                </p>
              </div>
              <div className="fg-tabs">
                <button type="button" onClick={() => setPlanLang('hi')} className={`fg-tab${planLang === 'hi' ? ' active' : ''}`}>हिंदी</button>
                <button type="button" onClick={() => setPlanLang('en')} className={`fg-tab${planLang === 'en' ? ' active' : ''}`}>English</button>
              </div>
            </div>

            <div className="fg-quick-crop-chips">
              {['Tomato', 'Potato', 'Bell Pepper', 'Wheat', 'Rice', 'Onion'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => generateSmartPlan(null, c)}
                  className="fg-btn fg-btn-secondary fg-btn-sm"
                >
                  {c}
                </button>
              ))}
            </div>

            <form onSubmit={generateSmartPlan} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBlockEnd: 18 }}>
              <input
                type="text"
                className="fg-input"
                style={{ flex: '1 1 260px' }}
                placeholder="Enter crop name (e.g. Tomato, Wheat, Potato)"
                value={cropInput}
                onChange={(e) => setCropInput(e.target.value)}
              />
              <button type="submit" className="fg-btn fg-btn-primary" disabled={planLoading}>
                {planLoading ? <><span className="fg-spinner" /> Generating...</> : 'Generate Plan'}
              </button>
            </form>

            {smartPlan && (
              <div style={{ display: 'grid', gap: 16 }}>
                {smartPlanSummary && (
                  <div className="fg-panel-muted" style={{ background: 'var(--status-info-bg)', color: 'var(--status-info-fg)', padding: 16 }}>
                    <strong style={{ display: 'block', marginBlockEnd: 4 }}>Summary — {cropInput}</strong>
                    <p style={{ fontSize: 'var(--text-sm)' }}>{smartPlanSummary}</p>
                  </div>
                )}

                <div className="fg-panel-muted" style={{ padding: 20 }}>
                  <FormattedText text={smartPlan} />
                </div>

                <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                  <div style={{ padding: '10px 14px', background: 'var(--bg-subtle)', fontWeight: 600, fontSize: 'var(--text-sm)', borderBlockEnd: '1px solid var(--border-subtle)' }}>
                    Follow-up Questions
                  </div>
                  <div style={{ maxBlockSize: 220, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {planChatHistory.map((m, i) => (
                      <div key={i} className={`fg-qa-msg ${m.role === 'user' ? 'is-user' : 'is-bot'}`}>
                        {m.msg}
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8, padding: 10, borderBlockStart: '1px solid var(--border-subtle)' }}>
                    <input
                      type="text"
                      className="fg-input"
                      placeholder="Ask about spacing, drip schedule, or seeds..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.nativeEvent.isComposing) handlePlanChat();
                      }}
                    />
                    <button type="button" onClick={handlePlanChat} disabled={chatLoading} className="fg-btn fg-btn-primary">
                      {chatLoading ? '...' : 'Ask'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {section === 'schemes' && (
          <section className="fg-card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBlockEnd: 16 }}>
              <div className="fg-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={schemeTab === 'schemes'} onClick={() => setSchemeTab('schemes')} className={`fg-tab${schemeTab === 'schemes' ? ' active' : ''}`}>Farmer Schemes</button>
                <button type="button" role="tab" aria-selected={schemeTab === 'pesticides'} onClick={() => setSchemeTab('pesticides')} className={`fg-tab${schemeTab === 'pesticides' ? ' active' : ''}`}>Approved Pesticides</button>
              </div>

              <div className="fg-tabs">
                <button type="button" onClick={() => { setGovLang('hi'); fetchGovtContent('hi'); }} className={`fg-tab${govLang === 'hi' ? ' active' : ''}`}>हिंदी</button>
                <button type="button" onClick={() => { setGovLang('en'); fetchGovtContent('en'); }} className={`fg-tab${govLang === 'en' ? ' active' : ''}`}>English</button>
              </div>
            </div>

            {loadingSchemes ? (
              <SkeletonCards count={2} label="Loading schemes and approved pesticides" />
            ) : (
              <div className="fg-panel-muted" style={{ padding: 20 }}>
                <FormattedText text={schemeTab === 'schemes' ? govSchemes : govPesticides} />
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
