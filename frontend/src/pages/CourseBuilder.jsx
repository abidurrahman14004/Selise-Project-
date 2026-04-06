import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Plus, Trash2, ChevronDown, ChevronUp, Save, Eye, AlertCircle, Check } from 'lucide-react';
import Footer from '../components/layout/Footer';
import './CourseBuilder.css';

const STEPS = ['Basic Info', 'Curriculum', 'Pricing', 'Publish'];

export default function CourseBuilder() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    title: '', subtitle: '', category: '', level: 'Beginner', language: 'English',
    description: '', whatYouLearn: [''], requirements: [''],
    price: '', originalPrice: '', promo: false,
    sections: [{ title: 'Introduction', lessons: [{ title: 'Welcome', type: 'video', duration: '' }] }],
    thumbnail: null, promoVideo: '',
    published: false,
  });

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));
  const updateList = (field, idx, val) => setForm(p => ({ ...p, [field]: p[field].map((v,i) => i===idx ? val : v) }));
  const addItem = field => setForm(p => ({ ...p, [field]: [...p[field], ''] }));
  const removeItem = (field, idx) => setForm(p => ({ ...p, [field]: p[field].filter((_,i) => i!==idx) }));

  const addSection = () => setForm(p => ({ ...p, sections: [...p.sections, { title: 'New Section', lessons: [] }] }));
  const addLesson = (si) => setForm(p => ({ ...p, sections: p.sections.map((s,i) => i===si ? { ...s, lessons: [...s.lessons, { title: 'New Lesson', type:'video', duration:'' }] } : s) }));
  const removeSection = (si) => setForm(p => ({ ...p, sections: p.sections.filter((_,i)=>i!==si) }));
  const removeLesson = (si,li) => setForm(p => ({ ...p, sections: p.sections.map((s,i)=>i===si?{...s,lessons:s.lessons.filter((_,j)=>j!==li)}:s) }));
  const updateSection = (si,key,val) => setForm(p=>({...p,sections:p.sections.map((s,i)=>i===si?{...s,[key]:val}:s)}));
  const updateLesson = (si,li,key,val) => setForm(p=>({...p,sections:p.sections.map((s,i)=>i===si?{...s,lessons:s.lessons.map((l,j)=>j===li?{...l,[key]:val}:l)}:s)}));

  const handleSave = async () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handlePublish = () => navigate('/instructor');

  return (
    <div className="page-content cb-page">
      {/* Header */}
      <header className="cb-header">
        <div className="container cb-header-inner">
          <div>
            <h1>Create New Course</h1>
            <p className="text-muted text-sm">Fill in the details below to create and publish your course.</p>
          </div>
          <div style={{display:'flex',gap:'var(--space-3)'}}>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/instructor')}>Cancel</button>
            <button className="btn btn-outline btn-sm" onClick={handleSave}>
              {saved ? <><Check size={14}/> Saved!</> : <><Save size={14}/> Save Draft</>}
            </button>
          </div>
        </div>
      </header>

      {/* Step Progress */}
      <div className="cb-steps-bar">
        <div className="container cb-steps">
          {STEPS.map((s,i) => (
            <button key={s} className={`cb-step${i===step?' cb-step--active':''}${i<step?' cb-step--done':''}`} onClick={()=>setStep(i)}>
              <div className="cb-step-num">{i<step?<Check size={14}/>:i+1}</div>
              <span>{s}</span>
            </button>
          ))}
          <div className="cb-steps-line"/>
        </div>
      </div>

      <div className="container cb-body">
        <div className="cb-main">

          {/* Step 0: Basic Info */}
          {step === 0 && (
            <div className="cb-section-card">
              <h2>Course Information</h2>
              <div className="cb-form-grid">
                <div className="form-group" style={{gridColumn:'1/-1'}}>
                  <label className="form-label">Course Title *</label>
                  <input name="title" className="form-control" placeholder="e.g. Complete React Developer Bootcamp 2025" value={form.title} onChange={handleChange}/>
                  <p className="form-error">Use keywords students would search for.</p>
                </div>
                <div className="form-group" style={{gridColumn:'1/-1'}}>
                  <label className="form-label">Course Subtitle *</label>
                  <input name="subtitle" className="form-control" placeholder="Brief description of the course (appears in search)" value={form.subtitle} onChange={handleChange}/>
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select name="category" className="form-control" value={form.category} onChange={handleChange}>
                    <option value="">Select category</option>
                    {['Web Development','Data Science','Design','Cloud Computing','Marketing','Mobile Dev'].map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Level</label>
                  <select name="level" className="form-control" value={form.level} onChange={handleChange}>
                    {['Beginner','Intermediate','Advanced','All Levels'].map(l=><option key={l}>{l}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Language</label>
                  <select name="language" className="form-control" value={form.language} onChange={handleChange}>
                    {['English','Spanish','French','German','Arabic','Hindi','Bengali'].map(l=><option key={l}>{l}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{gridColumn:'1/-1'}}>
                  <label className="form-label">Course Description *</label>
                  <textarea name="description" className="form-control" rows={5} placeholder="Describe what students will learn, who the course is for, and why they should enroll." value={form.description} onChange={handleChange} style={{resize:'vertical'}}/>
                </div>
              </div>

              <div className="cb-list-section">
                <div className="cb-list-header">
                  <h3>What students will learn</h3>
                  <button className="btn btn-outline btn-sm" onClick={()=>addItem('whatYouLearn')}><Plus size={14}/> Add</button>
                </div>
                {form.whatYouLearn.map((item,i) => (
                  <div key={i} className="cb-list-item">
                    <input className="form-control" placeholder={`Learning outcome ${i+1}`} value={item} onChange={e=>updateList('whatYouLearn',i,e.target.value)}/>
                    {form.whatYouLearn.length > 1 && <button className="btn btn-ghost btn-sm" onClick={()=>removeItem('whatYouLearn',i)}><Trash2 size={14}/></button>}
                  </div>
                ))}
              </div>

              <div className="cb-list-section">
                <div className="cb-list-header">
                  <h3>Requirements / Prerequisites</h3>
                  <button className="btn btn-outline btn-sm" onClick={()=>addItem('requirements')}><Plus size={14}/> Add</button>
                </div>
                {form.requirements.map((req,i) => (
                  <div key={i} className="cb-list-item">
                    <input className="form-control" placeholder={`Requirement ${i+1}`} value={req} onChange={e=>updateList('requirements',i,e.target.value)}/>
                    {form.requirements.length > 1 && <button className="btn btn-ghost btn-sm" onClick={()=>removeItem('requirements',i)}><Trash2 size={14}/></button>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 1: Curriculum */}
          {step === 1 && (
            <div className="cb-section-card">
              <div className="cb-curriculum-header">
                <h2>Course Curriculum</h2>
                <button className="btn btn-outline btn-sm" onClick={addSection}><Plus size={14}/> Add Section</button>
              </div>
              <div className="cb-curriculum">
                {form.sections.map((sec,si) => (
                  <div key={si} className="cb-sec-block">
                    <div className="cb-sec-header">
                      <ChevronDown size={18} color="var(--clr-muted)"/>
                      <input className="form-control cb-sec-title-input" value={sec.title} onChange={e=>updateSection(si,'title',e.target.value)} placeholder="Section title"/>
                      <div style={{display:'flex',gap:'var(--space-2)',marginLeft:'auto'}}>
                        <button className="btn btn-outline btn-sm" onClick={()=>addLesson(si)}><Plus size={13}/> Lesson</button>
                        {form.sections.length > 1 && <button className="btn btn-ghost btn-sm" onClick={()=>removeSection(si)}><Trash2 size={14}/></button>}
                      </div>
                    </div>
                    <div className="cb-lessons">
                      {sec.lessons.map((lesson,li) => (
                        <div key={li} className="cb-lesson-row">
                          <div className="cb-lesson-type-icon">{lesson.type==='quiz'?'📝':'▶'}</div>
                          <input className="form-control" value={lesson.title} onChange={e=>updateLesson(si,li,'title',e.target.value)} placeholder="Lesson title" style={{flex:1}}/>
                          <select className="form-control" value={lesson.type} onChange={e=>updateLesson(si,li,'type',e.target.value)} style={{width:100}}>
                            <option value="video">Video</option>
                            <option value="quiz">Quiz</option>
                            <option value="article">Article</option>
                          </select>
                          <input className="form-control" value={lesson.duration} onChange={e=>updateLesson(si,li,'duration',e.target.value)} placeholder="0:00" style={{width:72}}/>
                          <label className="cb-preview-toggle">
                            <input type="checkbox" onChange={()=>{}}/>
                            <span>Preview</span>
                          </label>
                          <button className="btn btn-ghost btn-sm" onClick={()=>removeLesson(si,li)}><Trash2 size={14}/></button>
                        </div>
                      ))}
                      {sec.lessons.length === 0 && <p className="cb-empty-lessons">No lessons yet. Click "+ Lesson" to add.</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Pricing */}
          {step === 2 && (
            <div className="cb-section-card">
              <h2>Pricing & Thumbnail</h2>
              <div className="cb-form-grid">
                <div className="form-group">
                  <label className="form-label">Course Price (USD)</label>
                  <div style={{position:'relative'}}>
                    <span style={{position:'absolute',left:14,top:'50%',transform:'translateY(-50%)',color:'var(--clr-muted)'}}>$</span>
                    <input name="price" type="number" className="form-control" style={{paddingLeft:'1.75rem'}} placeholder="89.99" value={form.price} onChange={handleChange}/>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Original Price (before discount)</label>
                  <div style={{position:'relative'}}>
                    <span style={{position:'absolute',left:14,top:'50%',transform:'translateY(-50%)',color:'var(--clr-muted)'}}>$</span>
                    <input name="originalPrice" type="number" className="form-control" style={{paddingLeft:'1.75rem'}} placeholder="199.99" value={form.originalPrice} onChange={handleChange}/>
                  </div>
                </div>
              </div>

              <div className="cb-upload-zone">
                <Upload size={32} color="var(--clr-primary)"/>
                <h4>Upload Course Thumbnail</h4>
                <p className="text-sm text-muted">Recommended: 1280×720px, JPG or PNG, max 2MB</p>
                <input type="file" accept="image/*" className="cb-file-input" id="thumb-upload" onChange={e=>setForm(p=>({...p,thumbnail:e.target.files[0]}))}/>
                <label htmlFor="thumb-upload" className="btn btn-outline btn-sm" style={{cursor:'pointer'}}>Choose File</label>
                {form.thumbnail && <p className="text-sm" style={{color:'var(--clr-success)'}}> ✓ {form.thumbnail.name}</p>}
              </div>

              <div className="form-group" style={{marginTop:'var(--space-6)'}}>
                <label className="form-label">Promo Video URL (optional)</label>
                <input name="promoVideo" className="form-control" placeholder="https://youtube.com/..." value={form.promoVideo} onChange={handleChange}/>
              </div>

              <div className="cb-info-box">
                <AlertCircle size={16} color="var(--clr-primary)"/>
                <p className="text-sm">EduProLMS takes a <strong>30%</strong> platform fee. You keep <strong>70%</strong> of each sale. Stripe payouts are processed monthly.</p>
              </div>
            </div>
          )}

          {/* Step 3: Publish */}
          {step === 3 && (
            <div className="cb-section-card cb-publish-section">
              <div className="cb-publish-icon"><Eye size={48}/></div>
              <h2>Ready to Publish?</h2>
              <p className="text-muted" style={{maxWidth:480,textAlign:'center'}}>Review your course details before submitting for review. Our team will review it within 1-2 business days.</p>

              <div className="cb-checklist">
                {[
                  { label:'Course title added', done: !!form.title },
                  { label:'Course description added', done: !!form.description },
                  { label:'Category selected', done: !!form.category },
                  { label:'At least 1 curriculum section', done: form.sections.length > 0 },
                  { label:'Price set', done: !!form.price },
                  { label:'Thumbnail uploaded', done: !!form.thumbnail },
                ].map(item => (
                  <div key={item.label} className={`cb-checklist-item${item.done?' done':''}`}>
                    <div className="cb-check-icon"><Check size={14}/></div>
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>

              <div style={{display:'flex',gap:'var(--space-4)',flexWrap:'wrap',justifyContent:'center',marginTop:'var(--space-6)'}}>
                <button className="btn btn-outline btn-lg" onClick={() => setStep(0)}> ← Edit Course</button>
                <button className="btn btn-primary btn-lg" onClick={handlePublish}> 🚀 Submit for Review</button>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="cb-nav-btns">
            {step > 0 && <button className="btn btn-outline" onClick={()=>setStep(s=>s-1)}>← Previous</button>}
            <div style={{flex:1}}/>
            {step < STEPS.length-1 && <button className="btn btn-primary" onClick={()=>setStep(s=>s+1)}>Next Step →</button>}
          </div>
        </div>

        {/* Sidebar Tips */}
        <aside className="cb-tips">
          <div className="cb-tips-card">
            <h4>💡 Tips for {STEPS[step]}</h4>
            <ul className="cb-tips-list">
              {step===0 && ['Use searchable keywords in your title','Write a detailed description (500+ words)','List concrete, measurable learning outcomes'].map(t=><li key={t}>{t}</li>)}
              {step===1 && ['Aim for 60-80 lessons for a comprehensive course','Include quizzes every 2-3 sections','Offer at least 1 free preview lesson'].map(t=><li key={t}>{t}</li>)}
              {step===2 && ['Price between $49-$199 for best conversion','Always set an original price for discount display','Upload a professional, eye-catching thumbnail'].map(t=><li key={t}>{t}</li>)}
              {step===3 && ['Complete all checklist items for faster approval','Review your course from a student perspective','You can still edit after submission'].map(t=><li key={t}>{t}</li>)}
            </ul>
          </div>
        </aside>
      </div>
      <Footer/>
    </div>
  );
}
