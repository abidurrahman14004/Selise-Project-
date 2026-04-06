import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GraduationCap, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import '../styles/auth.css';

export default function LoginPage() {
  const { login, loginWithGoogle, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password) { setError('Please fill in all fields.'); return; }
    const res = await login(form.email, form.password);
    if (res.success) {
      if (res.user.role === 'instructor') navigate('/instructor');
      else if (res.user.role === 'admin') navigate('/admin');
      else navigate(from);
    } else {
      setError(res.error);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    // Simulated Google Auth prompt for demonstration without a Client ID
    const email = window.prompt("Google Login Simulation\nEnter your google email:", "demo.student@gmail.com");
    if (!email) return;

    const res = await loginWithGoogle({
      email,
      name: email.split('@')[0].replace(/[\._]/g, ' '),
      googleId: 'mock-id-' + Date.now()
    });

    if (res.success) {
      if (res.user.role === 'instructor') navigate('/instructor');
      else if (res.user.role === 'admin') navigate('/admin');
      else navigate(from);
    } else {
      setError(res.error);
    }
  };

  const quickLogin = (role) => {
    const creds = { student: { email: 'student@example.com', password: 'password123' }, instructor: { email: 'instructor@example.com', password: 'password123' }, admin: { email: 'admin@example.com', password: 'password123' } };
    setForm(creds[role]);
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <Link to="/" className="auth-logo">
            <div className="auth-logo-icon"><GraduationCap size={28} /></div>
            <span>EduPro<em>LMS</em></span>
          </Link>
          <h1>Welcome back!</h1>
          <p>Continue your learning journey. Pick up right where you left off.</p>
          <div className="auth-illustration">
            <div className="auth-stat-card">
              <span className="auth-stat-icon">🎓</span>
              <div><strong>10M+</strong><small>Active Learners</small></div>
            </div>
            <div className="auth-stat-card">
              <span className="auth-stat-icon">📚</span>
              <div><strong>50K+</strong><small>Courses</small></div>
            </div>
            <div className="auth-stat-card">
              <span className="auth-stat-icon">⭐</span>
              <div><strong>4.8/5</strong><small>Avg Rating</small></div>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          <h2 className="auth-title">Sign In</h2>
          <p className="auth-subtitle">Don't have an account? <Link to="/register" className="auth-link">Sign up free</Link></p>

          {/* Quick Login Buttons */}
          <div className="auth-quick">
            <p className="auth-quick-label">Quick demo login:</p>
            <div className="auth-quick-btns">
              {['student','instructor','admin'].map(r => (
                <button key={r} className="auth-quick-btn" onClick={() => quickLogin(r)} type="button">
                  {r === 'student' ? '🎓' : r === 'instructor' ? '👨‍🏫' : '⚙️'} {r}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {error && (
              <div className="auth-error"><AlertCircle size={16}/> {error}</div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="email">Email Address</label>
              <div className="auth-input-wrap">
                <Mail size={16} className="auth-input-icon" />
                <input
                  id="email" name="email" type="email" autoComplete="email"
                  className="form-control auth-input"
                  placeholder="you@example.com"
                  value={form.email} onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-group">
              <div className="auth-label-row">
                <label className="form-label" htmlFor="password">Password</label>
                <Link to="/forgot-password" className="auth-link auth-link--sm">Forgot password?</Link>
              </div>
              <div className="auth-input-wrap">
                <Lock size={16} className="auth-input-icon" />
                <input
                  id="password" name="password" type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="form-control auth-input"
                  placeholder="Enter password"
                  value={form.password} onChange={handleChange}
                />
                <button type="button" className="auth-eye-btn" onClick={() => setShowPwd(p=>!p)}>
                  {showPwd ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
              {loading ? <><span className="spinner" style={{width:18,height:18,borderWidth:2}} /></> : 'Sign In'}
            </button>

            <div className="auth-divider"><span>or continue with</span></div>

            <button type="button" className="btn auth-google-btn" onClick={handleGoogleLogin}>
              <svg width="18" height="18" viewBox="0 0 18 18">
                <path fill="#4285F4" d="M17.64 9.2a10.34 10.34 0 0 0-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92a8.78 8.78 0 0 0 2.68-6.62z"/>
                <path fill="#34A853" d="M9 18a8.59 8.59 0 0 0 5.96-2.18l-2.91-2.26A5.43 5.43 0 0 1 9 14.52a5.43 5.43 0 0 1-5.12-3.76H.96v2.34A9 9 0 0 0 9 18z"/>
                <path fill="#FBBC05" d="M3.88 10.76A5.47 5.47 0 0 1 3.6 9a5.47 5.47 0 0 1 .28-1.76V4.9H.96a9 9 0 0 0 0 8.2z"/>
                <path fill="#EA4335" d="M9 3.48a4.86 4.86 0 0 1 3.44 1.35l2.58-2.58A8.64 8.64 0 0 0 9 0 9 9 0 0 0 .96 4.9l2.92 2.34A5.43 5.43 0 0 1 9 3.48z"/>
              </svg>
              Continue with Google
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
