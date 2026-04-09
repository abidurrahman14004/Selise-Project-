import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Upload, Plus, Trash2, ChevronDown, Save, Eye, AlertCircle, Check } from 'lucide-react';
import { GoogleSymbol } from '../lib/googleIcons';
import Footer from '../components/layout/Footer';
import './CourseBuilder.css';

const STEPS = ['Basic Info', 'Curriculum', 'Pricing', 'Publish'];
const DRAFT_KEY = 'lms_course_builder_draft';

function createLesson(type = 'video') {
  return {
    title: 'New Lesson',
    type,
    duration: '',
    videoURL: '',
    videoMeta: null,
    mediaURL: '',
    mediaMeta: null,
    markdown: '',
  };
}

function buildInitialState() {
  try {
    const saved = localStorage.getItem(DRAFT_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        title: '',
        subtitle: '',
        category: '',
        level: 'Beginner',
        language: 'English',
        description: '',
        whatYouLearn: [''],
        requirements: [''],
        price: '',
        originalPrice: '',
        sections: [{ title: 'Introduction', lessons: [createLesson()] }],
        thumbnailName: '',
        thumbnailURL: '',
        thumbnailMeta: null,
        promoVideo: '',
        ...parsed,
      };
    }
  } catch (error) {
    console.error('Failed to restore draft', error);
  }

  return {
    title: '',
    subtitle: '',
    category: '',
    level: 'Beginner',
    language: 'English',
    description: '',
    whatYouLearn: [''],
    requirements: [''],
    price: '',
    originalPrice: '',
    sections: [{ title: 'Introduction', lessons: [createLesson('video')] }],
    thumbnailName: '',
    thumbnailURL: '',
    thumbnailMeta: null,
    promoVideo: '',
  };
}

