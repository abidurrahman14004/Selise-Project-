import React, { useState, useEffect } from 'react';
import { Users, BookOpen, CreditCard, BarChart2, Shield, AlertTriangle, CheckCircle, XCircle, Search, Eye } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatBDT } from '../lib/currency';
import Footer from '../components/layout/Footer';
import './AdminPanel.css';

const ADMIN_USERS = [
  { id:1, name:'Abidur Rahman', email:'abidur@mail.com', role:'student', status:'active', joined:'Jan 2025', courses:3 },
  { id:2, name:'Sadia Akter', email:'sadia@mail.com', role:'instructor', status:'active', joined:'Aug 2024', courses:5 },
  { id:3, name:'Farhan Ahmed', email:'farhan@mail.com', role:'student', status:'suspended', joined:'Mar 2025', courses:1 },
  { id:4, name:'Nusrat Jahan', email:'nusrat@mail.com', role:'student', status:'active', joined:'Feb 2025', courses:2 },
  { id:5, name:'Tanvir Hasan', email:'tanvir@mail.com', role:'instructor', status:'pending', joined:'Apr 2025', courses:0 },
];

const ADMIN_ANALYTICS = [
  { month: 'Jan', users: 4000, revenue: 12000 },
  { month: 'Feb', users: 5000, revenue: 15000 },
  { month: 'Mar', users: 6500, revenue: 25000 },
  { month: 'Apr', users: 8000, revenue: 38000 },
  { month: 'May', users: 9500, revenue: 52000 },
  { month: 'Jun', users: 12483, revenue: 84200 },
];

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('overview');
  const [userSearch, setUserSearch] = useState('');
  const [statsData, setStatsData] = useState(null);
  const [users, setUsers] = useState(ADMIN_USERS);
  const [courses, setCourses] = useState([]);
  const [pendingCourses, setPendingCourses] = useState([]);

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const token = localStorage.getItem('lms_token');
        const [statsRes, usersRes, coursesRes, pendingRes] = await Promise.all([
          fetch('/api/admin/stats', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/admin/users?limit=100', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/admin/courses', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/admin/courses/pending', { headers: { 'Authorization': `Bearer ${token}` } }),
        ]);

        const stats = await statsRes.json();
        const usersPayload = await usersRes.json();
        const coursesPayload = await coursesRes.json();
        const pendingPayload = await pendingRes.json();

        if (stats.success) setStatsData(stats.data);
        if (usersPayload.success) setUsers(usersPayload.data);
        if (coursesPayload.success) setCourses(coursesPayload.data);
        if (pendingPayload.success) setPendingCourses(pendingPayload.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchAdminStats();
  }, []);

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const handleCourseApproval = async (courseId, action) => {
    try {
      const res = await fetch(`/api/admin/courses/${courseId}/approval`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('lms_token')}`,
        },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Could not update course approval');

      setPendingCourses(prev => prev.filter(course => course.id !== courseId));
      setCourses(prev => prev.map(course => (
        course.id === courseId
          ? { ...course, approvalStatus: action === 'approve' ? 'approved' : 'rejected', isPublished: action === 'approve' }
          : course
      )));
    } catch (err) {
      console.error(err);
      alert(err.message || 'Could not update course approval');
    }
  };

  const STATS = [
    { icon:<Users size={22}/>, bg:'var(--clr-primary-bg)', color:'var(--clr-primary)', label:'Total Users', value:(statsData?.totalUsers || 12483).toLocaleString(), change:'+234 this week' },
    { icon:<BookOpen size={22}/>, bg:'#ECFDF5', color:'var(--clr-success)', label:'Total Courses', value:(statsData?.totalCourses || 1842).toLocaleString(), change:'+12 pending review' },
    { icon:<CreditCard size={22}/>, bg:'#FFFBEB', color:'var(--clr-warning)', label:'Total Revenue', value:formatBDT(statsData?.totalRevenue || 84200), change:'+18% vs last month' },
    { icon:<BarChart2 size={22}/>, bg:'#F5F3FF', color:'var(--clr-accent)', label:'Active Sessions', value:(statsData?.activeSessions || 3241).toLocaleString(), change:'Right now' },
  ];

  return (
    <div className="page-content admin-page">
      <div className="admin-header">
        <div className="container admin-header-inner">
          <div>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',marginBottom:'var(--space-2)'}}>
              <Shield size={24} color="var(--clr-primary)"/>
              <h1>Admin Panel</h1>
            </div>
            <p className="text-muted">Platform management & analytics</p>
          </div>
          <div className="admin-header-info">
            <div className="admin-status"><span className="admin-status-dot"/>System Operational</div>
          </div>
        </div>
      </div>

      <div className="container admin-body">
        {/* Tabs */}
        <div className="admin-tabs">
          {[{id:'overview',label:'Overview'},{id:'users',label:'Users'},{id:'courses',label:'Courses'},{id:'revenue',label:'Revenue'},{id:'reports',label:'Reports'}].map(t=>(
            <button key={t.id} className={`admin-tab${activeTab===t.id?' active':''}`} onClick={()=>setActiveTab(t.id)}>{t.label}</button>
          ))}
        </div>

        {/* Stats */}
        <div className="admin-stats">
          {STATS.map(s=>(
            <div key={s.label} className="admin-stat-card">
              <div className="admin-stat-icon" style={{background:s.bg,color:s.color}}>{s.icon}</div>
              <div>
                <span className="admin-stat-value">{s.value}</span>
                <span className="admin-stat-label">{s.label}</span>
                <span className="admin-stat-sub">{s.change}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Overview */}
        {activeTab === 'overview' && (
          <div className="admin-overview">
            <div className="admin-card" style={{gridColumn: '1 / -1'}}>
              <div className="admin-card-header"><h3>Platform Growth & Revenue</h3></div>
              <div style={{ width: '100%', height: 350, marginTop: 'var(--space-4)', padding: '0 var(--space-4)' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={statsData?.monthlyRevenue || ADMIN_ANALYTICS} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--clr-primary)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="var(--clr-primary)" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--clr-success)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="var(--clr-success)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--clr-border)" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: 'var(--clr-muted)'}} />
                    <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: 'var(--clr-muted)'}} />
                    <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: 'var(--clr-muted)'}} tickFormatter={(val) => `৳${Math.round(val / 1000)}k`} />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid var(--clr-border)', boxShadow: 'var(--shadow-lg)' }} />
                    <Area yAxisId="left" type="monotone" dataKey="users" stroke="var(--clr-primary)" fillOpacity={1} fill="url(#colorUsers)" name="Active Users" />
                    <Area yAxisId="right" type="monotone" dataKey="revenue" stroke="var(--clr-success)" fillOpacity={1} fill="url(#colorRev)" name="Revenue (BDT)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-header"><h3>Platform Health</h3></div>
              <div className="admin-health-list">
                {[
                  {label:'API Response Time',value:'42ms',status:'good'},
                  {label:'Database Load',value:'23%',status:'good'},
                  {label:'Storage Used',value:'68%',status:'warn'},
                  {label:'CDN Uptime',value:'99.98%',status:'good'},
                  {label:'Payment Gateway',value:'Operational',status:'good'},
                ].map(h=>(
                  <div key={h.label} className="admin-health-row">
                    <span className="text-sm">{h.label}</span>
                    <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
                      <span className="text-sm font-medium">{h.value}</span>
                      <span className={`admin-health-dot admin-health-dot--${h.status}`}/>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-header"><h3>Pending Actions</h3><span className="badge badge-danger">{pendingCourses.length}</span></div>
              <div className="admin-pending-list">
                {[
                  {icon:<BookOpen size={16}/>,text:`${pendingCourses.length} courses pending review`,action:'Review',color:'var(--clr-primary)'},
                  {icon:<Users size={16}/>,text:'2 instructor applications',action:'Approve',color:'var(--clr-success)'},
                  {icon:<AlertTriangle size={16}/>,text:'1 reported course flagged',action:'Investigate',color:'var(--clr-danger)'},
                ].map((p,i)=>(
                  <div key={i} className="admin-pending-row">
                    <div style={{color:p.color}}>{p.icon}</div>
                    <span className="text-sm" style={{flex:1}}>{p.text}</span>
                    <button className="btn btn-outline btn-sm">{p.action}</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>User Management</h3>
              <div className="admin-search">
                <Search size={15}/>
                <input type="text" placeholder="Search users..." value={userSearch} onChange={e=>setUserSearch(e.target.value)} className="admin-search-input"/>
              </div>
            </div>
            <table className="admin-table">
              <thead>
                <tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th>Courses</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filteredUsers.map(u=>(
                  <tr key={u.id}>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
                        <div className="admin-user-avatar">{u.name.split(' ').map(n=>n[0]).join('')}</div>
                        <div><p className="text-sm font-semibold">{u.name}</p><p className="text-xs text-muted">{u.email}</p></div>
                      </div>
                    </td>
                    <td><span className={`badge${u.role==='admin'?' badge-accent':u.role==='instructor'?' badge-primary':' badge-primary'}`} style={u.role==='instructor'?{background:'#F5F3FF',color:'#5B21B6',border:'1px solid #DDD6FE'}:{}}>{u.role}</span></td>
                    <td>
                      <span className={`badge${u.status==='active'?' badge-success':u.status==='suspended'?' badge-danger':' badge-warning'}`}>
                        {u.status==='active'?<CheckCircle size={11}/>:u.status==='suspended'?<XCircle size={11}/>:<AlertTriangle size={11}/>} {u.status}
                      </span>
                    </td>
                    <td className="text-sm text-muted">{u.joined}</td>
                    <td className="text-sm">{u.courses}</td>
                    <td>
                      <div style={{display:'flex',gap:'var(--space-2)'}}>
                        <button className="btn btn-ghost btn-sm"><Eye size={13}/></button>
                        <button className={`btn btn-sm${u.status==='active'?' btn-outline':' btn-primary'} admin-action-btn`}>
                          {u.status==='active'?'Suspend':'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Courses Tab */}
        {activeTab === 'courses' && (
          <div className="admin-card">
            <div className="admin-card-header"><h3>All Courses</h3><button className="btn btn-primary btn-sm">Export CSV</button></div>
            <table className="admin-table">
              <thead><tr><th>Course</th><th>Instructor</th><th>Students</th><th>Revenue</th><th>Status</th><th>Approval</th><th>Actions</th></tr></thead>
              <tbody>
                {courses.map(c=>(
                  <tr key={c.id}>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
                        <img src={c.thumbnail} alt="" style={{width:48,height:32,objectFit:'cover',borderRadius:'var(--radius)'}}/>
                        <span className="text-sm font-medium">{c.title.slice(0,35)}…</span>
                      </div>
                    </td>
                    <td className="text-sm">{c.instructor}</td>
                    <td className="text-sm">{c.students.toLocaleString()}</td>
                    <td className="text-sm"><strong>{formatBDT(c.revenue || 0)}</strong></td>
                    <td><span className={`badge${c.isPublished ? ' badge-success' : ' badge-warning'}`}>{c.isPublished ? 'Published' : 'Draft'}</span></td>
                    <td><span className={`badge${c.approvalStatus === 'approved' ? ' badge-success' : c.approvalStatus === 'rejected' ? ' badge-danger' : ' badge-warning'}`}>{c.approvalStatus || 'approved'}</span></td>
                    <td>
                      <div style={{display:'flex',gap:'var(--space-2)'}}>
                        <button className="btn btn-ghost btn-sm"><Eye size={13}/></button>
                        {c.approvalStatus === 'pending' && (
                          <button className="btn btn-primary btn-sm admin-action-btn" onClick={() => handleCourseApproval(c.id, 'approve')}>Approve</button>
                        )}
                        <button className="btn btn-danger btn-sm admin-action-btn">Remove</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Revenue Tab */}
        {activeTab === 'revenue' && (
          <div className="admin-rev-grid">
            <div className="admin-card">
              <div className="admin-card-header"><h3>Revenue Breakdown</h3></div>
              <div style={{padding:'var(--space-6)'}}>
                {[{label:'Course Sales',pct:72,val:'৳60,624'},{label:'Platform Fees (30%)',pct:22,val:'৳18,524'},{label:'Refunds',pct:6,val:'৳5,052'}].map(r=>(
                  <div key={r.label} style={{marginBottom:'var(--space-5)'}}>
                    <div style={{display:'flex',justifyContent:'space-between',marginBottom:'var(--space-2)'}}>
                      <span className="text-sm">{r.label}</span>
                      <strong className="text-sm">{r.val}</strong>
                    </div>
                    <div className="progress-bar-wrap" style={{height:10}}>
                      <div className="progress-bar-fill" style={{width:`${r.pct}%`}}/>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="admin-card">
              <div className="admin-card-header"><h3>Top Earning Courses</h3></div>
              <div style={{padding:'var(--space-5)',display:'flex',flexDirection:'column',gap:'var(--space-4)'}}>
                {courses.slice(0,4).map((c,i)=>(
                  <div key={c.id} style={{display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
                    <span style={{width:24,height:24,background:'var(--clr-primary-bg)',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'var(--text-xs)',fontWeight:700,color:'var(--clr-primary)',flexShrink:0}}>#{i+1}</span>
                    <span className="text-sm" style={{flex:1}}>{c.title.slice(0,30)}…</span>
                    <strong className="text-sm">৳{Math.round((c.revenue || 0) / 1000)}K</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <div className="admin-card">
            <div className="admin-card-header"><h3>Flagged Content & Reports</h3></div>
            <div style={{padding:'var(--space-6)',display:'flex',flexDirection:'column',gap:'var(--space-4)'}}>
              {[
                {type:'Course Report',item:'React Bootcamp 2025',reason:'Outdated content',reporter:'user123',severity:'low'},
                {type:'User Report',item:'spammer@example.com',reason:'Spam / promotional content in reviews',reporter:'user456',severity:'high'},
                {type:'Review Report',item:'1-star review by user789',reason:'Abusive language',reporter:'instructor1',severity:'medium'},
              ].map((r,i)=>(
                <div key={i} className="admin-report-row">
                  <span className={`badge${r.severity==='high'?' badge-danger':r.severity==='medium'?' badge-warning':' badge-primary'}`}>{r.severity}</span>
                  <div style={{flex:1}}>
                    <p className="text-sm font-semibold">{r.type}: {r.item}</p>
                    <p className="text-xs text-muted">Reason: {r.reason} · Reported by: {r.reporter}</p>
                  </div>
                  <div style={{display:'flex',gap:'var(--space-2)'}}>
                    <button className="btn btn-outline btn-sm">Dismiss</button>
                    <button className="btn btn-danger btn-sm">Remove</button>
                  </div>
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
