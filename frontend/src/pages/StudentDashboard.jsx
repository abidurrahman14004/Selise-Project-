import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Award, Clock, TrendingUp, PlayCircle, CheckCircle, BarChart2, RefreshCw } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { GoogleSymbol } from '../lib/googleIcons';
import { getActiveWorkspace } from '../lib/authRouting';
import useAnimatedNumber from '../hooks/useAnimatedNumber';
import { applyCourseImageFallback, getCourseImageSource } from '../lib/courseArtwork';
import Footer from '../components/layout/Footer';
import './StudentDashboard.css';

const WEEK_ACTIVITY = [
  { d: 'Mon', h: 1.5 }, { d: 'Tue', h: 2.2 }, { d: 'Wed', h: 0.8 },
  { d: 'Thu', h: 3.1 }, { d: 'Fri', h: 2.5 }, { d: 'Sat', h: 1.2 }, { d: 'Sun', h: 0.5 },
];

const ACHIEVEMENTS = [
  { icon: 'local_fire_department', title: 'On Fire', desc: '7-day learning streak' },
  { icon: 'workspace_premium', title: 'First Course', desc: 'Enrolled in your first course' },
  { icon: 'bolt', title: 'Fast Learner', desc: 'Finish a course in 1 week' },
  { icon: 'diamond', title: 'Expert', desc: 'Complete 5 courses' },
  { icon: 'menu_book', title: 'Bookworm', desc: 'Enroll in 10 courses' },
  { icon: 'star', title: 'Top Student', desc: 'Score 100% on a quiz' },
];

