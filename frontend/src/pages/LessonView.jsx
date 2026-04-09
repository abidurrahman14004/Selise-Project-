import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
  PlayCircle, BookOpen, CheckCircle, Award, Menu, X, FileText, RefreshCw
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { applyCourseImageFallback, getCourseImageSource } from '../lib/courseArtwork';
import './LessonView.css';

export default function LessonView() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [currentLesson, setCurrentLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedSections, setExpandedSections] = useState([0]);
  const [completed, setCompleted] = useState(new Set());
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch course + lessons from API
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('lms_token');
        const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
        const [courseRes, lessonsRes] = await Promise.all([
          fetch(`/api/courses/${courseId}`, { headers: authHeaders }),
          fetch(`/api/lessons?courseId=${courseId}`, { headers: authHeaders })
        ]);
        const courseData = await courseRes.json();
        const lessonsData = await lessonsRes.json();

        if (courseData.success) setCourse(courseData.data);
        if (lessonsData.success) {
          setLessons(lessonsData.data);
          // Set current lesson
          const target = lessonId === 'first'
            ? lessonsData.data[0]
            : lessonsData.data.find(l => l.id === lessonId) || lessonsData.data[0];
          setCurrentLesson(target);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [courseId]);

  // Update current lesson when URL param changes
  useEffect(() => {
    if (lessons.length === 0) return;
    const target = lessonId === 'first'
      ? lessons[0]
      : lessons.find(l => l.id === lessonId) || lessons[0];
    setCurrentLesson(target);
  }, [lessonId, lessons]);

  const currentIdx = lessons.indexOf(currentLesson);
  const prevLesson = lessons[currentIdx - 1];
  const nextLesson = lessons[currentIdx + 1];
  const progress = lessons.length > 0 ? Math.round((completed.size / lessons.length) * 100) : 0;

  const toggleSection = i => setExpandedSections(prev =>
    prev.includes(i) ? prev.filter(s => s !== i) : [...prev, i]
  );

  const markDone = async () => {
    if (!currentLesson) return;
    setCompleted(prev => new Set([...prev, currentLesson.id]));

    // Persist progress to backend
    try {
      const token = localStorage.getItem('lms_token');
      const newPct = Math.round(((completed.size + 1) / lessons.length) * 100);
      await fetch(`/api/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ courseId, lessonId: currentLesson.id, progressPercentage: newPct })
      });
    } catch (err) { console.error(err); }

    if (nextLesson) navigate(`/learn/${courseId}/${nextLesson.id}`);
  };

  // Group lessons into sections using description field (section title)
  const sections = lessons.reduce((acc, lesson) => {
    const sectionTitle = lesson.description || 'Main Content';
    const existing = acc.find(s => s.title === sectionTitle);
    if (existing) { existing.lessons.push(lesson); }
    else { acc.push({ title: sectionTitle, lessons: [lesson] }); }
    return acc;
  }, []);

  if (loading) return (
    <div className="page-content" style={{ padding: 'var(--space-10)', textAlign: 'center' }}>
      <RefreshCw size={36} style={{ animation: 'spin 1s linear infinite', color: 'var(--clr-primary)' }} />
      <p style={{ marginTop: 'var(--space-4)', color: 'var(--clr-muted)' }}>Loading lesson…</p>
    </div>
  );

  if (!course) return (
    <div className="page-content" style={{ padding: 'var(--space-10)', textAlign: 'center' }}>
      <h2>Course not found</h2>
      <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }}>Dashboard</Link>
    </div>
  );

  if (!currentLesson) return (
    <div className="page-content" style={{ padding: 'var(--space-10)', textAlign: 'center' }}>
      <h2>No lessons available yet</h2>
      <Link to={`/courses/${courseId}`} className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }}>Back to Course</Link>
    </div>
  );

  const isQuiz = currentLesson.contentType === 'QUIZ';
  const isPdf = currentLesson.contentType === 'PDF';

  return (
    <div className="lv-page">
      {/* Top Bar */}
      <header className="lv-header">
        <div className="lv-header-left">
          <button className="lv-menu-btn" onClick={() => setSidebarOpen(p => !p)}>
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link to={`/courses/${courseId}`} className="lv-course-title">{course.title}</Link>
        </div>
        <div className="lv-header-center">
          <div className="lv-progress-wrap">
            <div className="lv-progress-bar" style={{ width: `${progress}%` }} />
          </div>
          <span className="lv-progress-label">{progress}% complete</span>
        </div>
        <div className="lv-header-right">
          <Link to="/dashboard" className="btn btn-ghost btn-sm">← Dashboard</Link>
        </div>
      </header>

      <div className="lv-body">
        {/* Curriculum Sidebar */}
        {sidebarOpen && (
          <aside className="lv-sidebar">
            <div className="lv-sidebar-header">
              <h3>Course Content</h3>
              <span className="text-sm text-muted">{lessons.length} lessons</span>
            </div>
            <div className="lv-curriculum">
              {sections.map((sec, si) => (
                <div key={si} className="lv-section">
                  <button className="lv-section-btn" onClick={() => toggleSection(si)}>
                    <span className="lv-section-title">{sec.title}</span>
                    {expandedSections.includes(si) ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  {expandedSections.includes(si) && (
                    <div className="lv-lessons">
                      {sec.lessons.map(lesson => {
                        const isActive = lesson.id === currentLesson.id;
                        const isDone = completed.has(lesson.id);
                        return (
                          <Link
                            key={lesson.id}
                            to={`/learn/${courseId}/${lesson.id}`}
                            className={`lv-lesson${isActive ? ' lv-lesson--active' : ''}${isDone ? ' lv-lesson--done' : ''}`}
                          >
                            <div className="lv-lesson-icon">
                              {isDone
                                ? <CheckCircle size={16} color="var(--clr-success)" />
                                : lesson.contentType === 'QUIZ' ? <BookOpen size={15} />
                                : lesson.contentType === 'PDF' ? <FileText size={15} color={isActive ? 'var(--clr-primary)' : 'var(--clr-muted)'} />
                                : <PlayCircle size={15} color={isActive ? 'var(--clr-primary)' : 'var(--clr-muted)'} />
                              }
                            </div>
                            <div className="lv-lesson-info">
                              <span className="lv-lesson-name">{lesson.title}</span>
                              <span className="lv-lesson-dur">{lesson.duration ? `${Math.floor(lesson.duration / 60)}:${String(lesson.duration % 60).padStart(2, '0')}` : ''}</span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* Main Content */}
        <main className="lv-main">
          <div className="lv-video-wrap">
            {isQuiz ? (
              <div className="lv-quiz-placeholder">
                <BookOpen size={64} color="var(--clr-primary)" />
                <h2>Section Quiz</h2>
                <p>Test your knowledge of this section</p>
                <Link to={`/quiz/${courseId}`} className="btn btn-primary btn-lg">Start Quiz</Link>
              </div>
            ) : isPdf ? (
              <div className="lv-quiz-placeholder">
                <FileText size={64} color="var(--clr-primary)" />
                <h2>{currentLesson.title}</h2>
                <p>PDF document — view the content in the outline below</p>
                {currentLesson.mediaURL && (
                  <a href={currentLesson.mediaURL} target="_blank" rel="noreferrer" className="btn btn-primary btn-lg">Open PDF</a>
                )}
              </div>
            ) : (
              <div className="lv-video-player">
                {currentLesson.videoURL || currentLesson.mediaURL ? (
                  <video
                    key={currentLesson.id}
                    controls
                    style={{ width: '100%', height: '100%', objectFit: 'cover', background: '#000' }}
                    src={currentLesson.videoURL || currentLesson.mediaURL}
                  />
                ) : (
                  <>
                    <img
                      src={getCourseImageSource(course.thumbnail, { title: course.title, category: course.category })}
                      alt={currentLesson.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={event => applyCourseImageFallback(event, { title: course.title, category: course.category })}
                    />
                    <div className="lv-video-overlay">
                      <PlayCircle size={80} color="white" opacity={0.9} />
                      <p style={{ color: 'rgba(255,255,255,0.9)', marginTop: 'var(--space-3)', fontSize: 'var(--text-lg)' }}>{currentLesson.title}</p>
                      <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 'var(--text-sm)' }}>Video will be available once uploaded by the instructor</p>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="lv-controls">
            <button
              className="btn btn-ghost btn-sm"
              disabled={!prevLesson}
              onClick={() => prevLesson && navigate(`/learn/${courseId}/${prevLesson.id}`)}
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <div className="lv-lesson-title-bar">
              <h2 className="lv-current-title">{currentLesson.title}</h2>
              <span className="text-sm text-muted">Lesson {currentIdx + 1} of {lessons.length}</span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={markDone}>
              {nextLesson ? (<>Mark Done & Next <ChevronRight size={16} /></>) : (<><Award size={16} /> Complete Course</>)}
            </button>
          </div>

          {/* Lesson Notes / Markdown */}
          <div className="lv-notes">
            <div className="lv-notes-tabs">
              {['Overview', 'Notes', 'Resources'].map(t => (
                <button
                  key={t}
                  className={`lv-notes-tab${activeTab === t ? ' active' : ''}`}
                  onClick={() => setActiveTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="lv-notes-body markdown-prose">
              {activeTab === 'Overview' && (
                <ReactMarkdown>
                  {currentLesson.markdownContent ||
                    currentLesson.content ||
                    `### ${currentLesson.title}\n\nIn this lesson, you'll explore the core concepts of **${currentLesson.title}**. Follow along with the ${isPdf ? 'document' : 'video'} and complete any exercises shown.\n\n*The instructor has not uploaded a transcription for this lesson yet.*`
                  }
                </ReactMarkdown>
              )}
              {activeTab === 'Notes' && (
                <div>
                  <p className="text-muted" style={{ marginBottom: 'var(--space-4)' }}>Your personal notes for this lesson:</p>
                  <textarea
                    className="form-control"
                    rows={8}
                    placeholder="Take notes here… they're saved locally."
                    style={{ resize: 'vertical' }}
                    defaultValue={localStorage.getItem(`note_${currentLesson.id}`) || ''}
                    onChange={e => localStorage.setItem(`note_${currentLesson.id}`, e.target.value)}
                  />
                </div>
              )}
              {activeTab === 'Resources' && (
                <div className="lv-resources">
                  <h4 style={{ marginBottom: 'var(--space-3)' }}>Resources</h4>
                  {currentLesson.mediaURL ? (
                    <div className="lv-resource-item">
                      <FileText size={14} color="var(--clr-primary)" />
                      <a href={currentLesson.mediaURL} target="_blank" rel="noreferrer" className="text-primary">
                        Lesson File
                      </a>
                    </div>
                  ) : (
                    <p className="text-muted text-sm">No resources uploaded for this lesson yet.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
