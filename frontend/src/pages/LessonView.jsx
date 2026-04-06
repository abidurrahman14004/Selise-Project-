import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, PlayCircle, BookOpen, CheckCircle, Award, Menu, X } from 'lucide-react';
import { COURSES } from '../services/mockData';
import './LessonView.css';

export default function LessonView() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const course = COURSES.find(c => c.id === parseInt(courseId));
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedSections, setExpandedSections] = useState([0]);
  const [completed, setCompleted] = useState(new Set([101]));

  if (!course) return <div className="page-content" style={{padding:'var(--space-10)',textAlign:'center'}}><h2>Course not found</h2><Link to="/dashboard" className="btn btn-primary" style={{marginTop:'var(--space-4)'}}>Dashboard</Link></div>;

  const allLessons = course.curriculum.flatMap(s => s.lessons);
  const currentLesson = allLessons.find(l => l.id === parseInt(lessonId)) || allLessons[0];
  const currentIdx = allLessons.indexOf(currentLesson);
  const prevLesson = allLessons[currentIdx - 1];
  const nextLesson = allLessons[currentIdx + 1];
  const progress = Math.round((completed.size / allLessons.length) * 100);

  const toggleSection = (i) => setExpandedSections(prev => prev.includes(i) ? prev.filter(s=>s!==i) : [...prev, i]);
  const markDone = () => { setCompleted(prev => new Set([...prev, currentLesson.id])); if (nextLesson) navigate(`/learn/${courseId}/${nextLesson.id}`); };

  return (
    <div className="lv-page">
      {/* Top Bar */}
      <header className="lv-header">
        <div className="lv-header-left">
          <button className="lv-menu-btn" onClick={() => setSidebarOpen(p=>!p)}>
            {sidebarOpen ? <X size={20}/> : <Menu size={20}/>}
          </button>
          <Link to={`/courses/${courseId}`} className="lv-course-title">{course.title}</Link>
        </div>
        <div className="lv-header-center">
          <div className="lv-progress-wrap">
            <div className="lv-progress-bar" style={{width:`${progress}%`}}/>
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
              <span className="text-sm text-muted">{allLessons.length} lessons</span>
            </div>
            <div className="lv-curriculum">
              {course.curriculum.map((sec, si) => (
                <div key={si} className="lv-section">
                  <button className="lv-section-btn" onClick={() => toggleSection(si)}>
                    <span className="lv-section-title">{sec.section}</span>
                    {expandedSections.includes(si) ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
                  </button>
                  {expandedSections.includes(si) && (
                    <div className="lv-lessons">
                      {sec.lessons.map(lesson => {
                        const isActive = lesson.id === currentLesson.id;
                        const isDone = completed.has(lesson.id);
                        return (
                          <Link key={lesson.id} to={`/learn/${courseId}/${lesson.id}`}
                            className={`lv-lesson${isActive?' lv-lesson--active':''}${isDone?' lv-lesson--done':''}`}>
                            <div className="lv-lesson-icon">
                              {isDone ? <CheckCircle size={16} color="var(--clr-success)"/> :
                               lesson.type==='quiz' ? <BookOpen size={15}/> :
                               <PlayCircle size={15} color={isActive?'var(--clr-primary)':'var(--clr-muted)'}/>}
                            </div>
                            <div className="lv-lesson-info">
                              <span className="lv-lesson-name">{lesson.title}</span>
                              <span className="lv-lesson-dur">{lesson.duration}</span>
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

        {/* Video Main */}
        <main className="lv-main">
          <div className="lv-video-wrap">
            {currentLesson.type === 'quiz' ? (
              <div className="lv-quiz-placeholder">
                <BookOpen size={64} color="var(--clr-primary)"/>
                <h2>Section Quiz</h2>
                <p>Test your knowledge of this section</p>
                <Link to={`/quiz/${courseId}`} className="btn btn-primary btn-lg">Start Quiz</Link>
              </div>
            ) : (
              <div className="lv-video-player">
                <img
                  src={course.thumbnail}
                  alt={currentLesson.title}
                  style={{width:'100%',height:'100%',objectFit:'cover'}}
                />
                <div className="lv-video-overlay">
                  <PlayCircle size={80} color="white" opacity={0.9}/>
                  <p style={{color:'rgba(255,255,255,0.9)',marginTop:'var(--space-3)',fontSize:'var(--text-lg)'}}>{currentLesson.title}</p>
                  <p style={{color:'rgba(255,255,255,0.6)',fontSize:'var(--text-sm)'}}>{currentLesson.duration}</p>
                </div>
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
              <ChevronLeft size={16}/> Previous
            </button>
            <div className="lv-lesson-title-bar">
              <h2 className="lv-current-title">{currentLesson.title}</h2>
              <span className="text-sm text-muted">Lesson {currentIdx+1} of {allLessons.length}</span>
            </div>
            <button className="btn btn-primary btn-sm" onClick={markDone}>
              {nextLesson ? (<>Mark Done & Next <ChevronRight size={16}/></>) : (<><Award size={16}/> Complete Course</>)}
            </button>
          </div>

          {/* Lesson Notes */}
          <div className="lv-notes">
            <div className="lv-notes-tabs">
              {['Overview','Notes','Resources','Discussions'].map(t => (
                <button key={t} className="lv-notes-tab">{t}</button>
              ))}
            </div>
            <div className="lv-notes-body">
              <h3>{currentLesson.title}</h3>
              <p style={{color:'var(--clr-text-secondary)',lineHeight:1.8,marginTop:'var(--space-4)'}}>
                In this lesson, you'll learn the core concepts covered in "{currentLesson.title}". Follow along with the video and make sure to complete any exercises shown. Take notes in the Notes section and ask questions in Discussions if anything is unclear.
              </p>
              <div className="lv-resources" style={{marginTop:'var(--space-6)'}}>
                <h4 style={{marginBottom:'var(--space-3)'}}>Resources</h4>
                {['Lesson Slides (PDF)','Source Code (GitHub)','Cheat Sheet'].map(r => (
                  <div key={r} className="lv-resource-item">
                    <BookOpen size={14} color="var(--clr-primary)"/>
                    <a href="#resource" className="text-primary">{r}</a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
