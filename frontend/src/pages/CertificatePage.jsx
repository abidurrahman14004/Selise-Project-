import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Download, Share2, Award, RefreshCw } from 'lucide-react';
import { GoogleSymbol } from '../lib/googleIcons';
import './CertificatePage.css';

export default function CertificatePage() {
  const { id } = useParams();
  const certRef = useRef(null);
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCertificate = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/certificates/${id}`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('lms_token')}`,
          },
        });
        const data = await response.json();
        if (data.success) setCertificate(data.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    loadCertificate();
  }, [id]);

  const handlePrint = () => window.print();
  const handleShare = async () => {
    if (!certificate) return;
    const verifyURL = `${window.location.origin}/verify/${certificate.verificationUUID}`;
    await navigator.clipboard?.writeText(verifyURL);
    alert('Verification link copied');
  };

  if (loading) {
    return (
      <div className="page-content cert-page" style={{ display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw size={34} style={{ animation: 'spin 1s linear infinite', color: 'var(--clr-primary)' }} />
          <p style={{ marginTop: 'var(--space-4)' }}>Loading certificate…</p>
        </div>
      </div>
    );
  }

  if (!certificate) {
    return (
      <div className="page-content cert-page" style={{ display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <h2>Certificate not found</h2>
          <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }}>Back to Dashboard</Link>
        </div>
      </div>
    );
  }

  const issueDate = new Date(certificate.issueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const verifyLabel = certificate.verificationUUID;

  return (
    <div className="page-content cert-page">
      <div className="cert-actions-bar">
        <Link to="/dashboard" className="btn btn-ghost btn-sm">← Back to Dashboard</Link>
        <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
          <button className="btn btn-outline" onClick={handleShare}><Share2 size={16} /> Share</button>
          <button className="btn btn-primary" onClick={handlePrint}><Download size={16} /> Download PDF</button>
        </div>
      </div>

      <div className="cert-wrap" ref={certRef}>
        <div className="cert-document">
          <div className="cert-border" />
          <div className="cert-border-inner" />

          <div className="cert-header">
            <div className="cert-logo-wrap">
              <Award size={40} color="var(--clr-warning)" />
            </div>
            <p className="cert-org">EduProLMS</p>
            <h1 className="cert-heading">Certificate of Completion</h1>
          </div>

          <div className="cert-divider">
            <div className="cert-divider-line" />
            <GoogleSymbol symbol="auto_awesome" size={20} />
            <div className="cert-divider-line" />
          </div>

          <div className="cert-body">
            <p className="cert-present">This is to certify that</p>
            <h2 className="cert-name">{certificate.studentName}</h2>
            <p className="cert-present">has successfully completed</p>
            <h3 className="cert-course">{certificate.courseTitle}</h3>
            <p className="cert-instructor-line">Instructed by <strong>{certificate.instructor}</strong></p>

            <div className="cert-stats">
              <div className="cert-stat">
                <span className="cert-stat-value">{certificate.courseDuration || 'Self-paced'}</span>
                <span className="cert-stat-label">Course Duration</span>
              </div>
              <div className="cert-stat-sep" />
              <div className="cert-stat">
                <span className="cert-stat-value">{certificate.lessonsCount || 0}</span>
                <span className="cert-stat-label">Lessons Completed</span>
              </div>
              <div className="cert-stat-sep" />
              <div className="cert-stat">
                <span className="cert-stat-value">100%</span>
                <span className="cert-stat-label">Completion</span>
              </div>
            </div>
          </div>

          <div className="cert-divider">
            <div className="cert-divider-line" />
            <GoogleSymbol symbol="auto_awesome" size={20} />
            <div className="cert-divider-line" />
          </div>

          <div className="cert-footer">
            <div className="cert-sig-block">
              <div className="cert-sig">{certificate.instructor.split(' ').map(name => name[0]).join('.')}</div>
              <div className="cert-sig-line" />
              <p className="cert-sig-name">{certificate.instructor}</p>
              <p className="cert-sig-title">Course Instructor</p>
            </div>
            <div className="cert-seal">
              <div className="cert-seal-circle">
                <Award size={32} color="var(--clr-warning)" />
                <span>Verified</span>
              </div>
            </div>
            <div className="cert-sig-block">
              <div className="cert-sig">EP</div>
              <div className="cert-sig-line" />
              <p className="cert-sig-name">EduProLMS Team</p>
              <p className="cert-sig-title">Issued: {issueDate}</p>
            </div>
          </div>

          <div className="cert-id">Certificate ID: {certificate.id}</div>
        </div>
      </div>

      <div className="container cert-verify">
        <div className="cert-verify-card">
          <Award size={24} color="var(--clr-success)" />
          <div>
            <h4>Verified Certificate</h4>
            <p className="text-sm text-muted">Verification code: <strong>{verifyLabel}</strong></p>
          </div>
          <Link to="/courses" className="btn btn-primary btn-sm">Earn Another</Link>
        </div>
      </div>
    </div>
  );
}