export default function CourseBuilder() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState(buildInitialState);

  useEffect(() => {
    if (!id) return;

    const fetchCourse = async () => {
      try {
        const response = await fetch(`/api/instructor/courses/${id}`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('lms_token')}`,
          },
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Failed to load course');
        }

        setForm({
          title: data.data.title || '',
          subtitle: data.data.subtitle || '',
          category: data.data.category || '',
          level: data.data.level || 'Beginner',
          language: data.data.language || 'English',
          description: data.data.description || '',
          whatYouLearn: data.data.whatYouLearn?.length ? data.data.whatYouLearn : [''],
          requirements: data.data.requirements?.length ? data.data.requirements : [''],
          price: data.data.price || '',
          originalPrice: data.data.originalPrice || '',
          sections: data.data.sections?.length ? data.data.sections.map(section => ({
            title: section.title,
            lessons: (section.lessons || []).map(lesson => ({
              title: lesson.title || 'Lesson',
              type: lesson.type || 'video',
              duration: lesson.duration || '',
              videoURL: lesson.videoURL || '',
              videoMeta: lesson.videoMeta || null,
              mediaURL: lesson.mediaURL || '',
              mediaMeta: lesson.mediaMeta || null,
              markdown: lesson.markdownContent || '',
            })),
          })) : [{ title: 'Introduction', lessons: [createLesson('video')] }],
          thumbnailName: data.data.thumbnailMeta?.originalName || '',
          thumbnailURL: data.data.thumbnailURL || '',
          thumbnailMeta: data.data.thumbnailMeta || null,
          promoVideo: data.data.promoVideoURL || '',
        });
      } catch (loadError) {
        setError(loadError.message);
      }
    };

    fetchCourse();
  }, [id]);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const updateList = (field, idx, val) => setForm(prev => ({ ...prev, [field]: prev[field].map((item, i) => (i === idx ? val : item)) }));
  const addItem = field => setForm(prev => ({ ...prev, [field]: [...prev[field], ''] }));
  const removeItem = (field, idx) => setForm(prev => ({ ...prev, [field]: prev[field].filter((_, i) => i !== idx) }));

  const addSection = () => setForm(prev => ({ ...prev, sections: [...prev.sections, { title: 'New Section', lessons: [createLesson('video')] }] }));
  const removeSection = si => setForm(prev => ({ ...prev, sections: prev.sections.filter((_, i) => i !== si) }));
  const updateSection = (si, key, val) => setForm(prev => ({
    ...prev,
    sections: prev.sections.map((section, i) => (i === si ? { ...section, [key]: val } : section)),
  }));
  const addLesson = (si, type = 'video') => setForm(prev => ({
    ...prev,
    sections: prev.sections.map((section, i) => (
      i === si ? { ...section, lessons: [...section.lessons, createLesson(type)] } : section
    )),
  }));
  const removeLesson = (si, li) => setForm(prev => ({
    ...prev,
    sections: prev.sections.map((section, i) => (
      i === si ? { ...section, lessons: section.lessons.filter((_, j) => j !== li) } : section
    )),
  }));
  const updateLesson = (si, li, key, val) => setForm(prev => ({
    ...prev,
    sections: prev.sections.map((section, i) => (
      i === si
        ? { ...section, lessons: section.lessons.map((lesson, j) => (j === li ? { ...lesson, [key]: val } : lesson)) }
        : section
    )),
  }));

  const saveDraft = () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const uploadAsset = async (endpoint, file, extraFields = {}) => {
    const token = localStorage.getItem('lms_token');
    const body = new FormData();
    body.append('file', file);
    Object.entries(extraFields).forEach(([key, value]) => {
      if (value) body.append(key, value);
    });

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body,
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Upload failed');
    }

    return data.data;
  };

  const handleThumbnailUpload = async file => {
    if (!file) return;
    setError('');
    setUploadingKey('thumbnail');

    try {
      const uploaded = await uploadAsset('/api/uploads/thumbnail', file);
      setForm(prev => ({
        ...prev,
        thumbnailName: file.name,
        thumbnailURL: uploaded.url,
        thumbnailMeta: uploaded.meta,
      }));
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploadingKey('');
    }
  };

  const handleLessonUpload = async (si, li, kind, file) => {
    if (!file) return;
    setError('');
    const key = `${kind}-${si}-${li}`;
    setUploadingKey(key);

    try {
      const endpoint = kind === 'video' ? '/api/uploads/video' : '/api/uploads/note';
      const uploaded = await uploadAsset(endpoint, file);

      setForm(prev => ({
        ...prev,
        sections: prev.sections.map((section, sectionIndex) => (
          sectionIndex === si
            ? {
                ...section,
                lessons: section.lessons.map((lesson, lessonIndex) => {
                  if (lessonIndex !== li) return lesson;
                  if (kind === 'video') {
                    return {
                      ...lesson,
                      videoURL: uploaded.url,
                      videoMeta: uploaded.meta,
                    };
                  }
                  return {
                    ...lesson,
                    mediaURL: uploaded.url,
                    mediaMeta: uploaded.meta,
                  };
                }),
              }
            : section
        )),
      }));
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploadingKey('');
    }
  };

  const buildPayload = () => ({
    title: form.title,
    subtitle: form.subtitle,
    category: form.category,
    level: form.level,
    language: form.language,
    description: form.description,
    whatYouLearn: form.whatYouLearn.filter(Boolean),
    requirements: form.requirements.filter(Boolean),
    price: Number(form.price || 0),
    originalPrice: Number(form.originalPrice || 0),
    thumbnailURL: form.thumbnailURL,
    thumbnailMeta: form.thumbnailMeta,
    promoVideoURL: form.promoVideo,
    isPublished: true,
    sections: form.sections.map(section => ({
      title: section.title,
      lessons: section.lessons.map(lesson => ({
        title: lesson.title,
        type: lesson.type,
        duration: lesson.duration,
        videoURL: lesson.videoURL,
        videoMeta: lesson.videoMeta,
        mediaURL: lesson.mediaURL,
        mediaMeta: lesson.mediaMeta,
        markdown: lesson.markdown,
      })),
    })),
  });

  const handlePublish = async () => {
    setPublishing(true);
    setError('');

    try {
      const response = await fetch(id ? `/api/courses/${id}` : '/api/courses', {
        method: id ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('lms_token')}`,
        },
        body: JSON.stringify(buildPayload()),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.errors?.[0] || data.message || 'Failed to publish course');
      }

      localStorage.removeItem(DRAFT_KEY);
      navigate('/instructor');
    } catch (publishError) {
      setError(publishError.message);
    } finally {
      setPublishing(false);
    }
  };

  const hasLessonVideo = form.sections.some(section => section.lessons.some(lesson => Boolean(lesson.videoURL)));
  const hasLessonNotes = form.sections.some(section => section.lessons.some(lesson => Boolean(lesson.mediaURL || lesson.markdown)));

  return (
    <div className="page-content cb-page">
      <header className="cb-header">
        <div className="container cb-header-inner">
          <div>
            <h1>Create New Course</h1>
            <p className="text-muted text-sm">Build a Docker-backed course with required videos and class notes for every publishable lesson.</p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/instructor')}>Cancel</button>
            <button className="btn btn-outline btn-sm" onClick={saveDraft}>
              {saved ? <><Check size={14} /> Saved!</> : <><Save size={14} /> Save Draft</>}
            </button>
          </div>
        </div>
      </header>

      <div className="cb-steps-bar">
        <div className="container cb-steps">
          {STEPS.map((label, index) => (
            <button
              key={label}
              className={`cb-step${index === step ? ' cb-step--active' : ''}${index < step ? ' cb-step--done' : ''}`}
              onClick={() => setStep(index)}
            >
              <div className="cb-step-num">{index < step ? <Check size={14} /> : index + 1}</div>
              <span>{label}</span>
            </button>
          ))}
          <div className="cb-steps-line" />
        </div>
      </div>

      <div className="container cb-body">
        <div className="cb-main">
          {error && (
            <div className="cb-info-box" style={{ marginBottom: 'var(--space-5)', borderColor: 'rgba(239,68,68,0.24)' }}>
              <AlertCircle size={16} color="var(--clr-danger)" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {step === 0 && (
            <div className="cb-section-card">
              <h2>Course Information</h2>
              <div className="cb-form-grid">
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Course Title *</label>
                  <input name="title" className="form-control" placeholder="e.g. Complete React Developer Bootcamp 2026" value={form.title} onChange={handleChange} />
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Course Subtitle</label>
                  <input name="subtitle" className="form-control" placeholder="Brief marketing summary for listing pages" value={form.subtitle} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select name="category" className="form-control" value={form.category} onChange={handleChange}>
                    <option value="">Select category</option>
                    {['Web Development', 'Data Science', 'Design', 'Cloud Computing', 'Marketing', 'Mobile Dev'].map(option => <option key={option}>{option}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Level</label>
                  <select name="level" className="form-control" value={form.level} onChange={handleChange}>
                    {['Beginner', 'Intermediate', 'Advanced', 'All Levels'].map(option => <option key={option}>{option}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Language</label>
                  <select name="language" className="form-control" value={form.language} onChange={handleChange}>
                    {['English', 'Spanish', 'French', 'German', 'Arabic', 'Hindi', 'Bengali'].map(option => <option key={option}>{option}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Course Description *</label>
                  <textarea name="description" className="form-control" rows={5} value={form.description} onChange={handleChange} style={{ resize: 'vertical' }} />
                </div>
              </div>

              <div className="cb-list-section">
                <div className="cb-list-header">
                  <h3>What students will learn</h3>
                  <button className="btn btn-outline btn-sm" onClick={() => addItem('whatYouLearn')}><Plus size={14} /> Add</button>
                </div>
                {form.whatYouLearn.map((item, index) => (
                  <div key={index} className="cb-list-item">
                    <input className="form-control" placeholder={`Learning outcome ${index + 1}`} value={item} onChange={e => updateList('whatYouLearn', index, e.target.value)} />
                    {form.whatYouLearn.length > 1 && <button className="btn btn-ghost btn-sm" onClick={() => removeItem('whatYouLearn', index)}><Trash2 size={14} /></button>}
                  </div>
                ))}
              </div>

              <div className="cb-list-section">
                <div className="cb-list-header">
                  <h3>Requirements / Prerequisites</h3>
                  <button className="btn btn-outline btn-sm" onClick={() => addItem('requirements')}><Plus size={14} /> Add</button>
                </div>
                {form.requirements.map((item, index) => (
                  <div key={index} className="cb-list-item">
                    <input className="form-control" placeholder={`Requirement ${index + 1}`} value={item} onChange={e => updateList('requirements', index, e.target.value)} />
                    {form.requirements.length > 1 && <button className="btn btn-ghost btn-sm" onClick={() => removeItem('requirements', index)}><Trash2 size={14} /></button>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="cb-section-card">
              <div className="cb-curriculum-header">
                <h2>Course Curriculum</h2>
                <button className="btn btn-outline btn-sm" onClick={addSection}><Plus size={14} /> Add Section</button>
              </div>

              <div className="cb-info-box" style={{ marginBottom: 'var(--space-5)' }}>
                <AlertCircle size={16} color="var(--clr-primary)" />
                <p className="text-sm">Published courses must include at least one uploaded video and class notes. Video lessons need both assets before they can go live.</p>
              </div>

              <div className="cb-curriculum">
                {form.sections.map((section, si) => (
                  <div key={si} className="cb-sec-block">
                    <div className="cb-sec-header">
                      <ChevronDown size={18} color="var(--clr-muted)" />
                      <input className="form-control cb-sec-title-input" value={section.title} onChange={e => updateSection(si, 'title', e.target.value)} placeholder="Section title" />
                      <div style={{ display: 'flex', gap: 'var(--space-2)', marginLeft: 'auto' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => addLesson(si)}><Plus size={13} /> Lesson</button>
                        {form.sections.length > 1 && <button className="btn btn-ghost btn-sm" onClick={() => removeSection(si)}><Trash2 size={14} /></button>}
                      </div>
                    </div>

                    <div className="cb-lessons">
                      {section.lessons.map((lesson, li) => {
                        const videoUploading = uploadingKey === `video-${si}-${li}`;
                        const noteUploading = uploadingKey === `note-${si}-${li}`;
                        const showNotes = lesson.type !== 'quiz';

                        return (
                          <div key={li} className="cb-lesson-card" style={{ border: '1px solid var(--clr-border)', borderRadius: 'var(--radius)', padding: 'var(--space-4)', marginBottom: 'var(--space-3)' }}>
                            <div className="cb-lesson-row" style={{ marginBottom: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                              <div className="cb-lesson-type-icon">
                                <GoogleSymbol symbol={lesson.type === 'quiz' ? 'quiz' : lesson.type === 'pdf' ? 'description' : 'play_circle'} size={20} />
                              </div>
                              <input className="form-control" value={lesson.title} onChange={e => updateLesson(si, li, 'title', e.target.value)} placeholder="Lesson title" style={{ flex: 1 }} />
                              <select className="form-control" value={lesson.type} onChange={e => updateLesson(si, li, 'type', e.target.value)} style={{ width: 110 }}>
                                <option value="video">Video</option>
                                <option value="pdf">PDF</option>
                                <option value="quiz">Quiz</option>
                                <option value="article">Article</option>
                              </select>
                              <input className="form-control" value={lesson.duration} onChange={e => updateLesson(si, li, 'duration', e.target.value)} placeholder="0:00" style={{ width: 72 }} />
                              <button className="btn btn-ghost btn-sm" onClick={() => removeLesson(si, li)}><Trash2 size={14} /></button>
                            </div>

                            <div style={{ background: 'var(--clr-surface)', padding: 'var(--space-4)', borderRadius: 'var(--radius)' }}>
                              {lesson.type === 'video' && (
                                <div style={{ marginBottom: 'var(--space-3)' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', marginBottom: 'var(--space-2)' }}>
                                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                                      <Upload size={14} /> {videoUploading ? 'Uploading...' : 'Upload Video'}
                                      <input
                                        type="file"
                                        style={{ display: 'none' }}
                                        accept="video/*"
                                        onChange={e => handleLessonUpload(si, li, 'video', e.target.files?.[0])}
                                      />
                                    </label>
                                    {lesson.videoMeta?.originalName && <span className="text-sm" style={{ color: 'var(--clr-success)' }}><Check size={14} /> {lesson.videoMeta.originalName}</span>}
                                  </div>
                                  <input className="form-control" placeholder="or paste a hosted video URL" value={lesson.videoURL} onChange={e => updateLesson(si, li, 'videoURL', e.target.value)} />
                                </div>
                              )}

                              {showNotes && (
                                <>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', marginBottom: 'var(--space-3)' }}>
                                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                                      <Upload size={14} /> {noteUploading ? 'Uploading...' : 'Upload Class Notes'}
                                      <input
                                        type="file"
                                        style={{ display: 'none' }}
                                        accept=".pdf,.doc,.docx,.md,.txt"
                                        onChange={e => handleLessonUpload(si, li, 'note', e.target.files?.[0])}
                                      />
                                    </label>
                                    {lesson.mediaMeta?.originalName && <span className="text-sm" style={{ color: 'var(--clr-success)' }}><Check size={14} /> {lesson.mediaMeta.originalName}</span>}
                                  </div>

                                  <div style={{ borderTop: '1px solid var(--clr-border)', paddingTop: 'var(--space-3)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                                      <span className="text-sm font-semibold">Class Notes (Markdown)</span>
                                      <button
                                        className="btn btn-primary btn-sm"
                                        onClick={() => updateLesson(si, li, 'markdown', `## ${lesson.title || 'Lesson Notes'}\n\n- Summary point 1\n- Summary point 2\n\nAdd the final notes your students should keep after watching.`)}
                                      >
                                        <GoogleSymbol symbol="auto_awesome" size={14} style={{ marginRight: 6 }} />
                                        Generate Template
                                      </button>
                                    </div>
                                    <textarea className="form-control" rows={4} placeholder="Write the lesson summary, links, code snippets, or PDF highlights..." value={lesson.markdown} onChange={e => updateLesson(si, li, 'markdown', e.target.value)} />
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {section.lessons.length === 0 && <p className="cb-empty-lessons">No lessons yet. Click "+ Lesson" to add.</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="cb-section-card">
              <h2>Pricing & Thumbnail</h2>
              <div className="cb-form-grid">
                <div className="form-group">
                  <label className="form-label">Course Price</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--clr-muted)' }}>৳</span>
                    <input name="price" type="number" className="form-control" style={{ paddingLeft: '1.75rem' }} value={form.price} onChange={handleChange} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Original Price</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--clr-muted)' }}>৳</span>
                    <input name="originalPrice" type="number" className="form-control" style={{ paddingLeft: '1.75rem' }} value={form.originalPrice} onChange={handleChange} />
                  </div>
                </div>
              </div>

              <div className="cb-upload-zone">
                <Upload size={32} color="var(--clr-primary)" />
                <h4>Upload Course Thumbnail</h4>
                <p className="text-sm text-muted">This will be stored through the LMS upload API and persisted by Docker volume storage.</p>
                <input type="file" accept="image/*" className="cb-file-input" id="thumb-upload" onChange={e => handleThumbnailUpload(e.target.files?.[0])} />
                <label htmlFor="thumb-upload" className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                  {uploadingKey === 'thumbnail' ? 'Uploading...' : 'Choose File'}
                </label>
                {form.thumbnailName && (
                  <p className="text-sm" style={{ color: 'var(--clr-success)' }}>
                    <GoogleSymbol symbol="check_circle" size={16} style={{ marginRight: 6 }} />
                    {form.thumbnailName}
                  </p>
                )}
              </div>

              <div className="form-group" style={{ marginTop: 'var(--space-6)' }}>
                <label className="form-label">Promo Video URL (optional)</label>
                <input name="promoVideo" className="form-control" placeholder="https://youtube.com/..." value={form.promoVideo} onChange={handleChange} />
              </div>

              <div className="cb-info-box">
                <AlertCircle size={16} color="var(--clr-primary)" />
                <p className="text-sm">Checkout is now powered by SSLCommerz, so the course price flows directly into the payment API instead of instant enrollment.</p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="cb-section-card cb-publish-section">
              <div className="cb-publish-icon"><Eye size={48} /></div>
              <h2>Ready to Publish?</h2>
              <p className="text-muted" style={{ maxWidth: 480, textAlign: 'center' }}>This validation checks the same backend rules the API enforces before allowing the course to go live.</p>

              <div className="cb-checklist">
                {[
                  { label: 'Course title added', done: Boolean(form.title) },
                  { label: 'Course description added', done: Boolean(form.description) },
                  { label: 'Category selected', done: Boolean(form.category) },
                  { label: 'At least 1 curriculum section', done: form.sections.length > 0 },
                  { label: 'Thumbnail uploaded', done: Boolean(form.thumbnailURL) },
                  { label: 'At least 1 lesson video uploaded', done: hasLessonVideo },
                  { label: 'At least 1 class note added', done: hasLessonNotes },
                ].map(item => (
                  <div key={item.label} className={`cb-checklist-item${item.done ? ' done' : ''}`}>
                    <div className="cb-check-icon"><Check size={14} /></div>
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                <button className="btn btn-outline btn-lg" onClick={() => setStep(0)}>
                  <GoogleSymbol symbol="arrow_back" size={16} style={{ marginRight: 6 }} />
                  Edit Course
                </button>
                <button className="btn btn-primary btn-lg" onClick={handlePublish} disabled={publishing}>
                  {publishing ? 'Publishing...' : 'Submit for Review'}
                </button>
              </div>
            </div>
          )}

          <div className="cb-nav-btns">
            {step > 0 && (
              <button className="btn btn-outline" onClick={() => setStep(value => value - 1)}>
                <GoogleSymbol symbol="arrow_back" size={16} style={{ marginRight: 6 }} />
                Previous
              </button>
            )}
            <div style={{ flex: 1 }} />
            {step < STEPS.length - 1 && (
              <button className="btn btn-primary" onClick={() => setStep(value => value + 1)}>
                Next Step
                <GoogleSymbol symbol="arrow_forward" size={16} style={{ marginLeft: 6 }} />
              </button>
            )}
          </div>
        </div>

        <aside className="cb-tips">
          <div className="cb-tips-card">
            <h4>
              <GoogleSymbol symbol="lightbulb" size={18} style={{ marginRight: 8 }} />
              Tips for {STEPS[step]}
            </h4>
            <ul className="cb-tips-list">
              {step === 0 && ['Use searchable keywords in your title', 'Write a detailed description', 'List concrete learning outcomes'].map(tip => <li key={tip}>{tip}</li>)}
              {step === 1 && ['Upload the lesson video first', 'Add downloadable notes or markdown notes', 'Use quizzes for checkpoints, not for every lesson'].map(tip => <li key={tip}>{tip}</li>)}
              {step === 2 && ['Keep pricing in BDT for SSLCommerz', 'Use a clean thumbnail with readable contrast', 'Add a promo video only if it matches the course content'].map(tip => <li key={tip}>{tip}</li>)}
              {step === 3 && ['A published course must include videos and notes', 'Drafts stay in local storage until published', 'You can edit the course again from the instructor dashboard'].map(tip => <li key={tip}>{tip}</li>)}
            </ul>
          </div>
        </aside>
      </div>
      <Footer />
    </div>
  );
}
