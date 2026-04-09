import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, CheckCircle, XCircle, Award, ArrowRight, RotateCw } from 'lucide-react';
import { QUIZ_QUESTIONS } from '../services/mockData';
import { GoogleSymbol } from '../lib/googleIcons';
import './QuizPage.css';

export default function QuizPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 min

  useEffect(() => {
    if (finished) return;
    if (timeLeft <= 0) { setFinished(true); return; }
    const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, finished]);

  const q = QUIZ_QUESTIONS[current];
  const totalQ = QUIZ_QUESTIONS.length;
  const score = answers.filter(a => a.correct).length;
  const pct = Math.round((score / totalQ) * 100);
  const passed = pct >= 70;

  const formatTime = t => `${Math.floor(t/60).toString().padStart(2,'0')}:${(t%60).toString().padStart(2,'0')}`;

  const handleSelect = (idx) => { if (selected !== null) return; setSelected(idx); };

  const handleNext = () => {
    const newAnswers = [...answers, { q: q.question, selected, correct: selected === q.correct }];
    setAnswers(newAnswers);
    setSelected(null);
    if (current + 1 >= totalQ) setFinished(true);
    else setCurrent(c => c + 1);
  };

  const handleRetry = () => {
    setCurrent(0); setSelected(null); setAnswers([]); setFinished(false); setTimeLeft(300);
  };

  if (finished) return (
    <div className="page-content quiz-result-page">
      <div className="quiz-result-card">
        <div className={`quiz-result-icon${passed?' quiz-result-icon--pass':''}`}>
          {passed ? <Award size={52}/> : <XCircle size={52}/>}
        </div>
        <h1>{passed ? 'Congratulations!' : 'Keep Practicing!'}</h1>
        <p className="quiz-result-sub">{passed ? 'You passed the quiz!' : 'You need 70% to pass. Try again!'}</p>
        <div className="quiz-score-ring">
          <svg viewBox="0 0 120 120" width="140" height="140">
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--clr-border)" strokeWidth="10"/>
            <circle cx="60" cy="60" r="52" fill="none"
              stroke={passed?'var(--clr-success)':'var(--clr-danger)'}
              strokeWidth="10"
              strokeDasharray={`${2*Math.PI*52*pct/100} ${2*Math.PI*52}`}
              strokeLinecap="round" transform="rotate(-90 60 60)"
              style={{transition:'stroke-dasharray 1s ease'}}
            />
            <text x="60" y="65" textAnchor="middle" fontSize="20" fontWeight="bold" fill={passed?'var(--clr-success)':'var(--clr-danger)'}>{pct}%</text>
          </svg>
        </div>
        <div className="quiz-result-stats">
          <div className="quiz-result-stat"><CheckCircle size={18} color="var(--clr-success)"/><span><strong>{score}</strong> Correct</span></div>
          <div className="quiz-result-stat"><XCircle size={18} color="var(--clr-danger)"/><span><strong>{totalQ-score}</strong> Wrong</span></div>
          <div className="quiz-result-stat"><Clock size={18} color="var(--clr-primary)"/><span><strong>{Math.floor((300-timeLeft)/60)}m</strong> Taken</span></div>
        </div>

        {/* Review answers */}
        <div className="quiz-review">
          <h3>Answer Review</h3>
          {answers.map((a,i) => (
            <div key={i} className={`quiz-review-item${a.correct?' correct':' wrong'}`}>
              <div className="quiz-review-icon">{a.correct ? <CheckCircle size={16}/> : <XCircle size={16}/>}</div>
              <div>
                <p className="quiz-review-q">Q{i+1}. {a.q}</p>
                <p className="quiz-review-ans">{a.correct ? 'Correct answer' : `Correct answer: ${QUIZ_QUESTIONS[i].options[QUIZ_QUESTIONS[i].correct]}`}</p>
                {!a.correct && <p className="quiz-review-exp text-sm">{QUIZ_QUESTIONS[i].explanation}</p>}
              </div>
            </div>
          ))}
        </div>

        <div className="quiz-result-actions">
          <button className="btn btn-outline btn-lg" onClick={handleRetry}><RotateCw size={16}/> Retry Quiz</button>
          {passed && <button className="btn btn-primary btn-lg" onClick={() => navigate(`/certificate/${courseId}`)}><Award size={16}/> Get Certificate</button>}
          <button className="btn btn-ghost btn-lg" onClick={() => navigate(-1)}><ArrowRight size={16}/> Back to Lesson</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="page-content quiz-page">
      <div className="quiz-container">
        {/* Header */}
        <div className="quiz-header">
          <div className="quiz-meta">
            <span className="badge badge-primary">Question {current+1} / {totalQ}</span>
            <span className={`quiz-timer${timeLeft<60?' quiz-timer--warn':''}`}>
              <Clock size={14}/> {formatTime(timeLeft)}
            </span>
          </div>
          <div className="quiz-progress-dots">
            {QUIZ_QUESTIONS.map((_,i) => (
              <div key={i} className={`quiz-dot${i<answers.length?(answers[i].correct?' quiz-dot--correct':' quiz-dot--wrong'):''}${i===current?' quiz-dot--active':''}`}/>
            ))}
          </div>
          <div className="progress-bar-wrap" style={{height:6}}>
            <div className="progress-bar-fill" style={{width:`${((current)/totalQ)*100}%`}}/>
          </div>
        </div>

        {/* Question */}
        <div className="quiz-body">
          <h2 className="quiz-question">{q.question}</h2>
          <div className="quiz-options">
            {q.options.map((opt, idx) => {
              let cls = 'quiz-option';
              if (selected !== null) {
                if (idx === q.correct) cls += ' quiz-option--correct';
                else if (idx === selected && selected !== q.correct) cls += ' quiz-option--wrong';
              } else if (selected === null) {
                cls += ' quiz-option--selectable';
              }
              return (
                <button key={idx} className={cls} onClick={() => handleSelect(idx)}>
                  <span className="quiz-option-letter">{['A','B','C','D'][idx]}</span>
                  <span className="quiz-option-text">{opt}</span>
                  {selected !== null && idx === q.correct && <CheckCircle size={18} className="quiz-option-icon"/>}
                  {selected !== null && idx === selected && selected !== q.correct && <XCircle size={18} className="quiz-option-icon"/>}
                </button>
              );
            })}
          </div>
          {selected !== null && (
            <div className={`quiz-feedback${selected===q.correct?' quiz-feedback--correct':' quiz-feedback--wrong'}`}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <GoogleSymbol symbol={selected===q.correct ? 'check_circle' : 'cancel'} size={18} />
                {selected===q.correct ? 'Correct!' : 'Incorrect!'}
              </strong>
              <p>{q.explanation}</p>
            </div>
          )}
        </div>

        <div className="quiz-footer">
          <button className="btn btn-primary btn-lg quiz-next-btn" onClick={handleNext} disabled={selected===null}>
            {current+1 < totalQ ? <>Next Question <ArrowRight size={16}/></> : <>Finish Quiz <Award size={16}/></>}
          </button>
        </div>
      </div>
    </div>
  );
}
