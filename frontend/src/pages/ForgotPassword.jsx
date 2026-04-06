import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import '../styles/auth.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setLoading(false);
    setSent(true);
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <Link to="/" className="auth-logo">
            <div className="auth-logo-icon"><GraduationCap size={28} /></div>
            <span>EduPro<em>LMS</em></span>
          </Link>
          <h1>Reset your password</h1>
          <p>Don't worry — it happens to the best of us. We'll send you a secure link to reset your password.</p>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          <Link to="/login" className="auth-back-link">
            <ArrowLeft size={16} /> Back to login
          </Link>

          {!sent ? (
            <>
              <h2 className="auth-title" style={{marginTop:'var(--space-6)'}}>Forgot Password?</h2>
              <p className="auth-subtitle">Enter your email and we'll send you a reset link.</p>
              <form onSubmit={handleSubmit} className="auth-form" style={{marginTop:'var(--space-6)'}}>
                <div className="form-group">
                  <label className="form-label" htmlFor="reset-email">Email Address</label>
                  <div className="auth-input-wrap">
                    <Mail size={16} className="auth-input-icon" />
                    <input
                      id="reset-email" type="email" className="form-control auth-input"
                      placeholder="you@example.com" value={email}
                      onChange={e => setEmail(e.target.value)} required
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
                  {loading ? <span className="spinner" style={{width:18,height:18,borderWidth:2}}/> : 'Send Reset Link'}
                </button>
              </form>
            </>
          ) : (
            <div style={{textAlign:'center',paddingTop:'var(--space-10)'}}>
              <div style={{width:72,height:72,background:'#ECFDF5',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto var(--space-6)'}}>
                <CheckCircle size={36} color="var(--clr-success)" />
              </div>
              <h2 className="auth-title">Check your inbox</h2>
              <p className="auth-subtitle" style={{marginBottom:'var(--space-6)'}}>
                We've sent a password reset link to <strong>{email}</strong>. It expires in 30 minutes.
              </p>
              <Link to="/login" className="btn btn-primary">Back to Login</Link>
            </div>
          )}
        </div>
      </div>

      <style>{`.auth-back-link{display:inline-flex;align-items:center;gap:var(--space-2);font-size:var(--text-sm);color:var(--clr-muted);transition:var(--transition-fast);}.auth-back-link:hover{color:var(--clr-primary);}`}</style>
    </div>
  );
}
