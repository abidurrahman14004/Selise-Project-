import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, PlayCircle, Clock, BookOpen, Users, Award, Globe, ChevronDown, ChevronUp, CheckCircle, Star } from 'lucide-react';
import { COURSES } from '../services/mockData';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/layout/Footer';
import './CourseDetail.css';

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, isInCart } = useCart();
  const { user } = useAuth();
  const course = COURSES.find(c => c.id === parseInt(id));

  const [expandedSection, setExpandedSection] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');

  if (!course) return (
    <div className="page-content" style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'80vh'}}>
      <div style={{textAlign:'center'}}>
        <h2>Course not found</h2>
        <Link to="/courses" className="btn btn-primary" style={{marginTop:'var(--space-4)'}}>Browse Courses</Link>
      </div>
    </div>
  );

  const isEnrolled = user?.enrolledCourses?.includes(course.id);
  const inCart = isInCart(course.id);
  const discountPct = Math.round((1 - course.price / course.originalPrice) * 100);

  const handleEnroll = () => {
    if (!user) { navigate('/login', { state: { from: `/courses/${id}` } }); return; }
    if (isEnrolled) { navigate(`/learn/${id}/101`); return; }
    if (!inCart) addToCart(course);
    navigate('/cart');
  };

  return (
    <div className="course-detail page-content">
      {/* Hero */}
      <div className="cd-hero">
        <div className="container cd-hero__inner">
          <div className="cd-hero__content">
            <nav className="cd-breadcrumb">
              <Link to="/courses">Courses</Link> / <Link to={`/courses?cat=${course.category}`}>{course.category}</Link> / <span>{course.title.slice(0,30)}…</span>
            </nav>
            <span className="badge badge-primary" style={{marginBottom:'var(--space-3)'}}>{course.category}</span>
            <h1 className="cd-hero__title">{course.title}</h1>
            <p className="cd-hero__desc">{course.description}</p>

            <div className="cd-hero__meta">
              <div className="cd-rating">
                <span className="cd-rating__num">{course.rating}</span>
                <div className="stars">{[1,2,3,4,5].map(i=><span key={i} className={`star${i<=Math.round(course.rating)?'':' empty'}`}>★</span>)}</div>
                <span className="text-muted text-sm">({course.reviews.toLocaleString()} reviews)</span>
              </div>
              <span>·</span>
              <span className="text-sm"><Users size={14}/> {course.students.toLocaleString()} students</span>
              <span>·</span>
              <span className="text-sm">By <Link to="#" className="cd-instructor-link">{course.instructor}</Link></span>
            </div>

            <div className="cd-hero__tags">
              <span><Globe size={14}/> {course.level}</span>
              <span><Clock size={14}/> {course.duration}</span>
              <span><BookOpen size={14}/> {course.lessons} lessons</span>
              <span><Award size={14}/> Certificate</span>
            </div>
          </div>
        </div>
      </div>

      <div className="container cd-body">
        <div className="cd-main">
          {/* Tabs */}
          <div className="cd-tabs">
            {['overview','curriculum','instructor','reviews'].map(tab => (
              <button key={tab} className={`cd-tab${activeTab===tab?' active':''}`} onClick={()=>setActiveTab(tab)}>
                {tab.charAt(0).toUpperCase()+tab.slice(1)}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="cd-section">
              <h2>What you'll learn</h2>
              <div className="cd-learn-grid">
                {course.whatYouLearn.map((item,i) => (
                  <div key={i} className="cd-learn-item">
                    <CheckCircle size={16} color="var(--clr-success)"/>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
              <h2 style={{marginTop:'var(--space-8)'}}>Course Description</h2>
              <p style={{color:'var(--clr-text-secondary)',lineHeight:1.8}}>{course.description} This comprehensive course takes you from beginner to advanced, covering all the essential tools and techniques used by professionals in the industry. With hands-on projects and real-world examples, you'll gain practical experience that employers look for.</p>
              <div className="cd-tags">
                {course.tags.map(tag => <span key={tag} className="badge badge-primary">{tag}</span>)}
              </div>
            </div>
          )}

          {activeTab === 'curriculum' && (
            <div className="cd-section">
              <div className="cd-curriculum-header">
                <h2>Course Curriculum</h2>
                <p className="text-muted">{course.lessons} lessons · {course.duration} total</p>
              </div>
              {course.curriculum.map((sec, si) => (
                <div key={si} className="cd-section-block">
                  <button className="cd-section-header" onClick={() => setExpandedSection(si === expandedSection ? -1 : si)}>
                    <div>
                      <h4>{sec.section}</h4>
                      <span className="text-sm text-muted">{sec.lessons.length} lessons</span>
                    </div>
                    {expandedSection === si ? <ChevronUp size={18}/> : <ChevronDown size={18}/>}
                  </button>
                  {expandedSection === si && (
                    <div className="cd-lessons">
                      {sec.lessons.map(lesson => (
                        <div key={lesson.id} className="cd-lesson">
                          <div className="cd-lesson__left">
                            {lesson.type === 'quiz' ? <BookOpen size={15} color="var(--clr-accent)"/> : <PlayCircle size={15} color={lesson.free ? 'var(--clr-primary)' : 'var(--clr-muted)'}/>}
                            <span className={lesson.free ? 'cd-lesson__title--free' : ''}>{lesson.title}</span>
                          </div>
                          <div className="cd-lesson__right">
                            {lesson.free && <span className="badge badge-success">Preview</span>}
                            <span className="text-sm text-muted">{lesson.duration}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'instructor' && (
            <div className="cd-section">
              <h2>About the Instructor</h2>
              <div className="cd-instructor-card">
                <div className="cd-instructor-avatar">{course.instructor.split(' ').map(n=>n[0]).join('')}</div>
                <div>
                  <h3 className="cd-instructor-name">{course.instructor}</h3>
                  <p className="text-muted text-sm">Senior Software Engineer & Educator | 15+ years experience</p>
                  <div className="cd-instructor-stats">
                    <span><Star size={14} color="var(--clr-warning)"/> 4.8 Rating</span>
                    <span><Users size={14}/> 84K+ Students</span>
                    <span><BookOpen size={14}/> 12 Courses</span>
                  </div>
                  <p style={{marginTop:'var(--space-4)',color:'var(--clr-text-secondary)',lineHeight:1.8}}>
                    A passionate educator and industry veteran with over 15 years of experience in software development. Has helped over 84,000 students worldwide master modern web technologies. PhD in Computer Science from MIT.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="cd-section">
              <h2>Student Reviews</h2>
              <div className="cd-reviews-summary">
                <div className="cd-reviews-big-rating">
                  <span className="cd-big-num">{course.rating}</span>
                  <div className="stars">{[1,2,3,4,5].map(i=><span key={i} className="star" style={{fontSize:'20px'}}>★</span>)}</div>
                  <span className="text-sm text-muted">Course Rating</span>
                </div>
                <div className="cd-reviews-bars">
                  {[5,4,3,2,1].map(star => (
                    <div key={star} className="cd-review-bar">
                      <div className="progress-bar-wrap" style={{flex:1,height:8}}>
                        <div className="progress-bar-fill" style={{width:`${star===5?78:star===4?15:star===3?5:2}%`}}/>
                      </div>
                      <div className="stars"><span className="star">★</span></div>
                      <span className="text-sm text-muted">{star}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="cd-reviews-list">
                {[{n:'Priya S.',r:5,t:'Absolutely incredible course! Clear explanations, great projects. Best React course on the platform.'},
                  {n:'Marcus J.',r:5,t:'This course changed my career. The instructor explains everything in a way that just clicks.'},
                  {n:'Fatima A.',r:4,t:'Very thorough and well-paced. I particularly loved the real-world project sections.'}
                ].map((rev,i) => (
                  <div key={i} className="cd-review-item">
                    <div className="cd-review-avatar">{rev.n.split(' ').map(n=>n[0]).join('')}</div>
                    <div className="cd-review-body">
                      <div className="cd-review-header">
                        <strong>{rev.n}</strong>
                        <div className="stars">{[1,2,3,4,5].map(i=><span key={i} className={`star${i<=rev.r?'':' empty'}`}>★</span>)}</div>
                      </div>
                      <p className="text-sm" style={{color:'var(--clr-text-secondary)',marginTop:'var(--space-2)'}}>{rev.t}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Sidebar */}
        <aside className="cd-sidebar">
          <div className="cd-purchase-card">
            <div className="cd-purchase-preview">
              <img src={course.thumbnail} alt={course.title} />
              <button className="cd-preview-btn"><PlayCircle size={40} color="white"/></button>
            </div>
            <div className="cd-purchase-body">
              <div className="cd-pricing">
                <span className="cd-price">${course.price}</span>
                <span className="cd-original">${course.originalPrice}</span>
                <span className="badge badge-warning">-{discountPct}% OFF</span>
              </div>
              <div className="cd-countdown">⏰ <strong>2 days</strong> left at this price!</div>

              <button className="btn btn-primary btn-lg cd-enroll-btn" onClick={handleEnroll}>
                {isEnrolled ? '▶ Continue Learning' : inCart ? '🛒 Go to Cart' : '🛒 Enroll Now'}
              </button>
              {!inCart && !isEnrolled && (
                <button className="btn btn-outline btn-lg cd-enroll-btn" onClick={() => { addToCart(course); }}>
                  Add to Wishlist
                </button>
              )}

              <p className="cd-guarantee">30-Day Money-Back Guarantee</p>
              <div className="cd-includes">
                <h4>This course includes:</h4>
                <ul>
                  <li><PlayCircle size={14}/> {course.duration} on-demand video</li>
                  <li><BookOpen size={14}/> {course.lessons} lessons & resources</li>
                  <li><Globe size={14}/> Full lifetime access</li>
                  <li><Award size={14}/> Certificate of completion</li>
                </ul>
              </div>
              <div className="cd-share">
                <button className="btn btn-ghost btn-sm">Share</button>
                <button className="btn btn-ghost btn-sm">Gift</button>
                <button className="btn btn-ghost btn-sm">Apply Coupon</button>
              </div>
            </div>
          </div>
        </aside>
      </div>
      <Footer/>
    </div>
  );
}
