import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { GraduationCap, User, Mail, Lock, Eye, EyeOff, AlertCircle, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath, requiresProfileCompletion, isProfileSetupComplete } from '../lib/authRouting';
import { GoogleSymbol } from '../lib/googleIcons';
import { getPostAuthIntent } from '../lib/postAuthIntent';
import '../styles/auth.css';

const STEPS = ['Account', 'Done'];

const ROLE_OPTIONS = [
  {
    role: 'student',
    title: 'Student Account',
    subtitle: 'Learning workspace',
    description: 'Browse courses, enroll, track progress, and earn certificates.',
    icon: 'school',
  },
  {
    role: 'instructor',
    title: 'Instructor Account',
    subtitle: 'Teaching plus learning',
    description: 'Create courses, manage students, and still keep full student access.',
    icon: 'co_present',
  },
  {
    role: 'super_admin',
    title: 'Admin Account',
    subtitle: 'Platform governance',
    description: 'Create the platform control account that reviews, approves, and monitors marketplace courses.',
    icon: 'shield_person',
  },
];

export default function RegisterPage() {
  const { register, logout, loading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [isReady, setIsReady] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: ['instructor', 'super_admin', 'admin'].includes(params.get('role'))
      ? (params.get('role') === 'admin' ? 'super_admin' : params.get('role'))
      : 'student',
  });

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setIsReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const validate = () => {
    if (!form.firstName || !form.lastName) return 'Please enter your full name.';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) return 'Please enter a valid email.';
    if (form.password.length < 6) return 'Password must be at least 6 characters.';
    if (form.password !== form.confirmPassword) return 'Passwords do not match.';
    return '';
  };

  const handleSubmit = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    const res = await register(form);
    if (!res.success) {
      setError(res.error);
      return;
    }

    setStep(1);
    setTimeout(() => {
      const pendingIntent = getPostAuthIntent();
      const nextPath = pendingIntent?.path || getDashboardPath(res.user.role);
      navigate(requiresProfileCompletion(res.user.role) && !isProfileSetupComplete(res.user) ? '/profile?complete=1' : nextPath, { replace: true });
    }, 1800);
  };

  const highlights = useMemo(() => (
    form.role === 'instructor'
      ? [
          { icon: 'movie_edit', text: 'Publish video-first courses with class notes' },
          { icon: 'paid', text: 'Monetize through secure LMS checkout' },
          { icon: 'groups', text: 'Manage learners, enrollments, and outcomes' },
          { icon: 'school', text: 'Keep full student access in the same account' },
        ]
      : form.role === 'super_admin'
      ? [
          { icon: 'shield_person', text: 'Approve or reject instructor course submissions' },
          { icon: 'monitoring', text: 'Monitor catalog quality and platform safety' },
          { icon: 'manage_accounts', text: 'Control roles and access centrally' },
          { icon: 'payments', text: 'Track BDT revenue and payment health' },
        ]
      : [
          { icon: 'school', text: 'Learn from industry experts' },
          { icon: 'workspace_premium', text: 'Earn verified certificates' },
          { icon: 'trending_up', text: 'Advance your career with guided learning' },
          { icon: 'devices', text: 'Study from anywhere on any device' },
        ]
  ), [form.role]);

  if (isAuthenticated) {
    return (
      <div className={`auth-page${isReady ? ' auth-page--ready' : ''}`}>
        <div className="auth-left">
          <div className={`auth-brand${isReady ? ' auth-brand--ready' : ''}`}>
            <Link to="/" className="auth-logo">
              <div className="auth-logo-icon"><GraduationCap size={28} /></div>
              <span>EduPro<em>LMS</em></span>
            </Link>
            <h1>Your session is already active</h1>
            <p>Continue with your current account or switch out to create a brand new student, instructor, or admin profile.</p>
          </div>
        </div>

        <div className="auth-right">
          <div className={`auth-card auth-card--elevated${isReady ? ' auth-card--ready' : ''}`}>
            <h2 className="auth-title">Current Account</h2>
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
                  setError('');
                }}
              >
                Create Another Account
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
          <h1>{form.role === 'instructor' ? 'Build and sell your expertise' : form.role === 'super_admin' ? 'Run the LMS with confidence' : 'Start learning with confidence'}</h1>
          <p>
            {form.role === 'instructor'
              ? 'Instructor accounts register inside the isolated instructor branch, separate from student and admin records.'
              : form.role === 'super_admin'
              ? 'Admin accounts register inside the isolated governance branch for platform approvals and control.'
              : 'Student accounts register inside the isolated learner branch for course access and progress.'}
          </p>
          <div className="auth-surface-note">
            <GoogleSymbol symbol={form.role === 'instructor' ? 'switch_account' : form.role === 'super_admin' ? 'shield_person' : 'verified'} size={18} filled />
            <span>{form.role === 'instructor' ? 'The same email can also exist in student or admin branches without conflict.' : form.role === 'super_admin' ? 'Admin records are isolated from learner and instructor authentication.' : 'Student records stay isolated from instructor and admin authentication.'}</span>
          </div>
          <div className="auth-illustration">
            {highlights.map(item => (
              <div key={item.text} className="auth-stat-card">
                <GoogleSymbol symbol={item.icon} size={24} className="auth-stat-icon" filled />
                <span style={{ color: 'rgba(255,255,255,0.92)', fontSize: 'var(--text-sm)', fontWeight: '600' }}>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className={`auth-card auth-card--elevated${isReady ? ' auth-card--ready' : ''}`}>
          <div className="auth-steps">
            {STEPS.map((label, index) => (
              <React.Fragment key={label}>
                <div className={`auth-step${index === step ? ' active' : index < step ? ' done' : ''}`}>
                  {index < step ? <Check size={12} /> : index + 1}
                </div>
                {index < STEPS.length - 1 && <div className={`auth-step-line${index < step ? ' done' : ''}`} />}
              </React.Fragment>
            ))}
          </div>

          {step === 0 && (
            <>
              <h2 className="auth-title">Create your account</h2>
              <p className="auth-subtitle">Already have an account? <Link to="/login" className="auth-link">Sign in</Link></p>

              <div className="auth-role-picker">
                <p className="auth-role-picker__label">Choose your account type</p>
                <div className="auth-role-grid">
                  {ROLE_OPTIONS.map(option => (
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

              <div className="auth-form">
                {error && <div className="auth-error"><AlertCircle size={16} /> {error}</div>}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <div className="auth-input-wrap">
                      <User size={15} className="auth-input-icon" />
                      <input name="firstName" className="form-control auth-input" placeholder="Alex" value={form.firstName} onChange={handleChange} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <div className="auth-input-wrap">
                      <User size={15} className="auth-input-icon" />
                      <input name="lastName" className="form-control auth-input" placeholder="Johnson" value={form.lastName} onChange={handleChange} />
                    </div>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div className="auth-input-wrap">
                    <Mail size={15} className="auth-input-icon" />
                    <input name="email" type="email" className="form-control auth-input" placeholder="you@example.com" value={form.email} onChange={handleChange} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="auth-input-wrap">
                    <Lock size={15} className="auth-input-icon" />
                    <input name="password" type={showPwd ? 'text' : 'password'} className="form-control auth-input" placeholder="Min. 6 characters" value={form.password} onChange={handleChange} />
                    <button type="button" className="auth-eye-btn" onClick={() => setShowPwd(prev => !prev)}>
                      {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <div className="auth-input-wrap">
                    <Lock size={15} className="auth-input-icon" />
                    <input name="confirmPassword" type="password" className="form-control auth-input" placeholder="Re-enter password" value={form.confirmPassword} onChange={handleChange} />
                  </div>
                </div>
                <div className="auth-inline-note">
                  <GoogleSymbol symbol={form.role === 'instructor' ? 'switch_account' : form.role === 'super_admin' ? 'shield_person' : 'lock'} size={16} />
                  <span>{form.role === 'instructor' ? 'This registration checks only the instructor branch, not the student or admin branch.' : form.role === 'super_admin' ? 'This registration checks only the admin branch, not the student or instructor branch.' : 'This registration checks only the student branch, not the instructor or admin branch.'}</span>
                </div>
                <button className="btn btn-primary btn-lg auth-submit" onClick={handleSubmit} disabled={loading}>
                  {loading ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : 'Create Account'}
                </button>
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-muted)', textAlign: 'center' }}>
                  By signing up, you agree to our <a href="/terms" className="auth-link">Terms</a> and <a href="/privacy" className="auth-link">Privacy Policy</a>
                </p>
              </div>
            </>
          )}

          {step === 1 && (
            <div style={{ textAlign: 'center', padding: 'var(--space-8) 0' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-6)' }}>
                <GoogleSymbol symbol="check_circle" size={72} color="var(--clr-success)" filled />
              </div>
              <h2 className="auth-title">You're all set!</h2>
              <p className="auth-subtitle" style={{ marginBottom: 'var(--space-6)' }}>
                Welcome to EduProLMS, {form.firstName}! Redirecting you to your {form.role === 'instructor' ? 'teaching' : form.role === 'super_admin' ? 'admin' : 'learning'} dashboard…
              </p>
              <div style={{ display: 'flex', justifyContent: 'center' }}><span className="spinner" /></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
