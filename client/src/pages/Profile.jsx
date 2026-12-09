import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { updateProfile, changePassword } from '../services/authService.js';
import API from '../services/api.js';
import toast from 'react-hot-toast';
import { MapPinIcon, MonitorIcon, MoonIcon, SunIcon } from '../components/Icons.jsx';

export default function Profile() {
  const { user, isAuthenticated, updateUser } = useAuth();
  const { setLanguage, themeMode, systemScheme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    state: '',
    farmSize: 0,
    soilType: 'loamy',
    primaryCrops: '',
    preferredLanguage: 'en'
  });
  const [saving, setSaving] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        city: user.location?.city || '',
        state: user.location?.state || '',
        farmSize: user.farmSize || 0,
        soilType: user.soilType || 'loamy',
        primaryCrops: (user.primaryCrops || []).join(', '),
        preferredLanguage: user.preferredLanguage || 'en'
      });
    }
  }, [isAuthenticated, user]);

  const detectLocation = () => {
    if (!navigator.geolocation) return toast.error('Geolocation not supported');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          localStorage.setItem('farmguru_lat', latitude);
          localStorage.setItem('farmguru_lon', longitude);
          const res = await API.get(`/location/reverse/${latitude}/${longitude}`);
          if (res.data?.success) {
            setForm((prev) => ({
              ...prev,
              city: res.data.location.city || prev.city,
              state: res.data.location.state || prev.state
            }));
            toast.success('GPS location detected');
          }
        } catch {
          toast.error('Could not resolve address');
        }
      },
      () => toast.error('Location permission denied')
    );
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cropsArray = form.primaryCrops.split(',').map((c) => c.trim()).filter(Boolean);
      const res = await updateProfile({
        name: form.name,
        phone: form.phone,
        farmSize: Number(form.farmSize) || 0,
        soilType: form.soilType,
        primaryCrops: cropsArray,
        preferredLanguage: form.preferredLanguage,
        location: { ...user?.location, city: form.city, state: form.state }
      });

      if (res.success) {
        updateUser(res.user);
        setLanguage(res.user.preferredLanguage || 'en');
        toast.success('Farmer profile saved');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) return toast.error('New passwords do not match');
    setPwSaving(true);
    try {
      await changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not change password');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="fg-page">
      <div className="fg-container fg-enter">
        <div style={{ marginBlockEnd: 24 }}>
          <span className="fg-eyebrow">Account Settings</span>
          <h1>Farm Profile &amp; Preferences</h1>
          <p className="fg-subtitle">Keep your location, farm size, soil type, and display preferences current.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20, alignItems: 'start' }}>
          <form onSubmit={handleSaveProfile} className="fg-card" style={{ padding: 22 }}>
            <h2 style={{ fontSize: 'var(--text-lg)', marginBlockEnd: 16 }}>Farm Details</h2>

            <div className="fg-field">
              <label className="fg-label" htmlFor="prof-name">Full Name</label>
              <input id="prof-name" type="text" className="fg-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>

            <div className="fg-field">
              <label className="fg-label" htmlFor="prof-phone">Mobile Number</label>
              <input id="prof-phone" type="tel" className="fg-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit mobile" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="fg-field">
                <label className="fg-label" htmlFor="prof-city">City / District</label>
                <input id="prof-city" type="text" className="fg-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="fg-field">
                <label className="fg-label" htmlFor="prof-state">State</label>
                <input id="prof-state" type="text" className="fg-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
            </div>

            <button type="button" onClick={detectLocation} className="fg-btn fg-btn-secondary" style={{ inlineSize: '100%', marginBlockEnd: 18 }}>
              <MapPinIcon size={15} />
              <span>Auto-Detect GPS Location</span>
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="fg-field">
                <label className="fg-label" htmlFor="prof-size">Farm Size (Acres)</label>
                <input id="prof-size" type="number" step="0.5" min="0" className="fg-input" value={form.farmSize} onChange={(e) => setForm({ ...form, farmSize: e.target.value })} />
              </div>
              <div className="fg-field">
                <label className="fg-label" htmlFor="prof-soil">Soil Type</label>
                <select id="prof-soil" className="fg-select" value={form.soilType} onChange={(e) => setForm({ ...form, soilType: e.target.value })}>
                  <option value="loamy">Loamy</option>
                  <option value="alluvial">Alluvial</option>
                  <option value="black">Black Cotton</option>
                  <option value="clay">Clay</option>
                  <option value="sandy">Sandy</option>
                  <option value="red">Red</option>
                </select>
              </div>
            </div>

            <div className="fg-field">
              <label className="fg-label" htmlFor="prof-crops">Primary Crops (comma-separated)</label>
              <input id="prof-crops" type="text" className="fg-input" value={form.primaryCrops} onChange={(e) => setForm({ ...form, primaryCrops: e.target.value })} placeholder="Tomato, Potato, Wheat" />
            </div>

            <div className="fg-field">
              <label className="fg-label" htmlFor="prof-lang">Preferred Language</label>
              <select id="prof-lang" className="fg-select" value={form.preferredLanguage} onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}>
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
              </select>
            </div>

            <button type="submit" className="fg-btn fg-btn-primary" style={{ inlineSize: '100%' }} disabled={saving}>
              {saving ? 'Saving...' : 'Save Farm Profile'}
            </button>
          </form>

          <div style={{ display: 'grid', gap: 20 }}>
            <section className="fg-card" style={{ padding: 22 }}>
              <h2 style={{ fontSize: 'var(--text-lg)', marginBlockEnd: 6 }}>Appearance</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', marginBlockEnd: 14 }}>
                Choose light, dark, or match your device setting (currently {systemScheme}).
              </p>
              <div className="fg-tabs" role="radiogroup" aria-label="Color theme">
                {[
                  { id: 'system', label: `System (${systemScheme})`, icon: <MonitorIcon size={14} /> },
                  { id: 'light', label: 'Light', icon: <SunIcon size={14} /> },
                  { id: 'dark', label: 'Dark', icon: <MoonIcon size={14} /> }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={themeMode === opt.id}
                    onClick={() => setTheme(opt.id)}
                    className={`fg-tab${themeMode === opt.id ? ' active' : ''}`}
                    style={themeMode === opt.id ? { background: 'var(--bg-surface)', color: 'var(--text-primary)', borderColor: 'var(--border-subtle)', boxShadow: 'var(--shadow-xs)' } : undefined}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <form onSubmit={handlePasswordChange} className="fg-card" style={{ padding: 22 }}>
              <h2 style={{ fontSize: 'var(--text-lg)', marginBlockEnd: 16 }}>Security &amp; Password</h2>
              <div className="fg-field">
                <label className="fg-label" htmlFor="pw-cur">Current Password</label>
                <input id="pw-cur" type="password" className="fg-input" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required autoComplete="current-password" />
              </div>
              <div className="fg-field">
                <label className="fg-label" htmlFor="pw-new">New Password (min 6 chars)</label>
                <input id="pw-new" type="password" className="fg-input" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required minLength={6} autoComplete="new-password" />
              </div>
              <div className="fg-field">
                <label className="fg-label" htmlFor="pw-conf">Confirm New Password</label>
                <input id="pw-conf" type="password" className="fg-input" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required minLength={6} autoComplete="new-password" />
              </div>
              <button type="submit" className="fg-btn fg-btn-secondary" style={{ inlineSize: '100%' }} disabled={pwSaving}>
                {pwSaving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
