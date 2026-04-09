import React, { useEffect, useMemo, useState } from 'react';
import { User, Mail, Lock, Camera, Save, Bell, Shield, LogOut } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { clearPostAuthIntent, getPostAuthIntent } from '../lib/postAuthIntent';
import { getDashboardPath, getRoleLabel, isProfileSetupComplete, requiresProfileCompletion } from '../lib/authRouting';
import Footer from '../components/layout/Footer';
import './ProfilePage.css';

export default function ProfilePage() {
  const { user, logout, saveProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const isInstructorProfile = requiresProfileCompletion(user?.role);
  const profileSetupComplete = isProfileSetupComplete(user);
  const isCompletingProfile = isInstructorProfile && !profileSetupComplete;
  const pendingIntent = useMemo(() => getPostAuthIntent(), []);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    bio: user?.bio || '',
    headline: user?.headline || '',
    location: user?.location || '',
    website: user?.website || '',
    institution: user?.institution || '',
    graduation: user?.graduation || '',
    company: user?.company || '',
    expertise: Array.isArray(user?.expertise) ? user.expertise.join(', ') : '',
  });

  useEffect(() => {
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      bio: user?.bio || '',
      headline: user?.headline || '',
      location: user?.location || '',
      website: user?.website || '',
      institution: user?.institution || '',
      graduation: user?.graduation || '',
      company: user?.company || '',
      expertise: Array.isArray(user?.expertise) ? user.expertise.join(', ') : '',
    });
  }, [user]);

  const handleChange = event => {
    setFormData(prev => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async event => {
    event.preventDefault();
    setLoading(true);
    setError('');

    const response = await saveProfile(isInstructorProfile
      ? {
          name: formData.name,
          bio: formData.bio,
          headline: formData.headline,
          location: formData.location,
          website: formData.website,
          institution: formData.institution,
          graduation: formData.graduation,
          company: formData.company,
          expertise: formData.expertise.split(',').map(item => item.trim()).filter(Boolean),
          profileCompleted: true,
        }
      : {
          name: formData.name,
          bio: formData.bio,
          location: formData.location,
          website: formData.website,
          profileCompleted: user?.profileCompleted ?? true,
        });

    setLoading(false);
    if (!response.success) {
      setError(response.error);
      return;
    }

    setSuccess(true);
    setTimeout(() => setSuccess(false), 2500);

    if (isCompletingProfile) {
      const redirectTarget = pendingIntent?.path || location.state?.from || getDashboardPath(response.user.role);
      if (!pendingIntent?.courseId) {
        clearPostAuthIntent();
      }
      setTimeout(() => navigate(redirectTarget, { replace: true }), 700);
    }
  };

  const roleLabel = getRoleLabel(user?.role);

  const profileForm = (
    <div className="profile-section-card">
      <div className="section-header">
        <h2>{isCompletingProfile ? 'Complete Instructor Profile' : isInstructorProfile ? 'Instructor Profile' : 'Student Profile'}</h2>
        <p className="text-muted">
          {isCompletingProfile
            ? `Add your instructor details before continuing to the ${roleLabel.toLowerCase()} workspace.`
            : isInstructorProfile
            ? 'Keep your teaching profile accurate so learners can understand your background and expertise.'
            : 'Manage your student account information and personal details.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="profile-form">
        {error && <div className="profile-inline-error">{error}</div>}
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
              <input type="email" name="email" className="form-control" value={formData.email} disabled />
            </div>
          </div>
          {isInstructorProfile && (
            <div className="form-group">
              <label className="form-label">Professional Headline</label>
              <input type="text" name="headline" className="form-control" value={formData.headline} onChange={handleChange} placeholder="Frontend Engineer, Course Creator, Student Mentor..." required={isCompletingProfile} />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Location</label>
            <input type="text" name="location" className="form-control" value={formData.location} onChange={handleChange} placeholder="Dhaka, Bangladesh" required={isCompletingProfile} />
          </div>
          {isInstructorProfile && (
            <div className="form-group">
              <label className="form-label">Institution / University</label>
              <input type="text" name="institution" className="form-control" value={formData.institution} onChange={handleChange} placeholder="North South University" />
            </div>
          )}
          {isInstructorProfile && (
            <div className="form-group">
              <label className="form-label">Graduation / Degree</label>
              <input type="text" name="graduation" className="form-control" value={formData.graduation} onChange={handleChange} placeholder="BSc in CSE, 2026" />
            </div>
          )}
          {isInstructorProfile && (
            <div className="form-group">
              <label className="form-label">Company / Current Role</label>
              <input type="text" name="company" className="form-control" value={formData.company} onChange={handleChange} placeholder="Student, Freelancer, Product Designer..." />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Website / Portfolio</label>
            <input type="url" name="website" className="form-control" value={formData.website} onChange={handleChange} placeholder="https://your-site.com" />
          </div>
          {isInstructorProfile && (
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Areas of Expertise</label>
              <input type="text" name="expertise" className="form-control" value={formData.expertise} onChange={handleChange} placeholder="React, UI Design, Data Analysis" />
            </div>
          )}
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Bio</label>
            <textarea
              name="bio"
              className="form-control"
              rows={5}
              value={formData.bio}
              onChange={handleChange}
              placeholder={isInstructorProfile ? 'Tell learners about your teaching experience and expertise...' : 'Tell us a bit about yourself...'}
              required={isCompletingProfile}
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : <><Save size={18} /> {isCompletingProfile ? 'Save Profile & Continue' : 'Save Changes'}</>}
          </button>
          {success && <span className="text-success ml-3">{isCompletingProfile ? 'Profile completed successfully!' : 'Profile updated successfully!'}</span>}
        </div>
      </form>
    </div>
  );

  return (
    <div className="page-content profile-page">
      <div className="container profile-container">
        <aside className="profile-sidebar">
          <div className="profile-card-mini">
            <div className="profile-avatar-large">
              {user?.name?.split(' ').map(name => name[0]).join('')}
              <button className="avatar-edit-btn"><Camera size={16} /></button>
            </div>
            <h3>{user?.name}</h3>
            <p className="text-muted text-sm">{roleLabel}</p>
          </div>

          {!isCompletingProfile && (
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
          )}
        </aside>

        <main className="profile-main">
          {(isCompletingProfile || activeTab === 'profile') && profileForm}

          {!isCompletingProfile && activeTab === 'security' && (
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

          {!isCompletingProfile && activeTab === 'notifications' && (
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
                ].map(item => (
                  <div key={item.id} className="notification-item">
                    <div className="notification-info">
                      <strong>{item.label}</strong>
                      <p className="text-sm text-muted">{item.desc}</p>
                    </div>
                    <label className="switch">
                      <input type="checkbox" defaultChecked={item.active} />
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
