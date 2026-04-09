import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart, PlayCircle, Clock, BookOpen, Users, Award,
  Globe, ChevronDown, ChevronUp, CheckCircle, Star, FileText, RefreshCw, ArrowRight
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/layout/Footer';
import { isProfileSetupComplete, requiresProfileCompletion } from '../lib/authRouting';
import { formatBDT } from '../lib/currency';
import { applyCourseImageFallback, getCourseImageSource } from '../lib/courseArtwork';
import { clearPostAuthIntent, getPostAuthIntent, setPostAuthIntent } from '../lib/postAuthIntent';
import './CourseDetail.css';

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, isInCart } = useCart();
  const { user, updateUser } = useAuth();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedSection, setExpandedSection] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const resumeHandledRef = useRef(false);

  useEffect(() => {
    const fetchCourse = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/courses/${id}`);
        const data = await res.json();
        if (data.success) setCourse(data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCourse();
  }, [id]);

  const rememberCourseIntent = () => {
    setPostAuthIntent({
      type: 'course_access',
      courseId: id,
      path: `/courses/${id}`,
    });
  };

  const continueCourseAccess = async currentCourse => {
    const targetCourse = currentCourse || course;
    const alreadyEnrolled = user?.enrolledCourses?.includes(targetCourse.id);
    const alreadyInCart = isInCart(targetCourse.id);
    const isFreeCourse = Number(targetCourse.price || 0) <= 0;

    if (alreadyEnrolled) {
      navigate(`/learn/${targetCourse.id}/first`);
      return;
    }

    if (isFreeCourse) {
      const token = localStorage.getItem('lms_token');
      const response = await fetch('/api/enrollments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ courseId: targetCourse.id }),
      });
      const data = await response.json();

      if (!response.ok && response.status !== 409) {
        throw new Error(data.message || 'Could not enroll in this course.');
      }

      updateUser({
        enrolledCourses: [...new Set([...(user?.enrolledCourses || []), targetCourse.id])],
      });
      navigate(`/learn/${targetCourse.id}/first`);
      return;
    }

    if (!alreadyInCart) addToCart(targetCourse);
    navigate('/cart');
  };

  useEffect(() => {
    const pendingIntent = getPostAuthIntent();
    if (!course || !user || resumeHandledRef.current || pendingIntent?.courseId !== id) return;

    if (requiresProfileCompletion(user.role) && !isProfileSetupComplete(user)) {
      navigate('/profile?complete=1', { state: { from: `/courses/${id}` }, replace: true });
      return;
    }

    resumeHandledRef.current = true;
    clearPostAuthIntent();
    continueCourseAccess(course).catch(error => {
      console.error(error);
      resumeHandledRef.current = false;
    });
  }, [course, id, user]);

  if (loading) return (
    <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', flexDirection: 'column', gap: 'var(--space-4)' }}>
      <RefreshCw size={36} style={{ animation: 'spin 1s linear infinite', color: 'var(--clr-primary)' }} />
      <p style={{ color: 'var(--clr-muted)' }}>Loading course…</p>
    </div>
  );

  if (!course) return (
    <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
      <div style={{ textAlign: 'center' }}>
        <h2>Course not found</h2>
        <Link to="/courses" className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }}>Browse Courses</Link>
      </div>
    </div>
  );

  const isEnrolled = user?.enrolledCourses?.includes(course.id);
  const inCart = isInCart(course.id);
  const discountPct = course.originalPrice > course.price
    ? Math.round((1 - course.price / course.originalPrice) * 100)
    : 30;

  const handleEnroll = async () => {
    if (!user) {
      rememberCourseIntent();
      navigate('/login', { state: { from: `/courses/${id}` } });
      return;
    }

    if (requiresProfileCompletion(user.role) && !isProfileSetupComplete(user)) {
      rememberCourseIntent();
      navigate('/profile?complete=1', { state: { from: `/courses/${id}` } });
      return;
    }

    try {
      await continueCourseAccess(course);
    } catch (error) {
      console.error(error);
      alert(error.message || 'Could not start this course.');
    }
  };

  const sections = (course.lessons || []).reduce((accumulator, lesson) => {
    const sectionTitle = lesson.description || 'Main Content';
    const existingSection = accumulator.find(section => section.section === sectionTitle);
    if (existingSection) existingSection.lessons.push(lesson);
    else accumulator.push({ section: sectionTitle, lessons: [lesson] });
    return accumulator;
  }, []);

  const displaySections = sections.length > 0 ? sections : (course.curriculum || []);
  const instructorProfile = course.instructorProfile || {};
  const instructorExpertise = Array.isArray(instructorProfile.expertise) ? instructorProfile.expertise : [];
  const instructorFacts = [
    instructorProfile.institution,
    instructorProfile.graduation,
    instructorProfile.company,
    instructorProfile.location,
  ].filter(Boolean);
  const instructorBio = course.instructorBio || instructorProfile.bio || 'A passionate educator with deep expertise in this subject area, committed to helping students achieve real-world mastery through practical, project-based learning.';

  return (
    <div className="course-detail page-content">
      <div className="cd-hero">
        <div className="container cd-hero__inner">
          <div className="cd-hero__content">
            <nav className="cd-breadcrumb">
              <Link to="/courses">Courses</Link> / <Link to={`/courses?cat=${course.category}`}>{course.category}</Link> / <span>{course.title?.slice(0, 30)}…</span>
            </nav>
            <span className="badge badge-primary" style={{ marginBottom: 'var(--space-3)' }}>{course.category}</span>
            <h1 className="cd-hero__title">{course.title}</h1>
            <p className="cd-hero__desc">{course.description}</p>

            <div className="cd-hero__meta">
              <div className="cd-rating">
                <span className="cd-rating__num">{course.rating || '4.7'}</span>
                <div className="stars">
                  {[1, 2, 3, 4, 5].map(index => <span key={index} className={`star${index <= Math.round(course.rating || 4.7) ? '' : ' empty'}`}>★</span>)}
                </div>
                <span className="text-muted text-sm">({(course.reviews || 0).toLocaleString()} reviews)</span>
              </div>
              <span>·</span>
              <span className="text-sm"><Users size={14} /> {(course.students || 0).toLocaleString()} students</span>
              <span>·</span>
              <span className="text-sm">By <Link to="#" className="cd-instructor-link">{course.instructor}</Link></span>
            </div>

            <div className="cd-hero__tags">
              <span><Globe size={14} /> {course.level || 'All Levels'}</span>
              <span><Clock size={14} /> {course.duration || `${course.lessonsCount || 0} lessons`}</span>
              <span><BookOpen size={14} /> {course.lessonsCount || 0} lessons</span>
              <span><Award size={14} /> Certificate</span>
            </div>
          </div>
        </div>
      </div>

      <div className="container cd-body">
        <div className="cd-main">
          <div className="cd-tabs">
            {['overview', 'curriculum', 'instructor', 'reviews'].map(tab => (
              <button key={tab} className={`cd-tab${activeTab === tab ? ' active' : ''}`} onClick={() => setActiveTab(tab)}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="cd-section">
              <h2>What you'll learn</h2>
              <div className="cd-learn-grid">
                {(course.whatYouLearn || []).length > 0
                  ? course.whatYouLearn.map((item, index) => (
                      <div key={index} className="cd-learn-item">
                        <CheckCircle size={16} color="var(--clr-success)" />
                        <span>{item}</span>
                      </div>
                    ))
                  : <p className="text-muted">Learning outcomes not listed yet.</p>
                }
              </div>
              <h2 style={{ marginTop: 'var(--space-8)' }}>Course Description</h2>
              <p style={{ color: 'var(--clr-text-secondary)', lineHeight: 1.8 }}>{course.description}</p>
              {course.tags?.length > 0 && (
                <div className="cd-tags">
                  {course.tags.map(tag => <span key={tag} className="badge badge-primary">{tag}</span>)}
                </div>
              )}

              <div className="cd-instructor-overview">
                <div className="cd-instructor-overview__header">
                  <div>
                    <h2>Meet your instructor</h2>
                    <p className="text-muted">Students can review the instructor background before joining this course.</p>
                  </div>
                  <button type="button" className="btn btn-outline cd-instructor-overview__cta" onClick={() => setActiveTab('instructor')}>
                    Full Instructor Profile <ArrowRight size={16} />
                  </button>
                </div>
                <div className="cd-instructor-card">
                  <div className="cd-instructor-avatar">{course.instructor?.split(' ').map(name => name[0]).join('')}</div>
                  <div className="cd-instructor-content">
                    <h3 className="cd-instructor-name">{course.instructor}</h3>
                    <p className="text-muted text-sm">{instructorProfile.headline || 'Professional Instructor'}</p>
                    <div className="cd-instructor-stats">
                      <span><Star size={14} color="var(--clr-warning)" /> {course.rating || 4.7} Rating</span>
                      <span><Users size={14} /> {(course.students || 0).toLocaleString()} Students</span>
                      <span><BookOpen size={14} /> {(course.lessonsCount || 0).toLocaleString()} Lessons</span>
                    </div>
                    {instructorFacts.length > 0 && (
                      <div className="cd-instructor-facts">
                        {instructorFacts.map(item => <span key={item}>{item}</span>)}
                      </div>
                    )}
                    <p className="cd-instructor-summary">{instructorBio}</p>
                    {instructorExpertise.length > 0 && (
                      <div className="cd-instructor-expertise">
                        {instructorExpertise.map(item => <span key={item} className="badge badge-primary">{item}</span>)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'curriculum' && (
            <div className="cd-section">
              <div className="cd-curriculum-header">
                <h2>Course Curriculum</h2>
                <p className="text-muted">{course.lessonsCount || 0} lessons · {course.duration || 'Self-paced'} total</p>
              </div>
              {displaySections.length === 0 ? (
                <p className="text-muted">Curriculum is being prepared by the instructor.</p>
              ) : displaySections.map((section, sectionIndex) => (
                <div key={sectionIndex} className="cd-section-block">
                  <button className="cd-section-header" onClick={() => setExpandedSection(sectionIndex === expandedSection ? -1 : sectionIndex)}>
                    <div>
                      <h4>{section.section || section.title}</h4>
                      <span className="text-sm text-muted">{(section.lessons || []).length} lessons</span>
                    </div>
                    {expandedSection === sectionIndex ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {expandedSection === sectionIndex && (
                    <div className="cd-lessons">
                      {(section.lessons || []).map((lesson, lessonIndex) => (
                        <div key={lesson.id || lessonIndex} className="cd-lesson">
                          <div className="cd-lesson__left">
                            {lesson.contentType === 'QUIZ' || lesson.type === 'quiz'
                              ? <BookOpen size={15} color="var(--clr-accent)" />
                              : lesson.contentType === 'PDF' || lesson.type === 'pdf'
                              ? <FileText size={15} color="var(--clr-muted)" />
                              : <PlayCircle size={15} color={lesson.free || lesson.orderIndex <= 2 ? 'var(--clr-primary)' : 'var(--clr-muted)'} />
                            }
                            <span className={lesson.free || lesson.orderIndex <= 2 ? 'cd-lesson__title--free' : ''}>
                              {lesson.title}
                            </span>
                          </div>
                          <div className="cd-lesson__right">
                            {(lesson.free || lesson.orderIndex <= 2) && <span className="badge badge-success">Preview</span>}
                            <span className="text-sm text-muted">
                              {lesson.duration
                                ? `${Math.floor(lesson.duration / 60)}:${String(lesson.duration % 60).padStart(2, '0')}`
                                : lesson.type === 'quiz' ? 'Quiz' : ''}
                            </span>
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
                <div className="cd-instructor-avatar">{course.instructor?.split(' ').map(name => name[0]).join('')}</div>
                <div className="cd-instructor-content">
                  <h3 className="cd-instructor-name">{course.instructor}</h3>
                  <p className="text-muted text-sm">{instructorProfile.headline || 'Professional Instructor'}</p>
                  <div className="cd-instructor-stats">
                    <span><Star size={14} color="var(--clr-warning)" /> {course.rating || 4.7} Rating</span>
                    <span><Users size={14} /> {(course.students || 0).toLocaleString()} Students</span>
                    <span><BookOpen size={14} /> Course Creator</span>
                  </div>
                  <div className="cd-instructor-facts">
                    {instructorProfile.institution && <span>{instructorProfile.institution}</span>}
                    {instructorProfile.graduation && <span>{instructorProfile.graduation}</span>}
                    {instructorProfile.company && <span>{instructorProfile.company}</span>}
                    {instructorProfile.location && <span>{instructorProfile.location}</span>}
                  </div>
                  <p className="cd-instructor-summary">
                    {instructorBio}
                  </p>
                  {instructorExpertise.length > 0 && (
                    <div className="cd-instructor-expertise">
                      {instructorExpertise.map(item => <span key={item} className="badge badge-primary">{item}</span>)}
                    </div>
                  )}
                  {instructorProfile.website && (
                    <a href={instructorProfile.website} target="_blank" rel="noreferrer" className="cd-instructor-website">
                      Visit instructor profile
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="cd-section">
              <h2>Student Reviews</h2>
              <div className="cd-reviews-summary">
                <div className="cd-reviews-big-rating">
                  <span className="cd-big-num">{course.rating || 4.7}</span>
                  <div className="stars">{[1, 2, 3, 4, 5].map(index => <span key={index} className="star" style={{ fontSize: '20px' }}>★</span>)}</div>
                  <span className="text-sm text-muted">Course Rating</span>
                </div>
                <div className="cd-reviews-bars">
                  {[5, 4, 3, 2, 1].map(star => (
                    <div key={star} className="cd-review-bar">
                      <div className="progress-bar-wrap" style={{ flex: 1, height: 8 }}>
                        <div className="progress-bar-fill" style={{ width: `${star === 5 ? 78 : star === 4 ? 15 : star === 3 ? 5 : 2}%` }} />
                      </div>
                      <div className="stars"><span className="star">★</span></div>
                      <span className="text-sm text-muted">{star}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="cd-reviews-list">
                {[
                  { n: 'Priya S.', r: 5, t: 'Absolutely incredible course! Clear explanations, great projects.' },
                  { n: 'Marcus J.', r: 5, t: 'This course changed my career. The instructor explains everything perfectly.' },
                  { n: 'Fatima A.', r: 4, t: 'Very thorough and well-paced. I particularly loved the real-world project sections.' }
                ].map((review, index) => (
                  <div key={index} className="cd-review-item">
                    <div className="cd-review-avatar">{review.n.split(' ').map(name => name[0]).join('')}</div>
                    <div className="cd-review-body">
                      <div className="cd-review-header">
                        <strong>{review.n}</strong>
                        <div className="stars">{[1, 2, 3, 4, 5].map(starIndex => <span key={starIndex} className={`star${starIndex <= review.r ? '' : ' empty'}`}>★</span>)}</div>
                      </div>
                      <p className="text-sm" style={{ color: 'var(--clr-text-secondary)', marginTop: 'var(--space-2)' }}>{review.t}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="cd-sidebar">
          <div className="cd-purchase-card">
            <div className="cd-purchase-preview">
              <img
                src={getCourseImageSource(course.thumbnail, { title: course.title, category: course.category })}
                alt={course.title}
                onError={event => applyCourseImageFallback(event, { title: course.title, category: course.category })}
              />
              <button className="cd-preview-btn"><PlayCircle size={40} color="white" /></button>
            </div>
            <div className="cd-purchase-body">
              <div className="cd-pricing">
                <span className="cd-price">{formatBDT(course.price || 0)}</span>
                {course.originalPrice > course.price && (
                  <>
                    <span className="cd-original">{formatBDT(course.originalPrice)}</span>
                    <span className="badge badge-warning">-{discountPct}% OFF</span>
                  </>
                )}
              </div>
              <div className="cd-countdown"><Clock size={16} style={{ marginRight: 6 }} /><strong>2 days</strong> left at this price!</div>

              <button className="btn btn-primary btn-lg cd-enroll-btn" onClick={handleEnroll}>
                {isEnrolled ? <><PlayCircle size={16} /> Continue Learning</> : inCart ? <><ShoppingCart size={16} /> Go to Cart</> : <><ShoppingCart size={16} /> Enroll Now</>}
              </button>
              {!inCart && !isEnrolled && (
                <button className="btn btn-outline btn-lg cd-enroll-btn" onClick={() => addToCart(course)}>
                  Add to Cart
                </button>
              )}

              <p className="cd-guarantee">30-Day Money-Back Guarantee</p>
              <div className="cd-includes">
                <h4>This course includes:</h4>
                <ul>
                  <li><PlayCircle size={14} /> {course.duration || 'Self-paced'} on-demand video</li>
                  <li><BookOpen size={14} /> {course.lessonsCount || 0} lessons &amp; resources</li>
                  <li><Globe size={14} /> Full lifetime access</li>
                  <li><Award size={14} /> Certificate of completion</li>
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
      <Footer />
    </div>
  );
}
