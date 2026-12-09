import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { AlertTriangleIcon, ArrowRightIcon, CheckCircleIcon, EyeIcon, EyeOffIcon } from '../components/Icons.jsx';

function Login() {
  const { language } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formError, setFormError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      if (rememberMe) localStorage.setItem('rememberMe', 'true');
      navigate('/dashboard');
    } else {
      setFormError(result.error || 'Invalid email or password');
    }
  };

  return (
    <div className="fg-page fg-auth-shell">
      <div className="fg-container fg-enter" style={{ maxInlineSize: 940 }}>
        <div className="fg-card fg-auth-card">
          <div className="fg-auth-aside">
            <div>
              <div className="fg-brand" style={{ marginBlockEnd: 24 }}>
                <img src="/farmguru-logo.png" alt="" className="fg-brand-logo" />
                <span>FarmGuru</span>
              </div>
              <h1 style={{ fontSize: 'var(--text-2xl)', marginBlockEnd: 12 }}>
                {language === 'hi' ? 'वापसी पर स्वागत है' : 'Sign in to your farm workspace'}
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)', lineHeight: 1.6 }}>
                {language === 'hi'
                  ? 'अपने पुराने स्कैन, उपचार स्थिति, खेत कैलेंडर और मंडी भाव देखें।'
                  : 'Access saved leaf scan reports, treatment status, farm calendar reminders, and local mandi rates.'}
              </p>
            </div>

            <ul className="fg-auth-bullets">
              <li>
                <CheckCircleIcon size={16} style={{ color: 'var(--brand-accent)' }} />
                <span>{language === 'hi' ? 'फसल स्कैन इतिहास सुरक्षित' : 'Saved leaf scan history'}</span>
              </li>
              <li>
                <CheckCircleIcon size={16} style={{ color: 'var(--brand-accent)' }} />
                <span>{language === 'hi' ? 'मौसम और छिड़काव अलर्ट' : 'Local weather & spray advisories'}</span>
              </li>
              <li>
                <CheckCircleIcon size={16} style={{ color: 'var(--brand-accent)' }} />
                <span>{language === 'hi' ? 'खेत खर्च और योजना' : 'Plot ledger & crop planning'}</span>
              </li>
            </ul>
          </div>

          <div className="fg-auth-form-col">
            <h2 style={{ fontSize: 'var(--text-xl)', marginBlockEnd: 4 }}>
              {language === 'hi' ? 'साइन इन करें' : 'Sign in'}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginBlockEnd: 22 }}>
              {language === 'hi' ? 'अपना ईमेल और पासवर्ड दर्ज करें' : 'Enter your registered email and password'}
            </p>

            {formError && (
              <div role="alert" className="fg-badge fg-badge-danger" style={{ inlineSize: '100%', padding: '10px 14px', marginBlockEnd: 18 }}>
                <AlertTriangleIcon size={15} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="fg-field">
                <label className="fg-label" htmlFor="login-email">
                  {language === 'hi' ? 'ईमेल पता' : 'Email Address'}
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  className="fg-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="farmer@example.com"
                />
              </div>

              <div className="fg-field">
                <label className="fg-label" htmlFor="login-password">
                  {language === 'hi' ? 'पासवर्ड' : 'Password'}
                </label>
                <div className="fg-pw-wrap">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="fg-input"
                    style={{ paddingInlineEnd: 44 }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="current-password"
                    placeholder="••••••••"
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
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBlockEnd: 22, flexWrap: 'wrap', gap: 10 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ inlineSize: 16, blockSize: 16 }}
                  />
                  <span>{language === 'hi' ? 'लॉगिन याद रखें' : 'Keep me signed in'}</span>
                </label>
                <Link to="/forgot-password" style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                  {language === 'hi' ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
                </Link>
              </div>

              <button type="submit" className="fg-btn fg-btn-primary" style={{ inlineSize: '100%' }} disabled={loading}>
                {loading ? <><span className="fg-spinner" /> Signing in...</> : (
                  <>
                    <span>{language === 'hi' ? 'साइन इन करें' : 'Sign In'}</span>
                    <ArrowRightIcon size={16} />
                  </>
                )}
              </button>
            </form>

            <div style={{ marginBlockStart: 22, paddingBlockStart: 18, borderBlockStart: '1px solid var(--border-subtle)', textAlign: 'center', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              {language === 'hi' ? 'नए किसान हैं?' : 'New to FarmGuru?'}{' '}
              <Link to="/register" style={{ fontWeight: 700 }}>
                {language === 'hi' ? 'खाता बनाएं' : 'Create account'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
