import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Send, Link as LinkIcon, Code, Video, Mail } from 'lucide-react';
import { GoogleSymbol } from '../../lib/googleIcons';
import BrandWordmark from '../ui/BrandWordmark';
import { APP_NAME } from '../../lib/brand';
import './Footer.css';

const FOOTER_LINKS = {
  Learn: [
    { label: 'Browse Courses', to: '/courses' },
    { label: 'Web Development', to: '/courses?cat=Web Development' },
    { label: 'Data Science', to: '/courses?cat=Data Science' },
    { label: 'Cloud Computing', to: '/courses?cat=Cloud Computing' },
    { label: 'Design', to: '/courses?cat=Design' },
  ],
  Teach: [
    { label: 'Become an Instructor', to: '/register?role=instructor' },
    { label: 'Instructor Dashboard', to: '/instructor' },
    { label: 'Create a Course', to: '/instructor/course/new' },
    { label: 'Teaching Guidelines', to: '/teach' },
  ],
  Company: [
    { label: 'About Us', to: '/about' },
    { label: 'Careers', to: '/careers' },
    { label: 'Blog', to: '/blog' },
    { label: 'Press', to: '/press' },
  ],
  Support: [
    { label: 'Help Center', to: '/help' },
    { label: 'Privacy Policy', to: '/privacy' },
    { label: 'Terms of Service', to: '/terms' },
    { label: 'Contact Us', to: '/contact' },
  ],
};

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="container footer__grid">
          {/* Brand */}
          <div className="footer__brand">
            <Link to="/" className="footer__logo">
              <div className="footer__logo-icon"><GraduationCap size={20} /></div>
              <BrandWordmark light />
            </Link>
            <p className="footer__tagline">
              Empowering learners worldwide with world-class online education. Learn at your own pace, from anywhere.
            </p>
            <div className="footer__social">
              <a href="#twitter" className="footer__social-btn" aria-label="Twitter"><Send size={16} /></a>
              <a href="#linkedin" className="footer__social-btn" aria-label="LinkedIn"><LinkIcon size={16} /></a>
              <a href="#github" className="footer__social-btn" aria-label="GitHub"><Code size={16} /></a>
              <a href="#youtube" className="footer__social-btn" aria-label="YouTube"><Video size={16} /></a>
            </div>
            <div className="footer__newsletter">
              <p className="footer__newsletter-label"><Mail size={14}/> Subscribe for updates</p>
              <div className="footer__newsletter-form">
                <input type="email" placeholder="your@email.com" className="footer__newsletter-input" />
                <button className="btn btn-primary btn-sm">Subscribe</button>
              </div>
            </div>
          </div>

          {/* Links */}
          {Object.entries(FOOTER_LINKS).map(([group, links]) => (
            <div key={group} className="footer__col">
              <h4 className="footer__col-title">{group}</h4>
              <ul className="footer__link-list">
                {links.map(link => (
                  <li key={link.label}>
                    <Link to={link.to} className="footer__link">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="footer__bottom">
        <div className="container footer__bottom-inner">
          <p className="footer__copy">© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</p>
          <div className="footer__stats">
            <span><GoogleSymbol symbol="public" size={16} style={{ marginRight: 6 }} />10M+ Learners</span>
            <span><GoogleSymbol symbol="menu_book" size={16} style={{ marginRight: 6 }} />50K+ Courses</span>
            <span><GoogleSymbol symbol="workspace_premium" size={16} style={{ marginRight: 6 }} />4.8 Avg Rating</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
