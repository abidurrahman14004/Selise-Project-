import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Users, BookOpen, Star, Eye, Edit, Plus, BarChart2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '../context/AuthContext';
import useAnimatedNumber from '../hooks/useAnimatedNumber';
import Footer from '../components/layout/Footer';
import './InstructorDashboard.css';

const MONTHLY_REVENUE = [
  { month:'Jan',rev:1200 },{ month:'Feb',rev:1850 },{ month:'Mar',rev:2100 },
  { month:'Apr',rev:1780 },{ month:'May',rev:2450 },{ month:'Jun',rev:3200 },
  { month:'Jul',rev:2800 },{ month:'Aug',rev:3600 },{ month:'Sep',rev:4100 },
  { month:'Oct',rev:3900 },{ month:'Nov',rev:4800 },{ month:'Dec',rev:5200 },
];

function AnimatedMetric({ value, prefix = '', decimals = 0 }) {
  const animatedValue = useAnimatedNumber(value || 0, 950);
  const rounded = decimals > 0 ? animatedValue.toFixed(decimals) : Math.round(animatedValue).toLocaleString();
  return <>{prefix}{rounded}</>;
}

export default function InstructorDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [myCourses, setMyCourses] = useState([]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('lms_token');

    const fetchDashboard = async () => {
      try {
        const [analyticsResponse, coursesResponse] = await Promise.all([
          fetch('/api/instructor/analytics', {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch('/api/instructor/courses', {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
        ]);

        const analyticsData = await analyticsResponse.json();
        if (analyticsData.success) setAnalytics(analyticsData.data);

        const coursesData = await coursesResponse.json();
        if (coursesData.success) setMyCourses(coursesData.data);
      } catch (err) {
        console.error(err);
      }
    };

    fetchDashboard();
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setIsReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const STATS = [
    { icon:<CreditCard size={22}/>, bg:'#ECFDF5', color:'var(--clr-success)', label:'Total Revenue', value: analytics?.totalRevenue || 0, change:'+12%', prefix:'৳' },
    { icon:<Users size={22}/>, bg:'var(--clr-primary-bg)', color:'var(--clr-primary)', label:'Total Students', value: analytics?.activeStudents || 0, change:'+8%' },
    { icon:<BookOpen size={22}/>, bg:'#FFF7ED', color:'var(--clr-warning)', label:'Courses Sold', value: analytics?.coursesSold || 0, change:'+1' },
    { icon:<Star size={22}/>, bg:'#F5F3FF', color:'var(--clr-accent)', label:'Avg. Rating', value: Number(analytics?.courseRating || 0), change:'+0.1', decimals:1 },
  ];

  return (
    <div className="page-content ins-page">
      <div className={`ins-header${isReady ? ' ins-header--ready' : ''}`}>
        <div className="container ins-header-inner">
          <div>
            <span className="ins-kicker">Teaching workspace</span>
            <h1>Instructor Dashboard</h1>
            <p className="text-muted">Welcome back, {user?.name}. Manage your catalog, revenue, and learner growth from one command center.</p>
            <div className="ins-header-badges">
              <span className="badge badge-primary">Docker-backed LMS</span>
              <span className="badge">Payments enabled</span>
              <span className="badge">Media-ready courses</span>
            </div>
          </div>
          <Link to="/instructor/course/new" className="btn btn-primary">
            <Plus size={16}/> Create New Course
          </Link>
        </div>
      </div>

      <div className="container ins-body">
        {/* Tabs */}
        <div className="ins-tabs">
          {[{id:'overview',label:'Overview'},{id:'courses',label:'My Courses'},{id:'revenue',label:'Revenue'},{id:'students',label:'Students'}].map(t => (
            <button key={t.id} className={`ins-tab${activeTab===t.id?' active':''}`} onClick={()=>setActiveTab(t.id)}>{t.label}</button>
          ))}
        </div>

        {/* Stats */}
        <div className={`ins-stats${isReady ? ' ins-stats--ready' : ''}`}>
          {STATS.map(s => (
            <div key={s.label} className="ins-stat-card">
              <div className="ins-stat-icon" style={{background:s.bg,color:s.color}}>{s.icon}</div>
              <div className="ins-stat-body">
                <span className="ins-stat-value">
                  <AnimatedMetric value={s.value} prefix={s.prefix} decimals={s.decimals || 0} />
                </span>
                <span className="ins-stat-label">{s.label}</span>
                <span className="ins-stat-change">{s.change} this month</span>
              </div>
            </div>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="ins-overview-grid">
            {/* Revenue Chart */}
            <div className="ins-card">
              <div className="ins-card-header">
                <h3><BarChart2 size={18}/> Monthly Revenue</h3>
                <select className="form-control" style={{width:'auto',fontSize:'var(--text-sm)'}}>
                  <option>2025</option><option>2024</option>
                </select>
              </div>
              <div style={{ width: '100%', height: 320, marginTop: 'var(--space-4)' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics?.MONTHLY_REVENUE || MONTHLY_REVENUE} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--clr-primary)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="var(--clr-primary)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--clr-border)" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: 'var(--clr-muted)'}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: 'var(--clr-muted)'}} tickFormatter={(val) => `৳${val}`} />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid var(--clr-border)', boxShadow: 'var(--shadow-lg)', color: 'var(--clr-text)' }} formatter={(val) => [`৳${val}`, 'Monthly Revenue']} />
                    <Area type="monotone" dataKey="rev" stroke="var(--clr-primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="ins-card">
              <div className="ins-card-header"><h3>Recent Enrollments</h3></div>
              <div className="ins-activity-list">
                {[
                  {name:'Abidur Rahman',course:'React Bootcamp',time:'2 min ago',avatar:'AR'},
                  {name:'Nusrat Jahan',course:'React Bootcamp',time:'18 min ago',avatar:'NJ'},
                  {name:'Farhan Ahmed',course:'Node.js Mastery',time:'1h ago',avatar:'FA'},
                  {name:'Sadia Akter',course:'React Bootcamp',time:'3h ago',avatar:'SA'},
                  {name:'Tanvir Hasan',course:'Node.js Mastery',time:'5h ago',avatar:'TH'},
                ].map((act,i) => (
                  <div key={i} className="ins-activity-row">
                    <div className="ins-activity-avatar">{act.avatar}</div>
                    <div className="ins-activity-info">
                      <p className="text-sm"><strong>{act.name}</strong> enrolled in <span style={{color:'var(--clr-primary)'}}>{act.course}</span></p>
                      <p className="text-xs text-muted">{act.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'courses' && (
          <div className="ins-courses-list">
            {myCourses.map(course => (
              <div key={course.id} className="ins-course-row">
                <img src={course.thumbnail} alt={course.title} className="ins-course-thumb"/>
                <div className="ins-course-info">
                  <h4>{course.title}</h4>
                <div className="ins-course-meta">
                  <span><Users size={13}/> {course.students.toLocaleString()} students</span>
                  <span><Star size={13} color="var(--clr-warning)"/> {Number(course.rating || 4.8).toFixed(1)}</span>
                  <span><CreditCard size={13}/> ৳{course.revenue.toLocaleString(undefined,{maximumFractionDigits:0})} earned</span>
                  <span className={`badge${course.approvalStatus === 'approved' ? ' badge-success' : course.approvalStatus === 'rejected' ? ' badge-danger' : ' badge-warning'}`}>
                    {course.approvalStatus || 'approved'}
                  </span>
                </div>
                  <div className="progress-bar-wrap" style={{height:6,marginTop:'var(--space-3)'}}>
                    <div className="progress-bar-fill" style={{width: course.isPublished ? '100%' : '45%'}}/>
                  </div>
                </div>
                <div className="ins-course-actions">
                  <Link to={`/courses/${course.id}`} className="btn btn-ghost btn-sm"><Eye size={14}/> Preview</Link>
                  <Link to={`/instructor/course/${course.id}/edit`} className="btn btn-outline btn-sm"><Edit size={14}/> Edit</Link>
                </div>
              </div>
            ))}
            <Link to="/instructor/course/new" className="btn btn-primary ins-add-course-btn">
              <Plus size={16}/> Create New Course
            </Link>
          </div>
        )}

        {activeTab === 'revenue' && (
          <div className="ins-revenue-detail">
            <div className="ins-revenue-summary">
              {[
                {label:'Total Earned',val:`৳${analytics?.totalRevenue?.toLocaleString() || '0'}`},
                {label:'This Month',val:`৳${analytics?.MONTHLY_REVENUE?.slice(-1)[0]?.rev?.toLocaleString() || '0'}`},
                {label:'Pending Payout',val:`৳${Math.round((analytics?.totalRevenue || 0) * 0.1).toLocaleString()}`},
                {label:'Avg. per Sale',val:`৳${analytics?.coursesSold ? Math.round((analytics.totalRevenue || 0) / analytics.coursesSold).toLocaleString() : '0'}`},
              ].map(r => (
                <div key={r.label} className="ins-rev-card">
                  <span className="ins-rev-val">{r.val}</span>
                  <span className="ins-rev-label">{r.label}</span>
                </div>
              ))}
            </div>
            <div className="ins-card" style={{marginTop:'var(--space-6)'}}>
              <div className="ins-card-header"><h3>Transaction History</h3></div>
              <table className="ins-table">
                <thead><tr><th>Date</th><th>Student</th><th>Course</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                {[
                  {date:'Apr 3, 2025',student:'Abidur R.',course:'React Bootcamp',amount:'৳6299',status:'paid'},
                  {date:'Apr 2, 2025',student:'Nusrat J.',course:'React Bootcamp',amount:'৳6299',status:'paid'},
                  {date:'Apr 1, 2025',student:'Farhan A.',course:'Node.js',amount:'৳5599',status:'paid'},
                  {date:'Mar 30, 2025',student:'Sadia A.',course:'React Bootcamp',amount:'৳6299',status:'pending'},
                ].map((tr,i) => (
                    <tr key={i}>
                      <td>{tr.date}</td><td>{tr.student}</td><td>{tr.course}</td>
                      <td><strong>{tr.amount}</strong></td>
                      <td><span className={`badge${tr.status==='paid'?' badge-success':' badge-warning'}`}>{tr.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'students' && (
          <div className="ins-card">
            <div className="ins-card-header"><h3>All Students</h3><span className="badge badge-primary">5,234 total</span></div>
            <div className="ins-students-list">
              {[
                {name:'Abidur Rahman',email:'abidur@email.com',course:'React Bootcamp',progress:72,joined:'Mar 2025'},
                {name:'Nusrat Jahan',email:'nusrat@email.com',course:'React Bootcamp',progress:45,joined:'Feb 2025'},
                {name:'Farhan Ahmed',email:'farhan@email.com',course:'Node.js Mastery',progress:88,joined:'Jan 2025'},
                {name:'Sadia Akter',email:'sadia@email.com',course:'React Bootcamp',progress:23,joined:'Apr 2025'},
                {name:'Tanvir Hasan',email:'tanvir@email.com',course:'Node.js Mastery',progress:100,joined:'Dec 2024'},
              ].map((s,i) => (
                <div key={i} className="ins-student-row">
                  <div className="ins-student-avatar">{s.name.split(' ').map(n=>n[0]).join('')}</div>
                  <div className="ins-student-info">
                    <strong>{s.name}</strong>
                    <span className="text-xs text-muted">{s.email}</span>
                  </div>
                  <div className="ins-student-course">
                    <span className="text-sm">{s.course}</span>
                    <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)'}}>
                      <div className="progress-bar-wrap" style={{width:80,height:6}}>
                        <div className="progress-bar-fill" style={{width:`${s.progress}%`}}/>
                      </div>
                      <span className="text-xs text-muted">{s.progress}%</span>
                    </div>
                  </div>
                  <span className="text-xs text-muted">{s.joined}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <Footer/>
    </div>
  );
}
