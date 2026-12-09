import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { requestPasswordReset, confirmPasswordReset } from '../services/authService.js';
import { ArrowRightIcon, CheckCircleIcon } from '../components/Icons.jsx';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devCodeHint, setDevCodeHint] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await requestPasswordReset(email);
      if (res.resetCode) setDevCodeHint(res.resetCode);
      toast.success('Recovery code generated');
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to generate code');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await confirmPasswordReset({ email, code, newPassword });
      toast.success('Password updated! Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fg-page fg-auth-shell">
      <div className="fg-container fg-enter" style={{ maxInlineSize: 440 }}>
        <div className="fg-card" style={{ padding: 'clamp(24px, 4vw, 36px)', boxShadow: 'var(--shadow-md)' }}>
          <h1 style={{ fontSize: 'var(--text-xl)', marginBlockEnd: 6 }}>Reset Password</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginBlockEnd: 22 }}>
            {step === 1
              ? 'Enter your registered email to receive a 6-digit recovery code.'
              : 'Enter the 6-digit code and choose a new password.'}
          </p>

          {step === 1 ? (
            <form onSubmit={handleRequestCode}>
              <div className="fg-field">
                <label className="fg-label" htmlFor="fp-email">Registered Email</label>
                <input
                  id="fp-email"
                  type="email"
                  className="fg-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="farmer@example.com"
                />
              </div>
              <button type="submit" className="fg-btn fg-btn-primary" style={{ inlineSize: '100%' }} disabled={loading}>
                {loading ? 'Sending...' : <><span>Get Recovery Code</span><ArrowRightIcon size={16} /></>}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset}>
              {devCodeHint && (
                <div className="fg-badge fg-badge-healthy" style={{ inlineSize: '100%', padding: '10px 14px', marginBlockEnd: 16 }}>
                  <CheckCircleIcon size={15} />
                  <span>Recovery Code: <strong className="tabular">{devCodeHint}</strong></span>
                </div>
              )}
              <div className="fg-field">
                <label className="fg-label" htmlFor="fp-code">6-Digit Code</label>
                <input
                  id="fp-code"
                  type="text"
                  inputMode="numeric"
                  className="fg-input"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  placeholder="123456"
                />
              </div>
              <div className="fg-field">
                <label className="fg-label" htmlFor="fp-newpass">New Password (min 6 chars)</label>
                <input
                  id="fp-newpass"
                  type="password"
                  className="fg-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
              </div>
              <button type="submit" className="fg-btn fg-btn-primary" style={{ inlineSize: '100%' }} disabled={loading}>
                {loading ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div style={{ marginBlockStart: 20, textAlign: 'center', fontSize: 'var(--text-sm)' }}>
            <Link to="/login">Back to Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
