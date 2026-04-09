import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, PlayCircle, Star, Users, BookOpen, Award, ChevronRight, CheckCircle } from 'lucide-react';
import { GoogleSymbol } from '../lib/googleIcons';
import { COURSES, CATEGORIES, TESTIMONIALS } from '../services/mockData';
import CourseCard from '../components/course/CourseCard';
import Footer from '../components/layout/Footer';
import './LandingPage.css';

const HERO_IMAGES = [
  "https://images.unsplash.com/photo-1593720219276-0b1eacd0aef4?w=800&q=80",
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80",
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80",
  "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&q=80"
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [searchQ, setSearchQ] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentImageIdx, setCurrentImageIdx] = useState(0);
  const featured = COURSES.slice(0, 4);

  React.useEffect(() => {
    setIsAnimating(true);
    const interval = setInterval(() => {
      setCurrentImageIdx((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQ.trim()) navigate(`/courses?q=${encodeURIComponent(searchQ)}`);
  };

  return (
    <div className="landing">
      {/* ── Hero ── */}
      <section className="hero">
        <div className="hero__bg-shapes">
          <div className="hero__shape hero__shape--1" />
          <div className="hero__shape hero__shape--2" />
          <div className="hero__shape hero__shape--3" />
        </div>
        <div className="container hero__inner">
          <div className="hero__content">
            <div className="hero__eyebrow">
              <span className="badge badge-primary">
                <GoogleSymbol symbol="rocket_launch" size={16} style={{ marginRight: 6 }} />
                New Courses Added Weekly
              </span>
            </div>
            <h1 className={`hero__headline ${isAnimating ? 'animate' : ''}`}>
              Learn Without <span className="gradient-text">Limits</span>.
              <br />Grow Without Boundaries.
            </h1>
            <p className="hero__sub">
              Access 50,000+ expert-led courses in programming, design, business, and more.
              Get certified. Advance your career. All at your own pace.
            </p>

            <form className="hero__search" onSubmit={handleSearch}>
              <div className="hero__search-wrap">
                <input
                  type="text" placeholder="What do you want to learn today?"
                  value={searchQ} onChange={e => setSearchQ(e.target.value)}
                  className="hero__search-input"
                />
                <button type="submit" className="btn btn-primary btn-lg hero__search-btn">
                  Search <ArrowRight size={18}/>
                </button>
              </div>
              <div className="hero__search-tags">
                Popular: {['React','Python','AWS','Figma','Node.js'].map(tag => (
                  <button key={tag} type="button" className="hero__tag" onClick={() => navigate(`/courses?q=${tag}`)}>{tag}</button>
                ))}
              </div>
            </form>

            <div className="hero__trust">
              <div className="hero__trust-avatars">
                {['PS','MJ','FA','RK','LD'].map(ini => (
                  <div key={ini} className="hero__trust-avatar">{ini}</div>
                ))}
              </div>
              <div className="hero__trust-text">
                <div className="stars">{[1,2,3,4,5].map(i=><span key={i} className="star">★</span>)}</div>
                <span><strong>10M+</strong> learners trust EduProLMS</span>
              </div>
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero__image-container">
              {HERO_IMAGES.map((img, idx) => (
                <img 
                  key={img} 
                  src={img} 
                  alt="" 
                  className={`hero__slide ${currentImageIdx === idx ? 'active' : ''}`} 
                />
              ))}
              <div className="hero__image-overlay">
                <PlayCircle size={56} className="hero__play-icon" />
                <div className="hero__video-label">
                  <span><GoogleSymbol symbol="play_circle" size={16} style={{ marginRight: 6 }} />Quick Preview</span>
                  <span>Interactive Learning Platform</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="stats-bar">
        <div className="container stats-bar__inner">
          {[
            { icon:'school', value:'10M+', label:'Active Learners' },
            { icon:'menu_book', value:'50K+', label:'Expert Courses' },
            { icon:'co_present', value:'3K+', label:'Top Instructors' },
            { icon:'workspace_premium', value:'4.8', label:'Average Rating', suffix: 'star' },
            { icon:'public', value:'180+', label:'Countries Reached' },
          ].map(stat => (
            <div key={stat.label} className="stat-item">
              <div className="stat-icon-wrap">
                <GoogleSymbol symbol={stat.icon} size={24} className="stat-icon" filled />
              </div>
              <strong className="stat-value">
                {stat.value}
                {stat.suffix === 'star' ? (
                  <GoogleSymbol symbol="star" size={16} className="stat-value-icon" filled />
                ) : null}
              </strong>
              <span className="stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Categories ── */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Explore Topics</span>
            <h2>Browse Top Categories</h2>
            <p>From coding to creativity — find the skills that matter most in today's market.</p>
          </div>
          <div className="categories-grid">
            {CATEGORIES.map(cat => (
              <Link key={cat.id} to={`/courses?cat=${encodeURIComponent(cat.name)}`} className="category-card">
                <div className="category-card__icon" style={{background:`${cat.color}15`,color:cat.color}}>
                  <GoogleSymbol symbol={cat.icon} size={24} />
                </div>
                <div className="category-card__body">
                  <h4>{cat.name}</h4>
                  <span>{cat.count.toLocaleString()} courses</span>
                </div>
                <ChevronRight size={16} className="category-card__arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Featured Courses ── */}
      <section className="section" style={{background:'var(--clr-surface)'}}>
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Top Picks</span>
            <h2>Featured Courses</h2>
            <p>Handpicked courses from our top-rated instructors, updated for 2025.</p>
          </div>
          <div className="courses-grid">
            {featured.map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
          <div style={{textAlign:'center',marginTop:'var(--space-10)'}}>
            <Link to="/courses" className="btn btn-outline btn-lg">
              View All Courses <ArrowRight size={18}/>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Why Choose Us ── */}
      <section className="section why-section">
        <div className="container">
          <div className="why-inner">
            <div className="why-content">
              <span className="eyebrow">Why EduProLMS?</span>
              <h2>Everything you need to succeed</h2>
              <p style={{color:'var(--clr-muted)',marginBottom:'var(--space-8)',fontSize:'var(--text-lg)'}}>
                We combine expert instruction with cutting-edge technology to deliver the most effective learning experience.
              </p>
              <div className="why-features">
                {[
                  { icon:'smart_display', title:'HD Video Lessons', desc:'Crystal clear 1080p video with subtitles in 30+ languages' },
                  { icon:'devices', title:'Learn Anywhere', desc:'Mobile apps for iOS and Android with offline access on the go.' },
                  { icon:'workspace_premium', title:'Verified Certificates', desc:'Employer-recognized certificates you can share on LinkedIn.' },
                  { icon:'all_inclusive', title:'Lifetime Access', desc:'Buy once, access forever, including all future updates.' },
                  { icon:'support_agent', title:'Instructor Support', desc:'Direct Q&A with instructors and active community forums.' },
                  { icon:'verified_user', title:'30-Day Guarantee', desc:'Not satisfied? Full refund within 30 days, no questions asked.' },
                ].map(f => (
                  <div key={f.title} className="why-feature">
                    <GoogleSymbol symbol={f.icon} size={24} className="why-feature__icon" />
                    <div>
                      <h4>{f.title}</h4>
                      <p>{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="why-image">
              <img src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&q=80" alt="Learning experience" />
              <div className="why-badge">
                <CheckCircle size={20} color="var(--clr-success)"/>
                <div><strong>ISO Certified</strong><small>Quality Assured</small></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="section" style={{background:'var(--clr-surface)'}}>
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Success Stories</span>
            <h2>What Our Learners Say</h2>
          </div>
          <div className="testimonials-grid">
            {TESTIMONIALS.map(t => (
              <div key={t.id} className="testimonial-card">
                <div className="stars" style={{marginBottom:'var(--space-4)'}}>
                  {[1,2,3,4,5].map(i => <span key={i} className="star">★</span>)}
                </div>
                <p className="testimonial-text">"{t.text}"</p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">{t.avatar}</div>
                  <div>
                    <strong>{t.name}</strong>
                    <small>{t.role}</small>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="cta-section">
        <div className="container cta-inner">
          <div className="cta-text">
            <h2>Ready to start your journey?</h2>
            <p>Join millions of learners and unlock your potential today.</p>
          </div>
          <div className="cta-actions">
            <Link to="/register" className="btn btn-lg cta-btn-primary">
              Get Started Free <ArrowRight size={18}/>
            </Link>
            <Link to="/courses" className="btn btn-lg cta-btn-outline">
              Browse Courses
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
