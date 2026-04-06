import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import {
  GraduationCap, Search, ShoppingCart, Bell, ChevronDown, Menu, X,
  User, BookOpen, Award, LogOut, Settings, LayoutDashboard, BarChart2
} from 'lucide-react';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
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

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/courses?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogout = () => { logout(); setProfileOpen(false); navigate('/'); };

  const getInitials = (name) => name ? name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) : 'U';

  const getDashboardLink = () => {
    if (!user) return '/dashboard';
    if (user.role === 'instructor') return '/instructor';
    if (user.role === 'admin') return '/admin';
    return '/dashboard';
  };

  return (
    <nav className={`navbar${scrolled ? ' navbar--scrolled' : ''}`}>
      <div className="navbar__inner">
        {/* Logo */}
        <Link to="/" className="navbar__logo">
          <div className="navbar__logo-icon">
            <GraduationCap size={22} />
          </div>
          <span className="navbar__logo-text">EduPro<span>LMS</span></span>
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
          {user?.role === 'instructor' && (
            <NavLink to="/instructor" className={({isActive}) => `navbar__link${isActive ? ' active' : ''}`}>Teach</NavLink>
          )}
        </div>

        {/* Right Actions */}
        <div className="navbar__actions">
          {user ? (
            <>
              <Link to="/cart" className="navbar__icon-btn" aria-label="Cart">
                <ShoppingCart size={20} />
                {count > 0 && <span className="navbar__badge">{count}</span>}
              </Link>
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
                        <span className="badge badge-primary" style={{marginTop:'4px'}}>{user.role}</span>
                      </div>
                    </div>
                    <hr className="divider" />
                    <Link to={getDashboardLink()} className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                      <LayoutDashboard size={15} /> Dashboard
                    </Link>
                    <Link to="/profile" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                      <User size={15} /> My Profile
                    </Link>
                    <Link to="/dashboard" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                      <BookOpen size={15} /> My Learning
                    </Link>
                    <Link to="/certificate/1" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                      <Award size={15} /> Certificates
                    </Link>
                    {user.role === 'admin' && (
                      <Link to="/admin" className="navbar__dropdown-item" onClick={() => setProfileOpen(false)}>
                        <BarChart2 size={15} /> Admin Panel
                      </Link>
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
          {user ? (
            <>
              <NavLink to={getDashboardLink()} className="navbar__mobile-link" onClick={() => setMobileOpen(false)}>Dashboard</NavLink>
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
