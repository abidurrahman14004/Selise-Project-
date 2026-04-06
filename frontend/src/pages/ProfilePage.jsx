import React, { useState } from 'react';
import { User, Mail, Lock, Camera, Save, Bell, Shield, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/layout/Footer';
import './ProfilePage.css';

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    bio: 'Senior Software Engineer with a passion for teaching modern web technologies.',
    location: 'San Francisco, CA',
    website: 'https://alexjohnson.dev',
  });

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      updateUser({ name: formData.name, email: formData.email });
      setLoading(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    }, 1000);
  };

  return (
    <div className="page-content profile-page">
      <div className="container profile-container">
        <aside className="profile-sidebar">
          <div className="profile-card-mini">
            <div className="profile-avatar-large">
              {user?.name?.split(' ').map(n => n[0]).join('')}
              <button className="avatar-edit-btn"><Camera size={16} /></button>
            </div>
            <h3>{user?.name}</h3>
            <p className="text-muted text-sm">{user?.role?.toUpperCase()}</p>
          </div>

          <nav className="profile-nav">
            <button className={`profile-nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
              <User size={18} /> Edit Profile
            </button>
            <button className={`profile-nav-item ${activeTab === 'security' ? 'active' : ''}`} onClick={() => setActiveTab('security')}>
              <Lock size={18} /> Security
            </button>
            <button className={`profile-nav-item ${activeTab === 'notifications' ? 'active' : ''}`} onClick={() => setActiveTab('notifications')}>
              <Bell size={18} /> Notifications
            </button>
            <button className={`profile-nav-item ${activeTab === 'privacy' ? 'active' : ''}`} onClick={() => setActiveTab('privacy')}>
              <Shield size={18} /> Privacy
            </button>
            <hr className="divider" />
            <button className="profile-nav-item text-danger" onClick={logout}>
              <LogOut size={18} /> Logout
            </button>
          </nav>
        </aside>

        <main className="profile-main">
          {activeTab === 'profile' && (
            <div className="profile-section-card">
              <div className="section-header">
                <h2>Public Profile</h2>
                <p className="text-muted">Add information about yourself to share with the community</p>
              </div>

              <form onSubmit={handleSubmit} className="profile-form">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <div className="input-with-icon">
                      <User size={18} className="input-icon" />
                      <input type="text" name="name" className="form-control" value={formData.name} onChange={handleChange} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <div className="input-with-icon">
                      <Mail size={18} className="input-icon" />
                      <input type="email" name="email" className="form-control" value={formData.email} onChange={handleChange} required />
                    </div>
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Bio</label>
                    <textarea name="bio" className="form-control" rows={4} value={formData.bio} onChange={handleChange} placeholder="Tell us about yourself..." />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input type="text" name="location" className="form-control" value={formData.location} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Website</label>
                    <input type="url" name="website" className="form-control" value={formData.website} onChange={handleChange} />
                  </div>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? 'Saving...' : <><Save size={18} /> Save Changes</>}
                  </button>
                  {success && <span className="text-success ml-3">Profile updated successfully!</span>}
                </div>
              </form>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="profile-section-card">
              <div className="section-header">
                <h2>Security Settings</h2>
                <p className="text-muted">Manage your password and account security</p>
              </div>
              <form className="profile-form">
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <input type="password" name="currentPassword" className="form-control" />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input type="password" name="newPassword" className="form-control" />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input type="password" name="confirmPassword" className="form-control" />
                </div>
                <button type="submit" className="btn btn-primary">Update Password</button>
              </form>

              <hr className="divider my-6" />

              <div className="section-header">
                <h3>Two-Factor Authentication</h3>
                <p className="text-muted">Add an extra layer of security to your account</p>
                <button className="btn btn-outline mt-3">Enable 2FA</button>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="profile-section-card">
              <div className="section-header">
                <h2>Notification Preferences</h2>
                <p className="text-muted">Choose how you want to be notified</p>
              </div>
              <div className="notifications-list">
                {[
                  { id: 'n1', label: 'Course Updates', desc: 'Get notified when a course you are enrolled in is updated', active: true },
                  { id: 'n2', label: 'New Announcements', desc: 'Receive announcements from instructors', active: true },
                  { id: 'n3', label: 'Marketing Emails', desc: 'Receive periodic updates about new courses and offers', active: false },
                  { id: 'n4', label: 'Security Alerts', desc: 'Get alerted about unusual activity on your account', active: true },
                ].map(n => (
                  <div key={n.id} className="notification-item">
                    <div className="notification-info">
                      <strong>{n.label}</strong>
                      <p className="text-sm text-muted">{n.desc}</p>
                    </div>
                    <label className="switch">
                      <input type="checkbox" defaultChecked={n.active} />
                      <span className="slider round"></span>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}
