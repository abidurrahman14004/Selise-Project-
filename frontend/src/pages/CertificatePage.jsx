import React, { useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Download, Share2, Award } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { COURSES } from '../services/mockData';
import './CertificatePage.css';

export default function CertificatePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const certRef = useRef(null);
  const course = COURSES.find(c => c.id === parseInt(id)) || COURSES[0];
  const issueDate = new Date().toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });
  const certId = `CERT-${id}-${Date.now().toString(36).toUpperCase()}`;

  const handlePrint = () => window.print();
  const handleShare = () => navigator.clipboard?.writeText(window.location.href).then(() => alert('Link copied!'));

  return (
    <div className="page-content cert-page">
      <div className="cert-actions-bar">
        <Link to="/dashboard" className="btn btn-ghost btn-sm">← Back to Dashboard</Link>
        <div style={{display:'flex',gap:'var(--space-3)'}}>
          <button className="btn btn-outline" onClick={handleShare}><Share2 size={16}/> Share</button>
          <button className="btn btn-primary" onClick={handlePrint}><Download size={16}/> Download PDF</button>
        </div>
      </div>

      <div className="cert-wrap" ref={certRef}>
        <div className="cert-document">
          {/* Border Decoration */}
          <div className="cert-border"/>
          <div className="cert-border-inner"/>

          {/* Header */}
          <div className="cert-header">
            <div className="cert-logo-wrap">
              <Award size={40} color="var(--clr-warning)"/>
            </div>
            <p className="cert-org">EduProLMS</p>
            <h1 className="cert-heading">Certificate of Completion</h1>
          </div>

          <div className="cert-divider">
            <div className="cert-divider-line"/>
            <span>✦</span>
            <div className="cert-divider-line"/>
          </div>

          {/* Body */}
          <div className="cert-body">
            <p className="cert-present">This is to certify that</p>
            <h2 className="cert-name">{user?.name || 'Alex Johnson'}</h2>
            <p className="cert-present">has successfully completed</p>
            <h3 className="cert-course">{course.title}</h3>
            <p className="cert-instructor-line">Instructed by <strong>{course.instructor}</strong></p>

            <div className="cert-stats">
              <div className="cert-stat">
                <span className="cert-stat-value">{course.duration}</span>
                <span className="cert-stat-label">Course Duration</span>
              </div>
              <div className="cert-stat-sep"/>
              <div className="cert-stat">
                <span className="cert-stat-value">{course.lessons}</span>
                <span className="cert-stat-label">Lessons Completed</span>
              </div>
              <div className="cert-stat-sep"/>
              <div className="cert-stat">
                <span className="cert-stat-value">100%</span>
                <span className="cert-stat-label">Score Achieved</span>
              </div>
            </div>
          </div>

          <div className="cert-divider">
            <div className="cert-divider-line"/>
            <span>✦</span>
            <div className="cert-divider-line"/>
          </div>

          {/* Footer */}
          <div className="cert-footer">
            <div className="cert-sig-block">
              <div className="cert-sig">{course.instructor.split(' ').map(n=>n[0]).join('.')}</div>
              <div className="cert-sig-line"/>
              <p className="cert-sig-name">{course.instructor}</p>
              <p className="cert-sig-title">Course Instructor</p>
            </div>
            <div className="cert-seal">
              <div className="cert-seal-circle">
                <Award size={32} color="var(--clr-warning)"/>
                <span>Verified</span>
              </div>
            </div>
            <div className="cert-sig-block">
              <div className="cert-sig">EP</div>
              <div className="cert-sig-line"/>
              <p className="cert-sig-name">EduProLMS Team</p>
              <p className="cert-sig-title">Issued: {issueDate}</p>
            </div>
          </div>

          <div className="cert-id">Certificate ID: {certId}</div>
        </div>
      </div>

      {/* Verify Block */}
      <div className="container cert-verify">
        <div className="cert-verify-card">
          <Award size={24} color="var(--clr-success)"/>
          <div>
            <h4>Verified Certificate</h4>
            <p className="text-sm text-muted">This certificate can be verified at <strong>eduprolms.com/verify/{certId}</strong></p>
          </div>
          <Link to="/courses" className="btn btn-primary btn-sm">Earn Another</Link>
        </div>
      </div>
    </div>
  );
}
