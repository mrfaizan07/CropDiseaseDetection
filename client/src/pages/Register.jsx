import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { AlertTriangleIcon, ArrowRightIcon, CheckCircleIcon, EyeIcon, EyeOffIcon } from '../components/Icons.jsx';

export default function Register() {
  const { language } = useTheme();
  const navigate = useNavigate();
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    city: '',
    farmSize: '',
    soilType: 'loamy'
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const next = {};
    if (!formData.name.trim()) next.name = 'Full name is required';
    if (!formData.email.trim() || !formData.email.includes('@')) next.email = 'Valid email address is required';
    if (!formData.password || formData.password.length < 6) next.password = 'Password must be at least 6 characters';
    if (formData.password !== formData.confirmPassword) next.confirmPassword = 'Passwords do not match';
    if (formData.phone && !/^[0-9]{10}$/.test(formData.phone.trim())) next.phone = 'Enter a valid 10-digit mobile number';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    const result = await register({
      name: formData.name.trim(),
      email: formData.email.trim(),
      password: formData.password,
      phone: formData.phone.trim(),
      farmSize: Number(formData.farmSize) || 0,
      soilType: formData.soilType,
      location: formData.city.trim() ? { city: formData.city.trim() } : {}
    });
    setLoading(false);
    if (result.success) navigate('/dashboard');
  };

  return (
    <div className="fg-page fg-auth-shell">
      <div className="fg-container fg-enter" style={{ maxInlineSize: 1000 }}>
        <div className="fg-card fg-auth-card">
          <div className="fg-auth-aside">
            <div>
              <div className="fg-brand" style={{ marginBlockEnd: 24 }}>
                <img src="/farmguru-logo.png" alt="" className="fg-brand-logo" />
                <span>FarmGuru</span>
              </div>
              <h1 style={{ fontSize: 'var(--text-2xl)', marginBlockEnd: 12 }}>
                {language === 'hi' ? 'अपना किसान खाता बनाएं' : 'Create your farmer account'}
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.6 }}>
                {language === 'hi'
                  ? 'फसल रोग इतिहास सहेजें, छिड़काव अलर्ट पाएं और अपने खेतों का हिसाब रखें।'
                  : 'Save leaf scan history, track disease treatments, receive spray advisories, and manage plot expenses.'}
              </p>
            </div>

            <ul className="fg-auth-bullets">
              <li>
                <CheckCircleIcon size={16} style={{ color: 'var(--brand-accent)' }} />
                <span>Leaf disease inspection &amp; scan archive</span>
              </li>
              <li>
                <CheckCircleIcon size={16} style={{ color: 'var(--brand-accent)' }} />
                <span>Hindi &amp; English audio treatment guidance</span>
              </li>
              <li>
                <CheckCircleIcon size={16} style={{ color: 'var(--brand-accent)' }} />
                <span>Farm calendar &amp; input cost tracking</span>
              </li>
            </ul>
          </div>

          <div className="fg-auth-form-col">
            <h2 style={{ fontSize: 'var(--text-xl)', marginBlockEnd: 4 }}>
              {language === 'hi' ? 'नया पंजीकरण' : 'Register'}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginBlockEnd: 20 }}>
              {language === 'hi' ? 'सभी आवश्यक जानकारी भरें' : 'Enter your farm and account details'}
            </p>

            <form onSubmit={handleSubmit} noValidate>
              <div className="fg-field">
                <label className="fg-label" htmlFor="reg-name">Full Name *</label>
                <input
                  id="reg-name"
                  name="name"
                  type="text"
                  className="fg-input"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'reg-name-err' : undefined}
                  autoComplete="name"
                  placeholder="e.g. Rajesh Kumar"
                />
                {errors.name && <div id="reg-name-err" className="fg-error-text"><AlertTriangleIcon size={14} /><span>{errors.name}</span></div>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 12 }}>
                <div className="fg-field">
                  <label className="fg-label" htmlFor="reg-email">Email Address *</label>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    className="fg-input"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'reg-email-err' : undefined}
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    placeholder="farmer@example.com"
                  />
                  {errors.email && <div id="reg-email-err" className="fg-error-text"><AlertTriangleIcon size={14} /><span>{errors.email}</span></div>}
                </div>

                <div className="fg-field">
                  <label className="fg-label" htmlFor="reg-phone">Mobile (10 digits)</label>
                  <input
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    className="fg-input"
                    value={formData.phone}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'reg-phone-err' : undefined}
                    autoComplete="tel"
                    placeholder="9876543210"
                  />
                  {errors.phone && <div id="reg-phone-err" className="fg-error-text"><AlertTriangleIcon size={14} /><span>{errors.phone}</span></div>}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 12 }}>
                <div className="fg-field">
                  <label className="fg-label" htmlFor="reg-city">District / City</label>
                  <input id="reg-city" name="city" type="text" className="fg-input" value={formData.city} onChange={handleChange} placeholder="e.g. Lucknow" />
                </div>
                <div className="fg-field">
                  <label className="fg-label" htmlFor="reg-acres">Acres</label>
                  <input id="reg-acres" name="farmSize" type="number" min="0" step="0.5" className="fg-input" value={formData.farmSize} onChange={handleChange} placeholder="e.g. 3" />
                </div>
                <div className="fg-field">
                  <label className="fg-label" htmlFor="reg-soil">Soil Type</label>
                  <select id="reg-soil" name="soilType" className="fg-select" value={formData.soilType} onChange={handleChange}>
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
                <label className="fg-label" htmlFor="reg-password">Password *</label>
                <span id="reg-pw-hint" className="fg-hint">Minimum 6 characters</span>
                <div className="fg-pw-wrap">
                  <input
                    id="reg-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="fg-input"
                    style={{ paddingInlineEnd: 44 }}
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={6}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'reg-pw-hint reg-pw-err' : 'reg-pw-hint'}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="fg-pw-toggle"
                  >
                    {showPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                  </button>
                </div>
                {errors.password && <div id="reg-pw-err" className="fg-error-text"><AlertTriangleIcon size={14} /><span>{errors.password}</span></div>}
              </div>

              <div className="fg-field">
                <label className="fg-label" htmlFor="reg-confirm">Confirm Password *</label>
                <input
                  id="reg-confirm"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="fg-input"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  minLength={6}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={errors.confirmPassword ? 'reg-conf-err' : undefined}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                />
                {errors.confirmPassword && <div id="reg-conf-err" className="fg-error-text"><AlertTriangleIcon size={14} /><span>{errors.confirmPassword}</span></div>}
              </div>

              <button type="submit" className="fg-btn fg-btn-primary" style={{ inlineSize: '100%' }} disabled={loading}>
                {loading ? <><span className="fg-spinner" /> Creating Account...</> : (
                  <>
                    <span>{language === 'hi' ? 'खाता बनाएं' : 'Create Account'}</span>
                    <ArrowRightIcon size={16} />
                  </>
                )}
              </button>
            </form>

            <div style={{ marginBlockStart: 18, textAlign: 'center', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              {language === 'hi' ? 'पहले से खाता है?' : 'Already have an account?'}{' '}
              <Link to="/login" style={{ fontWeight: 700 }}>{language === 'hi' ? 'साइन इन करें' : 'Sign in'}</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
