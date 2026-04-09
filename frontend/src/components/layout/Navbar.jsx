import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import {
  GraduationCap, Search, ShoppingCart, Bell, ChevronDown, Menu, X,
  User, BookOpen, Award, LogOut, Settings, LayoutDashboard, BarChart2
} from 'lucide-react';
import { GoogleSymbol } from '../../lib/googleIcons';
import {
  canAccessLearningWorkspace,
  getActiveWorkspace,
  getDashboardPath,
  getRoleLabel,
  getWorkspaceLabel,
  setActiveWorkspace,
} from '../../lib/authRouting';
import BrandWordmark from '../ui/BrandWordmark';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeWorkspace, setActiveWorkspaceState] = useState('student');
  const profileRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setActiveWorkspaceState(getActiveWorkspace(user?.role));
  }, [user?.role]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/courses?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogout = () => { logout(); setProfileOpen(false); navigate('/'); };
  const handleWorkspaceChange = (workspace) => {
    const resolvedWorkspace = setActiveWorkspace(user?.role, workspace);
    setActiveWorkspaceState(resolvedWorkspace);
    setProfileOpen(false);
    setMobileOpen(false);
    navigate(getDashboardPath(user?.role, resolvedWorkspace));
  };

  const getInitials = (name) => name ? name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) : 'U';

  const dashboardLink = getDashboardPath(user?.role, activeWorkspace);
  const canUseLearningWorkspace = canAccessLearningWorkspace(user?.role);
  const canShop = user && canUseLearningWorkspace;
  const roleIcon = user?.role === 'super_admin' ? 'shield_person' : user?.role === 'admin' ? 'admin_panel_settings' : user?.role === 'instructor' ? 'co_present' : 'school';
  const currentDashboardLabel = user?.role === 'super_admin' || user?.role === 'admin'
    ? 'Admin Panel'
    : user?.role === 'instructor'
      ? (activeWorkspace === 'student' ? 'Learning Dashboard' : 'Instructor Dashboard')
      : 'My Dashboard';

  return (
    <nav className={`navbar${scrolled ? ' navbar--scrolled' : ''}`}>
      <div className="navbar__inner">
        {/* Logo */}
        <Link to="/" className="navbar__logo">
          <div className="navbar__logo-icon">
            <GraduationCap size={22} />
          </div>
          <BrandWordmark className="navbar__logo-text" />
        </Link>

        {/* Search */}
        <form className="navbar__search" onSubmit={handleSearch}>
          <Search size={16} className="navbar__search-icon" />
          <input
            type="text"
            placeholder="Search courses, instructors..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="navbar__search-input"
          />
        </form>

        {/* Desktop Nav */}
        <div className="navbar__links">
          <NavLink to="/courses" className={({isActive}) => `navbar__link${isActive ? ' active' : ''}`}>Browse</NavLink>
        </div>

        {user?.role === 'instructor' && (
          <div className="navbar__workspace-switch" aria-label="Workspace switcher">
            {['student', 'instructor'].map(workspace => (
              <button
                key={workspace}
                type="button"
                className={`navbar__workspace-btn${activeWorkspace === workspace ? ' active' : ''}`}
                onClick={() => handleWorkspaceChange(workspace)}
              >
                <GoogleSymbol symbol={workspace === 'student' ? 'school' : 'co_present'} size={16} />
                {getWorkspaceLabel(workspace)}
              </button>
            ))}
          </div>
        )}

        {/* Right Actions */}
        <div className="navbar__actions">
          {user ? (
            <>
              {canShop && (
                <Link to="/cart" className="navbar__icon-btn" aria-label="Cart">
                  <ShoppingCart size={20} />
                  {count > 0 && <span className="navbar__badge">{count}</span>}
                </Link>
              )}
              <Link to="/notifications" className="navbar__icon-btn" aria-label="Notifications">
                <Bell size={20} />
                <span className="navbar__badge navbar__badge--dot" />
              </Link>
              <div className="navbar__profile" ref={profileRef}>
                <button className="navbar__avatar-btn" onClick={() => setProfileOpen(p => !p)}>
                  <div className="navbar__avatar">{getInitials(user.name)}</div>
                  <ChevronDown size={14} className={profileOpen ? 'rotated' : ''} />
                </button>
                {profileOpen && (
                  <div className="navbar__dropdown">
                    <div className="navbar__dropdown-header">
                      <div className="navbar__avatar navbar__avatar--lg">{getInitials(user.name)}</div>
                      <div>
                        <p className="navbar__dropdown-name">{user.name}</p>
                        <p className="navbar__dropdown-email">{user.email}</p>
                        <span
                          className="badge"
                          style={{
                            marginTop:'4px',
                        background: user.role==='super_admin' ? '#7C3AED' : user.role==='admin' ? 'var(--clr-danger)' : user.role==='instructor' ? '#5B21B6' : 'var(--clr-primary)',
                        color:'white'
                      }}
                        >
                          <GoogleSymbol symbol={roleIcon} size={14} style={{ marginRight: 6 }} />
                          {getRoleLabel(user.role)}
                        </span>
                      </div>
                    </div>
                    <hr className="divider" />

                    {/* Role-specific dashboard link */}
                    <Link to={dashboardLink} className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                      <LayoutDashboard size={15} /> {currentDashboardLabel}
                    </Link>

                    {user.role === 'instructor' && (
                      <div className="navbar__dropdown-workspaces">
                        {['student', 'instructor'].map(workspace => (
                          <button
                            key={workspace}
                            type="button"
                            className={`navbar__dropdown-workspace-btn${activeWorkspace === workspace ? ' active' : ''}`}
                            onClick={() => handleWorkspaceChange(workspace)}
                          >
                            <GoogleSymbol symbol={workspace === 'student' ? 'school' : 'co_present'} size={14} />
                            {workspace === 'student' ? 'Learning Workspace' : 'Teaching Workspace'}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Learning links */}
                    {canUseLearningWorkspace && (
                      <>
                        <Link to="/profile" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                          <User size={15} /> My Profile
                        </Link>
                        <Link to="/dashboard" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                          <BookOpen size={15} /> Learning Dashboard
                        </Link>
                        <Link to="/certificate/1" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                          <Award size={15} /> Certificates
                        </Link>
                      </>
                    )}

                    {/* Instructor-only links */}
                    {user.role === 'instructor' && (
                      <>
                        <Link to="/instructor/course/new" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                          <BookOpen size={15} /> Create Course
                        </Link>
                        <Link to="/instructor" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                          <BarChart2 size={15} /> Revenue &amp; Analytics
                        </Link>
                      </>
                    )}

                    {/* Admin-only links */}
                    {(user.role === 'admin' || user.role === 'super_admin') && (
                      <>
                        <Link to="/admin" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                          <BarChart2 size={15} /> Platform Analytics
                        </Link>
                        <Link to="/admin" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                          <User size={15} /> Manage Users
                        </Link>
                      </>
                    )}

                    <hr className="divider" />
                    <Link to="/profile" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                      <Settings size={15} /> Settings
                    </Link>
                    <button className="navbar__dropdown-item navbar__dropdown-item--danger" onClick={handleLogout}>
                      <LogOut size={15} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Log In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign Up Free</Link>
            </>
          )}

          {/* Mobile Menu Toggle */}
          <button className="navbar__hamburger" onClick={() => setMobileOpen(p => !p)} aria-label="Menu">
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="navbar__mobile">
          <form className="navbar__mobile-search" onSubmit={handleSearch}>
            <Search size={16} />
            <input type="text" placeholder="Search courses..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </form>
          <NavLink to="/courses" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Browse Courses</NavLink>
          {user?.role === 'instructor' && (
            <div className="navbar__mobile-workspaces">
              {['student', 'instructor'].map(workspace => (
                <button
                  key={workspace}
                  type="button"
                  className={`navbar__workspace-btn${activeWorkspace === workspace ? ' active' : ''}`}
                  onClick={() => handleWorkspaceChange(workspace)}
                >
                  <GoogleSymbol symbol={workspace === 'student' ? 'school' : 'co_present'} size={16} />
                  {getWorkspaceLabel(workspace)}
                </button>
              ))}
            </div>
          )}
          {user ? (
            <>
              {canShop && <NavLink to="/cart" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Cart</NavLink>}
              <NavLink to={dashboardLink} className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Dashboard</NavLink>
              <NavLink to="/profile" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Profile</NavLink>
              <button className="navbar__mobile-link" onClick={handleLogout} style={{textAlign:'left',background:'none',border:'none',width:'100%',color:'var(--clr-danger)'}}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Log In</Link>
              <Link to="/register" className="btn btn-primary" style={{margin:'var(--space-3)'}} onClick={() => setMobileOpen(false)}>Sign Up Free</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