function AnimatedMetric({ value, prefix = '', suffix = '', decimals = 0 }) {
  const animatedValue = useAnimatedNumber(value || 0, 950);
  const rounded = decimals > 0 ? animatedValue.toFixed(decimals) : Math.round(animatedValue).toLocaleString();
  return <>{prefix}{rounded}{suffix}</>;
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('learning');
  const [enrollments, setEnrollments] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actioningCourseId, setActioningCourseId] = useState('');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('lms_token');

    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [enrollmentsResponse, certificatesResponse] = await Promise.all([
          fetch('/api/enrollments', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch('/api/certificates', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const enrollmentsData = await enrollmentsResponse.json();
        if (enrollmentsData.success) setEnrollments(enrollmentsData.data);

        const certificatesData = await certificatesResponse.json();
        if (certificatesData.success) setCertificates(certificatesData.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setIsReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const certificateByCourseId = useMemo(() => (
    new Map(certificates.map(certificate => [certificate.courseId || certificate.course?.id, certificate]))
  ), [certificates]);

  const completedEnrollments = enrollments.filter(enrollment => enrollment.isCompleted);
  const totalHours = enrollments.reduce((sum, enrollment) => {
    const durationValue = String(enrollment.course?.duration || '');
    const hours = Number.parseFloat(durationValue);
    return Number.isFinite(hours) ? sum + hours : sum;
  }, 0);

  const isDualAccount = user?.role === 'instructor' && getActiveWorkspace(user?.role) === 'student';
  const heroTitle = isDualAccount ? 'Learning workspace' : 'Student dashboard';
  const heroDescription = isDualAccount
    ? 'You are in learning mode with your instructor account. Switch back to teaching whenever you want.'
    : 'Track your courses, certificates, and weekly learning momentum in one place.';

  const stats = [
    { icon: <BookOpen size={22} color="var(--clr-primary)" />, bg: 'var(--clr-primary-bg)', label: 'Enrolled', value: enrollments.length },
    { icon: <CheckCircle size={22} color="var(--clr-success)" />, bg: '#ECFDF5', label: 'Completed', value: completedEnrollments.length },
    { icon: <Clock size={22} color="var(--clr-warning)" />, bg: '#FFFBEB', label: 'Hours Learned', value: totalHours },
    { icon: <Award size={22} color="var(--clr-accent)" />, bg: '#F5F3FF', label: 'Certificates', value: certificates.length },
  ];

  const generateCertificate = async courseId => {
    setActioningCourseId(courseId);

    try {
      const response = await fetch('/api/certificates/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('lms_token')}`,
        },
        body: JSON.stringify({ courseId }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Could not generate certificate');
      }

      const listResponse = await fetch('/api/certificates', {
        headers: { Authorization: `Bearer ${localStorage.getItem('lms_token')}` },
      });
      const listData = await listResponse.json();
      if (listData.success) setCertificates(listData.data);

      navigate(`/certificate/${data.data.id}`);
    } catch (error) {
      console.error(error);
      alert(error.message || 'Could not generate certificate');
    } finally {
      setActioningCourseId('');
    }
  };

  return (
    <div className="page-content db-page">
      <div className="container db-inner">
        <aside className="db-sidebar">
          <div className="db-profile-card">
            <div className="db-avatar">{user?.name?.split(' ').map(name => name[0]).join('').slice(0, 2)}</div>
            <h3>{user?.name}</h3>
            <p className="text-muted text-sm">{user?.email}</p>
            <span className="badge badge-primary" style={{ marginTop: 'var(--space-2)' }}>{isDualAccount ? 'Instructor Account' : 'Student'}</span>
          </div>
          <nav className="db-nav">
            {[
              { id: 'learning', icon: <BookOpen size={18} />, label: 'My Learning' },
              { id: 'progress', icon: <BarChart2 size={18} />, label: 'Progress' },
              { id: 'certificates', icon: <Award size={18} />, label: 'Certificates' },
              { id: 'achievements', icon: <TrendingUp size={18} />, label: 'Achievements' },
            ].map(item => (
              <button key={item.id} className={`db-nav-item${activeTab === item.id ? ' active' : ''}`} onClick={() => setActiveTab(item.id)}>
                {item.icon} {item.label}
              </button>
            ))}
          </nav>
          <div className="db-streak">
            <div className="db-streak-flame"><GoogleSymbol symbol="local_fire_department" size={28} color="var(--clr-warning)" /></div>
            <div>
              <strong>Keep Learning</strong>
              <p className="text-sm text-muted">Progress is synced to your LMS account.</p>
            </div>
          </div>
        </aside>

        <main className="db-main">
          <section className={`db-hero${isReady ? ' db-hero--ready' : ''}`}>
            <div className="db-hero__content">
              <span className="db-hero__eyebrow">
                <GoogleSymbol symbol={isDualAccount ? 'switch_account' : 'school'} size={16} />
                {heroTitle}
              </span>
              <h1>Welcome back, {user?.name?.split(' ')[0] || 'Learner'}.</h1>
              <p>{heroDescription}</p>
            </div>
            <div className="db-hero__actions">
              <Link to="/courses" className="btn btn-primary btn-lg">Browse Courses</Link>
              {user?.role === 'instructor' && <Link to="/instructor" className="btn btn-outline btn-lg">Open Teaching Dashboard</Link>}
            </div>
          </section>

          <div className="db-stats">
            {stats.map(stat => (
              <div key={stat.label} className="db-stat-card">
                <div className="db-stat-icon" style={{ background: stat.bg }}>{stat.icon}</div>
                <div className="db-stat-body">
                  <span className="db-stat-value">
                    {loading ? '0' : <AnimatedMetric value={stat.value} decimals={stat.label === 'Hours Learned' ? 0 : 0} />}
                  </span>
                  <span className="db-stat-label">{stat.label}</span>
                </div>
              </div>
            ))}
          </div>

          {activeTab === 'learning' && (
            <div>
              <div className="db-section-header">
                <h2>My Courses</h2>
                <Link to="/courses" className="btn btn-outline btn-sm">+ Explore More</Link>
              </div>
              {loading ? (
                <div className="db-empty">
                  <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--clr-primary)' }} />
                  <p style={{ marginTop: 'var(--space-4)' }}>Loading your courses…</p>
                </div>
              ) : enrollments.length === 0 ? (
                <div className="db-empty">
                  <GoogleSymbol symbol="library_books" size={52} color="var(--clr-primary)" />
                  <h3>No courses yet</h3>
                  <p>Start your learning journey today.</p>
                  <Link to="/courses" className="btn btn-primary">Browse Courses</Link>
                </div>
              ) : (
                <div className="db-courses-list">
                  {enrollments.map(enrollment => {
                    const course = enrollment.course;
                    const pct = Math.round(enrollment.progressPercentage || 0);
                    const certificate = certificateByCourseId.get(enrollment.courseId);

                    return (
                      <div key={enrollment.id} className="db-course-card">
                        <img
                          src={getCourseImageSource(course?.thumbnail, { title: course?.title, category: course?.category })}
                          alt={course?.title}
                          className="db-course-thumb"
                          onError={event => applyCourseImageFallback(event, { title: course?.title, category: course?.category })}
                        />
                        <div className="db-course-body">
                          <div className="db-course-top">
                            <div>
                              <span className="badge badge-primary" style={{ marginBottom: 'var(--space-2)' }}>{course?.category || 'Course'}</span>
                              <h3 className="db-course-title">{course?.title}</h3>
                              <p className="text-sm text-muted">{course?.instructor}</p>
                            </div>
                            <button
                              className="btn btn-primary db-continue-btn"
                              onClick={() => navigate(`/learn/${enrollment.courseId}/first`)}
                            >
                              <PlayCircle size={16} /> {pct === 0 ? 'Start' : pct === 100 ? 'Review' : 'Continue'}
                            </button>
                          </div>
                          <div className="db-progress-wrap">
                            <div className="db-progress-info">
                              <span className="text-sm text-muted">{pct}% complete</span>
                              <span className="text-sm text-muted">{course?.lessonsCount || 0} lessons</span>
                            </div>
                            <div className="progress-bar-wrap" style={{ height: 8 }}>
                              <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                          {enrollment.isCompleted && (
                            certificate ? (
                              <Link to={`/certificate/${certificate.id}`} className="db-cert-link">
                                <Award size={14} /> View Certificate
                              </Link>
                            ) : (
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => generateCertificate(enrollment.courseId)}
                                disabled={actioningCourseId === enrollment.courseId}
                                style={{ marginTop: 'var(--space-3)' }}
                              >
                                <Award size={14} /> {actioningCourseId === enrollment.courseId ? 'Generating…' : 'Generate Certificate'}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'progress' && (
            <div>
              <h2 style={{ marginBottom: 'var(--space-6)' }}>Learning Progress</h2>
              <div className="db-progress-grid">
                <div className="db-progress-chart-card">
                  <h4>Weekly Activity (hours)</h4>
                  <div style={{ width: '100%', height: 220, marginTop: 'var(--space-4)' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={WEEK_ACTIVITY} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorActivity" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--clr-primary)" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="var(--clr-primary)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--clr-border)" />
                        <XAxis dataKey="d" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--clr-muted)' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--clr-muted)' }} tickFormatter={value => `${value}h`} />
                        <Tooltip formatter={value => [`${value}h`, 'Hours']} contentStyle={{ borderRadius: '8px', border: '1px solid var(--clr-border)' }} />
                        <Area type="monotone" dataKey="h" stroke="var(--clr-primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorActivity)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="db-progress-chart-card">
                  <h4>Course Progress</h4>
                  {!enrollments.length && <p className="text-muted" style={{ marginTop: 'var(--space-4)' }}>No courses enrolled yet.</p>}
                  {enrollments.map(enrollment => (
                    <div key={enrollment.id} style={{ marginBottom: 'var(--space-4)', marginTop: 'var(--space-4)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                        <span className="text-sm">{enrollment.course?.title}</span>
                        <span className="text-sm text-muted">{Math.round(enrollment.progressPercentage || 0)}%</span>
                      </div>
                      <div className="progress-bar-wrap" style={{ height: 10 }}>
                        <div className="progress-bar-fill" style={{ width: `${enrollment.progressPercentage || 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'certificates' && (
            <div>
              <h2 style={{ marginBottom: 'var(--space-6)' }}>My Certificates</h2>
              {certificates.length === 0 ? (
                <div className="db-empty">
                  <GoogleSymbol symbol="workspace_premium" size={52} color="var(--clr-warning)" />
                  <h3>No certificates yet</h3>
                  <p>Complete a course to earn your first certificate.</p>
                </div>
              ) : (
                <div className="db-cert-grid">
                  {certificates.map(certificate => (
                    <div key={certificate.id} className="db-cert-card">
                      <div className="db-cert-ribbon">CERTIFICATE</div>
                      <Award size={40} color="var(--clr-warning)" />
                      <h4>{certificate.course?.title}</h4>
                      <p className="text-sm text-muted">{certificate.course?.instructor}</p>
                      <p className="text-xs text-muted">Issued {new Date(certificate.issueDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
                      <Link to={`/certificate/${certificate.id}`} className="btn btn-primary btn-sm" style={{ marginTop: 'var(--space-4)' }}>
                        View &amp; Download
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'achievements' && (
            <div>
              <h2 style={{ marginBottom: 'var(--space-6)' }}>Achievements</h2>
              <div className="db-achievements-grid">
                {ACHIEVEMENTS.map((achievement, index) => {
                  const earned = index === 0 ? enrollments.length > 0 : index === 1 ? enrollments.length > 0 : index === 3 ? certificates.length >= 5 : false;
                  return (
                    <div key={achievement.title} className={`db-achievement${earned ? '' : ' db-achievement--locked'}`}>
                      <div className="db-achievement-icon">
                        <GoogleSymbol symbol={achievement.icon} size={40} color={earned ? 'var(--clr-primary)' : 'var(--clr-muted)'} />
                      </div>
                      <div>
                        <h4>{achievement.title}</h4>
                        <p className="text-sm text-muted">{achievement.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}
