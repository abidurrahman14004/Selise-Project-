import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Award, Clock, TrendingUp, PlayCircle, CheckCircle, BarChart2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { COURSES } from '../services/mockData';
import Footer from '../components/layout/Footer';
import './StudentDashboard.css';

const PROGRESS_MAP = { 1: 72, 3: 35 };

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('learning');

  const enrolled = COURSES.filter(c => user?.enrolledCourses?.includes(c.id));
  const completed = enrolled.filter(c => (PROGRESS_MAP[c.id] || 0) === 100);
  const totalHours = enrolled.reduce((sum, c) => sum + parseFloat(c.duration), 0).toFixed(0);

  const ACHIEVEMENTS = [
    { icon: '🔥', title: 'On Fire', desc: '7-day streak', earned: true },
    { icon: '🥇', title: 'First Course', desc: 'Completed first course', earned: true },
    { icon: '⚡', title: 'Fast Learner', desc: 'Finish in 1 week', earned: false },
    { icon: '💎', title: 'Expert', desc: 'Complete 5 courses', earned: false },
  ];

  return (
    <div className="page-content db-page">
      <div className="container db-inner">
        {/* Sidebar */}
        <aside className="db-sidebar">
          <div className="db-profile-card">
            <div className="db-avatar">{user?.name?.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
            <h3>{user?.name}</h3>
            <p className="text-muted text-sm">{user?.email}</p>
            <span className="badge badge-primary" style={{marginTop:'var(--space-2)'}}>Student</span>
          </div>
          <nav className="db-nav">
            {[
              { id:'learning', icon:<BookOpen size={18}/>, label:'My Learning' },
              { id:'progress', icon:<BarChart2 size={18}/>, label:'Progress' },
              { id:'certificates', icon:<Award size={18}/>, label:'Certificates' },
              { id:'achievements', icon:<TrendingUp size={18}/>, label:'Achievements' },
            ].map(item => (
              <button key={item.id} className={`db-nav-item${activeTab===item.id?' active':''}`} onClick={()=>setActiveTab(item.id)}>
                {item.icon} {item.label}
              </button>
            ))}
          </nav>
          <div className="db-streak">
            <div className="db-streak-flame">🔥</div>
            <div>
              <strong>7 Day Streak!</strong>
              <p className="text-sm text-muted">Keep it up!</p>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="db-main">
          {/* Stats Row */}
          <div className="db-stats">
            {[
              { icon:<BookOpen size={22} color="var(--clr-primary)"/>, bg:'var(--clr-primary-bg)', label:'Enrolled', value:enrolled.length },
              { icon:<CheckCircle size={22} color="var(--clr-success)"/>, bg:'#ECFDF5', label:'Completed', value:completed.length },
              { icon:<Clock size={22} color="var(--clr-warning)"/>, bg:'#FFFBEB', label:'Hours Learned', value:totalHours },
              { icon:<Award size={22} color="var(--clr-accent)"/>, bg:'#F5F3FF', label:'Certificates', value:completed.length },
            ].map(stat => (
              <div key={stat.label} className="db-stat-card">
                <div className="db-stat-icon" style={{background:stat.bg}}>{stat.icon}</div>
                <div className="db-stat-body">
                  <span className="db-stat-value">{stat.value}</span>
                  <span className="db-stat-label">{stat.label}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Tab: My Learning */}
          {activeTab === 'learning' && (
            <div>
              <div className="db-section-header">
                <h2>My Courses</h2>
                <Link to="/courses" className="btn btn-outline btn-sm">+ Explore More</Link>
              </div>
              {enrolled.length === 0 ? (
                <div className="db-empty">
                  <div style={{fontSize:'3rem'}}>📚</div>
                  <h3>No courses yet</h3>
                  <p>Start your learning journey today!</p>
                  <Link to="/courses" className="btn btn-primary">Browse Courses</Link>
                </div>
              ) : (
                <div className="db-courses-list">
                  {enrolled.map(course => {
                    const pct = PROGRESS_MAP[course.id] || 0;
                    return (
                      <div key={course.id} className="db-course-card">
                        <img src={course.thumbnail} alt={course.title} className="db-course-thumb"/>
                        <div className="db-course-body">
                          <div className="db-course-top">
                            <div>
                              <span className="badge badge-primary" style={{marginBottom:'var(--space-2)'}}>{course.category}</span>
                              <h3 className="db-course-title">{course.title}</h3>
                              <p className="text-sm text-muted">{course.instructor}</p>
                            </div>
                            <button
                              className="btn btn-primary db-continue-btn"
                              onClick={() => navigate(`/learn/${course.id}/101`)}
                            >
                              <PlayCircle size={16}/> {pct === 0 ? 'Start' : pct === 100 ? 'Review' : 'Continue'}
                            </button>
                          </div>
                          <div className="db-progress-wrap">
                            <div className="db-progress-info">
                              <span className="text-sm text-muted">{pct}% complete</span>
                              <span className="text-sm text-muted">{Math.round(parseFloat(course.duration) * pct / 100)} / {course.duration}</span>
                            </div>
                            <div className="progress-bar-wrap" style={{height:8}}>
                              <div className="progress-bar-fill" style={{width:`${pct}%`}}/>
                            </div>
                          </div>
                          {pct === 100 && (
                            <Link to={`/certificate/${course.id}`} className="db-cert-link">
                              <Award size={14}/> View Certificate
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab: Progress */}
          {activeTab === 'progress' && (
            <div>
              <h2 style={{marginBottom:'var(--space-6)'}}>Learning Progress</h2>
              <div className="db-progress-grid">
                <div className="db-progress-chart-card">
                  <h4>Weekly Activity (hours)</h4>
                  <div className="db-bar-chart">
                    {[{d:'Mon',h:1.5},{d:'Tue',h:2.2},{d:'Wed',h:0.8},{d:'Thu',h:3.1},{d:'Fri',h:2.5},{d:'Sat',h:1.2},{d:'Sun',h:0.5}].map(day => (
                      <div key={day.d} className="db-bar-col">
                        <div className="db-bar" style={{height:`${day.h/3.1*100}%`}} title={`${day.h}h`}/>
                        <span>{day.d}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="db-progress-chart-card">
                  <h4>Course Progress</h4>
                  {enrolled.map(c => (
                    <div key={c.id} style={{marginBottom:'var(--space-4)'}}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'var(--space-2)'}}>
                        <span className="text-sm">{c.title.slice(0,28)}…</span>
                        <span className="text-sm text-muted">{PROGRESS_MAP[c.id]||0}%</span>
                      </div>
                      <div className="progress-bar-wrap" style={{height:10}}>
                        <div className="progress-bar-fill" style={{width:`${PROGRESS_MAP[c.id]||0}%`}}/>
                      </div>
                    </div>
                  ))}
                  {enrolled.length === 0 && <p className="text-muted">No courses enrolled yet.</p>}
                </div>
              </div>
            </div>
          )}

          {/* Tab: Certificates */}
          {activeTab === 'certificates' && (
            <div>
              <h2 style={{marginBottom:'var(--space-6)'}}>My Certificates</h2>
              {completed.length === 0 ? (
                <div className="db-empty">
                  <div style={{fontSize:'3rem'}}>🏆</div>
                  <h3>No certificates yet</h3>
                  <p>Complete a course to earn your first certificate!</p>
                </div>
              ) : (
                <div className="db-cert-grid">
                  {completed.map(c => (
                    <div key={c.id} className="db-cert-card">
                      <div className="db-cert-ribbon">CERTIFICATE</div>
                      <Award size={40} color="var(--clr-warning)"/>
                      <h4>{c.title}</h4>
                      <p className="text-sm text-muted">{c.instructor}</p>
                      <p className="text-xs text-muted">Issued April 2025</p>
                      <Link to={`/certificate/${c.id}`} className="btn btn-primary btn-sm" style={{marginTop:'var(--space-4)'}}>
                        View & Download
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab: Achievements */}
          {activeTab === 'achievements' && (
            <div>
              <h2 style={{marginBottom:'var(--space-6)'}}>Achievements</h2>
              <div className="db-achievements-grid">
                {ACHIEVEMENTS.map(a => (
                  <div key={a.title} className={`db-achievement${a.earned?'':' db-achievement--locked'}`}>
                    <div className="db-achievement-icon">{a.icon}</div>
                    <strong>{a.title}</strong>
                    <p className="text-sm text-muted">{a.desc}</p>
                    {a.earned ? <span className="badge badge-success">Earned ✓</span> : <span className="badge" style={{background:'#F1F5F9',color:'var(--clr-muted)'}}>Locked 🔒</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
      <Footer/>
    </div>
  );
}
