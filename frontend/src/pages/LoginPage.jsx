import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GraduationCap, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';
import { GoogleSymbol } from '../lib/googleIcons';
import { getDashboardPath, getPostAuthPath, requiresProfileCompletion, isProfileSetupComplete } from '../lib/authRouting';
import { getPostAuthIntent } from '../lib/postAuthIntent';
import '../styles/auth.css';

const ACCOUNT_OPTIONS = [
  {
    role: 'student',
    title: 'Student Login',
    subtitle: 'Student database',
    description: 'Use the learner branch for course access, certificates, and progress.',
    icon: 'school',
  },
  {
    role: 'instructor',
    title: 'Instructor Login',
    subtitle: 'Instructor database',
    description: 'Use the teaching branch for course creation, learners, and publishing.',
    icon: 'co_present',
  },
  {
    role: 'super_admin',
    title: 'Admin Login',
    subtitle: 'Admin database',
    description: 'Use the governance branch for approvals, monitoring, and platform control.',
    icon: 'shield_person',
  },
];

export default function LoginPage() {
  const { login, loginWithGoogle, logout, loading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '', role: 'student' });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setIsReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password) { setError('Please fill in all fields.'); return; }
    const res = await login(form.email, form.password, form.role);
    if (res.success) {
      const pendingIntent = getPostAuthIntent();
      const nextPath = pendingIntent?.path || getPostAuthPath(res.user.role, from);
      navigate(requiresProfileCompletion(res.user.role) && !isProfileSetupComplete(res.user) ? '/profile?complete=1' : nextPath, { replace: true });
    } else {
      setError(res.error);
    }
  };

  const handleGoogleLogin = async (credential) => {
    setError('');
    const res = await loginWithGoogle({ credential, role: form.role });

    if (res.success) {
      const pendingIntent = getPostAuthIntent();
      const nextPath = pendingIntent?.path || getPostAuthPath(res.user.role, from);
      navigate(requiresProfileCompletion(res.user.role) && !isProfileSetupComplete(res.user) ? '/profile?complete=1' : nextPath, { replace: true });
    } else {
      setError(res.error);
    }
  };

  if (isAuthenticated) {
    return (
      <div className={`auth-page${isReady ? ' auth-page--ready' : ''}`}>
        <div className="auth-left">
          <div className={`auth-brand${isReady ? ' auth-brand--ready' : ''}`}>
            <Link to="/" className="auth-logo">
              <div className="auth-logo-icon"><GraduationCap size={28} /></div>
              <span>EduPro<em>LMS</em></span>
            </Link>
            <h1>You're already signed in</h1>
            <p>Continue with your current workspace or switch accounts to sign in with a different email.</p>
            <div className="auth-surface-note">
              <GoogleSymbol symbol="switch_account" size={18} filled />
              <span>Student, instructor, and admin accounts can all use the same login page.</span>
            </div>
          </div>
        </div>

        <div className="auth-right">
          <div className={`auth-card auth-card--elevated${isReady ? ' auth-card--ready' : ''}`}>
            <h2 className="auth-title">Current Session</h2>
            <p className="auth-subtitle">Signed in as {user?.email}</p>
            <div className="auth-session-card">
              <div className="auth-session-avatar">{user?.name?.split(' ').map(part => part[0]).join('').slice(0, 2)}</div>
              <div>
                <strong>{user?.name}</strong>
                <p>{user?.role?.replace('_', ' ')}</p>
              </div>
            </div>
            <div className="auth-session-actions">
              <button type="button" className="btn btn-primary btn-lg auth-submit" onClick={() => navigate(getDashboardPath(user?.role), { replace: true })}>
                Continue to Dashboard
              </button>
              <button
                type="button"
                className="btn btn-outline btn-lg auth-submit"
                onClick={() => {
                  logout();
                  setForm({ email: '', password: '', role: 'student' });
                  setError('');
                }}
              >
                Sign In With Another Account
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`auth-page${isReady ? ' auth-page--ready' : ''}`}>
      <div className="auth-left">
        <div className={`auth-brand${isReady ? ' auth-brand--ready' : ''}`}>
          <Link to="/" className="auth-logo">
            <div className="auth-logo-icon"><GraduationCap size={28} /></div>
            <span>EduPro<em>LMS</em></span>
          </Link>
          <h1>Welcome back!</h1>
          <p>Each account type signs in against its own isolated branch, so the same email can exist separately for student, instructor, and admin access.</p>
          <div className="auth-surface-note">
            <GoogleSymbol symbol="auto_awesome" size={18} filled />
            <span>Select the correct account branch first, then we will authenticate against that role-specific store.</span>
          </div>
          <div className="auth-illustration">
            <div className="auth-stat-card">
              <GoogleSymbol symbol="school" size={28} className="auth-stat-icon" filled />
              <div><strong>10M+</strong><small>Active Learners</small></div>
            </div>
            <div className="auth-stat-card">
              <GoogleSymbol symbol="menu_book" size={28} className="auth-stat-icon" filled />
              <div><strong>50K+</strong><small>Courses</small></div>
            </div>
            <div className="auth-stat-card">
              <GoogleSymbol symbol="workspace_premium" size={28} className="auth-stat-icon" filled />
              <div><strong>4.8/5</strong><small>Avg Rating</small></div>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className={`auth-card auth-card--elevated${isReady ? ' auth-card--ready' : ''}`}>
          <h2 className="auth-title">Sign In</h2>
          <p className="auth-subtitle">Don't have an account? <Link to="/register" className="auth-link">Sign up free</Link></p>

          <div className="auth-role-picker">
            <p className="auth-role-picker__label">Choose the account branch to sign in</p>
            <div className="auth-role-grid">
              {ACCOUNT_OPTIONS.map(option => (
                <button
                  key={option.role}
                  type="button"
                  className={`auth-role-card${form.role === option.role ? ' active' : ''}`}
                  onClick={() => setForm(prev => ({ ...prev, role: option.role }))}
                >
                  <div className="auth-role-card__icon">
                    <GoogleSymbol symbol={option.icon} size={22} filled={form.role === option.role} />
                  </div>
                  <div className="auth-role-card__body">
                    <strong>{option.title}</strong>
                    <span>{option.subtitle}</span>
                    <p>{option.description}</p>
                  </div>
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
              {loading ? <span className="spinner" style={{width:18,height:18,borderWidth:2}} /> : 'Sign In'}
            </button>

            <div className="auth-divider"><span>or continue with</span></div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)' }}>
              <p className="text-sm text-muted" style={{ margin: 0, textAlign: 'center' }}>
                Signing into the <strong style={{ color: 'var(--clr-text)' }}>{ACCOUNT_OPTIONS.find(option => option.role === form.role)?.subtitle || 'selected database'}</strong>.
              </p>

              <GoogleLogin
                onSuccess={credentialResponse => {
                  handleGoogleLogin(credentialResponse.credential);
                }}
                onError={() => {
                  setError('Google auth failed. Please try again.');
                }}
              />
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
