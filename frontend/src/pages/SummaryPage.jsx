// src/pages/SummaryPage.jsx — Today's Score Summary
import React, { useState, useEffect } from 'react';
import { api } from '../api';
import ScoreGauge from '../components/ScoreGauge';

export default function SummaryPage({ setPage }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getTodayStatus().then(setStatus).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const computeScore = async () => {
    setComputing(true);
    setError('');
    try {
      await api.computeDailyScore();
      const s = await api.getTodayStatus();
      setStatus(s);
    } catch (e) {
      setError(e.message);
    } finally {
      setComputing(false);
    }
  };

  if (loading) {
    return <div className="loading-overlay"><div className="loading-spinner" /><p className="loading-text">Loading today's data...</p></div>;
  }

  const canCompute = status?.test1_done && status?.test2_done;
  const hasScore = status?.daily_score !== null && status?.daily_score !== undefined;

  const scoreItems = [
    { key: 'test1', label: 'Test 1', sublabel: 'Mental Health Questionnaire', weight: '40%', score: status?.test1_score, icon: '🧪', color: 'var(--accent-teal)', page: 'test1' },
    { key: 'test2', label: 'Test 2', sublabel: 'Lifestyle Check-In', weight: '40%', score: status?.test2_score, icon: '🏃', color: '#a78bfa', page: 'test2' },
    { key: 'face', label: 'Camera', sublabel: 'Face Emotion Analysis', weight: '20%', score: status?.face_score, icon: '📷', color: 'var(--accent-amber)', page: 'camera' },
  ];

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <h1 className="page-title">📊 Today's Summary</h1>
      <p className="page-subtitle">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>

      {/* Score Breakdown Grid */}
      <div className="score-breakdown mb-6">
        {scoreItems.map((item) => (
          <div key={item.key} className={`score-item ${item.key}`}>
            <div style={{ fontSize: 24 }}>{item.icon}</div>
            <div className="score-item-label">{item.label}</div>
            <div className="score-item-value">
              {item.score !== null && item.score !== undefined ? item.score : '—'}
            </div>
            <div className="score-item-weight">{item.sublabel}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Weight: {item.weight}</div>
            {item.score === null || item.score === undefined ? (
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(item.page)} style={{ marginTop: 8 }}>
                Take Test →
              </button>
            ) : (
              <span style={{ fontSize: 11, color: 'var(--accent-green)', fontWeight: 600, marginTop: 4, display: 'block' }}>✓ Complete</span>
            )}
          </div>
        ))}
      </div>

      {/* Composite Score */}
      <div className="card mb-6" style={{ padding: '36px', textAlign: 'center' }}>
        {hasScore ? (
          <>
            <h2 className="section-title" style={{ marginBottom: 24 }}>Daily Composite Score</h2>
            <ScoreGauge score={status.daily_score} size={220} />

            <div style={{ marginTop: 20, padding: '16px 24px', background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', display: 'inline-block' }}>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {status.wellness_status}
              </p>
            </div>

            <div style={{ marginTop: 24, fontSize: 13, color: 'var(--text-muted)', lineHeight: 2 }}>
              {status.face_done
                ? <>Test 1 ({status.test1_score}) × 40% + Test 2 ({status.test2_score}) × 40% + Face ({status.face_score}) × 20% = <strong style={{ color: 'var(--accent-teal)' }}>{status.daily_score}</strong></>
                : <>Test 1 ({status.test1_score}) × 50% + Test 2 ({status.test2_score}) × 50% = <strong style={{ color: 'var(--accent-teal)' }}>{status.daily_score}</strong></>
              }
            </div>
          </>
        ) : canCompute ? (
          <>
            <div style={{ fontSize: 48, marginBottom: 12 }}>⚡</div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginBottom: 8 }}>Ready to Calculate!</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
              You've completed the required tests. Compute your daily score now.
              {!status?.face_done && ' (Camera test skipped — using 50/50 weights)'}
            </p>
            {error && <div className="alert alert-error mb-4">{error}</div>}
            <button className="btn btn-primary btn-lg" onClick={computeScore} disabled={computing}>
              {computing ? '⌛ Computing...' : '⚡ Compute Daily Score'}
            </button>
          </>
        ) : (
          <>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginBottom: 8 }}>Complete Your Tests First</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
              You need to complete at least Test 1 and Test 2 to get your daily score.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              {!status?.test1_done && <button className="btn btn-primary" onClick={() => setPage('test1')}>Take Test 1 →</button>}
              {!status?.test2_done && <button className="btn btn-outline" onClick={() => setPage('test2')}>Take Test 2 →</button>}
            </div>
          </>
        )}
      </div>

      {/* Navigate */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {hasScore && (
          <button className="btn btn-ghost" onClick={() => setPage('dashboard')}>← Dashboard</button>
        )}
        {!status?.camera_done && (
          <button className="btn btn-outline" onClick={() => setPage('camera')}>📷 Take Camera Test (optional)</button>
        )}
      </div>
    </div>
  );
}
