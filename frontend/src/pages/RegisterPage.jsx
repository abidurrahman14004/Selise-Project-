import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { GraduationCap, User, Mail, Lock, Eye, EyeOff, BookOpen, Briefcase, AlertCircle, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import '../styles/auth.css';

const STEPS = ['Account', 'Role', 'Done'];

export default function RegisterPage() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [step, setStep] = useState(0);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', confirmPassword: '',
    role: params.get('role') || 'student',
  });

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const validateStep0 = () => {
    if (!form.firstName || !form.lastName) return 'Please enter your full name.';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) return 'Please enter a valid email.';
    if (form.password.length < 6) return 'Password must be at least 6 characters.';
    if (form.password !== form.confirmPassword) return 'Passwords do not match.';
    return '';
  };

  const handleNext = () => {
    const err = validateStep0();
    if (err) { setError(err); return; }
    setError('');
    setStep(1);
  };

  const handleSubmit = async () => {
    const res = await register(form);
    if (res.success) {
      setStep(2);
      setTimeout(() => {
        if (form.role === 'instructor') navigate('/instructor');
        else navigate('/dashboard');
      }, 1800);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <Link to="/" className="auth-logo">
            <div className="auth-logo-icon"><GraduationCap size={28} /></div>
            <span>EduPro<em>LMS</em></span>
          </Link>
          <h1>Start learning today</h1>
          <p>Join 10 million learners worldwide and unlock your potential with world-class courses.</p>
          <div className="auth-illustration">
            {['🎓 Learn from industry experts','📜 Earn verified certificates','💼 Advance your career','🌍 Study from anywhere'].map(item => (
              <div key={item} className="auth-stat-card">
                <span style={{fontSize:'1.4rem'}}>{item.split(' ')[0]}</span>
                <span style={{color:'rgba(255,255,255,0.9)',fontSize:'var(--text-sm)',fontWeight:'500'}}>{item.slice(3)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-steps">
            {STEPS.map((s, i) => (
              <React.Fragment key={s}>
                <div className={`auth-step${i === step ? ' active' : i < step ? ' done' : ''}`}>
                  {i < step ? <Check size={12}/> : i + 1}
                </div>
                {i < STEPS.length - 1 && <div className={`auth-step-line${i < step ? ' done' : ''}`} />}
              </React.Fragment>
            ))}
          </div>

          {step === 0 && (
            <>
              <h2 className="auth-title">Create your account</h2>
              <p className="auth-subtitle">Already have an account? <Link to="/login" className="auth-link">Sign in</Link></p>
              <div className="auth-form">
                {error && <div className="auth-error"><AlertCircle size={16}/> {error}</div>}
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--space-4)'}}>
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <div className="auth-input-wrap">
                      <User size={15} className="auth-input-icon"/>
                      <input name="firstName" className="form-control auth-input" placeholder="Alex" value={form.firstName} onChange={handleChange}/>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <div className="auth-input-wrap">
                      <User size={15} className="auth-input-icon"/>
                      <input name="lastName" className="form-control auth-input" placeholder="Johnson" value={form.lastName} onChange={handleChange}/>
                    </div>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div className="auth-input-wrap">
                    <Mail size={15} className="auth-input-icon"/>
                    <input name="email" type="email" className="form-control auth-input" placeholder="you@example.com" value={form.email} onChange={handleChange}/>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="auth-input-wrap">
                    <Lock size={15} className="auth-input-icon"/>
                    <input name="password" type={showPwd?'text':'password'} className="form-control auth-input" placeholder="Min. 6 characters" value={form.password} onChange={handleChange}/>
                    <button type="button" className="auth-eye-btn" onClick={()=>setShowPwd(p=>!p)}>
                      {showPwd?<EyeOff size={14}/>:<Eye size={14}/>}
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <div className="auth-input-wrap">
                    <Lock size={15} className="auth-input-icon"/>
                    <input name="confirmPassword" type="password" className="form-control auth-input" placeholder="Re-enter password" value={form.confirmPassword} onChange={handleChange}/>
                  </div>
                </div>
                <button className="btn btn-primary btn-lg auth-submit" onClick={handleNext}>Continue →</button>
                <p style={{fontSize:'var(--text-xs)',color:'var(--clr-muted)',textAlign:'center'}}>
                  By signing up, you agree to our <a href="/terms" className="auth-link">Terms</a> & <a href="/privacy" className="auth-link">Privacy Policy</a>
                </p>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="auth-title">How will you use EduProLMS?</h2>
              <p className="auth-subtitle">Choose your primary role — you can always change later.</p>
              <div style={{display:'flex',flexDirection:'column',gap:'var(--space-4)',margin:'var(--space-6) 0'}}>
                {[
                  { role:'student', icon:<BookOpen size={28}/>, title:'I\'m a Student', desc:'Browse and enroll in courses, track your progress, earn certificates.' },
                  { role:'instructor', icon:<Briefcase size={28}/>, title:'I\'m an Instructor', desc:'Create and sell courses, manage students, grow your audience.' },
                ].map(opt => (
                  <button key={opt.role} onClick={()=>setForm(p=>({...p,role:opt.role}))}
                    className="reg-role-card" data-selected={form.role===opt.role}>
                    <div className="reg-role-icon">{opt.icon}</div>
                    <div className="reg-role-text">
                      <strong>{opt.title}</strong>
                      <span>{opt.desc}</span>
                    </div>
                    <div className="reg-role-check">{form.role===opt.role && <Check size={16}/>}</div>
                  </button>
                ))}
              </div>
              <div style={{display:'flex',gap:'var(--space-3)'}}>
                <button className="btn btn-outline btn-lg" style={{flex:1}} onClick={()=>setStep(0)}>← Back</button>
                <button className="btn btn-primary btn-lg" style={{flex:2}} onClick={handleSubmit} disabled={loading}>
                  {loading ? <span className="spinner" style={{width:18,height:18,borderWidth:2}}/> : 'Create Account'}
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <div style={{textAlign:'center',padding:'var(--space-8) 0'}}>
              <div style={{fontSize:'4rem',marginBottom:'var(--space-6)'}}>🎉</div>
              <h2 className="auth-title">You're all set!</h2>
              <p className="auth-subtitle" style={{marginBottom:'var(--space-6)'}}>Welcome to EduProLMS, {form.firstName}! Redirecting you to your dashboard…</p>
              <div style={{display:'flex',justifyContent:'center'}}><span className="spinner"/></div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .reg-role-card {
          display:flex; align-items:center; gap:var(--space-4);
          padding:var(--space-5); border-radius:var(--radius-lg);
          border:2px solid var(--clr-border-dark); background:white;
          text-align:left; cursor:pointer; transition:var(--transition);
        }
        .reg-role-card[data-selected=true] { border-color:var(--clr-primary); background:var(--clr-primary-bg); }
        .reg-role-icon { width:52px; height:52px; border-radius:var(--radius-lg); background:var(--clr-surface); display:flex; align-items:center; justify-content:center; color:var(--clr-primary); flex-shrink:0; }
        .reg-role-card[data-selected=true] .reg-role-icon { background:var(--clr-primary); color:white; }
        .reg-role-text { flex:1; display:flex; flex-direction:column; gap:4px; }
        .reg-role-text strong { font-size:var(--text-base); font-weight:var(--fw-semibold); color:var(--clr-text); }
        .reg-role-text span { font-size:var(--text-sm); color:var(--clr-muted); }
        .reg-role-check { width:24px; height:24px; border-radius:50%; border:2px solid var(--clr-border-dark); display:flex; align-items:center; justify-content:center; flex-shrink:0; }
        .reg-role-card[data-selected=true] .reg-role-check { background:var(--clr-primary); border-color:var(--clr-primary); color:white; }
      `}</style>
    </div>
  );
}
