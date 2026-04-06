import React, { useState } from 'react';
import { Users, BookOpen, DollarSign, BarChart2, Shield, AlertTriangle, CheckCircle, XCircle, Search, Eye } from 'lucide-react';
import { COURSES } from '../services/mockData';
import Footer from '../components/layout/Footer';
import './AdminPanel.css';

const ADMIN_USERS = [
  { id:1, name:'Alex Johnson', email:'alex@mail.com', role:'student', status:'active', joined:'Jan 2025', courses:3 },
  { id:2, name:'Dr. Sarah Chen', email:'sarah@mail.com', role:'instructor', status:'active', joined:'Aug 2024', courses:5 },
  { id:3, name:'Marcus Lee', email:'marcus@mail.com', role:'student', status:'suspended', joined:'Mar 2025', courses:1 },
  { id:4, name:'Priya Sharma', email:'priya@mail.com', role:'student', status:'active', joined:'Feb 2025', courses:2 },
  { id:5, name:'Emma Williams', email:'emma@mail.com', role:'instructor', status:'pending', joined:'Apr 2025', courses:0 },
];

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('overview');
  const [userSearch, setUserSearch] = useState('');

  const filteredUsers = ADMIN_USERS.filter(u =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const STATS = [
    { icon:<Users size={22}/>, bg:'var(--clr-primary-bg)', color:'var(--clr-primary)', label:'Total Users', value:'12,483', change:'+234 this week' },
    { icon:<BookOpen size={22}/>, bg:'#ECFDF5', color:'var(--clr-success)', label:'Total Courses', value:'1,842', change:'+12 pending review' },
    { icon:<DollarSign size={22}/>, bg:'#FFFBEB', color:'var(--clr-warning)', label:'Monthly Revenue', value:'$84,200', change:'+18% vs last month' },
    { icon:<BarChart2 size={22}/>, bg:'#F5F3FF', color:'var(--clr-accent)', label:'Active Sessions', value:'3,241', change:'Right now' },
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
              <div className="admin-card-header"><h3>Pending Actions</h3><span className="badge badge-danger">3</span></div>
              <div className="admin-pending-list">
                {[
                  {icon:<BookOpen size={16}/>,text:'5 courses pending review',action:'Review',color:'var(--clr-primary)'},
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
              <thead><tr><th>Course</th><th>Instructor</th><th>Students</th><th>Rating</th><th>Revenue</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {COURSES.map(c=>(
                  <tr key={c.id}>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
                        <img src={c.thumbnail} alt="" style={{width:48,height:32,objectFit:'cover',borderRadius:'var(--radius)'}}/>
                        <span className="text-sm font-medium">{c.title.slice(0,35)}…</span>
                      </div>
                    </td>
                    <td className="text-sm">{c.instructor}</td>
                    <td className="text-sm">{c.students.toLocaleString()}</td>
                    <td><span style={{color:'var(--clr-warning)',fontWeight:700}}>★ {c.rating}</span></td>
                    <td className="text-sm"><strong>${(c.price*c.students*0.3).toLocaleString(undefined,{maximumFractionDigits:0})}</strong></td>
                    <td><span className="badge badge-success">Published</span></td>
                    <td>
                      <div style={{display:'flex',gap:'var(--space-2)'}}>
                        <button className="btn btn-ghost btn-sm"><Eye size={13}/></button>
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
                {[{label:'Course Sales',pct:72,val:'$60,624'},{label:'Platform Fees (30%)',pct:22,val:'$18,524'},{label:'Refunds',pct:6,val:'$5,052'}].map(r=>(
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
                {COURSES.slice(0,4).map((c,i)=>(
                  <div key={c.id} style={{display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
                    <span style={{width:24,height:24,background:'var(--clr-primary-bg)',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'var(--text-xs)',fontWeight:700,color:'var(--clr-primary)',flexShrink:0}}>#{i+1}</span>
                    <span className="text-sm" style={{flex:1}}>{c.title.slice(0,30)}…</span>
                    <strong className="text-sm">${(c.price*c.students*0.3/1000).toFixed(0)}K</strong>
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
