import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, Users, BookOpen, TrendingUp, Star, Eye, Edit, Plus, BarChart2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { COURSES } from '../services/mockData';
import Footer from '../components/layout/Footer';
import './InstructorDashboard.css';

const MONTHLY_REVENUE = [
  { month:'Jan',rev:1200 },{ month:'Feb',rev:1850 },{ month:'Mar',rev:2100 },
  { month:'Apr',rev:1780 },{ month:'May',rev:2450 },{ month:'Jun',rev:3200 },
  { month:'Jul',rev:2800 },{ month:'Aug',rev:3600 },{ month:'Sep',rev:4100 },
  { month:'Oct',rev:3900 },{ month:'Nov',rev:4800 },{ month:'Dec',rev:5200 },
];
const MAX_REV = Math.max(...MONTHLY_REVENUE.map(m=>m.rev));

export default function InstructorDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const myCourses = COURSES.filter(c => c.instructorId === 2).slice(0,3);

  const STATS = [
    { icon:<DollarSign size={22}/>, bg:'#ECFDF5', color:'var(--clr-success)', label:'Total Revenue', value:'$18,420', change:'+12%' },
    { icon:<Users size={22}/>, bg:'var(--clr-primary-bg)', color:'var(--clr-primary)', label:'Total Students', value:'5,234', change:'+8%' },
    { icon:<BookOpen size={22}/>, bg:'#FFF7ED', color:'var(--clr-warning)', label:'Active Courses', value:myCourses.length, change:'+1' },
    { icon:<Star size={22}/>, bg:'#F5F3FF', color:'var(--clr-accent)', label:'Avg. Rating', value:'4.8', change:'+0.1' },
  ];

  return (
    <div className="page-content ins-page">
      <div className="ins-header">
        <div className="container ins-header-inner">
          <div>
            <h1>Instructor Dashboard</h1>
            <p className="text-muted">Welcome back, {user?.name}!</p>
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
        <div className="ins-stats">
          {STATS.map(s => (
            <div key={s.label} className="ins-stat-card">
              <div className="ins-stat-icon" style={{background:s.bg,color:s.color}}>{s.icon}</div>
              <div className="ins-stat-body">
                <span className="ins-stat-value">{s.value}</span>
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
              <div className="ins-chart">
                {MONTHLY_REVENUE.map(m => (
                  <div key={m.month} className="ins-chart-col">
                    <span className="ins-chart-val">${(m.rev/1000).toFixed(1)}k</span>
                    <div className="ins-chart-bar-wrap">
                      <div className="ins-chart-bar" style={{height:`${(m.rev/MAX_REV)*100}%`}} title={`$${m.rev}`}/>
                    </div>
                    <span className="ins-chart-label">{m.month}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="ins-card">
              <div className="ins-card-header"><h3>Recent Enrollments</h3></div>
              <div className="ins-activity-list">
                {[
                  {name:'Alex Johnson',course:'React Bootcamp',time:'2 min ago',avatar:'AJ'},
                  {name:'Priya Sharma',course:'React Bootcamp',time:'18 min ago',avatar:'PS'},
                  {name:'Marcus Lee',course:'Node.js Mastery',time:'1h ago',avatar:'ML'},
                  {name:'Fatima Hassan',course:'React Bootcamp',time:'3h ago',avatar:'FH'},
                  {name:'James Kim',course:'Node.js Mastery',time:'5h ago',avatar:'JK'},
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
                    <span><Star size={13} color="var(--clr-warning)"/> {course.rating}</span>
                    <span><DollarSign size={13}/> ${(course.price * course.students * 0.7).toLocaleString(undefined,{maximumFractionDigits:0})} earned</span>
                  </div>
                  <div className="progress-bar-wrap" style={{height:6,marginTop:'var(--space-3)'}}>
                    <div className="progress-bar-fill" style={{width:'100%'}}/>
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
              {[{label:'Total Earned',val:'$18,420'},{label:'This Month',val:'$5,200'},{label:'Pending Payout',val:'$1,840'},{label:'Avg. per Sale',val:'$52'}].map(r => (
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
                    {date:'Apr 3, 2025',student:'Alex J.',course:'React Bootcamp',amount:'$62.99',status:'paid'},
                    {date:'Apr 2, 2025',student:'Priya S.',course:'React Bootcamp',amount:'$62.99',status:'paid'},
                    {date:'Apr 1, 2025',student:'Marcus L.',course:'Node.js',amount:'$55.99',status:'paid'},
                    {date:'Mar 30, 2025',student:'Fatima H.',course:'React Bootcamp',amount:'$62.99',status:'pending'},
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
                {name:'Alex Johnson',email:'alex@email.com',course:'React Bootcamp',progress:72,joined:'Mar 2025'},
                {name:'Priya Sharma',email:'priya@email.com',course:'React Bootcamp',progress:45,joined:'Feb 2025'},
                {name:'Marcus Lee',email:'marcus@email.com',course:'Node.js Mastery',progress:88,joined:'Jan 2025'},
                {name:'Fatima Hassan',email:'fatima@email.com',course:'React Bootcamp',progress:23,joined:'Apr 2025'},
                {name:'James Kim',email:'james@email.com',course:'Node.js Mastery',progress:100,joined:'Dec 2024'},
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
