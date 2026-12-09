import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useNavigate } from 'react-router-dom';
import API from '../services/api.js';
import Loader from '../components/Loader.jsx';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

function Admin() {
  const { user, isAuthenticated } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [farmers, setFarmers] = useState([]);
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [farmerSearch, setFarmerSearch] = useState('');
  const [newCrop, setNewCrop] = useState({ name: '', scientificName: '', growingSeason: '', idealTemperature: '', description: '' });

  const chartColors = {
    scans: theme === 'dark' ? '#34d399' : '#15803d',
    diseased: theme === 'dark' ? '#f87171' : '#dc2626',
    grid: theme === 'dark' ? 'rgba(241, 245, 243, 0.08)' : 'rgba(15, 26, 20, 0.08)',
    tick: theme === 'dark' ? '#7d8f85' : '#5c6c62'
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (user?.role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchAdminData();
  }, [isAuthenticated, user]);

  const fetchAdminData = async () => {
    try {
      const [analyticsRes, farmersRes, cropsRes] = await Promise.all([
        API.get('/admin/analytics'),
        API.get('/admin/farmers'),
        API.get('/crops')
      ]);
      setAnalytics(analyticsRes.data.analytics);
      setFarmers(farmersRes.data.farmers || []);
      setCrops(cropsRes.data.crops || []);
    } catch {
      toast.error('Failed to load admin telemetry');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchFarmers = async (e) => {
    e.preventDefault();
    try {
      const res = await API.get(`/admin/farmers?search=${encodeURIComponent(farmerSearch)}`);
      setFarmers(res.data.farmers || []);
    } catch {
      toast.error('Search failed');
    }
  };

  const handleAddCrop = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/crops', newCrop);
      if (res.data?.success) {
        setCrops((prev) => [...prev, res.data.crop]);
        setNewCrop({ name: '', scientificName: '', growingSeason: '', idealTemperature: '', description: '' });
        toast.success('Crop added to library');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add crop');
    }
  };

  const handleDeleteCrop = async (id) => {
    try {
      await API.delete(`/crops/${id}`);
      setCrops((prev) => prev.filter((c) => c._id !== id));
      toast.success('Crop deleted');
    } catch {
      toast.error('Could not delete crop');
    }
  };

  if (loading) return <Loader text="Loading admin console..." />;

  return (
    <div className="fg-page">
      <div className="fg-container fg-enter">
        <div className="fg-section-head">
          <div>
            <span className="fg-eyebrow">Platform Administration</span>
            <h1>FarmGuru Admin Console</h1>
          </div>
        </div>

        <div className="fg-tabs" role="tablist" aria-label="Admin sections" style={{ marginBlockEnd: 24 }}>
          {[
            { id: 'overview', label: 'Analytics Overview' },
            { id: 'farmers', label: `Farmers (${farmers.length})` },
            { id: 'crops', label: `Crop Library (${crops.length})` }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`fg-tab${activeTab === t.id ? ' active' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && analytics && (
          <div style={{ display: 'grid', gap: 20 }}>
            <div className="stats-grid">
              <div className="stat-card">
                <div>
                  <div className="stat-label">Total Farmers</div>
                  <div className="stat-value total">{analytics.totalFarmers}</div>
                </div>
              </div>
              <div className="stat-card">
                <div>
                  <div className="stat-label">Total Scans</div>
                  <div className="stat-value total">{analytics.totalDetections}</div>
                </div>
              </div>
              <div className="stat-card">
                <div>
                  <div className="stat-label">Scans Today</div>
                  <div className="stat-value healthy">{analytics.todayDetections}</div>
                </div>
              </div>
              <div className="stat-card">
                <div>
                  <div className="stat-label">Diseased Ratio</div>
                  <div className="stat-value resolved">
                    {analytics.totalDetections ? Math.round((analytics.diseasedCount / analytics.totalDetections) * 100) : 0}%
                  </div>
                </div>
              </div>
            </div>

            {analytics.dailyTrend?.length > 0 && (
              <div className="fg-card" style={{ padding: 22 }}>
                <h2 style={{ fontSize: 'var(--text-lg)', marginBlockEnd: 16 }}>7-Day Scan Activity</h2>
                <div style={{ blockSize: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.dailyTrend}>
                      <CartesianGrid stroke={chartColors.grid} strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="_id" tick={{ fontSize: 11, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: chartColors.tick }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          background: 'var(--bg-surface)',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-default)',
                          color: 'var(--text-primary)'
                        }}
                      />
                      <Bar dataKey="scans" name="Total Scans" fill={chartColors.scans} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="diseased" name="Diseased" fill={chartColors.diseased} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className="fg-card" style={{ padding: 22 }}>
              <h2 style={{ fontSize: 'var(--text-lg)', marginBlockEnd: 14 }}>Top Detected Conditions</h2>
              <div style={{ display: 'grid', gap: 8 }}>
                {(analytics.topDiseases || []).map((d, i) => (
                  <div key={i} className="fg-task-row" style={{ padding: '10px 14px' }}>
                    <strong>{d._id}</strong>
                    <span className="fg-badge fg-badge-warn tabular">{d.count} detections</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'farmers' && (
          <div className="fg-card" style={{ padding: 22 }}>
            <search>
              <form onSubmit={handleSearchFarmers} style={{ display: 'flex', gap: 10, marginBlockEnd: 18, flexWrap: 'wrap' }}>
                <input
                  type="search"
                  className="fg-input"
                  aria-label="Search registered farmers"
                  style={{ flex: '1 1 240px' }}
                  placeholder="Search farmer by name, email, phone, or city..."
                  value={farmerSearch}
                  onChange={(e) => setFarmerSearch(e.target.value)}
                />
                <button type="submit" className="fg-btn fg-btn-primary">Search</button>
              </form>
            </search>
            <div className="fg-table-wrap" tabIndex={0} role="region" aria-labelledby="farmers-table-cap">
              <table className="fg-table fg-table-responsive">
                <caption id="farmers-table-cap">Registered farmer accounts</caption>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col">Phone</th>
                    <th scope="col">Location / Size</th>
                    <th scope="col">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {farmers.map((f) => (
                    <tr key={f._id}>
                      <td data-label="Name" style={{ fontWeight: 600 }}>{f.name}</td>
                      <td data-label="Email">{f.email}</td>
                      <td data-label="Phone" className="tabular">{f.phone || '—'}</td>
                      <td data-label="Location / Size">{f.location?.city || 'India'}{f.farmSize ? ` · ${f.farmSize} ac` : ''}</td>
                      <td data-label="Joined" className="tabular">{new Date(f.createdAt).toLocaleDateString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'crops' && (
          <div style={{ display: 'grid', gap: 20 }}>
            <form onSubmit={handleAddCrop} className="fg-card" style={{ padding: 22 }}>
              <h2 style={{ fontSize: 'var(--text-lg)', marginBlockEnd: 14 }}>Add Crop to Library</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBlockEnd: 10 }}>
                <input type="text" className="fg-input" placeholder="Crop Name *" value={newCrop.name} onChange={(e) => setNewCrop({ ...newCrop, name: e.target.value })} required />
                <input type="text" className="fg-input" placeholder="Scientific Name" value={newCrop.scientificName} onChange={(e) => setNewCrop({ ...newCrop, scientificName: e.target.value })} />
                <input type="text" className="fg-input" placeholder="Growing Season" value={newCrop.growingSeason} onChange={(e) => setNewCrop({ ...newCrop, growingSeason: e.target.value })} />
                <input type="text" className="fg-input" placeholder="Ideal Temp" value={newCrop.idealTemperature} onChange={(e) => setNewCrop({ ...newCrop, idealTemperature: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input type="text" className="fg-input" style={{ flex: '1 1 240px' }} placeholder="Short agronomic description" value={newCrop.description} onChange={(e) => setNewCrop({ ...newCrop, description: e.target.value })} />
                <button type="submit" className="fg-btn fg-btn-primary">Add Crop</button>
              </div>
            </form>

            <div className="fg-card" style={{ padding: 22, display: 'grid', gap: 8 }}>
              {crops.map((c) => (
                <div key={c._id} className="fg-task-row" style={{ padding: 12 }}>
                  <div>
                    <strong>{c.name}</strong>{' '}
                    <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>{c.growingSeason}</span>
                  </div>
                  <button type="button" onClick={() => handleDeleteCrop(c._id)} className="fg-btn fg-btn-danger fg-btn-sm">
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Admin;
