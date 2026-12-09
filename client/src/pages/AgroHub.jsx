import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import API from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { SkeletonCards } from '../components/Skeleton.jsx';
import toast from 'react-hot-toast';
import {
  BookIcon,
  CalculatorIcon,
  CheckCircleIcon,
  CloseIcon,
  LeafIcon,
  MapPinIcon,
  PhoneIcon,
  StoreIcon
} from '../components/Icons.jsx';

const VALID_TABS = new Set(['shops', 'crops', 'calculator', 'plots']);

export default function AgroHub() {
  const { isAuthenticated } = useAuth();
  const { language } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get('tab');
  const tab = VALID_TABS.has(paramTab) ? paramTab : 'shops';

  const setTab = (nextTab) => {
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const [shops, setShops] = useState([]);
  const [shopsLoading, setShopsLoading] = useState(false);

  const [crops, setCrops] = useState([]);
  const [selectedCropGuide, setSelectedCropGuide] = useState(null);
  const [cropsLoading, setCropsLoading] = useState(false);

  const [calcForm, setCalcForm] = useState({
    areaAcres: 2,
    dosagePerLiter: 2.5,
    dosageUnit: 'g/L',
    tankSizeLiters: 15,
    waterPerAcreLiters: 180,
    productCostPerKgOrLiter: 650,
    expectedYieldQtlPerAcre: 20,
    expectedPricePerQtl: 2400,
    otherExpenses: 12000
  });
  const [dosageResult, setDosageResult] = useState(null);

  const [plots, setPlots] = useState([]);
  const [plotsLoading, setPlotsLoading] = useState(false);
  const [plotForm, setPlotForm] = useState({ name: '', crop: '', areaAcres: 1, soilType: 'loamy', irrigationType: 'drip' });
  const [expenseInputs, setExpenseInputs] = useState({});

  useEffect(() => {
    loadShops();
    loadCrops();
    if (isAuthenticated) loadPlots();
  }, [isAuthenticated]);

  const loadShops = () => {
    setShopsLoading(true);
    const cachedLat = localStorage.getItem('farmguru_lat');
    const cachedLon = localStorage.getItem('farmguru_lon');

    const fetchWithCoords = async (lat, lon) => {
      try {
        const res = await API.get(`/fertilizers/shops?lat=${lat}&lon=${lon}&radius=25`);
        if (res.data?.success) setShops(res.data.shops || []);
      } catch {
        toast.error('Could not load nearby agro shops');
      } finally {
        setShopsLoading(false);
      }
    };

    if (cachedLat && cachedLon) {
      fetchWithCoords(cachedLat, cachedLon);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          localStorage.setItem('farmguru_lat', pos.coords.latitude);
          localStorage.setItem('farmguru_lon', pos.coords.longitude);
          fetchWithCoords(pos.coords.latitude, pos.coords.longitude);
        },
        () => fetchWithCoords(26.8467, 80.9462),
        { timeout: 6000 }
      );
    } else {
      fetchWithCoords(26.8467, 80.9462);
    }
  };

  const loadCrops = async () => {
    setCropsLoading(true);
    try {
      const res = await API.get('/crops');
      if (res.data?.success) setCrops(res.data.crops || []);
    } catch {
      // ignore
    } finally {
      setCropsLoading(false);
    }
  };

  const fetchFertilizerGuide = async (cropName) => {
    try {
      const res = await API.get(`/fertilizers/guide/${encodeURIComponent(cropName)}`);
      if (res.data?.success) setSelectedCropGuide({ crop: cropName, ...res.data.guide });
    } catch {
      toast.error('Could not load fertilizer guide');
    }
  };

  const runDosageCalc = async (e) => {
    if (e) e.preventDefault();
    try {
      const res = await API.post('/fertilizers/calculate-dosage', calcForm);
      if (res.data?.success) setDosageResult(res.data.calculation);
    } catch {
      toast.error('Calculation failed');
    }
  };

  useEffect(() => {
    runDosageCalc();
  }, []);

  const loadPlots = async () => {
    setPlotsLoading(true);
    try {
      const res = await API.get('/farm/plots');
      if (res.data?.success) setPlots(res.data.plots || []);
    } catch {
      // ignore
    } finally {
      setPlotsLoading(false);
    }
  };

  const handleCreatePlot = async (e) => {
    e.preventDefault();
    if (!plotForm.name.trim() || !plotForm.crop.trim()) return toast.error('Plot name and crop are required');
    try {
      const res = await API.post('/farm/plots', plotForm);
      if (res.data?.success) {
        setPlots((prev) => [res.data.plot, ...prev]);
        setPlotForm({ name: '', crop: '', areaAcres: 1, soilType: 'loamy', irrigationType: 'drip' });
        toast.success('Farm plot added');
      }
    } catch {
      toast.error('Failed to add plot');
    }
  };

  const handleAddExpense = async (plotId) => {
    const entry = expenseInputs[plotId] || {};
    if (!entry.item?.trim() || !entry.amount) return toast.error('Enter item and cost');
    try {
      const res = await API.post(`/farm/plots/${plotId}/expenses`, {
        item: entry.item.trim(),
        category: entry.category || 'fertilizer',
        amount: Number(entry.amount)
      });
      if (res.data?.success) {
        setPlots((prev) => prev.map((p) => (p._id === plotId ? res.data.plot : p)));
        setExpenseInputs((prev) => ({ ...prev, [plotId]: { item: '', amount: '', category: 'fertilizer' } }));
        toast.success('Expense saved');
      }
    } catch {
      toast.error('Could not save expense');
    }
  };

  const handleDeletePlot = async (plotId) => {
    try {
      await API.delete(`/farm/plots/${plotId}`);
      setPlots((prev) => prev.filter((p) => p._id !== plotId));
      toast.success('Plot removed');
    } catch {
      toast.error('Failed to remove plot');
    }
  };

  const totalRevenueEstimate = Math.round(calcForm.areaAcres * calcForm.expectedYieldQtlPerAcre * calcForm.expectedPricePerQtl);
  const totalInputCostEstimate = Math.round((dosageResult?.estimatedCostINR || 0) + Number(calcForm.otherExpenses || 0));
  const netProfitEstimate = totalRevenueEstimate - totalInputCostEstimate;

  return (
    <div className="fg-page">
      <div className="fg-container fg-enter">
        <div className="fg-section-head">
          <div>
            <span className="fg-eyebrow">{language === 'hi' ? 'कृषि उपकरण केंद्र' : 'Field Toolkit'}</span>
            <h1>{language === 'hi' ? 'एग्रो हब व कैलकुलेटर' : 'Agro Hub & Calculators'}</h1>
            <p className="fg-subtitle">
              {language === 'hi'
                ? 'नज़दीकी खाद की दुकानें खोजें, फसल खाद गाइड देखें, स्प्रे टैंक मात्रा जोड़ें और खेत खर्च का हिसाब रखें।'
                : 'Locate agro dealers, review crop nutrition schedules, compute spray mixes, and track plot expenses.'}
            </p>
          </div>
        </div>

        <div className="fg-tabs" role="tablist" aria-label="Agro Hub tools" style={{ marginBlockEnd: 24 }}>
          {[
            { id: 'shops', icon: <StoreIcon size={15} />, label: language === 'hi' ? 'नज़दीकी दुकानें' : 'Nearby Shops' },
            { id: 'crops', icon: <BookIcon size={15} />, label: language === 'hi' ? 'फसल व खाद गाइड' : 'Crop Library' },
            { id: 'calculator', icon: <CalculatorIcon size={15} />, label: language === 'hi' ? 'टैंक व लाभ गणना' : 'Dosage & ROI' },
            { id: 'plots', icon: <LeafIcon size={15} />, label: language === 'hi' ? 'मेरे खेत व खर्च' : 'Farm Plots' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`fg-tab${tab === t.id ? ' active' : ''}`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {tab === 'shops' && (
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBlockEnd: 18 }}>
              <h2 style={{ fontSize: 'var(--text-lg)' }}>Fertilizer, Seed &amp; Pesticide Centers</h2>
              <button type="button" onClick={loadShops} className="fg-btn fg-btn-secondary fg-btn-sm">
                <MapPinIcon size={14} />
                <span>Refresh GPS</span>
              </button>
            </div>
            {shopsLoading ? (
              <SkeletonCards count={4} label="Locating nearby agro shops" />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                {shops.map((shop) => (
                  <article key={shop._id} className="fg-card fg-card-interactive" style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBlockEnd: 8 }}>
                        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700 }}>{shop.name}</h3>
                        {shop.distance !== null && (
                          <span className="fg-badge fg-badge-info tabular">{shop.distance} km</span>
                        )}
                      </div>
                      <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBlockEnd: 10 }}>{shop.address}</p>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBlockEnd: 12 }}>
                        <span className="fg-badge fg-badge-warn">Rating {shop.rating || 4.4}</span>
                        {shop.verified && (
                          <span className="fg-badge fg-badge-healthy">
                            <CheckCircleIcon size={12} />
                            <span>Licensed</span>
                          </span>
                        )}
                      </div>
                      {shop.products?.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {shop.products.map((prod) => (
                            <span key={prod} className="fg-badge fg-badge-neutral">{prod}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, paddingBlockStart: 12, borderBlockStart: '1px solid var(--border-subtle)' }}>
                      {shop.phone && (
                        <a href={`tel:${shop.phone}`} className="fg-btn fg-btn-secondary fg-btn-sm" style={{ flex: 1 }}>
                          <PhoneIcon size={14} />
                          <span>Call</span>
                        </a>
                      )}
                      {shop.coordinates && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${shop.coordinates[1]},${shop.coordinates[0]}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="fg-btn fg-btn-primary fg-btn-sm"
                          style={{ flex: 1 }}
                        >
                          <MapPinIcon size={14} />
                          <span>Directions</span>
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'crops' && (
          <section>
            {cropsLoading ? (
              <SkeletonCards count={3} label="Loading crop library" />
            ) : (
              <div className="fg-crop-grid">
                {crops.map((crop) => (
                  <article key={crop._id || crop.name} className="fg-card fg-card-interactive fg-crop-card">
                    {crop.imageUrl && (
                      <div className="fg-crop-media">
                        <img src={crop.imageUrl} alt={crop.name} loading="lazy" />
                      </div>
                    )}
                    <div className="fg-crop-body">
                      <div>
                        <h3 style={{ fontSize: 'var(--text-lg)' }}>{crop.name}</h3>
                        {crop.scientificName && (
                          <div style={{ fontSize: 'var(--text-xs)', fontStyle: 'italic', color: 'var(--text-muted)', marginBlockEnd: 8 }}>
                            {crop.scientificName}
                          </div>
                        )}
                        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBlockEnd: 12 }}>{crop.description}</p>
                        <div style={{ display: 'grid', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                          {crop.growingSeason && <div><strong>Season:</strong> {crop.growingSeason}</div>}
                          {crop.idealTemperature && <div><strong>Ideal Temp:</strong> {crop.idealTemperature}</div>}
                          {crop.waterRequirement && <div><strong>Water:</strong> {crop.waterRequirement}</div>}
                        </div>
                      </div>
                      <button type="button" onClick={() => fetchFertilizerGuide(crop.name)} className="fg-btn fg-btn-soft" style={{ inlineSize: '100%' }}>
                        Fertilizer Schedule
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {selectedCropGuide && (
              <div className="fg-card fg-enter" style={{ marginBlockStart: 22, padding: 22, borderInlineStart: '3px solid var(--brand-accent)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBlockEnd: 14 }}>
                  <h3 style={{ fontSize: 'var(--text-lg)' }}>Fertilizer Plan — {selectedCropGuide.crop}</h3>
                  <button type="button" onClick={() => setSelectedCropGuide(null)} className="fg-icon-btn" aria-label="Close guide">
                    <CloseIcon size={16} />
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                  <div className="fg-panel-muted" style={{ padding: 14 }}>
                    <strong style={{ display: 'block', marginBlockEnd: 4, fontSize: 'var(--text-xs)', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Recommended Blend</strong>
                    <span style={{ fontSize: 'var(--text-sm)' }}>{selectedCropGuide.name} — {selectedCropGuide.dosage}</span>
                  </div>
                  <div className="fg-panel-muted" style={{ padding: 14 }}>
                    <strong style={{ display: 'block', marginBlockEnd: 4, fontSize: 'var(--text-xs)', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Split Schedule</strong>
                    <span style={{ fontSize: 'var(--text-sm)' }}>{selectedCropGuide.schedule}</span>
                  </div>
                  <div className="fg-panel-muted" style={{ padding: 14 }}>
                    <strong style={{ display: 'block', marginBlockEnd: 4, fontSize: 'var(--text-xs)', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Organic Enrichment</strong>
                    <span style={{ fontSize: 'var(--text-sm)' }}>{selectedCropGuide.organic}</span>
                  </div>
                  {selectedCropGuide.micronutrients && (
                    <div className="fg-panel-muted" style={{ padding: 14 }}>
                      <strong style={{ display: 'block', marginBlockEnd: 4, fontSize: 'var(--text-xs)', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Micronutrients</strong>
                      <span style={{ fontSize: 'var(--text-sm)' }}>{selectedCropGuide.micronutrients}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {tab === 'calculator' && (
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20, alignItems: 'start' }}>
            <form onSubmit={runDosageCalc} className="fg-card" style={{ padding: 22 }}>
              <h2 style={{ fontSize: 'var(--text-lg)', marginBlockEnd: 16 }}>Field &amp; ROI Inputs</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="fg-field">
                  <label className="fg-label" htmlFor="c-acres">Area (Acres)</label>
                  <input id="c-acres" type="number" step="0.25" min="0.25" className="fg-input" value={calcForm.areaAcres} onChange={(e) => setCalcForm({ ...calcForm, areaAcres: Number(e.target.value) })} />
                </div>
                <div className="fg-field">
                  <label className="fg-label" htmlFor="c-tank">Tank Size (L)</label>
                  <input id="c-tank" type="number" min="5" className="fg-input" value={calcForm.tankSizeLiters} onChange={(e) => setCalcForm({ ...calcForm, tankSizeLiters: Number(e.target.value) })} />
                </div>
                <div className="fg-field">
                  <label className="fg-label" htmlFor="c-dose">Dose / Liter</label>
                  <input id="c-dose" type="number" step="0.1" min="0" className="fg-input" value={calcForm.dosagePerLiter} onChange={(e) => setCalcForm({ ...calcForm, dosagePerLiter: Number(e.target.value) })} />
                </div>
                <div className="fg-field">
                  <label className="fg-label" htmlFor="c-unit">Unit</label>
                  <select id="c-unit" className="fg-select" value={calcForm.dosageUnit} onChange={(e) => setCalcForm({ ...calcForm, dosageUnit: e.target.value })}>
                    <option value="g/L">g / Liter</option>
                    <option value="ml/L">ml / Liter</option>
                  </select>
                </div>
                <div className="fg-field">
                  <label className="fg-label" htmlFor="c-yield">Est. Yield (Qtl/Ac)</label>
                  <input id="c-yield" type="number" min="1" className="fg-input" value={calcForm.expectedYieldQtlPerAcre} onChange={(e) => setCalcForm({ ...calcForm, expectedYieldQtlPerAcre: Number(e.target.value) })} />
                </div>
                <div className="fg-field">
                  <label className="fg-label" htmlFor="c-price">Price (₹/Qtl)</label>
                  <input id="c-price" type="number" min="100" className="fg-input" value={calcForm.expectedPricePerQtl} onChange={(e) => setCalcForm({ ...calcForm, expectedPricePerQtl: Number(e.target.value) })} />
                </div>
              </div>
              <div className="fg-field">
                <label className="fg-label" htmlFor="c-other">Seed, Fertilizer &amp; Labor Cost (₹)</label>
                <input id="c-other" type="number" min="0" className="fg-input" value={calcForm.otherExpenses} onChange={(e) => setCalcForm({ ...calcForm, otherExpenses: Number(e.target.value) })} />
              </div>
              <button type="submit" className="fg-btn fg-btn-primary" style={{ inlineSize: '100%' }}>Calculate</button>
            </form>

            <div className="fg-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontSize: 'var(--text-lg)' }}>Mix &amp; Profit Summary</h2>
              {dosageResult && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="fg-panel-muted" style={{ padding: 14 }}>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Dose Per Tank</span>
                    <div className="tabular" style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--brand-accent)' }}>
                      {dosageResult.perTankProduct} {dosageResult.perTankUnit}
                    </div>
                  </div>
                  <div className="fg-panel-muted" style={{ padding: 14 }}>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Total Tanks</span>
                    <div className="tabular" style={{ fontSize: 'var(--text-xl)', fontWeight: 700 }}>
                      {dosageResult.totalTanks} ({dosageResult.totalWaterLiters}L)
                    </div>
                  </div>
                  <div className="fg-panel-muted" style={{ padding: 14 }}>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Total Product</span>
                    <div className="tabular" style={{ fontSize: 'var(--text-xl)', fontWeight: 700 }}>
                      {dosageResult.totalProductKgOrL} {dosageResult.totalUnit}
                    </div>
                  </div>
                  <div className="fg-panel-muted" style={{ padding: 14 }}>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Spray Cost</span>
                    <div className="tabular" style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--accent-ochre)' }}>
                      ₹{dosageResult.estimatedCostINR}
                    </div>
                  </div>
                </div>
              )}

              <div className="fg-panel-muted" style={{ padding: 18 }}>
                <h3 style={{ fontSize: 'var(--text-base)', marginBlockEnd: 12 }}>Projected Harvest Economics</h3>
                <div style={{ display: 'grid', gap: 8, fontSize: 'var(--text-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Estimated Revenue</span>
                    <strong className="tabular">₹{totalRevenueEstimate.toLocaleString('en-IN')}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Estimated Costs</span>
                    <strong className="tabular">₹{totalInputCostEstimate.toLocaleString('en-IN')}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBlockStart: 10, borderBlockStart: '1px solid var(--border-subtle)', fontSize: 'var(--text-base)' }}>
                    <strong>Estimated Net Profit</strong>
                    <strong className="tabular" style={{ color: netProfitEstimate >= 0 ? 'var(--brand-accent)' : 'var(--status-err-fg)' }}>
                      ₹{netProfitEstimate.toLocaleString('en-IN')}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {tab === 'plots' && (
          <section>
            {!isAuthenticated ? (
              <div className="fg-card" style={{ padding: 40, textAlign: 'center' }}>
                <h2 style={{ marginBlockEnd: 10 }}>Sign in to Track Farm Plots</h2>
                <p style={{ color: 'var(--text-secondary)', marginBlockEnd: 20, marginInline: 'auto' }}>
                  Maintain a seasonal ledger of your plots, crops, and input expenses.
                </p>
                <Link to="/login" className="fg-btn fg-btn-primary">Sign In</Link>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 20 }}>
                <form onSubmit={handleCreatePlot} className="fg-card" style={{ padding: 20 }}>
                  <h2 style={{ fontSize: 'var(--text-lg)', marginBlockEnd: 14 }}>Add Farm Plot</h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
                    <input type="text" className="fg-input" aria-label="Plot name" placeholder="Plot Name (e.g. North Field)" value={plotForm.name} onChange={(e) => setPlotForm({ ...plotForm, name: e.target.value })} required />
                    <input type="text" className="fg-input" aria-label="Crop" placeholder="Crop (e.g. Tomato)" value={plotForm.crop} onChange={(e) => setPlotForm({ ...plotForm, crop: e.target.value })} required />
                    <input type="number" step="0.25" min="0.25" className="fg-input" aria-label="Acres" placeholder="Acres" value={plotForm.areaAcres} onChange={(e) => setPlotForm({ ...plotForm, areaAcres: Number(e.target.value) })} required />
                    <select className="fg-select" aria-label="Irrigation type" value={plotForm.irrigationType} onChange={(e) => setPlotForm({ ...plotForm, irrigationType: e.target.value })}>
                      <option value="drip">Drip Irrigation</option>
                      <option value="sprinkler">Sprinkler</option>
                      <option value="flood">Flood / Furrow</option>
                      <option value="rainfed">Rainfed</option>
                    </select>
                    <button type="submit" className="fg-btn fg-btn-primary">Save Plot</button>
                  </div>
                </form>

                {plotsLoading ? (
                  <SkeletonCards count={2} label="Loading farm plots" />
                ) : plots.length === 0 ? (
                  <div className="fg-card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                    No farm plots registered yet.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
                    {plots.map((plot) => {
                      const totalSpent = (plot.expenses || []).reduce((acc, ex) => acc + (ex.amount || 0), 0);
                      const exp = expenseInputs[plot._id] || { item: '', amount: '', category: 'fertilizer' };
                      return (
                        <article key={plot._id} className="fg-card" style={{ padding: 20 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBlockEnd: 12 }}>
                            <div>
                              <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>{plot.name}</h3>
                              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                                {plot.crop} · {plot.areaAcres} Acres · {plot.irrigationType}
                              </span>
                            </div>
                            <button type="button" onClick={() => handleDeletePlot(plot._id)} className="fg-btn fg-btn-danger fg-btn-sm" aria-label="Delete plot">
                              <CloseIcon size={14} />
                            </button>
                          </div>

                          <div className="fg-panel-muted" style={{ padding: 12, marginBlockEnd: 12, display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)' }}>
                            <span>Total Plot Expenses</span>
                            <strong className="tabular" style={{ color: 'var(--accent-ochre)' }}>₹{totalSpent.toLocaleString('en-IN')}</strong>
                          </div>

                          <div style={{ display: 'flex', gap: 6, marginBlockEnd: 12 }}>
                            <input
                              type="text"
                              className="fg-input"
                              aria-label="Expense item"
                              placeholder="Expense item"
                              value={exp.item || ''}
                              onChange={(e) => setExpenseInputs((prev) => ({ ...prev, [plot._id]: { ...exp, item: e.target.value } }))}
                            />
                            <input
                              type="number"
                              className="fg-input"
                              aria-label="Cost in rupees"
                              placeholder="₹"
                              style={{ inlineSize: 92 }}
                              value={exp.amount || ''}
                              onChange={(e) => setExpenseInputs((prev) => ({ ...prev, [plot._id]: { ...exp, amount: e.target.value } }))}
                            />
                            <button type="button" onClick={() => handleAddExpense(plot._id)} className="fg-btn fg-btn-primary fg-btn-sm" style={{ minBlockSize: 40 }}>
                              Add
                            </button>
                          </div>

                          {plot.expenses?.length > 0 && (
                            <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', maxBlockSize: 110, overflowY: 'auto' }}>
                              {plot.expenses.slice(-4).reverse().map((eItem, i) => (
                                <li key={i}>{eItem.item} — <strong className="tabular">₹{eItem.amount}</strong></li>
                              ))}
                            </ul>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
